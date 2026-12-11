import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getChildAvatarSource } from '../assets';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { AppHeader } from '../components/AppHeader';
import { MaterialIcon } from '../components/MaterialIcon';
import { useApp } from '../context/AppContext';
import { getRecommendedTierForAge } from '../services/qrPairing';
import {
  BUTTON_STYLES,
  CARD_STYLES,
  COLORS,
  FONTS,
  INPUT_STYLES,
  RADII,
} from '../theme';
import { ChildGender } from '../types';
import { pickChildProfilePhoto } from '../utils/profilePhoto';

const GENDER_OPTIONS: ChildGender[] = [
  'Girl',
  'Boy',
  'Non-binary',
  'Prefer not to say',
];

const TIER_EXPLANATIONS: Record<string, string> = {
  'Junior Guard (6–9 yrs)':
    'Keeps kid-friendly learning apps open while blocking social media, open chats, and mature content.',
  'Pre-Teen Guard (10–11 yrs)':
    'Blocks social platforms and mature games by default and notifies you when new apps are requested.',
  'Teen Guard (12–14 yrs)':
    'Blocks 16+ apps, adult websites, and unmoderated chat while giving balanced daily screen limits.',
  'Youth Guard (15–17 yrs)':
    'Blocks explicit adult websites and harmful apps while supporting healthy teen independence.',
};

export const AddChildProfileScreen: React.FC = () => {
  const {
    addChildDraft,
    setAddChildDraft,
    resetAddChildDraft,
    addChildProfile,
    navigate,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView | null>(null);
  const nameInputRef = useRef<TextInput | null>(null);
  const ageInputRef = useRef<TextInput | null>(null);
  const savingLockRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [photoBusy, setPhotoBusy] = useState<'camera' | 'gallery' | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const numericAgeRaw = useMemo(() => {
    const trimmed = addChildDraft.ageInput.trim();
    if (!trimmed) return NaN;
    return Number(trimmed);
  }, [addChildDraft.ageInput]);

  const previewAge = useMemo(() => {
    if (!Number.isFinite(numericAgeRaw) || Number.isNaN(numericAgeRaw)) return 10;
    return Math.min(18, Math.max(3, Math.round(numericAgeRaw)));
  }, [numericAgeRaw]);

  const recommendedTier = useMemo(
    () => getRecommendedTierForAge(previewAge),
    [previewAge]
  );

  const defaultAvatarSource = getChildAvatarSource(
    previewAge <= 9 ? 'maya' : 'leo',
    previewAge
  );

  const handleAdjustAge = (delta: number) => {
    if (isSaving) return;
    const current = parseInt(addChildDraft.ageInput.trim(), 10);
    const base = Number.isNaN(current) ? 10 : current;
    const next = Math.min(18, Math.max(3, base + delta));
    setAddChildDraft((prev) => ({ ...prev, ageInput: String(next) }));
    setAgeError(null);
    setSubmitError(null);
  };

  const handleSelectPhoto = async (source: 'camera' | 'gallery') => {
    if (photoBusy || isSaving) return;
    setPhotoError(null);
    setPhotoBusy(source);
    const res = await pickChildProfilePhoto(source);
    setPhotoBusy(null);

    if (res.canceled) return;

    if (!res.ok || !res.uri) {
      setPhotoError(
        res.error || 'Could not select a photo right now. Please try again.'
      );
      return;
    }

    setAddChildDraft((prev) => ({ ...prev, photoUri: res.uri }));
    showToast('Profile photo added.', 'photo_camera', 'success');
  };

  const handleEditJump = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 220);
  };

  const validateFields = (): { valid: boolean; cleanName: string; parsedAge: number } => {
    const cleanName = addChildDraft.name.trim();
    const rawAge = addChildDraft.ageInput.trim();
    const parsedAge = Number(rawAge);

    let nextNameError: string | null = null;
    let nextAgeError: string | null = null;

    if (!cleanName) {
      nextNameError = "Please enter your child's name.";
    } else if (cleanName.length < 2) {
      nextNameError = "Please enter at least 2 letters for your child's name.";
    }

    if (!rawAge || Number.isNaN(parsedAge) || !Number.isInteger(parsedAge)) {
      nextAgeError = 'Please enter a whole number for age.';
    } else if (parsedAge < 3 || parsedAge > 18) {
      nextAgeError = 'Please enter an age between 3 and 18.';
    }

    setNameError(nextNameError);
    setAgeError(nextAgeError);
    setSubmitError(null);

    if (nextNameError) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      setTimeout(() => nameInputRef.current?.focus(), 200);
      return { valid: false, cleanName, parsedAge };
    }

    if (nextAgeError) {
      scrollRef.current?.scrollTo({ y: 180, animated: true });
      setTimeout(() => ageInputRef.current?.focus(), 200);
      return { valid: false, cleanName, parsedAge };
    }

    return { valid: true, cleanName, parsedAge };
  };

  const handleSaveProfile = () => {
    if (savingLockRef.current || isSaving) return;

    const { valid, cleanName, parsedAge } = validateFields();
    if (!valid) return;

    savingLockRef.current = true;
    setIsSaving(true);
    setSubmitError(null);

    const res = addChildProfile({
      name: cleanName,
      age: parsedAge,
      device: 'Child device (ready to pair)',
      tier: recommendedTier,
      gender:
        addChildDraft.gender === 'Prefer not to say'
          ? undefined
          : addChildDraft.gender,
      photoUri: addChildDraft.photoUri,
    });

    if (!res.ok || !res.profile) {
      savingLockRef.current = false;
      setIsSaving(false);
      const errMsg =
        res.error || 'Could not save child profile. Please try again.';
      if (errMsg.toLowerCase().includes('exists')) {
        setNameError(errMsg);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        setTimeout(() => nameInputRef.current?.focus(), 150);
      } else {
        setSubmitError(errMsg);
      }
      return;
    }

    const firstName = res.profile.name.split(' ')[0] || res.profile.name;
    resetAddChildDraft();
    savingLockRef.current = false;
    setIsSaving(false);
    showToast(`${firstName}'s profile has been saved!`, 'check_circle', 'success');
    navigate('profiles', 'push_back');
  };

  const enteredName = addChildDraft.name.trim();
  const displayGender =
    addChildDraft.gender === 'Prefer not to say'
      ? 'Skipped (Optional)'
      : addChildDraft.gender;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader
        title="Add Child Profile"
        subtitle="Family Protection Setup"
        backButton={{
          ariaLabel: 'Back to Children',
          onClick: () => navigate('profiles', 'push_back'),
        }}
        showNotifications={false}
        showProfileButton={false}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introBlock}>
          <Text style={styles.pageTitle}>Set up a new child profile</Text>
          <Text style={styles.pageSubtitle}>
            Enter a few quick details below. AgeGuard automatically chooses safe limits based on your child&apos;s age.
          </Text>
        </View>

        {Boolean(submitError) && (
          <View style={styles.errorBox}>
            <MaterialIcon name="error" size={18} color={COLORS.error} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorTitle}>Could not save profile</Text>
              <Text style={styles.errorBody}>{submitError}</Text>
            </View>
          </View>
        )}

        {/* Section A: Child's Profile */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>A. Child&apos;s Profile</Text>
              <Text style={styles.sectionHint}>Fields marked with * are required</Text>
            </View>
          </View>

          {/* 1. Profile Photo Upload (Camera / Gallery) */}
          <View style={styles.photoBlock}>
            <View style={styles.labelBetween}>
              <Text style={styles.label}>Profile Photo</Text>
              <Text style={styles.optionalNote}>Optional</Text>
            </View>

            <View style={styles.photoRow}>
              <Image
                source={
                  addChildDraft.photoUri
                    ? { uri: addChildDraft.photoUri }
                    : defaultAvatarSource
                }
                style={styles.avatarPreview}
              />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.photoCaption}>
                  {addChildDraft.photoUri
                    ? 'Photo selected. You can change or remove it below.'
                    : 'Take a photo or choose one from your gallery.'}
                </Text>
              </View>
            </View>

            <View style={styles.photoBtnRow}>
              <TouchableOpacity
                activeOpacity={0.82}
                disabled={Boolean(photoBusy) || isSaving}
                onPress={() => handleSelectPhoto('camera')}
                style={[styles.photoActionBtn, styles.photoActionPrimary]}
              >
                {photoBusy === 'camera' ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <MaterialIcon name="photo_camera" size={17} color={COLORS.primary} />
                )}
                <Text style={styles.photoActionPrimaryText}>
                  {photoBusy === 'camera' ? 'Opening...' : 'Take Photo'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.82}
                disabled={Boolean(photoBusy) || isSaving}
                onPress={() => handleSelectPhoto('gallery')}
                style={styles.photoActionBtn}
              >
                {photoBusy === 'gallery' ? (
                  <ActivityIndicator size="small" color={COLORS.textPrimary} />
                ) : (
                  <MaterialIcon name="photo_library" size={17} color={COLORS.textPrimary} />
                )}
                <Text style={styles.photoActionText}>
                  {photoBusy === 'gallery' ? 'Opening...' : 'Choose from Gallery'}
                </Text>
              </TouchableOpacity>

              {Boolean(addChildDraft.photoUri) && (
                <TouchableOpacity
                  activeOpacity={0.82}
                  disabled={isSaving}
                  onPress={() => {
                    setAddChildDraft((prev) => ({ ...prev, photoUri: undefined }));
                    setPhotoError(null);
                  }}
                  style={styles.photoRemoveBtn}
                >
                  <MaterialIcon name="delete" size={16} color={COLORS.error} />
                  <Text style={styles.photoRemoveText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>

            {Boolean(photoError) && (
              <View style={styles.fieldErrorRow}>
                <MaterialIcon name="error" size={15} color={COLORS.error} />
                <Text style={styles.fieldErrorText}>{photoError}</Text>
              </View>
            )}
          </View>

          {/* 2. Child's Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Child&apos;s Name <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View style={nameError ? INPUT_STYLES.boxError : INPUT_STYLES.box}>
              <MaterialIcon name="child_care" size={20} color={COLORS.textSecondary} />
              <TextInput
                ref={nameInputRef}
                editable={!isSaving}
                value={addChildDraft.name}
                onChangeText={(txt) => {
                  setAddChildDraft((prev) => ({ ...prev, name: txt }));
                  if (nameError) setNameError(null);
                  if (submitError) setSubmitError(null);
                }}
                placeholder="e.g. Noah Jenkins"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="words"
                returnKeyType="next"
                style={INPUT_STYLES.text}
              />
            </View>
            {nameError ? (
              <View style={styles.fieldErrorRow}>
                <MaterialIcon name="error" size={15} color={COLORS.error} />
                <Text style={styles.fieldErrorText}>{nameError}</Text>
              </View>
            ) : (
              <Text style={styles.fieldHelpText}>
                First name or full name shown on your family dashboard
              </Text>
            )}
          </View>

          {/* 3. Age */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Age (3–18 years) <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View style={styles.ageRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isSaving}
                onPress={() => handleAdjustAge(-1)}
                accessibilityLabel="Decrease age"
                style={styles.ageStepperBtn}
              >
                <MaterialIcon name="remove" size={22} color={COLORS.primary} />
              </TouchableOpacity>

              <View
                style={[
                  ageError ? INPUT_STYLES.boxError : INPUT_STYLES.box,
                  styles.ageInputBox,
                ]}
              >
                <TextInput
                  ref={ageInputRef}
                  editable={!isSaving}
                  value={addChildDraft.ageInput}
                  onChangeText={(txt) => {
                    const digits = txt.replace(/[^0-9]/g, '');
                    setAddChildDraft((prev) => ({ ...prev, ageInput: digits }));
                    if (ageError) setAgeError(null);
                    if (submitError) setSubmitError(null);
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  textAlign="center"
                  returnKeyType="done"
                  style={styles.ageInputText}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isSaving}
                onPress={() => handleAdjustAge(1)}
                accessibilityLabel="Increase age"
                style={styles.ageStepperBtn}
              >
                <MaterialIcon name="add" size={22} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {Boolean(ageError) && (
              <View style={styles.fieldErrorRow}>
                <MaterialIcon name="error" size={15} color={COLORS.error} />
                <Text style={styles.fieldErrorText}>{ageError}</Text>
              </View>
            )}

            <View style={styles.tierPreviewBox}>
              <MaterialIcon
                name="verified_user"
                size={19}
                color={COLORS.softCharcoal}
                style={{ marginTop: 1 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.tierPreviewTitle}>
                  Automatic Safety Level: {recommendedTier}
                </Text>
                <Text style={styles.tierPreviewBody}>
                  {TIER_EXPLANATIONS[recommendedTier]}
                </Text>
              </View>
            </View>
          </View>

          {/* 4. Gender (Optional) */}
          <View style={styles.fieldGroup}>
            <View style={styles.labelBetween}>
              <Text style={styles.label}>Gender</Text>
              <Text style={styles.optionalNote}>Optional — tap to skip</Text>
            </View>
            <View style={styles.genderGrid}>
              {GENDER_OPTIONS.map((opt) => {
                const active = addChildDraft.gender === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    activeOpacity={0.85}
                    disabled={isSaving}
                    onPress={() =>
                      setAddChildDraft((prev) => ({ ...prev, gender: opt }))
                    }
                    style={[
                      styles.genderBtn,
                      active ? styles.genderBtnActive : styles.genderBtnInactive,
                    ]}
                  >
                    {active && (
                      <MaterialIcon name="check" size={16} color={COLORS.softCharcoal} />
                    )}
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.genderBtnText,
                        active && styles.genderBtnTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Section B: Review Information */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>B. Review Information</Text>
              <Text style={styles.sectionHint}>Check these details before saving</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isSaving}
              onPress={handleEditJump}
              style={styles.editBtn}
            >
              <MaterialIcon name="edit" size={16} color={COLORS.softCharcoal} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.reviewList}>
            <View style={styles.reviewHeroRow}>
              <Image
                source={
                  addChildDraft.photoUri
                    ? { uri: addChildDraft.photoUri }
                    : defaultAvatarSource
                }
                style={styles.reviewAvatar}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewRowLabel}>Child&apos;s Name</Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.reviewNameValue,
                    !enteredName && { color: COLORS.errorDeep },
                  ]}
                >
                  {enteredName || 'Please enter a name above'}
                </Text>
              </View>
            </View>

            <View style={styles.reviewItemRow}>
              <Text style={styles.reviewRowLabel}>Age</Text>
              <Text style={styles.reviewRowValue}>
                {Number.isInteger(numericAgeRaw) &&
                numericAgeRaw >= 3 &&
                numericAgeRaw <= 18
                  ? `${numericAgeRaw} years old`
                  : 'Enter age (3–18)'}
              </Text>
            </View>

            <View style={styles.reviewItemRow}>
              <Text style={styles.reviewRowLabel}>Gender</Text>
              <Text style={styles.reviewRowValue}>{displayGender}</Text>
            </View>

            <View style={[styles.reviewItemRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
              <Text style={styles.reviewRowLabel}>Protection Level</Text>
              <Text style={[styles.reviewRowValue, { color: COLORS.terracottaDeep }]}>
                {recommendedTier}
              </Text>
            </View>
          </View>

          <View style={styles.actionsBlock}>
            <AnimatedPressable
              disabled={isSaving}
              loading={isSaving}
              onPress={handleSaveProfile}
              style={[BUTTON_STYLES.primary, styles.saveBtn]}
            >
              <MaterialIcon name="check_circle" size={20} color={COLORS.blushWhite} />
              <Text style={styles.saveBtnText}>Save Child Profile</Text>
            </AnimatedPressable>

            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isSaving}
              onPress={() => navigate('profiles', 'push_back')}
              style={styles.backSecondaryBtn}
            >
              <Text style={styles.backSecondaryBtnText}>Back to Children</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.blushWhite,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 20,
  },
  introBlock: {
    gap: 4,
  },
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    lineHeight: 28,
    color: COLORS.softCharcoal,
  },
  pageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  errorBox: {
    backgroundColor: COLORS.errorBg,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 2.5,
    borderTopColor: '#FFF8F8',
    borderLeftColor: '#FFF8F8',
    borderRightColor: COLORS.dustyRose,
    borderBottomColor: '#C98F9B',
    borderRadius: RADII.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  errorTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.errorDeep,
  },
  errorBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
    marginTop: 2,
    lineHeight: 18,
  },
  sectionCard: {
    ...CARD_STYLES.base,
    borderRadius: RADII.xl,
    padding: 18,
    gap: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.softCharcoal,
  },
  sectionHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  photoBlock: {
    gap: 10,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarPreview: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 2,
    borderColor: COLORS.dustyRose,
  },
  photoCaption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  photoBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoActionBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 2.5,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: COLORS.border,
    borderBottomColor: COLORS.clayBottomRim,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoActionPrimary: {
    backgroundColor: COLORS.peachClay,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
  },
  photoActionPrimaryText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  photoActionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  photoRemoveBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1.5,
    borderColor: COLORS.dustyRose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoRemoveText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.errorDeep,
  },
  fieldGroup: {
    gap: 7,
  },
  labelBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  optionalNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  fieldHelpText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  fieldErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  fieldErrorText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.errorDeep,
    flex: 1,
  },
  ageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ageStepperBtn: {
    width: 50,
    height: 50,
    borderRadius: RADII.md,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ageInputBox: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  ageInputText: {
    flex: 1,
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    color: COLORS.softCharcoal,
    paddingVertical: 10,
  },
  tierPreviewBox: {
    ...CARD_STYLES.peach,
    marginTop: 4,
    borderRadius: RADII.md,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  tierPreviewTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  tierPreviewBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  genderGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genderBtn: {
    width: '48.5%',
    minHeight: 48,
    borderRadius: RADII.md,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  genderBtnActive: {
    backgroundColor: COLORS.dustyRose,
    borderTopColor: '#F7E2E6',
    borderLeftColor: '#F7E2E6',
    borderRightColor: '#CFA0A9',
    borderBottomColor: '#C28F99',
  },
  genderBtnInactive: {
    backgroundColor: COLORS.surfaceSubtle,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: COLORS.border,
    borderBottomColor: COLORS.clayBottomRim,
  },
  genderBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  genderBtnTextActive: {
    color: COLORS.softCharcoal,
  },
  editBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 2.5,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  reviewList: {
    gap: 0,
  },
  reviewHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  reviewAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.dustyRose,
  },
  reviewNameValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
    marginTop: 2,
  },
  reviewItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  reviewRowLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  reviewRowValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
    flexShrink: 1,
    textAlign: 'right',
  },
  actionsBlock: {
    gap: 10,
    paddingTop: 4,
  },
  saveBtn: {
    minHeight: 52,
  },
  saveBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15.5,
    color: COLORS.blushWhite,
  },
  backSecondaryBtn: {
    ...BUTTON_STYLES.outline,
    minHeight: 48,
  },
  backSecondaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
});
