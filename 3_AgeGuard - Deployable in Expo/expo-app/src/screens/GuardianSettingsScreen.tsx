import React, { ComponentRef, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { GuardianPreferences } from '../types';
import { exportTextFile } from '../utils/exportFile';

type PendingSettingConfirm =
  | {
      kind: 'toggle';
      key:
        | 'biometricLaunch'
        | 'tamperAlerts'
        | 'realtimeAlerts'
        | 'dailyDigest'
        | 'smsFallback';
      nextVal: boolean;
      title: string;
      message: string;
      consequenceNote: string;
      destructive?: boolean;
      toastLabel: string;
    }
  | {
      kind: 'select';
      key: 'protectionStrength' | 'syncRate' | 'digestTime';
      nextVal: string;
      prevVal: string;
      title: string;
      message: string;
      consequenceNote: string;
      destructive?: boolean;
      toastLabel: string;
    };

const DIGEST_TIME_OPTIONS = ['18:00', '19:00', '20:00', '21:00', '22:00'];

const PROTECTION_OPTIONS = [
  'Balanced Protection (Recommended)',
  'Strict Kid-Safe Only',
  'Light Teen Filtering',
];

const SYNC_RATE_OPTIONS = [
  'Every 2 Minutes (Recommended)',
  'Instant Updates (Uses More Battery)',
  'Every 5 Minutes (Battery Saver)',
];

export const GuardianSettingsScreen: React.FC = () => {
  const {
    guardianAccount,
    guardianPreferences,
    updateGuardianPreferences,
    updateGuardianProfile,
    restoreGuardianAccount,
    disconnectAllDevices,
    ensureParentAuthorized,
    signOut,
    showToast,
  } = useApp();

  const {
    biometricLaunch,
    tamperAlerts,
    realtimeAlerts,
    dailyDigest,
    digestTime,
    smsFallback,
    protectionStrength,
    syncRate,
  } = guardianPreferences;

  const [draftName, setDraftName] = useState(guardianAccount.name);
  const [draftEmail, setDraftEmail] = useState(guardianAccount.email);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profileFormError, setProfileFormError] = useState<string | null>(null);
  const [profileMissingFields, setProfileMissingFields] = useState<{
    name?: boolean;
    email?: boolean;
  }>({});
  const [confirmAccountSave, setConfirmAccountSave] = useState<{
    name: string;
    email: string;
  } | null>(null);

  const [passcodeModalOpen, setPasscodeModalOpen] = useState(false);
  const [pinDigits, setPinDigits] = useState(['', '', '', '']);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinHighlightMissing, setPinHighlightMissing] = useState(false);
  const [confirmPinSave, setConfirmPinSave] = useState<string | null>(null);
  const pinRefs = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);

  const [pickerModal, setPickerModal] = useState<
    null | 'digestTime' | 'protectionStrength' | 'syncRate'
  >(null);

  const [pendingSettingConfirm, setPendingSettingConfirm] =
    useState<PendingSettingConfirm | null>(null);
  const [wipeModalOpen, setWipeModalOpen] = useState(false);

  const handleSaveGuardianProfile = () => {
    if (!ensureParentAuthorized()) return;

    const cleanName = draftName.trim();
    const cleanEmail = draftEmail.trim();
    const missing: { name?: boolean; email?: boolean } = {};
    if (!cleanName) missing.name = true;
    if (!cleanEmail) missing.email = true;

    if (Object.keys(missing).length > 0) {
      setProfileMissingFields(missing);
      setProfileFormError('Please complete all required fields before continuing.');
      return;
    }

    if (cleanName.length < 2) {
      setProfileMissingFields({ name: true });
      setProfileFormError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setProfileMissingFields({ email: true });
      setProfileFormError('Please enter a valid email address.');
      return;
    }

    setProfileMissingFields({});
    setProfileFormError(null);
    setConfirmAccountSave({ name: cleanName, email: cleanEmail });
  };

  const handleConfirmAccountSave = () => {
    if (!confirmAccountSave) return;
    const nextDetails = confirmAccountSave;
    setConfirmAccountSave(null);

    if (!ensureParentAuthorized()) return;

    const previousAccount = { ...guardianAccount };
    updateGuardianProfile({ name: nextDetails.name, email: nextDetails.email });
    setEditProfileOpen(false);
    showToast('Account information updated.', 'check_circle', 'success', {
      label: 'UNDO',
      onUndo: () => {
        restoreGuardianAccount(previousAccount);
        showToast('Changes successfully reversed.', 'undo', 'success');
      },
    });
  };

  const handleSavePin = () => {
    if (!ensureParentAuthorized()) return;

    const hasBlank = pinDigits.some((d) => !d.trim());
    const joined = pinDigits.join('');
    if (hasBlank || joined.length < 4) {
      setPinHighlightMissing(true);
      setPinError('Please complete all required fields before continuing.');
      return;
    }
    if (!/^\d{4}$/.test(joined)) {
      setPinHighlightMissing(true);
      setPinError('Please enter 4 numbers (0–9 only) for your parent PIN.');
      return;
    }
    setPinHighlightMissing(false);
    setPinError(null);
    setConfirmPinSave(joined);
  };

  const handleConfirmPinSave = () => {
    if (!confirmPinSave) return;
    const nextPin = confirmPinSave;
    setConfirmPinSave(null);

    if (!ensureParentAuthorized()) return;

    const prevPin = guardianAccount.pin;
    updateGuardianProfile({ pin: nextPin });
    setPasscodeModalOpen(false);
    showToast('4-digit parent PIN updated.', 'pin', 'success', {
      label: 'UNDO',
      onUndo: () => {
        updateGuardianProfile({ pin: prevPin });
        showToast('Previous parent PIN restored.', 'undo', 'success');
      },
    });
  };

  const applySettingValue = (
    key: keyof GuardianPreferences,
    val: boolean | string
  ) => {
    updateGuardianPreferences({ [key]: val } as Partial<GuardianPreferences>);
  };

  const handleConfirmSettingChange = () => {
    if (!pendingSettingConfirm) return;
    const item = pendingSettingConfirm;
    setPendingSettingConfirm(null);

    if (!ensureParentAuthorized()) return;

    if (item.kind === 'toggle') {
      const prevVal = !item.nextVal;
      applySettingValue(item.key, item.nextVal);
      showToast(item.toastLabel, 'settings', 'success', {
        label: 'UNDO',
        onUndo: () => {
          applySettingValue(item.key, prevVal);
          showToast('Setting change reversed.', 'undo', 'success');
        },
      });
    } else {
      applySettingValue(item.key, item.nextVal);
      showToast(item.toastLabel, 'settings', 'success', {
        label: 'UNDO',
        onUndo: () => {
          applySettingValue(item.key, item.prevVal);
          showToast('Setting change reversed.', 'undo', 'success');
        },
      });
    }
  };

  const handleConfirmDisconnectAll = () => {
    setWipeModalOpen(false);
    if (!ensureParentAuthorized()) return;
    disconnectAllDevices();
    showToast(
      'All child devices have been disconnected from this account.',
      'phonelink_erase',
      'danger'
    );
  };

  const handleDownloadSummary = async () => {
    try {
      const summary = JSON.stringify(
        {
          account: guardianAccount.email,
          biometricLaunch,
          tamperAlerts,
          realtimeAlerts,
          dailyDigest,
          digestTime,
          smsFallback,
          protectionStrength,
          syncRate,
        },
        null,
        2
      );
      await exportTextFile(
        'ageguard-safety-summary.json',
        summary,
        'application/json'
      );
      showToast('Family safety summary downloaded.', 'file_download', 'success');
    } catch {
      showToast(
        'Something went wrong. Your changes were not saved. Please try again.',
        'error',
        'danger'
      );
    }
  };

  const renderToggle = (checked: boolean, onChange: () => void, label: string) => (
    <TouchableOpacity
      onPress={onChange}
      activeOpacity={0.85}
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      accessibilityLabel={`Toggle ${label}`}
      style={[
        styles.toggleTrack,
        {
          backgroundColor: checked
            ? COLORS.onTertiaryContainer
            : COLORS.outlineVariant,
        },
      ]}
    >
      <View
        style={[
          styles.toggleThumb,
          { transform: [{ translateX: checked ? 20 : 2 }] },
        ]}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.root}>
      <AppHeader title="AgeGuard" subtitle="Parent Settings" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title Row */}
        <View style={styles.headerBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.pageTitle}>Parent Settings</Text>
            <View style={styles.verifiedBadge}>
              <MaterialIcon
                name="verified_user"
                size={14}
                color={COLORS.emerald800}
              />
              <Text style={styles.verifiedBadgeText}>Account Verified</Text>
            </View>
          </View>
          <Text style={styles.pageSubtitle}>
            Manage your parent account, sign-in PIN, and family alerts in plain, simple steps.
          </Text>
        </View>

        {/* Parent Profile Card */}
        <View style={styles.card}>
          <View style={styles.profileTopRow}>
            <View style={styles.avatarWrap}>
              <Image source={ASSETS.sarahAvatar} style={styles.avatarImg} />
              <View style={styles.avatarVerifiedDot}>
                <MaterialIcon name="verified" size={12} color="#ffffff" />
              </View>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {guardianAccount.name}
              </Text>
              <Text style={styles.profileRole}>Main Parent Account</Text>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {guardianAccount.email}
              </Text>
            </View>
          </View>

          <View style={styles.profileFooterRow}>
            <View style={styles.verifiedInline}>
              <MaterialIcon name="shield" size={15} color={COLORS.emerald800} />
              <Text style={styles.verifiedInlineText}>Parent account verified</Text>
            </View>
            <View style={styles.profileActionBtns}>
              <TouchableOpacity
                onPress={() => {
                  if (!ensureParentAuthorized()) return;
                  setDraftName(guardianAccount.name);
                  setDraftEmail(guardianAccount.email);
                  setProfileFormError(null);
                  setProfileMissingFields({});
                  setEditProfileOpen(true);
                }}
                activeOpacity={0.8}
                style={styles.editBtn}
              >
                <MaterialIcon name="edit" size={15} color={COLORS.onSurface} />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  showToast(
                    'Signed out — enter your password or Face ID to come back',
                    'logout'
                  );
                  signOut();
                }}
                activeOpacity={0.8}
                style={styles.lockAppBtn}
              >
                <MaterialIcon name="logout" size={15} color={COLORS.error} />
                <Text style={styles.lockAppBtnText}>Lock App</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Sign-In & App Security */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <MaterialIcon
              name="fingerprint"
              size={20}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.sectionTitle}>Sign-In &amp; App Security</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>
                Ask for Face ID When Opening App
              </Text>
              <Text style={styles.settingDesc}>
                Keeps children from opening parent settings on your phone
              </Text>
            </View>
            {renderToggle(
              biometricLaunch,
              () => {
                if (!ensureParentAuthorized()) return;
                const nextVal = !biometricLaunch;
                setPendingSettingConfirm({
                  kind: 'toggle',
                  key: 'biometricLaunch',
                  nextVal,
                  title: nextVal
                    ? 'Turn on Face ID app lock?'
                    : 'Turn off Face ID app lock?',
                  message: nextVal
                    ? 'AgeGuard will ask for Face ID before opening parent settings.'
                    : 'Turning off Face ID lock makes it easier for anyone using your phone to open settings.',
                  consequenceNote: 'You can reverse this change right away with Undo.',
                  destructive: !nextVal,
                  toastLabel: nextVal
                    ? 'Face ID lock turned on.'
                    : 'Face ID lock turned off.',
                });
              },
              'Require Face ID'
            )}
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>
                Protect App From Being Removed
              </Text>
              <Text style={styles.settingDesc}>
                Alerts you if someone tries to turn off safety filters
              </Text>
            </View>
            {renderToggle(
              tamperAlerts,
              () => {
                if (!ensureParentAuthorized()) return;
                const nextVal = !tamperAlerts;
                setPendingSettingConfirm({
                  kind: 'toggle',
                  key: 'tamperAlerts',
                  nextVal,
                  title: nextVal ? 'Turn on tamper alerts?' : 'Turn off tamper alerts?',
                  message: nextVal
                    ? 'You will be notified immediately if anyone tries to disable safety filters.'
                    : 'Turning off tamper alerts stops immediate warnings if filters are removed.',
                  consequenceNote:
                    'This affects how your device monitors unauthorized changes.',
                  destructive: !nextVal,
                  toastLabel: nextVal
                    ? 'Tamper alerts turned on.'
                    : 'Tamper alerts turned off.',
                });
              },
              'Tamper Protection'
            )}
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>4-Digit Parent Backup PIN</Text>
              <Text style={styles.settingDesc}>
                Used when Face ID is unavailable
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setPinDigits(['', '', '', '']);
                setPinError(null);
                setPinHighlightMissing(false);
                setPasscodeModalOpen(true);
              }}
              activeOpacity={0.85}
              style={styles.changePinBtn}
            >
              <MaterialIcon name="pin" size={16} color={COLORS.onPrimary} />
              <Text style={styles.changePinBtnText}>Change PIN</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.subHighlightBox}>
            <View style={styles.subHighlightLeft}>
              <MaterialIcon
                name="phonelink_lock"
                size={21}
                color={COLORS.secondary}
              />
              <View>
                <Text style={styles.subHighlightTitle}>
                  Extra Sign-In Protection
                </Text>
                <Text style={styles.subHighlightDesc}>
                  Text code backup is turned on
                </Text>
              </View>
            </View>
            <Text style={styles.activeGreenLabel}>Active</Text>
          </View>
        </View>

        {/* Alerts & Daily Summary */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <MaterialIcon
              name="notifications_active"
              size={20}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.sectionTitle}>Alerts &amp; Daily Summary</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>Instant Alerts When Blocked</Text>
              <Text style={styles.settingDesc}>
                Notify me right away when a child tries to open a blocked site
              </Text>
            </View>
            {renderToggle(
              realtimeAlerts,
              () => {
                if (!ensureParentAuthorized()) return;
                const nextVal = !realtimeAlerts;
                setPendingSettingConfirm({
                  kind: 'toggle',
                  key: 'realtimeAlerts',
                  nextVal,
                  title: nextVal
                    ? 'Enable instant alerts?'
                    : 'Disable instant alerts?',
                  message: nextVal
                    ? 'You will receive real-time alerts whenever a child tries to visit a blocked site.'
                    : 'You will no longer get instant notifications for blocked attempts.',
                  consequenceNote: 'Activity is still recorded in the Activity Log.',
                  destructive: !nextVal,
                  toastLabel: nextVal
                    ? 'Instant alerts turned on.'
                    : 'Instant alerts turned off.',
                });
              },
              'Instant Alerts'
            )}
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>Daily Summary Report</Text>
              <Text style={styles.settingDesc}>
                Short daily recap of screen time &amp; requests
              </Text>
            </View>
            <View style={styles.timeToggleGroup}>
              <TouchableOpacity
                onPress={() => {
                  if (!ensureParentAuthorized()) return;
                  setPickerModal('digestTime');
                }}
                activeOpacity={0.8}
                style={styles.timeChipBtn}
              >
                <Text style={styles.timeChipText}>{digestTime}</Text>
              </TouchableOpacity>
              {renderToggle(
                dailyDigest,
                () => {
                  if (!ensureParentAuthorized()) return;
                  const nextVal = !dailyDigest;
                  setPendingSettingConfirm({
                    kind: 'toggle',
                    key: 'dailyDigest',
                    nextVal,
                    title: nextVal
                      ? 'Enable daily summary?'
                      : 'Turn off daily summary?',
                    message: nextVal
                      ? `Receive a short recap at ${digestTime} each day.`
                      : 'You will stop receiving the evening family summary.',
                    consequenceNote:
                      'You can still check your Activity Log anytime.',
                    toastLabel: nextVal
                      ? 'Daily summary report turned on.'
                      : 'Daily summary report turned off.',
                  });
                },
                'Daily Summary'
              )}
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>
                Text Alert if Device Goes Offline
              </Text>
              <Text style={styles.settingDesc}>
                Send a text message if a child&apos;s device disconnects from Wi-Fi
              </Text>
            </View>
            {renderToggle(
              smsFallback,
              () => {
                if (!ensureParentAuthorized()) return;
                const nextVal = !smsFallback;
                setPendingSettingConfirm({
                  kind: 'toggle',
                  key: 'smsFallback',
                  nextVal,
                  title: nextVal
                    ? 'Turn on offline text alerts?'
                    : 'Turn off offline text alerts?',
                  message: nextVal
                    ? 'AgeGuard will text you if a child’s device goes offline.'
                    : 'You will not receive SMS warnings if a child’s device disconnects.',
                  consequenceNote:
                    'Your mobile carrier text settings remain unchanged.',
                  toastLabel: nextVal
                    ? 'Offline text alerts turned on.'
                    : 'Offline text alerts turned off.',
                });
              },
              'Offline Text Alerts'
            )}
          </View>
        </View>

        {/* Safe Internet Filtering */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <MaterialIcon
              name="shield"
              size={20}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.sectionTitle}>Safe Internet Filtering</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Web Protection Mode</Text>
            <TouchableOpacity
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setPickerModal('protectionStrength');
              }}
              activeOpacity={0.8}
              style={styles.selectBox}
            >
              <Text style={styles.selectBoxText} numberOfLines={1}>
                {protectionStrength}
              </Text>
              <MaterialIcon
                name="expand_more"
                size={20}
                color={COLORS.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Family Web Safety Filter</Text>
            <View style={styles.lockedFilterBox}>
              <View style={styles.lockedFilterLeft}>
                <MaterialIcon
                  name="lock"
                  size={17}
                  color={COLORS.onTertiaryContainer}
                />
                <Text style={styles.lockedFilterText} numberOfLines={1}>
                  Family Safe Filter (Adult &amp; Scam Sites Blocked)
                </Text>
              </View>
              <Text style={styles.activeGreenLabel}>On</Text>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>How Often Devices Update</Text>
            <TouchableOpacity
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setPickerModal('syncRate');
              }}
              activeOpacity={0.8}
              style={styles.selectBox}
            >
              <Text style={styles.selectBoxText} numberOfLines={1}>
                {syncRate}
              </Text>
              <MaterialIcon
                name="expand_more"
                size={20}
                color={COLORS.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Privacy & Device Reset */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <MaterialIcon
              name="privacy_tip"
              size={20}
              color={COLORS.primaryContainer}
            />
            <Text style={styles.sectionTitle}>Privacy &amp; Device Reset</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>
                Download Family Safety Summary
              </Text>
              <Text style={styles.settingDesc}>
                Save a copy of your family&apos;s safety settings and blocked items
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleDownloadSummary}
              activeOpacity={0.8}
              style={styles.downloadBtn}
            >
              <MaterialIcon
                name="file_download"
                size={16}
                color={COLORS.onSurface}
              />
              <Text style={styles.downloadBtnText}>Download</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.dangerZoneBox}>
            <View style={styles.dangerInfoRow}>
              <MaterialIcon
                name="warning"
                size={21}
                color={COLORS.error}
                style={{ marginTop: 1 }}
              />
              <View style={styles.dangerTextWrap}>
                <Text style={styles.dangerTitle}>
                  Disconnect All Child Devices
                </Text>
                <Text style={styles.dangerDesc}>
                  Removes all connected phones and tablets from this parent account. This cannot be
                  undone automatically — each device would need to be paired again.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setWipeModalOpen(true);
              }}
              activeOpacity={0.85}
              style={styles.disconnectAllBtn}
            >
              <MaterialIcon
                name="phonelink_erase"
                size={16}
                color={COLORS.onError}
              />
              <Text style={styles.disconnectAllBtnText}>
                Disconnect All Devices
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Option Selector Modal (Digest Time / Web Protection Mode / Sync Rate) */}
      <Modal
        visible={Boolean(pickerModal)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPickerModal(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPickerModal(null)}
        >
          <Pressable
            style={styles.sheetCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {pickerModal === 'digestTime'
                  ? 'Select Daily Summary Time'
                  : pickerModal === 'protectionStrength'
                  ? 'Web Protection Mode'
                  : 'How Often Devices Update'}
              </Text>
              <TouchableOpacity
                onPress={() => setPickerModal(null)}
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            {(pickerModal === 'digestTime'
              ? DIGEST_TIME_OPTIONS
              : pickerModal === 'protectionStrength'
              ? PROTECTION_OPTIONS
              : SYNC_RATE_OPTIONS
            ).map((opt) => {
              const current =
                pickerModal === 'digestTime'
                  ? digestTime
                  : pickerModal === 'protectionStrength'
                  ? protectionStrength
                  : syncRate;
              const selected = current === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => {
                    const kind = pickerModal!;
                    setPickerModal(null);
                    if (opt === current) return;
                    if (kind === 'digestTime') {
                      setPendingSettingConfirm({
                        kind: 'select',
                        key: 'digestTime',
                        nextVal: opt,
                        prevVal: digestTime,
                        title: 'Change daily summary time?',
                        message: `Send your daily family safety summary at ${opt} instead of ${digestTime}?`,
                        consequenceNote:
                          'Your recap will arrive at this new time each evening.',
                        toastLabel: `Daily summary time set to ${opt}.`,
                      });
                    } else if (kind === 'protectionStrength') {
                      setPendingSettingConfirm({
                        kind: 'select',
                        key: 'protectionStrength',
                        nextVal: opt,
                        prevVal: protectionStrength,
                        title: 'Change web protection mode?',
                        message: `Switch family web filtering from "${protectionStrength}" to "${opt}"?`,
                        consequenceNote: opt.includes('Light')
                          ? 'Light filtering allows more websites and only blocks adult content.'
                          : 'This updates how strictly websites are filtered across your children’s devices.',
                        toastLabel: `Web protection set to ${opt}.`,
                      });
                    } else {
                      setPendingSettingConfirm({
                        kind: 'select',
                        key: 'syncRate',
                        nextVal: opt,
                        prevVal: syncRate,
                        title: 'Change device update speed?',
                        message: `Change sync rate to "${opt}"?`,
                        consequenceNote:
                          'This controls how quickly rule changes reach your children’s devices.',
                        toastLabel: `Device update speed set to ${opt}.`,
                      });
                    }
                  }}
                  activeOpacity={0.75}
                  style={[
                    styles.optionRow,
                    selected && styles.optionRowActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selected && styles.optionTextActive,
                    ]}
                  >
                    {opt}
                  </Text>
                  {selected && (
                    <MaterialIcon
                      name="check"
                      size={18}
                      color={COLORS.onTertiaryContainer}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit Parent Profile Modal */}
      <Modal
        visible={editProfileOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setEditProfileOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrapper}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setEditProfileOpen(false)}
          >
            <Pressable
              style={styles.modalCard}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Your Account Details</Text>
                <TouchableOpacity
                  onPress={() => setEditProfileOpen(false)}
                  style={styles.closeBtn}
                >
                  <MaterialIcon
                    name="close"
                    size={20}
                    color={COLORS.onSurfaceVariant}
                  />
                </TouchableOpacity>
              </View>

              {profileFormError && (
                <View style={styles.formErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.formErrorText}>{profileFormError}</Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Your Name <Text style={{ color: COLORS.red600 }}>*</Text>
                </Text>
                <TextInput
                  value={draftName}
                  onChangeText={(txt) => {
                    setDraftName(txt);
                    if (profileFormError) setProfileFormError(null);
                    if (profileMissingFields.name) {
                      setProfileMissingFields((p) => ({ ...p, name: false }));
                    }
                  }}
                  placeholder="Enter your name"
                  placeholderTextColor={COLORS.outline}
                  style={[
                    styles.textInput,
                    profileMissingFields.name && styles.textInputError,
                  ]}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Your Email Address <Text style={{ color: COLORS.red600 }}>*</Text>
                </Text>
                <TextInput
                  value={draftEmail}
                  onChangeText={(txt) => {
                    setDraftEmail(txt);
                    if (profileFormError) setProfileFormError(null);
                    if (profileMissingFields.email) {
                      setProfileMissingFields((p) => ({ ...p, email: false }));
                    }
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="name@example.com"
                  placeholderTextColor={COLORS.outline}
                  style={[
                    styles.textInput,
                    profileMissingFields.email && styles.textInputError,
                  ]}
                />
              </View>

              <View style={styles.modalFooterBtns}>
                <TouchableOpacity
                  onPress={() => setEditProfileOpen(false)}
                  activeOpacity={0.85}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSaveGuardianProfile}
                  activeOpacity={0.85}
                  style={styles.saveBtn}
                >
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Update 4-Digit PIN Modal */}
      <Modal
        visible={passcodeModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPasscodeModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrapper}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setPasscodeModalOpen(false)}
          >
            <Pressable
              style={styles.modalCard}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Change 4-Digit Parent PIN</Text>
                <TouchableOpacity
                  onPress={() => setPasscodeModalOpen(false)}
                  style={styles.closeBtn}
                >
                  <MaterialIcon
                    name="close"
                    size={20}
                    color={COLORS.onSurfaceVariant}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.pinSubtitle}>
                Enter 4 numbers you can easily remember (but your kids cannot guess).
              </Text>

              {pinError && (
                <View style={styles.formErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.formErrorText}>{pinError}</Text>
                </View>
              )}

              <View style={styles.pinBoxRow}>
                {pinDigits.map((digit, idx) => {
                  const isMissing = pinHighlightMissing && !digit;
                  return (
                    <TextInput
                      key={idx}
                      ref={(el) => {
                        pinRefs.current[idx] = el;
                      }}
                      value={digit}
                      onChangeText={(raw) => {
                        const val = raw.replace(/\D/g, '').slice(-1);
                        setPinDigits((prev) => {
                          const next = [...prev];
                          next[idx] = val;
                          return next;
                        });
                        if (pinError) setPinError(null);
                        if (val && idx < 3) {
                          pinRefs.current[idx + 1]?.focus();
                        }
                      }}
                      onKeyPress={({ nativeEvent }) => {
                        if (nativeEvent.key === 'Backspace' && !digit && idx > 0) {
                          pinRefs.current[idx - 1]?.focus();
                        }
                      }}
                      secureTextEntry
                      maxLength={1}
                      keyboardType="number-pad"
                      style={[
                        styles.pinInput,
                        isMissing && styles.pinInputError,
                      ]}
                    />
                  );
                })}
              </View>

              <View style={styles.modalFooterBtns}>
                <TouchableOpacity
                  onPress={() => setPasscodeModalOpen(false)}
                  activeOpacity={0.85}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSavePin}
                  activeOpacity={0.85}
                  style={styles.saveBtn}
                >
                  <Text style={styles.saveBtnText}>Save New PIN</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Account Info Change Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmAccountSave)}
        title="Save account changes?"
        message={
          confirmAccountSave
            ? `Are you sure you want to update your parent account to ${confirmAccountSave.name} (${confirmAccountSave.email})?`
            : ''
        }
        consequenceNote="Your updated name and email will be used across alerts and parent sign-in."
        confirmLabel="Save Changes"
        cancelLabel="Cancel"
        onConfirm={handleConfirmAccountSave}
        onCancel={() => setConfirmAccountSave(null)}
      />

      {/* Parent PIN Change Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmPinSave)}
        title="Change 4-digit parent PIN?"
        message="Are you sure you want to replace your current 4-digit parent backup PIN?"
        consequenceNote="You will need this new PIN to unlock parent controls when Face ID is unavailable."
        confirmLabel="Update PIN"
        cancelLabel="Cancel"
        onConfirm={handleConfirmPinSave}
        onCancel={() => setConfirmPinSave(null)}
      />

      {/* Parental Settings Toggle / Option Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(pendingSettingConfirm)}
        title={pendingSettingConfirm?.title || ''}
        message={pendingSettingConfirm?.message || ''}
        consequenceNote={pendingSettingConfirm?.consequenceNote}
        confirmLabel="Apply Change"
        cancelLabel="Cancel"
        destructive={pendingSettingConfirm?.destructive}
        onConfirm={handleConfirmSettingChange}
        onCancel={() => setPendingSettingConfirm(null)}
      />

      {/* Final Irreversible Confirmation for Disconnecting All Devices */}
      <ConfirmDialog
        isOpen={wipeModalOpen}
        title="Disconnect all child devices?"
        message="Are you sure you want to disconnect every child phone and tablet from this parent account?"
        consequenceNote="AgeGuard safety filters and screen time rules will stop protecting those devices until you pair them again."
        irreversibleWarning="This action cannot be undone. Once disconnected, devices must be manually re-paired from each child’s phone or tablet."
        confirmLabel="Disconnect All Devices"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmDisconnectAll}
        onCancel={() => setWipeModalOpen(false)}
      />

      <NavigationBar activeTab="settings" />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 16,
  },
  headerBlock: {
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    color: COLORS.onSurface,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: COLORS.emerald50,
    borderWidth: 1,
    borderColor: COLORS.emerald200,
  },
  verifiedBadgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.emerald800,
  },
  pageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  card: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    gap: 14,
    ...SHADOWS.xs,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarVerifiedDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.onTertiaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontFamily: FONTS.displayBold,
    fontSize: 16.5,
    color: COLORS.onSurface,
  },
  profileRole: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 1,
  },
  profileEmail: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 1,
  },
  profileFooterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceContainer,
  },
  verifiedInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  verifiedInlineText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.emerald800,
  },
  profileActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
  },
  editBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  lockAppBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  lockAppBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onSurface,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  settingTextWrap: {
    flex: 1,
  },
  settingTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.onSurface,
  },
  settingDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  toggleTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    ...SHADOWS.xs,
  },
  changePinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
  },
  changePinBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onPrimary,
  },
  subHighlightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 14,
    padding: 12,
  },
  subHighlightLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  subHighlightTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  subHighlightDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.onSurfaceVariant,
  },
  activeGreenLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.emerald800,
  },
  timeToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeChipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainer,
  },
  timeChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  selectBoxText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.onSurface,
    flex: 1,
  },
  lockedFilterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  lockedFilterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  lockedFilterText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.onSurface,
    flex: 1,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
  },
  downloadBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  dangerZoneBox: {
    backgroundColor: 'rgba(255, 218, 214, 0.35)',
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  dangerInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  dangerTextWrap: {
    flex: 1,
  },
  dangerTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.onErrorContainer,
  },
  dangerDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  disconnectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.error,
    paddingHorizontal: 16,
  },
  disconnectAllBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onError,
  },
  keyboardWrapper: {
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(14, 28, 47, 0.6)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheetCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 22,
    padding: 18,
    gap: 8,
    ...SHADOWS.xl,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceContainer,
  },
  sheetTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onSurface,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceContainerLow,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 46,
    borderRadius: 12,
    gap: 8,
  },
  optionRowActive: {
    backgroundColor: COLORS.surfaceContainerLow,
  },
  optionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.onSurface,
    flex: 1,
  },
  optionTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.primaryContainer,
  },
  modalCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 22,
    padding: 20,
    gap: 14,
    ...SHADOWS.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16.5,
    color: COLORS.onSurface,
  },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    backgroundColor: COLORS.red50,
    borderWidth: 1,
    borderColor: COLORS.red200,
  },
  formErrorText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
    flex: 1,
  },
  inputGroup: {
    gap: 5,
  },
  inputLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  textInput: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    paddingHorizontal: 12,
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    color: COLORS.onSurface,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  textInputError: {
    backgroundColor: COLORS.red50,
    borderColor: COLORS.red500,
  },
  modalFooterBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  saveBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onPrimary,
  },
  pinSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  pinBoxRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  pinInput: {
    width: 50,
    height: 56,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    textAlign: 'center',
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.onSurface,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  pinInputError: {
    backgroundColor: COLORS.red50,
    borderColor: COLORS.red500,
  },
});
