import React, { ComponentRef, useEffect, useRef, useState } from 'react';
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
import {
  clearSimulatedPhoneOtp,
  expireSimulatedPhoneOtpForTesting,
  maskPhoneNumber,
  requestPhoneOtp,
  validatePhoneNumber,
  verifyPhoneOtp,
} from '../services/phoneVerification';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme';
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

const HELP_ITEMS = [
  {
    q: 'How does AgeGuard protect my children?',
    a: 'AgeGuard checks websites, games, and video requests against each child’s age group and lets you approve or block items from one calm dashboard.',
  },
  {
    q: 'What happens in Expo Go vs. a full device build?',
    a: 'In Expo Go preview, you can test every parent control, approval flow, PIN lock, and local storage persistence. System-level VPN/MDM filtering requires a full native iOS/Android build.',
  },
  {
    q: 'Forgot your Parent Password or PIN?',
    a: 'You can change your password or 4-digit backup PIN anytime inside the Security and Authentication sections on this page.',
  },
];

export const GuardianSettingsScreen: React.FC = () => {
  const {
    guardianAccount,
    guardianPreferences,
    childProfiles,
    guardrails,
    timeLimits,
    overrideMinutes,
    savedContentRules,
    parentPairedDevices,
    childDevicePairing,
    updateGuardianPreferences,
    updateGuardianProfile,
    restoreGuardianAccount,
    pinHash,
    updateGuardianPin,
    restoreGuardianPinHash,
    resetGuardianPassword,
    resetOnboarding,
    disconnectAllDevices,
    ensureParentAuthorized,
    signOut,
    showToast,
  } = useApp();

  const pairedIds = new Set(Object.keys(parentPairedDevices));
  if (childDevicePairing?.childId) pairedIds.add(childDevicePairing.childId);
  const pairedDevicesCount = pairedIds.size;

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

  // 1. Edit Account Details state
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

  // 2. PIN modal state
  const [passcodeModalOpen, setPasscodeModalOpen] = useState(false);
  const [pinDigits, setPinDigits] = useState(['', '', '', '']);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinHighlightMissing, setPinHighlightMissing] = useState(false);
  const [confirmPinSave, setConfirmPinSave] = useState<string | null>(null);
  const pinRefs = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);

  // 3. Change Password modal state
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmPasswordSave, setConfirmPasswordSave] = useState<string | null>(null);

  // 4. Selectors & Help & Confirmation modals
  const [pickerModal, setPickerModal] = useState<
    null | 'digestTime' | 'protectionStrength' | 'syncRate'
  >(null);
  const [helpSheetOpen, setHelpSheetOpen] = useState(false);
  const [expandedHelp, setExpandedHelp] = useState<Record<string, boolean>>({});
  const [pendingSettingConfirm, setPendingSettingConfirm] =
    useState<PendingSettingConfirm | null>(null);
  const [wipeModalOpen, setWipeModalOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  const toggleHelpTip = (key: string) => {
    setExpandedHelp((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // 5. Phone OTP verification modal state (100% local simulation)
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [draftPhone, setDraftPhone] = useState(guardianAccount.phoneNumber || '');
  const [phoneOtpCode, setPhoneOtpCode] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneDemoCode, setPhoneDemoCode] = useState<string | null>(null);
  const [phoneOtpExpiresAt, setPhoneOtpExpiresAt] = useState<number | null>(null);
  const [phoneOtpSecondsLeft, setPhoneOtpSecondsLeft] = useState(0);
  const [phoneCooldown, setPhoneCooldown] = useState(0);
  const [phoneModalError, setPhoneModalError] = useState<string | null>(null);
  const [phoneModalNotice, setPhoneModalNotice] = useState<string | null>(null);

  useEffect(() => {
    if (phoneCooldown <= 0) return;
    const id = setInterval(() => {
      setPhoneCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [phoneCooldown]);

  useEffect(() => {
    if (!phoneOtpExpiresAt || !phoneModalOpen) {
      setPhoneOtpSecondsLeft(0);
      return;
    }
    const updateRemaining = () => {
      setPhoneOtpSecondsLeft(Math.max(0, Math.ceil((phoneOtpExpiresAt - Date.now()) / 1000)));
    };
    updateRemaining();
    const id = setInterval(updateRemaining, 1000);
    return () => clearInterval(id);
  }, [phoneOtpExpiresAt, phoneModalOpen]);

  const handleOpenPhoneVerifyModal = () => {
    if (!ensureParentAuthorized()) return;
    setDraftPhone(guardianAccount.phoneNumber || '');
    setPhoneOtpCode('');
    setPhoneOtpSent(false);
    setPhoneDemoCode(null);
    setPhoneOtpExpiresAt(null);
    setPhoneOtpSecondsLeft(0);
    setPhoneCooldown(0);
    setPhoneModalError(null);
    setPhoneModalNotice(null);
    setPhoneModalOpen(true);
  };

  const handleSendSettingsOtp = async () => {
    setPhoneModalError(null);
    setPhoneModalNotice(null);
    const check = validatePhoneNumber(draftPhone);
    if (!check.valid) {
      setPhoneModalError(check.error || 'Please enter a valid mobile phone number.');
      return;
    }
    const res = await requestPhoneOtp(draftPhone);
    if (!res.ok) {
      if (typeof res.cooldownSeconds === 'number' && res.cooldownSeconds > 0) {
        setPhoneCooldown(res.cooldownSeconds);
      }
      setPhoneModalError(res.error || 'Could not generate simulated OTP.');
      return;
    }
    setPhoneOtpSent(true);
    setPhoneOtpCode('');
    setPhoneCooldown(res.cooldownSeconds || 60);
    setPhoneDemoCode(res.demoCode || null);
    setPhoneOtpExpiresAt(res.expiresAt || null);
    setPhoneModalNotice(
      `Simulated 6-digit code generated for ${maskPhoneNumber(check.normalized)} (no real SMS sent).`
    );
  };

  const handleVerifySettingsOtp = async () => {
    setPhoneModalError(null);
    setPhoneModalNotice(null);
    const check = validatePhoneNumber(draftPhone);
    const res = await verifyPhoneOtp(draftPhone, phoneOtpCode);
    if (!res.ok || !res.verified) {
      setPhoneModalError(res.error || 'Could not verify code.');
      return;
    }
    updateGuardianProfile({
      phoneNumber: check.valid ? check.normalized : draftPhone.trim(),
      phoneVerified: true,
    });
    setPhoneModalOpen(false);
    showToast('Phone verified locally via simulated OTP.', 'verified', 'success');
  };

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

    const prevPinHash = pinHash;
    updateGuardianPin(nextPin);
    setPasscodeModalOpen(false);
    showToast('4-digit parent PIN updated.', 'pin', 'success', {
      label: 'UNDO',
      onUndo: () => {
        restoreGuardianPinHash(prevPinHash);
        showToast('Previous parent PIN restored.', 'undo', 'success');
      },
    });
  };

  const handleSavePassword = () => {
    if (!ensureParentAuthorized()) return;

    if (!newPassword.trim() || !confirmNewPassword.trim()) {
      setPasswordError('Please enter and confirm your new password.');
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordError('Please choose a password with at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Those passwords do not match. Please try again.');
      return;
    }

    setPasswordError(null);
    setConfirmPasswordSave(newPassword);
  };

  const handleConfirmPasswordSave = () => {
    if (!confirmPasswordSave) return;
    const nextPassword = confirmPasswordSave;
    setConfirmPasswordSave(null);

    if (!ensureParentAuthorized()) return;

    resetGuardianPassword(nextPassword);
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordModalOpen(false);
    showToast('Your parent password has been updated.', 'lock_reset', 'success');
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

  const handleConfirmSignOut = () => {
    setSignOutConfirmOpen(false);
    showToast(
      'Signed out — enter your password or Face ID to come back',
      'logout'
    );
    signOut();
  };

  const handleDownloadSummary = async () => {
    try {
      const summary = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          mode: 'local-device-storage',
          guardian: {
            name: guardianAccount.name,
            email: guardianAccount.email,
            phoneNumber: guardianAccount.phoneNumber || null,
            phoneVerified: guardianAccount.phoneVerified,
          },
          preferences: {
            biometricLaunch,
            tamperAlerts,
            realtimeAlerts,
            dailyDigest,
            digestTime,
            smsFallback,
            protectionStrength,
            syncRate,
          },
          pairedDevicesCount,
          children: Object.values(childProfiles).map((child) => ({
            id: child.id,
            name: child.name,
            age: child.age,
            tier: child.tier,
            device: child.device,
            pairedDeviceCode: parentPairedDevices[child.id]?.shortCode || null,
            guardrails: guardrails[child.id] || null,
            timeLimitsMinutes: timeLimits[child.id] || null,
            extraMinutesToday: overrideMinutes[child.id] || 0,
          })),
          savedContentRules: savedContentRules.map((rule) => ({
            childName: rule.childName,
            name: rule.name,
            rule: rule.rule,
          })),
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
          backgroundColor: checked ? COLORS.sageSolid : COLORS.outlineVariant,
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
        <View style={styles.titleRow}>
          <Text style={styles.pageTitle}>Parent Settings</Text>
          <View style={styles.verifiedBadge}>
            <MaterialIcon
              name="verified_user"
              size={14}
              color={COLORS.success}
            />
            <Text style={styles.verifiedBadgeText}>Account Verified</Text>
          </View>
        </View>

        {/* 1. Account Information */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderBetween}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionIconBadge}>
                <MaterialIcon name="person" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Account</Text>
            </View>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>MAIN PARENT</Text>
            </View>
          </View>

          <View style={styles.profileTopRow}>
            <View style={styles.avatarWrap}>
              <Image source={ASSETS.sarahAvatar} style={styles.avatarImg} />
              <View style={styles.avatarVerifiedDot}>
                <MaterialIcon name="verified" size={12} color={COLORS.onPrimary} />
              </View>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {guardianAccount.name}
              </Text>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {guardianAccount.email}
              </Text>
              <Text style={styles.profilePhone} numberOfLines={1}>
                {guardianAccount.phoneNumber || 'No phone added'}
              </Text>
            </View>
          </View>

          <View style={styles.profileFooterRow}>
            <View
              style={[
                styles.phoneStatusPill,
                !guardianAccount.phoneVerified && styles.phoneStatusPillWarn,
              ]}
            >
              <MaterialIcon
                name={guardianAccount.phoneVerified ? 'verified' : 'sms_failed'}
                size={15}
                color={guardianAccount.phoneVerified ? COLORS.success : COLORS.warning}
              />
              <Text
                style={[
                  styles.phoneStatusText,
                  !guardianAccount.phoneVerified && { color: COLORS.warning },
                ]}
              >
                {guardianAccount.phoneVerified ? 'Phone Verified' : 'Phone Unverified'}
              </Text>
            </View>
            <View style={styles.profileActionGroup}>
              <TouchableOpacity
                onPress={handleOpenPhoneVerifyModal}
                activeOpacity={0.8}
                style={styles.verifyPhoneBtn}
              >
                <MaterialIcon name="phonelink_setup" size={15} color={COLORS.primary} />
                <Text style={styles.verifyPhoneBtnText}>
                  {guardianAccount.phoneVerified ? 'Update Phone' : 'Verify Phone'}
                </Text>
              </TouchableOpacity>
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
            </View>
          </View>
        </View>

        {/* 2. Security */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderBetween}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionIconBadge}>
                <MaterialIcon name="shield_lock" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Security</Text>
            </View>
            <View
              style={[
                styles.statusChip,
                !tamperAlerts && styles.statusChipWarn,
              ]}
            >
              <Text
                style={[
                  styles.statusChipText,
                  !tamperAlerts && styles.statusChipTextWarn,
                ]}
              >
                {tamperAlerts ? 'Protected' : 'Alerts Off'}
              </Text>
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <View style={styles.settingRow}>
              <View style={styles.rowLeft}>
                <MaterialIcon name="security" size={18} color={COLORS.primary} />
                <View style={styles.settingTextWrap}>
                  <View style={styles.labelInfoRow}>
                    <Text style={styles.settingTitle}>Tamper Protection</Text>
                    <TouchableOpacity
                      onPress={() => toggleHelpTip('tamperAlerts')}
                      accessibilityLabel="More info about Tamper Protection"
                      style={styles.infoIconBtn}
                    >
                      <MaterialIcon name="info" size={15} color={COLORS.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.settingDesc}>
                    {tamperAlerts ? 'Alert if filters change' : 'Alerts paused'}
                  </Text>
                </View>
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
            {expandedHelp.tamperAlerts && (
              <View style={styles.helpTipBox}>
                <Text style={styles.helpTipText}>
                  Notifies you right away if someone tries to turn off safety filters or remove AgeGuard.
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.settingRow, styles.rowDivider]}>
            <View style={styles.rowLeft}>
              <MaterialIcon name="pin" size={18} color={COLORS.primary} />
              <View style={styles.settingTextWrap}>
                <Text style={styles.settingTitle}>4-Digit Backup PIN</Text>
                <Text style={styles.settingDesc}>Unlock fallback</Text>
              </View>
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

          <View style={[styles.settingRow, styles.rowDivider]}>
            <View style={styles.rowLeft}>
              <MaterialIcon name="file_download" size={18} color={COLORS.primary} />
              <View style={styles.settingTextWrap}>
                <Text style={styles.settingTitle}>Family Safety Backup</Text>
                <Text style={styles.settingDesc}>Export JSON summary</Text>
              </View>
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
            <View style={styles.dangerHeaderRow}>
              <View style={styles.dangerInfoRow}>
                <MaterialIcon
                  name="warning"
                  size={20}
                  color={COLORS.error}
                  style={{ marginTop: 1 }}
                />
                <View style={styles.dangerTextWrap}>
                  <Text style={styles.dangerTitle}>
                    Disconnect Child Devices
                  </Text>
                  <Text style={[styles.dangerDesc, { color: COLORS.errorDeep, fontFamily: FONTS.sansSemiBold }]}>
                    {pairedDevicesCount === 0
                      ? '0 devices paired'
                      : `${pairedDevicesCount} ${
                          pairedDevicesCount === 1 ? 'device' : 'devices'
                        } paired`}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => toggleHelpTip('disconnectDevices')}
                accessibilityLabel="More info about Disconnecting Devices"
                style={styles.infoIconBtn}
              >
                <MaterialIcon name="info" size={17} color={COLORS.errorDeep} />
              </TouchableOpacity>
            </View>
            {expandedHelp.disconnectDevices && (
              <Text style={styles.dangerTipText}>
                Removes all connected phones and tablets from this parent account. Each device would need to be paired again.
              </Text>
            )}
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

        {/* 3. Authentication */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderBetween}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionIconBadge}>
                <MaterialIcon name="fingerprint" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Authentication</Text>
            </View>
            <View style={styles.verifiedInline}>
              <MaterialIcon name="phonelink_lock" size={15} color={COLORS.success} />
              <Text style={styles.activeGreenLabel}>Encrypted</Text>
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <View style={styles.settingRow}>
              <View style={styles.rowLeft}>
                <MaterialIcon name="lock_person" size={18} color={COLORS.primary} />
                <View style={styles.settingTextWrap}>
                  <View style={styles.labelInfoRow}>
                    <Text style={styles.settingTitle}>Face ID Lock</Text>
                    <TouchableOpacity
                      onPress={() => toggleHelpTip('biometricLaunch')}
                      accessibilityLabel="More info about Face ID Lock"
                      style={styles.infoIconBtn}
                    >
                      <MaterialIcon name="info" size={15} color={COLORS.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.settingDesc}>
                    {biometricLaunch ? 'Required on open' : 'Turned off'}
                  </Text>
                </View>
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
            {expandedHelp.biometricLaunch && (
              <View style={styles.helpTipBox}>
                <Text style={styles.helpTipText}>
                  Asks for Face ID before opening parent settings so children cannot change rules on your phone.
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.settingRow, styles.rowDivider]}>
            <View style={styles.rowLeft}>
              <MaterialIcon name="password" size={18} color={COLORS.primary} />
              <View style={styles.settingTextWrap}>
                <Text style={styles.settingTitle}>Parent Password</Text>
                <Text style={styles.settingDesc}>Stored securely on device</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setNewPassword('');
                setConfirmNewPassword('');
                setPasswordError(null);
                setPasswordModalOpen(true);
              }}
              activeOpacity={0.85}
              style={styles.downloadBtn}
            >
              <MaterialIcon name="lock_reset" size={16} color={COLORS.onSurface} />
              <Text style={styles.downloadBtnText}>Change</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.subHighlightBoxGreen}>
            <View style={styles.subHighlightLeft}>
              <MaterialIcon
                name="verified_user"
                size={19}
                color={COLORS.sageDeep}
              />
              <Text style={styles.subHighlightTitle}>
                Encrypted Sign-In Protection
              </Text>
            </View>
            <Text style={styles.activeGreenLabel}>Active</Text>
          </View>
        </View>

        {/* 4. Notification Preferences */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionIconBadge, { backgroundColor: COLORS.lavenderSoft }]}>
              <MaterialIcon
                name="notifications_active"
                size={18}
                color={COLORS.lavenderDeep}
              />
            </View>
            <Text style={styles.sectionTitle}>Notifications</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <MaterialIcon
                name="notification_important"
                size={18}
                color={COLORS.textSecondary}
              />
              <View style={styles.settingTextWrap}>
                <Text style={styles.settingTitle}>Blocked Site Alerts</Text>
                <Text style={styles.settingDesc}>
                  {realtimeAlerts ? 'Instant push alert' : 'Off'}
                </Text>
              </View>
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

          <View style={[styles.settingRow, styles.rowDivider]}>
            <View style={styles.rowLeft}>
              <MaterialIcon name="schedule" size={18} color={COLORS.textSecondary} />
              <View style={styles.settingTextWrap}>
                <Text style={styles.settingTitle}>Daily Summary</Text>
                <Text style={styles.settingDesc}>
                  {dailyDigest ? `Daily at ${digestTime}` : 'Off'}
                </Text>
              </View>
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

          <View style={[{ gap: 6 }, styles.rowDivider]}>
            <View style={styles.settingRow}>
              <View style={styles.rowLeft}>
                <MaterialIcon name="wifi_off" size={18} color={COLORS.textSecondary} />
                <View style={styles.settingTextWrap}>
                  <View style={styles.labelInfoRow}>
                    <Text style={styles.settingTitle}>Offline Text Alerts</Text>
                    <TouchableOpacity
                      onPress={() => toggleHelpTip('smsFallback')}
                      accessibilityLabel="More info about Offline Text Alerts"
                      style={styles.infoIconBtn}
                    >
                      <MaterialIcon name="info" size={15} color={COLORS.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.settingDesc}>
                    {smsFallback ? 'SMS on Wi-Fi disconnect' : 'Off'}
                  </Text>
                </View>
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
            {expandedHelp.smsFallback && (
              <View style={styles.helpTipBox}>
                <Text style={styles.helpTipText}>
                  Sends a text message if a child&apos;s device disconnects from Wi-Fi.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* 5. Application Preferences */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionIconBadge, { backgroundColor: COLORS.surfaceSubtle }]}>
              <MaterialIcon name="tune" size={18} color={COLORS.textPrimary} />
            </View>
            <Text style={styles.sectionTitle}>Preferences</Text>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelInfoBetween}>
              <Text style={styles.fieldLabel}>Web Protection Mode</Text>
              <TouchableOpacity
                onPress={() => toggleHelpTip('protectionStrength')}
                accessibilityLabel="More info about Web Protection Mode"
                style={styles.infoIconBtn}
              >
                <MaterialIcon name="info" size={15} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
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
            {expandedHelp.protectionStrength && (
              <View style={styles.helpTipBox}>
                <Text style={styles.helpTipText}>
                  Controls how strictly websites are filtered across your children&apos;s devices.
                </Text>
              </View>
            )}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Adult &amp; Scam Filter</Text>
            <View style={styles.lockedFilterBoxGreen}>
              <View style={styles.lockedFilterLeft}>
                <MaterialIcon
                  name="lock"
                  size={17}
                  color={COLORS.sageDeep}
                />
                <Text style={styles.lockedFilterText} numberOfLines={1}>
                  Always Active
                </Text>
              </View>
              <Text style={styles.activeGreenLabel}>Locked On</Text>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelInfoBetween}>
              <Text style={styles.fieldLabel}>Device Sync Speed</Text>
              <TouchableOpacity
                onPress={() => toggleHelpTip('syncRate')}
                accessibilityLabel="More info about Device Sync Speed"
                style={styles.infoIconBtn}
              >
                <MaterialIcon name="info" size={15} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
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
            {expandedHelp.syncRate && (
              <View style={styles.helpTipBox}>
                <Text style={styles.helpTipText}>
                  Controls how fast rule changes reach your children&apos;s devices.
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.settingRow, styles.rowDivider]}>
            <View style={styles.rowLeft}>
              <MaterialIcon name="slideshow" size={18} color={COLORS.textSecondary} />
              <View style={styles.settingTextWrap}>
                <Text style={styles.settingTitle}>Welcome Tour</Text>
                <Text style={styles.settingDesc}>3-step guide</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                showToast('Opening AgeGuard welcome tour...', 'auto_awesome');
                resetOnboarding();
              }}
              activeOpacity={0.8}
              style={styles.downloadBtn}
            >
              <MaterialIcon name="slideshow" size={16} color={COLORS.textSecondary} />
              <Text style={styles.downloadBtnText}>Replay Tour</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 6. Help and Support */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionIconBadge, { backgroundColor: COLORS.surfaceSubtle }]}>
              <MaterialIcon name="help_outline" size={18} color={COLORS.textPrimary} />
            </View>
            <Text style={styles.sectionTitle}>Help &amp; Support</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>Parent Guide</Text>
              <Text style={styles.settingDesc}>FAQs &amp; protection info</Text>
            </View>
            <TouchableOpacity
              onPress={() => setHelpSheetOpen(true)}
              activeOpacity={0.8}
              style={styles.downloadBtn}
            >
              <MaterialIcon name="menu_book" size={16} color={COLORS.textPrimary} />
              <Text style={styles.downloadBtnText}>View Guide</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 7. Sign Out */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionIconBadge, { backgroundColor: COLORS.errorBg }]}>
              <MaterialIcon name="logout" size={18} color={COLORS.error} />
            </View>
            <View>
              <Text style={styles.sectionTitle}>Sign Out</Text>
              <Text style={styles.settingDesc}>Lock parent session</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setSignOutConfirmOpen(true)}
            activeOpacity={0.85}
            style={styles.signOutBtn}
          >
            <MaterialIcon name="logout" size={18} color={COLORS.error} />
            <Text style={styles.signOutBtnText}>Sign Out of Parent Account</Text>
          </TouchableOpacity>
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
                      color={COLORS.primary}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Help & Support Guide Modal */}
      <Modal
        visible={helpSheetOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setHelpSheetOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setHelpSheetOpen(false)}
        >
          <Pressable
            style={styles.sheetCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Help &amp; Protection Guide</Text>
              <TouchableOpacity
                onPress={() => setHelpSheetOpen(false)}
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 12, paddingVertical: 4 }}>
              {HELP_ITEMS.map((item) => (
                <View key={item.q} style={styles.helpItemCard}>
                  <Text style={styles.helpQuestion}>{item.q}</Text>
                  <Text style={styles.helpAnswer}>{item.a}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setHelpSheetOpen(false)}
              activeOpacity={0.85}
              style={styles.saveBtn}
            >
              <Text style={styles.saveBtnText}>Got It</Text>
            </TouchableOpacity>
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
                  Your Name <Text style={{ color: COLORS.error }}>*</Text>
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
                  Your Email Address <Text style={{ color: COLORS.error }}>*</Text>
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

      {/* Change Password Modal */}
      <Modal
        visible={passwordModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPasswordModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrapper}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setPasswordModalOpen(false)}
          >
            <Pressable
              style={styles.modalCard}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Change Parent Password</Text>
                <TouchableOpacity
                  onPress={() => setPasswordModalOpen(false)}
                  style={styles.closeBtn}
                >
                  <MaterialIcon
                    name="close"
                    size={20}
                    color={COLORS.onSurfaceVariant}
                  />
                </TouchableOpacity>
              </View>

              {passwordError && (
                <View style={styles.formErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.formErrorText}>{passwordError}</Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>New Password (6+ characters)</Text>
                <TextInput
                  value={newPassword}
                  onChangeText={(txt) => {
                    setNewPassword(txt);
                    if (passwordError) setPasswordError(null);
                  }}
                  secureTextEntry
                  placeholder="Enter new password"
                  placeholderTextColor={COLORS.outline}
                  style={styles.textInput}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm New Password</Text>
                <TextInput
                  value={confirmNewPassword}
                  onChangeText={(txt) => {
                    setConfirmNewPassword(txt);
                    if (passwordError) setPasswordError(null);
                  }}
                  secureTextEntry
                  placeholder="Re-enter new password"
                  placeholderTextColor={COLORS.outline}
                  style={styles.textInput}
                />
              </View>

              <View style={styles.modalFooterBtns}>
                <TouchableOpacity
                  onPress={() => setPasswordModalOpen(false)}
                  activeOpacity={0.85}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSavePassword}
                  activeOpacity={0.85}
                  style={styles.saveBtn}
                >
                  <Text style={styles.saveBtnText}>Update Password</Text>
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

      {/* Verify Phone Number (Simulated Local OTP) Modal */}
      <Modal
        visible={phoneModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPhoneModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrapper}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setPhoneModalOpen(false)}
          >
            <Pressable
              style={styles.modalCard}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Verify Phone (Simulated OTP)</Text>
                <TouchableOpacity
                  onPress={() => setPhoneModalOpen(false)}
                  style={styles.closeBtn}
                >
                  <MaterialIcon name="close" size={20} color={COLORS.onSurfaceVariant} />
                </TouchableOpacity>
              </View>

              <Text style={styles.pinSubtitle}>
                Generates a temporary 6-digit verification code locally on this device. No real SMS message is sent.
              </Text>

              {phoneModalError && (
                <View style={styles.formErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.formErrorText}>{phoneModalError}</Text>
                </View>
              )}

              {phoneModalNotice && !phoneModalError && (
                <View style={styles.simModalNoticeBox}>
                  <MaterialIcon name="mark_email_read" size={16} color={COLORS.sageDeep} />
                  <Text style={styles.simModalNoticeText}>{phoneModalNotice}</Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Mobile Phone Number</Text>
                <View style={styles.phoneModalRow}>
                  <TextInput
                    value={draftPhone}
                    onChangeText={(txt) => {
                      if (draftPhone) clearSimulatedPhoneOtp(draftPhone);
                      setDraftPhone(txt);
                      setPhoneOtpSent(false);
                      setPhoneDemoCode(null);
                      setPhoneOtpExpiresAt(null);
                      setPhoneOtpCode('');
                      setPhoneCooldown(0);
                      setPhoneModalError(null);
                      setPhoneModalNotice(null);
                    }}
                    keyboardType="phone-pad"
                    placeholder="+1 555 234 5678"
                    placeholderTextColor={COLORS.outline}
                    style={[styles.textInput, { flex: 1 }]}
                  />
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={phoneCooldown > 0}
                    onPress={handleSendSettingsOtp}
                    style={[
                      styles.verifyPhoneBtn,
                      { minHeight: 44, paddingHorizontal: 14 },
                      phoneCooldown > 0 && { opacity: 0.55 },
                    ]}
                  >
                    <Text style={styles.verifyPhoneBtnText}>
                      {phoneCooldown > 0
                        ? `${phoneCooldown}s`
                        : phoneOtpSent
                        ? 'Resend'
                        : 'Send Code'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {phoneOtpSent && phoneDemoCode && (
                <View style={styles.simModalCodeBox}>
                  <View style={styles.simModalCodeTop}>
                    <Text style={styles.simModalCodeTitle}>Simulated OTP Code</Text>
                    <Text style={styles.simModalCodeTimer}>
                      {phoneOtpSecondsLeft > 0
                        ? `Valid ${Math.floor(phoneOtpSecondsLeft / 60)}:${(
                            phoneOtpSecondsLeft % 60
                          )
                            .toString()
                            .padStart(2, '0')}`
                        : 'Expired'}
                    </Text>
                  </View>
                  <View style={styles.simModalCodeBottom}>
                    <Text style={styles.simModalCodeDigits}>
                      {phoneDemoCode.slice(0, 3)} {phoneDemoCode.slice(3)}
                    </Text>
                    <View style={styles.profileActionGroup}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => {
                          setPhoneOtpCode(phoneDemoCode);
                          setPhoneModalError(null);
                        }}
                        style={styles.simModalUseBtn}
                      >
                        <Text style={styles.simModalUseBtnText}>Use Code</Text>
                      </TouchableOpacity>
                      {phoneOtpSecondsLeft > 0 && (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => {
                            const res = expireSimulatedPhoneOtpForTesting(draftPhone);
                            if (res.ok) {
                              setPhoneOtpExpiresAt(res.expiresAt || Date.now() - 1000);
                              setPhoneOtpSecondsLeft(0);
                              setPhoneModalError(
                                'Simulated code expired for testing. Tap Verify to test expired-code handling.'
                              );
                            }
                          }}
                          style={styles.editBtn}
                        >
                          <Text style={styles.editBtnText}>Test Expiry</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              )}

              {phoneOtpSent && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Enter 6-Digit Code</Text>
                  <TextInput
                    value={phoneOtpCode}
                    onChangeText={(txt) => {
                      setPhoneOtpCode(txt.replace(/\D/g, '').slice(0, 6));
                      if (phoneModalError) setPhoneModalError(null);
                    }}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="123456"
                    placeholderTextColor={COLORS.outline}
                    style={[styles.textInput, { letterSpacing: 2, fontFamily: FONTS.sansBold }]}
                  />
                </View>
              )}

              <View style={styles.modalFooterBtns}>
                <TouchableOpacity
                  onPress={() => setPhoneModalOpen(false)}
                  activeOpacity={0.85}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                {phoneOtpSent && (
                  <TouchableOpacity
                    onPress={handleVerifySettingsOtp}
                    activeOpacity={0.85}
                    style={styles.saveBtn}
                  >
                    <Text style={styles.saveBtnText}>Verify & Save</Text>
                  </TouchableOpacity>
                )}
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

      {/* Parent Password Change Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmPasswordSave)}
        title="Update parent password?"
        message="Are you sure you want to change your parent account sign-in password?"
        consequenceNote="Use this new password the next time you sign in on this device."
        confirmLabel="Update Password"
        cancelLabel="Cancel"
        onConfirm={handleConfirmPasswordSave}
        onCancel={() => setConfirmPasswordSave(null)}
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

      {/* Sign Out Confirmation Dialog */}
      <ConfirmDialog
        isOpen={signOutConfirmOpen}
        title="Sign out of AgeGuard?"
        message="Are you sure you want to sign out of your parent account on this device?"
        consequenceNote="Child safety rules stay active, and you can sign right back in with your password or Face ID."
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmSignOut}
        onCancel={() => setSignOutConfirmOpen(false)}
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
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,
    gap: 20,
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
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  verifiedBadgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.success,
  },
  pageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.sageSolid,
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
    color: COLORS.lavenderDeep,
    marginTop: 1,
  },
  profileEmail: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 1,
  },
  profilePhone: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  profileFooterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  profileActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  verifiedInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  verifiedInlineText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.success,
  },
  verifyPhoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryFixed,
  },
  verifyPhoneBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: COLORS.lavenderSoft,
  },
  rolePillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: COLORS.lavenderDeep,
    letterSpacing: 0.4,
  },
  phoneStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.successBg,
  },
  phoneStatusPillWarn: {
    backgroundColor: COLORS.terracottaSoft,
    borderWidth: 1,
    borderColor: COLORS.terracottaBorder,
  },
  phoneStatusText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.success,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.successBg,
  },
  statusChipWarn: {
    backgroundColor: COLORS.terracottaSoft,
    borderWidth: 1,
    borderColor: COLORS.terracottaBorder,
  },
  statusChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.success,
  },
  statusChipTextWarn: {
    color: COLORS.terracottaDeep,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rowDivider: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  labelInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  labelInfoBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoIconBtn: {
    padding: 4,
    borderRadius: 12,
  },
  helpTipBox: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  helpTipText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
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
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subHighlightBoxGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.successBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  subHighlightLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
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
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.success,
  },
  timeToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeChipBtn: {
    paddingHorizontal: 10,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  lockedFilterBoxGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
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
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.onSurface,
    flex: 1,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  downloadBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  dangerZoneBox: {
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  dangerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  dangerInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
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
  dangerTipText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.errorDeep,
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
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    paddingHorizontal: 16,
  },
  signOutBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.error,
  },
  helpItemCard: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  helpQuestion: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  helpAnswer: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
  },
  keyboardWrapper: {
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(56, 42, 69, 0.56)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheetCard: {
    backgroundColor: COLORS.surface,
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
    borderBottomColor: COLORS.border,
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
    backgroundColor: COLORS.surfaceSubtle,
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
    backgroundColor: COLORS.primarySoft,
  },
  optionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.onSurface,
    flex: 1,
  },
  optionTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.primary,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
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
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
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
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: 12,
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    color: COLORS.onSurface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  textInputError: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.error,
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
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.surfaceSubtle,
    textAlign: 'center',
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.onSurface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  pinInputError: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.error,
  },
  phoneModalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  simModalNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.sageSoft,
    borderWidth: 1,
    borderColor: COLORS.sageBorder,
  },
  simModalNoticeText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.sageDeep,
  },
  simModalCodeBox: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryFixed,
    borderRadius: RADII.md,
    padding: 12,
    gap: 6,
  },
  simModalCodeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simModalCodeTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  simModalCodeTimer: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.sageDeep,
  },
  simModalCodeBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  simModalCodeDigits: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    letterSpacing: 2,
    color: COLORS.primary,
  },
  simModalUseBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
  },
  simModalUseBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.onPrimary,
  },
});
