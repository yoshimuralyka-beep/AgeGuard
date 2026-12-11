import React, { useMemo, useState } from 'react';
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
  SHADOWS,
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
    'Blocks social media, open chats, and mature apps automatically while keeping kid-friendly learning sites open.',
  'Pre-Teen Guard (10–11 yrs)':
    'Blocks social platforms and mature games by default and asks for your approval on new apps.',
  'Teen Guard (12–14 yrs)':
    'Blocks 16+ apps, adult websites, and unmoderated chat while giving balanced daily screen limits.',
  'Youth Guard (15–17 yrs)':
    'Protects against explicit adult websites and harmful apps while supporting growing independence.',
};

export const InitialChildSetupScreen: React.FC = () => {
  const {
    addChildProfile,
    setInitialChildSetupPending,
    navigate,
    showToast,
  } = useApp();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [ageInput, setAgeInput] = useState('10');
  const [gender, setGender] = useState<ChildGender>('Prefer not to say');
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [missingFields, setMissingFields] = useState<{
    name?: boolean;
    age?: boolean;
  }>({});

  const parsedAge = useMemo(() => {
    const n = Number(ageInput.trim());
    if (!Number.isFinite(n) || Number.isNaN(n)) return 10;
    return Math.min(18, Math.max(3, Math.round(n)));
  }, [ageInput]);

  const recommendedTier = useMemo(
    () => getRecommendedTierForAge(parsedAge),
    [parsedAge]
  );

  const defaultAvatarSource = getChildAvatarSource(
    parsedAge <= 9 ? 'maya' : 'leo',
    parsedAge
  );

  const handleAdjustAge = (delta: number) => {
    const current = parseInt(ageInput.trim(), 10);
    const base = Number.isNaN(current) ? 10 : current;
    const next = Math.min(18, Math.max(3, base + delta));
    setAgeInput(String(next));
    if (formError) setFormError(null);
    if (missingFields.age) setMissingFields((p) => ({ ...p, age: false }));
  };

  const handlePickPhoto = async () => {
    setPhotoError(null);
    setPhotoBusy(true);
    const res = await pickChildProfilePhoto();
    setPhotoBusy(false);

    if (res.canceled) return;

    if (!res.ok || !res.uri) {
      setPhotoError(
        res.error || 'Could not select a photo right now. Please try again.'
      );
      return;
    }

    setPhotoUri(res.uri);
    showToast('Profile photo added.', 'photo_camera', 'success');
  };

  const handleSubmit = () => {
    setFormError(null);

    const cleanName = name.trim();
    const rawAge = ageInput.trim();
    const numericAge = Number(rawAge);

    const missing: { name?: boolean; age?: boolean } = {};
    if (!cleanName) missing.name = true;
    if (!rawAge || Number.isNaN(numericAge)) missing.age = true;

    if (Object.keys(missing).length > 0) {
      setMissingFields(missing);
      setFormError("Please enter your child's name and age to continue.");
      return;
    }

    if (cleanName.length < 2) {
      setMissingFields({ name: true });
      setFormError("Please enter at least 2 characters for your child's name.");
      return;
    }

    if (!Number.isInteger(numericAge) || numericAge < 3 || numericAge > 18) {
      setMissingFields({ age: true });
      setFormError('Please enter an age between 3 and 18 years.');
      return;
    }

    const res = addChildProfile({
      name: cleanName,
      age: numericAge,
      device: 'Child device (pending pairing)',
      tier: recommendedTier,
      gender,
      photoUri,
    });

    if (!res.ok || !res.profile) {
      setFormError(res.error || 'Could not save child profile. Please try again.');
      return;
    }

    showToast(
      `${cleanName.split(' ')[0]}'s profile is ready! Next, connect their device.`,
      'check_circle',
      'success'
    );
    navigate('initial-child-pairing', 'push');
  };

  const handleSkipForNow = () => {
    setInitialChildSetupPending(false);
    showToast('You can add a child profile anytime from Children.', 'info', 'default');
    navigate('dashboard', 'push');
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader
        title="Add Your First Child"
        subtitle="Step 1 of 2 · Child Profile"
        showNotifications={false}
        showProfileButton={false}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Guided 2-Step Progress */}
        <View style={styles.progressWrap}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressLabelActive}>1. Child Profile</Text>
            <Text style={styles.progressLabelMuted}>2. Connect Device</Text>
          </View>
          <View style={styles.progressTrackRow}>
            <View style={styles.progressBarActive} />
            <View style={styles.progressBarMuted} />
          </View>
        </View>

        {/* Intro Heading */}
        <View style={styles.introBlock}>
          <Text style={styles.pageTitle}>Let&apos;s create your child&apos;s profile</Text>
          <Text style={styles.pageSubtitle}>
            Just a few quick details so AgeGuard can automatically set safe, age-appropriate rules.
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          {Boolean(formError) && (
            <View style={styles.errorBox}>
              <MaterialIcon name="error" size={18} color={COLORS.error} style={{ marginTop: 1 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.errorTitle}>Please check your details</Text>
                <Text style={styles.errorBody}>{formError}</Text>
              </View>
            </View>
          )}

          {/* 1. Profile Photo Picker */}
          <View style={styles.photoSection}>
            <View style={styles.avatarContainer}>
              <Image
                source={photoUri ? { uri: photoUri } : defaultAvatarSource}
                style={styles.avatarImg}
              />
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handlePickPhoto}
                accessibilityLabel={photoUri ? 'Change profile photo' : 'Upload profile photo'}
                style={styles.cameraBadgeBtn}
              >
                <MaterialIcon name="photo_camera" size={17} color={COLORS.onPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.photoBtnRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={photoBusy}
                onPress={handlePickPhoto}
                style={styles.photoUploadBtn}
              >
                {photoBusy ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <MaterialIcon
                    name={photoUri ? 'edit' : 'add_a_photo'}
                    size={17}
                    color={COLORS.primary}
                  />
                )}
                <Text style={styles.photoUploadText}>
                  {photoBusy
                    ? 'Opening...'
                    : photoUri
                    ? 'Change Photo'
                    : 'Upload Photo'}
                </Text>
              </TouchableOpacity>

              {Boolean(photoUri) && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    setPhotoUri(undefined);
                    setPhotoError(null);
                  }}
                  style={styles.photoRemoveBtn}
                >
                  <MaterialIcon name="delete" size={16} color={COLORS.error} />
                  <Text style={styles.photoRemoveText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.photoHint}>
              Profile photo is optional. A default avatar is used if you skip.
            </Text>

            {Boolean(photoError) && <Text style={styles.photoErrorText}>{photoError}</Text>}
          </View>

          {/* 2. Child's Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Child&apos;s Name <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View style={missingFields.name ? INPUT_STYLES.boxError : INPUT_STYLES.box}>
              <MaterialIcon name="child_care" size={20} color={COLORS.textSecondary} />
              <TextInput
                value={name}
                onChangeText={(txt) => {
                  setName(txt);
                  if (formError) setFormError(null);
                  if (missingFields.name) setMissingFields((p) => ({ ...p, name: false }));
                }}
                placeholder="e.g. Maya or Leo"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="words"
                returnKeyType="done"
                style={INPUT_STYLES.text}
              />
            </View>
          </View>

          {/* 3. Child's Age */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Age <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View style={styles.ageRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleAdjustAge(-1)}
                accessibilityLabel="Decrease age"
                style={styles.ageStepperBtn}
              >
                <MaterialIcon name="remove" size={22} color={COLORS.primary} />
              </TouchableOpacity>

              <View
                style={[
                  missingFields.age ? INPUT_STYLES.boxError : INPUT_STYLES.box,
                  styles.ageInputBox,
                ]}
              >
                <TextInput
                  value={ageInput}
                  onChangeText={(txt) => {
                    setAgeInput(txt.replace(/[^0-9]/g, ''));
                    if (formError) setFormError(null);
                    if (missingFields.age) setMissingFields((p) => ({ ...p, age: false }));
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  textAlign="center"
                  style={styles.ageInputText}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleAdjustAge(1)}
                accessibilityLabel="Increase age"
                style={styles.ageStepperBtn}
              >
                <MaterialIcon name="add" size={22} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.tierPreviewBox}>
              <MaterialIcon
                name="verified_user"
                size={19}
                color={COLORS.sageDeep}
                style={{ marginTop: 1 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.tierPreviewTitle}>
                  Recommended Protection: {recommendedTier}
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
                const active = gender === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    activeOpacity={0.85}
                    onPress={() => setGender(opt)}
                    style={[
                      styles.genderBtn,
                      active ? styles.genderBtnActive : styles.genderBtnInactive,
                    ]}
                  >
                    {active && (
                      <MaterialIcon name="check" size={16} color={COLORS.primary} />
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

          {/* Primary Actions */}
          <View style={styles.actionsBlock}>
            <AnimatedPressable
              onPress={handleSubmit}
              style={[BUTTON_STYLES.primary, styles.submitBtn]}
            >
              <Text style={styles.submitBtnText}>Save Profile &amp; Continue</Text>
              <MaterialIcon name="arrow_forward" size={20} color={COLORS.onPrimary} />
            </AnimatedPressable>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSkipForNow}
              style={styles.skipBtn}
            >
              <Text style={styles.skipBtnText}>Skip Setup &amp; Go to Dashboard</Text>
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
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 18,
  },
  progressWrap: {
    gap: 8,
  },
  progressLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabelActive: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  progressLabelMuted: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  progressTrackRow: {
    flexDirection: 'row',
    gap: 8,
  },
  progressBarActive: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  progressBarMuted: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
  },
  introBlock: {
    gap: 6,
  },
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    lineHeight: 30,
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  formCard: {
    ...CARD_STYLES.base,
    borderRadius: RADII.xl,
    padding: 20,
    gap: 20,
  },
  errorBox: {
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    borderRadius: RADII.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  errorTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.onErrorContainer,
  },
  errorBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    marginTop: 2,
    lineHeight: 18,
  },
  photoSection: {
    alignItems: 'center',
    gap: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarImg: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 2,
    borderColor: COLORS.surfaceContainerHigh,
  },
  cameraBadgeBtn: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  photoBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoUploadBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADII.md,
    backgroundColor: COLORS.lavenderSoft,
    borderWidth: 1,
    borderColor: COLORS.lavenderBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  photoUploadText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
  },
  photoRemoveBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  photoRemoveText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.error,
  },
  photoHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  photoErrorText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
    textAlign: 'center',
  },
  fieldGroup: {
    gap: 8,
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
    color: COLORS.textPrimary,
  },
  optionalNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  ageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ageStepperBtn: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
  tierPreviewBox: {
    marginTop: 4,
    backgroundColor: COLORS.sageSoft,
    borderWidth: 1,
    borderColor: COLORS.sageBorder,
    borderRadius: RADII.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  tierPreviewTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.sageDeep,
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
    minHeight: 46,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  genderBtnActive: {
    backgroundColor: COLORS.lavenderSoft,
    borderColor: COLORS.primary,
  },
  genderBtnInactive: {
    backgroundColor: COLORS.surfaceSubtle,
    borderColor: COLORS.border,
  },
  genderBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  genderBtnTextActive: {
    color: COLORS.primary,
  },
  actionsBlock: {
    gap: 10,
    paddingTop: 4,
  },
  submitBtn: {
    minHeight: 52,
  },
  submitBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15.5,
    color: COLORS.onPrimary,
  },
  skipBtn: {
    minHeight: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  skipBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
});
