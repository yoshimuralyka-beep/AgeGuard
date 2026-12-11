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
import * as LocalAuthentication from 'expo-local-authentication';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS, getChildAvatarSource } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DemoPairingSimulator } from '../components/DemoPairingSimulator';
import { FormInput } from '../components/FormInput';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { ParentVerificationModal } from '../components/ParentVerificationModal';
import { SoftSwitch } from '../components/SoftSwitch';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import {
  clearSimulatedPhoneOtp,
  expireSimulatedPhoneOtpForTesting,
  maskPhoneNumber,
  requestPhoneOtp,
  validatePhoneNumber,
  verifyPhoneOtp,
} from '../services/phoneVerification';
import {
  BUTTON_STYLES,
  CARD_STYLES,
  COLORS,
  FONTS,
  MODAL_STYLES,
  RADII,
  SPACING,
  TYPOGRAPHY,
} from '../theme';
import { GuardianPreferences } from '../types';
import { exportTextFile } from '../utils/exportFile';
import { pickChildProfilePhoto } from '../utils/profilePhoto';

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
    a: 'You can change your password or 4-digit backup PIN anytime inside the Security & Sign-In section on this page.',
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
    activePairingTokens,
    generatePairingTokenForChild,
    completeDemoPairingForChild,
    unpairChildDevice,
    restorePairedDevice,
    updateGuardianPreferences,
    updateGuardianProfile,
    restoreGuardianAccount,
    pinHash,
    updateGuardianPin,
    restoreGuardianPinHash,
    hasCustomPin,
    verifyPin,
    resetGuardianPassword,
    resetOnboarding,
    resetFirstLaunchTourForDev,
    disconnectAllDevices,
    ensureParentAuthorized,
    signOut,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const childList = Object.values(childProfiles);
  const pairedIds = new Set(Object.keys(parentPairedDevices));
  if (childDevicePairing?.childId) pairedIds.add(childDevicePairing.childId);
  const pairedDevicesCount = pairedIds.size;

  const [demoChildId, setDemoChildId] = useState<string | null>(null);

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
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [pinDigits, setPinDigits] = useState(['', '', '', '']);
  const [confirmPinDigits, setConfirmPinDigits] = useState(['', '', '', '']);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinHighlightMissing, setPinHighlightMissing] = useState(false);
  const [confirmPinSave, setConfirmPinSave] = useState<string | null>(null);
  const pinRefs = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);
  const confirmPinRefs = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);
  const [pendingSecurityVerify, setPendingSecurityVerify] = useState<{
    actionLabel: string;
    onApply: () => void;
  } | null>(null);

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

  // 6. Parent profile photo preview modal state
  const [photoPreviewOpen, setPhotoPreviewOpen] = useState(false);
  const [draftPhotoUri, setDraftPhotoUri] = useState<string | undefined>(undefined);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const handleOpenEditPhoto = async () => {
    if (!ensureParentAuthorized() || photoBusy) return;
    setPhotoError(null);
    setPhotoBusy(true);
    const res = await pickChildProfilePhoto('gallery');
    setPhotoBusy(false);

    if (res.canceled) return;

    if (!res.ok || !res.uri) {
      const msg = res.error || 'Could not select a photo. Please try again.';
      setPhotoError(msg);
      showToast(msg, 'photo_library', 'danger');
      return;
    }

    setDraftPhotoUri(res.uri);
    setPhotoPreviewOpen(true);
  };

  const handleSaveParentPhoto = () => {
    if (!ensureParentAuthorized()) return;
    if (!draftPhotoUri) {
      setPhotoError('Please choose a valid photo first.');
      return;
    }
    const previousAccount = { ...guardianAccount };
    updateGuardianProfile({ photoUri: draftPhotoUri });
    setPhotoPreviewOpen(false);
    setDraftPhotoUri(undefined);
    showToast('Profile photo updated.', 'photo_camera', 'success', {
      label: 'UNDO',
      onUndo: () => {
        restoreGuardianAccount(previousAccount);
        showToast('Previous profile photo restored.', 'undo', 'success');
      },
    });
  };

  const handleRemoveParentPhoto = () => {
    if (!ensureParentAuthorized()) return;
    const previousAccount = { ...guardianAccount };
    updateGuardianProfile({ photoUri: undefined });
    setPhotoPreviewOpen(false);
    setDraftPhotoUri(undefined);
    showToast('Returned to default profile photo.', 'person', 'default', {
      label: 'UNDO',
      onUndo: () => {
        restoreGuardianAccount(previousAccount);
        showToast('Custom profile photo restored.', 'undo', 'success');
      },
    });
  };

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
      setPhoneOtpSecondsLeft(
        Math.max(0, Math.ceil((phoneOtpExpiresAt - Date.now()) / 1000))
      );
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

    if (hasCustomPin) {
      const cleanCurr = currentPinInput.replace(/\D/g, '');
      if (cleanCurr.length !== 4 || !verifyPin(cleanCurr)) {
        setPinHighlightMissing(true);
        setPinError('Current 4-digit PIN is incorrect.');
        return;
      }
    }

    const hasBlank = pinDigits.some((d) => !d.trim());
    const joined = pinDigits.join('');
    if (hasBlank || joined.length < 4 || !/^\d{4}$/.test(joined)) {
      setPinHighlightMissing(true);
      setPinError('Enter a 4-digit PIN (numbers only).');
      return;
    }

    const confirmJoined = confirmPinDigits.join('');
    if (confirmJoined.length < 4 || confirmJoined !== joined) {
      setPinHighlightMissing(true);
      setPinError('PINs do not match. Please confirm your 4-digit PIN.');
      return;
    }

    setPinHighlightMissing(false);
    setPinError(null);
    const prevPinHash = pinHash;
    const wasCustom = hasCustomPin;
    updateGuardianPin(joined);
    setPasscodeModalOpen(false);
    showToast(
      wasCustom ? 'Parent PIN updated.' : 'Parent PIN created.',
      'pin',
      'success',
      wasCustom
        ? {
            label: 'UNDO',
            onUndo: () => {
              restoreGuardianPinHash(prevPinHash);
              showToast('Previous PIN restored.', 'undo', 'success');
            },
          }
        : undefined
    );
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

  const formatPairingDate = (ts: number) => {
    try {
      return new Date(ts).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return 'Recently';
    }
  };

  const handleStartDemoPairing = (childId: string) => {
    if (!ensureParentAuthorized()) return;
    const existing = activePairingTokens[childId];
    if (!existing || existing.payload.expiresAt <= Date.now()) {
      generatePairingTokenForChild(childId);
    }
    setDemoChildId(childId);
  };

  const handleUnpairSingleDevice = (childId: string, childName: string) => {
    if (!ensureParentAuthorized()) return;
    const removed = unpairChildDevice(childId);
    if (!removed) return;
    const firstName = childName.split(' ')[0] || childName;
    showToast(`Unpaired ${firstName}'s device.`, 'link_off', 'default', {
      label: 'UNDO',
      onUndo: () => {
        restorePairedDevice(removed.record, removed.wasChildDevicePairing);
        showToast(`Restored paired device for ${firstName}.`, 'undo', 'success');
      },
    });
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

  return (
    <View style={styles.root}>
      <AppHeader title="AgeGuard" subtitle="Parent Settings" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleBlock}>
          <Text style={styles.pageTitle}>Parent Settings</Text>
          <Text style={styles.pageSubtitle}>
            Account, security &amp; devices
          </Text>
        </View>

        {/* 1. Account Overview */}
        <View style={styles.accountCard}>
          <View style={styles.profileTopRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={photoBusy}
              onPress={handleOpenEditPhoto}
              accessibilityRole="button"
              accessibilityLabel="Edit parent profile photo"
              style={styles.avatarWrap}
            >
              <Image
                source={
                  guardianAccount.photoUri
                    ? { uri: guardianAccount.photoUri }
                    : ASSETS.sarahAvatar
                }
                style={styles.avatarImg}
              />
              <View style={styles.avatarEditBadge}>
                <MaterialIcon name="photo_camera" size={12} color={COLORS.blushWhite} />
              </View>
            </TouchableOpacity>

            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {guardianAccount.name}
              </Text>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {guardianAccount.email}
              </Text>
              <View style={styles.phoneBadgeRow}>
                <Text style={styles.profilePhone} numberOfLines={1}>
                  {guardianAccount.phoneNumber || 'No phone number added'}
                </Text>
                {Boolean(guardianAccount.phoneNumber) && (
                  <StatusBadge
                    compact
                    status={guardianAccount.phoneVerified ? 'success' : 'warning'}
                    icon={guardianAccount.phoneVerified ? 'verified' : 'info'}
                    label={guardianAccount.phoneVerified ? 'Verified' : 'Unverified'}
                  />
                )}
              </View>
            </View>
          </View>

          <View style={styles.profileActionRow}>
            <TouchableOpacity
              onPress={handleOpenEditPhoto}
              disabled={photoBusy}
              activeOpacity={0.8}
              style={styles.accountActionSecondary}
            >
              <MaterialIcon name="photo_library" size={15} color={COLORS.softCharcoal} />
              <Text style={styles.accountActionText}>
                {photoBusy ? 'Opening...' : 'Edit Photo'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenPhoneVerifyModal}
              activeOpacity={0.8}
              style={styles.accountActionSecondary}
            >
              <MaterialIcon
                name={guardianAccount.phoneVerified ? 'verified' : 'phonelink_setup'}
                size={15}
                color={
                  guardianAccount.phoneVerified ? COLORS.softCharcoal : COLORS.roseDeep
                }
              />
              <Text style={styles.accountActionText}>
                {guardianAccount.phoneVerified ? 'Phone' : 'Verify Phone'}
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
              style={styles.accountActionPrimary}
            >
              <MaterialIcon name="edit" size={15} color={COLORS.blushWhite} />
              <Text style={styles.accountActionPrimaryText}>Edit Info</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Security & Sign-In */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Security &amp; Sign-In</Text>

          <View style={styles.groupedCard}>
            {/* Tamper Protection */}
            <View style={styles.groupItemBlock}>
              <View style={styles.settingRow}>
                <View style={styles.rowLeft}>
                  <MaterialIcon name="security" size={19} color={COLORS.softCharcoal} />
                  <View style={styles.settingTextWrap}>
                    <View style={styles.labelInfoRow}>
                      <Text style={styles.settingTitle}>Tamper Protection</Text>
                      <TouchableOpacity
                        onPress={() => toggleHelpTip('tamperAlerts')}
                        accessibilityLabel="More info about Tamper Protection"
                        style={styles.infoIconBtn}
                      >
                        <MaterialIcon
                          name="info_outline"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.settingDesc}>
                      {tamperAlerts ? 'Alerts on if filters change' : 'Alerts paused'}
                    </Text>
                  </View>
                </View>

                <SoftSwitch
                  value={tamperAlerts}
                  accessibilityLabel="Toggle Tamper Protection"
                  onValueChange={() => {
                    if (!ensureParentAuthorized()) return;
                    const nextVal = !tamperAlerts;
                    setPendingSecurityVerify({
                      actionLabel: nextVal
                        ? 'turn on tamper alerts'
                        : 'turn off tamper alerts',
                      onApply: () => {
                        updateGuardianPreferences({ tamperAlerts: nextVal });
                        showToast(
                          nextVal ? 'Tamper alerts on.' : 'Tamper alerts off.',
                          'shield',
                          nextVal ? 'success' : 'default'
                        );
                      },
                    });
                  }}
                />
              </View>

              {expandedHelp.tamperAlerts && (
                <View style={styles.helpTipBox}>
                  <Text style={styles.helpTipText}>
                    Notifies you right away if someone tries to turn off safety filters or remove AgeGuard.
                  </Text>
                </View>
              )}
            </View>

            {/* Face ID Lock */}
            <View style={[styles.groupItemBlock, styles.rowDivider]}>
              <View style={styles.settingRow}>
                <View style={styles.rowLeft}>
                  <MaterialIcon name="lock_person" size={19} color={COLORS.softCharcoal} />
                  <View style={styles.settingTextWrap}>
                    <View style={styles.labelInfoRow}>
                      <Text style={styles.settingTitle}>Face ID Lock</Text>
                      <TouchableOpacity
                        onPress={() => toggleHelpTip('biometricLaunch')}
                        accessibilityLabel="More info about Face ID Lock"
                        style={styles.infoIconBtn}
                      >
                        <MaterialIcon
                          name="info_outline"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.settingDesc}>
                      {biometricLaunch ? 'Required on open' : 'Turned off'}
                    </Text>
                  </View>
                </View>

                <SoftSwitch
                  value={biometricLaunch}
                  accessibilityLabel="Toggle Require Face ID"
                  onValueChange={async () => {
                    if (!ensureParentAuthorized()) return;
                    const nextVal = !biometricLaunch;
                    if (nextVal) {
                      try {
                        const hasHw = await LocalAuthentication.hasHardwareAsync();
                        const enrolled = await LocalAuthentication.isEnrolledAsync();
                        if (Platform.OS === 'web' || !hasHw || !enrolled) {
                          showToast(
                            'Biometrics unavailable on this device.',
                            'face',
                            'danger'
                          );
                          return;
                        }
                      } catch {
                        showToast(
                          'Biometrics unavailable on this device.',
                          'face',
                          'danger'
                        );
                        return;
                      }
                    }
                    setPendingSecurityVerify({
                      actionLabel: nextVal
                        ? 'enable Face ID lock'
                        : 'disable Face ID lock',
                      onApply: () => {
                        updateGuardianPreferences({ biometricLaunch: nextVal });
                        showToast(
                          nextVal ? 'Face ID lock enabled.' : 'Face ID lock disabled.',
                          'face',
                          nextVal ? 'success' : 'default'
                        );
                      },
                    });
                  }}
                />
              </View>

              {expandedHelp.biometricLaunch && (
                <View style={styles.helpTipBox}>
                  <Text style={styles.helpTipText}>
                    Asks for Face ID before opening parent settings so children cannot change rules on your phone.
                  </Text>
                </View>
              )}
            </View>

            {/* 4-Digit Backup PIN */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setCurrentPinInput('');
                setPinDigits(['', '', '', '']);
                setConfirmPinDigits(['', '', '', '']);
                setPinError(null);
                setPinHighlightMissing(false);
                setPasscodeModalOpen(true);
              }}
              style={[styles.groupActionRow, styles.rowDivider]}
            >
              <View style={styles.rowLeft}>
                <MaterialIcon name="pin" size={19} color={COLORS.softCharcoal} />
                <View style={styles.settingTextWrap}>
                  <Text style={styles.settingTitle}>4-Digit Parent PIN</Text>
                  <Text style={styles.settingDesc}>
                    {hasCustomPin ? 'PIN configured' : 'Set up 4-digit PIN'}
                  </Text>
                </View>
              </View>
              <View style={styles.rowActionRight}>
                <Text style={styles.rowActionText}>
                  {hasCustomPin ? 'Change' : 'Set Up'}
                </Text>
                <MaterialIcon name="chevron_right" size={18} color={COLORS.textMuted} />
              </View>
            </TouchableOpacity>

            {/* Parent Password */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setNewPassword('');
                setConfirmNewPassword('');
                setPasswordError(null);
                setPasswordModalOpen(true);
              }}
              style={[styles.groupActionRow, styles.rowDivider]}
            >
              <View style={styles.rowLeft}>
                <MaterialIcon name="password" size={19} color={COLORS.softCharcoal} />
                <View style={styles.settingTextWrap}>
                  <Text style={styles.settingTitle}>Parent Password</Text>
                  <Text style={styles.settingDesc}>Stored locally on this device</Text>
                </View>
              </View>
              <View style={styles.rowActionRight}>
                <Text style={styles.rowActionText}>Change</Text>
                <MaterialIcon name="chevron_right" size={18} color={COLORS.textMuted} />
              </View>
            </TouchableOpacity>

            {/* Family Safety Backup */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleDownloadSummary}
              style={[styles.groupActionRow, styles.rowDivider]}
            >
              <View style={styles.rowLeft}>
                <MaterialIcon name="file_download" size={19} color={COLORS.softCharcoal} />
                <View style={styles.settingTextWrap}>
                  <Text style={styles.settingTitle}>Family Safety Backup</Text>
                  <Text style={styles.settingDesc}>Export JSON summary</Text>
                </View>
              </View>
              <View style={styles.rowActionRight}>
                <Text style={styles.rowActionText}>Download</Text>
                <MaterialIcon name="chevron_right" size={18} color={COLORS.textMuted} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. Paired Devices */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionHeading}>Paired Devices</Text>
            <Text style={styles.sectionMetaCount}>{pairedDevicesCount} Paired</Text>
          </View>

          <View style={styles.groupedCard}>
            {childList.length === 0 ? (
              <View style={styles.deviceEmptyRow}>
                <MaterialIcon
                  name="phonelink_setup"
                  size={20}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.deviceEmptyText}>
                  Add a child profile first to pair a device or run Demo Pairing.
                </Text>
              </View>
            ) : (
              childList.map((child, idx) => {
                const pairedRecord =
                  parentPairedDevices[child.id] ||
                  (childDevicePairing?.childId === child.id
                    ? childDevicePairing
                    : undefined);
                const isDemo = Boolean(pairedRecord?.isDemo);
                const deviceLabel =
                  pairedRecord?.deviceLabel || child.device || "Child's Phone";
                const isFirst = idx === 0;

                return (
                  <View
                    key={child.id}
                    style={[styles.deviceItemBlock, !isFirst && styles.rowDivider]}
                  >
                    <View style={styles.deviceRowTop}>
                      <Image
                        source={
                          child.photoUri
                            ? { uri: child.photoUri }
                            : getChildAvatarSource(child.avatar, child.age)
                        }
                        style={styles.deviceChildAvatar}
                      />
                      <View style={styles.deviceChildMeta}>
                        <View style={styles.deviceChildNameRow}>
                          <Text style={styles.deviceChildName} numberOfLines={1}>
                            {child.name}
                          </Text>
                          <Text style={styles.deviceChildAge}>Age {child.age}</Text>
                        </View>
                        <Text style={styles.deviceLabelText} numberOfLines={1}>
                          {deviceLabel} ·{' '}
                          <Text
                            style={{
                              color: isDemo
                                ? COLORS.roseDeep
                                : pairedRecord
                                ? COLORS.softCharcoal
                                : COLORS.textMuted,
                              fontFamily: FONTS.sansSemiBold,
                            }}
                          >
                            {isDemo
                              ? 'Demo Paired'
                              : pairedRecord
                              ? `Paired · ${pairedRecord.shortCode}`
                              : 'Not paired'}
                          </Text>
                        </Text>
                        {pairedRecord && (
                          <Text style={styles.devicePairedAtText}>
                            Connected {formatPairingDate(pairedRecord.pairedAt)}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View style={styles.deviceActionRow}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => handleStartDemoPairing(child.id)}
                        style={styles.deviceDemoBtn}
                      >
                        <MaterialIcon
                          name="qr_code_scanner"
                          size={15}
                          color={COLORS.blushWhite}
                        />
                        <Text style={styles.deviceDemoBtnText}>
                          {isDemo ? 'Run Demo Again' : 'Try Demo Pairing'}
                        </Text>
                      </TouchableOpacity>

                      {pairedRecord && (
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() =>
                            handleUnpairSingleDevice(child.id, child.name)
                          }
                          style={styles.deviceUnpairBtn}
                        >
                          <Text style={styles.deviceUnpairBtnText}>Unpair</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })
            )}

            <View style={[styles.disconnectFooter, styles.rowDivider]}>
              <View style={styles.disconnectTopRow}>
                <View style={styles.settingTextWrap}>
                  <View style={styles.labelInfoRow}>
                    <Text style={styles.disconnectTitle}>
                      Disconnect All Devices
                    </Text>
                    <TouchableOpacity
                      onPress={() => toggleHelpTip('disconnectDevices')}
                      accessibilityLabel="More info about Disconnecting Devices"
                      style={styles.infoIconBtn}
                    >
                      <MaterialIcon
                        name="info_outline"
                        size={15}
                        color={COLORS.textMuted}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.settingDesc}>
                    {pairedDevicesCount === 0
                      ? '0 devices paired'
                      : `${pairedDevicesCount} ${
                          pairedDevicesCount === 1 ? 'device' : 'devices'
                        } paired`}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    if (!ensureParentAuthorized()) return;
                    setWipeModalOpen(true);
                  }}
                  activeOpacity={0.82}
                  style={styles.disconnectInlineBtn}
                >
                  <Text style={styles.disconnectInlineBtnText}>Disconnect</Text>
                </TouchableOpacity>
              </View>

              {expandedHelp.disconnectDevices && (
                <View style={styles.helpTipBox}>
                  <Text style={styles.helpTipText}>
                    Removes all connected phones and tablets from this parent account. Each device would need to be paired again.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* 4. Notifications */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Notifications</Text>

          <View style={styles.groupedCard}>
            <View style={styles.groupItemBlock}>
              <View style={styles.settingRow}>
                <View style={styles.rowLeft}>
                  <MaterialIcon
                    name="notification_important"
                    size={19}
                    color={COLORS.softCharcoal}
                  />
                  <View style={styles.settingTextWrap}>
                    <Text style={styles.settingTitle}>Blocked Site Alerts</Text>
                    <Text style={styles.settingDesc}>
                      {realtimeAlerts ? 'Instant push alert' : 'Off'}
                    </Text>
                  </View>
                </View>
                <SoftSwitch
                  value={realtimeAlerts}
                  accessibilityLabel="Toggle Instant Alerts"
                  onValueChange={() => {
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
                      consequenceNote:
                        'Activity is still recorded in the Activity Log.',
                      destructive: !nextVal,
                      toastLabel: nextVal
                        ? 'Instant alerts turned on.'
                        : 'Instant alerts turned off.',
                    });
                  }}
                />
              </View>
            </View>

            <View style={[styles.groupItemBlock, styles.rowDivider]}>
              <View style={styles.settingRow}>
                <View style={styles.rowLeft}>
                  <MaterialIcon name="schedule" size={19} color={COLORS.softCharcoal} />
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
                  <SoftSwitch
                    value={dailyDigest}
                    accessibilityLabel="Toggle Daily Summary"
                    onValueChange={() => {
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
                    }}
                  />
                </View>
              </View>
            </View>

            <View style={[styles.groupItemBlock, styles.rowDivider]}>
              <View style={styles.settingRow}>
                <View style={styles.rowLeft}>
                  <MaterialIcon name="wifi_off" size={19} color={COLORS.softCharcoal} />
                  <View style={styles.settingTextWrap}>
                    <View style={styles.labelInfoRow}>
                      <Text style={styles.settingTitle}>Offline Text Alerts</Text>
                      <TouchableOpacity
                        onPress={() => toggleHelpTip('smsFallback')}
                        accessibilityLabel="More info about Offline Text Alerts"
                        style={styles.infoIconBtn}
                      >
                        <MaterialIcon
                          name="info_outline"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.settingDesc}>
                      {smsFallback ? 'SMS on Wi-Fi disconnect' : 'Off'}
                    </Text>
                  </View>
                </View>
                <SoftSwitch
                  value={smsFallback}
                  accessibilityLabel="Toggle Offline Text Alerts"
                  onValueChange={() => {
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
                  }}
                />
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
        </View>

        {/* 5. Protection & Preferences */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Protection &amp; Preferences</Text>

          <View style={styles.groupedCard}>
            <View style={styles.groupItemBlock}>
              <TouchableOpacity
                onPress={() => {
                  if (!ensureParentAuthorized()) return;
                  setPickerModal('protectionStrength');
                }}
                activeOpacity={0.8}
                style={styles.settingRow}
              >
                <View style={styles.rowLeft}>
                  <MaterialIcon name="tune" size={19} color={COLORS.softCharcoal} />
                  <View style={styles.settingTextWrap}>
                    <View style={styles.labelInfoRow}>
                      <Text style={styles.settingTitle}>Web Protection Mode</Text>
                      <TouchableOpacity
                        onPress={() => toggleHelpTip('protectionStrength')}
                        accessibilityLabel="More info about Web Protection Mode"
                        style={styles.infoIconBtn}
                      >
                        <MaterialIcon
                          name="info_outline"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.settingDesc} numberOfLines={1}>
                      {protectionStrength}
                    </Text>
                  </View>
                </View>
                <MaterialIcon name="expand_more" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>

              {expandedHelp.protectionStrength && (
                <View style={styles.helpTipBox}>
                  <Text style={styles.helpTipText}>
                    Controls how strictly websites are filtered across your children&apos;s devices.
                  </Text>
                </View>
              )}
            </View>

            <View style={[styles.groupItemBlock, styles.rowDivider]}>
              <View style={styles.settingRow}>
                <View style={styles.rowLeft}>
                  <MaterialIcon name="lock" size={19} color={COLORS.softCharcoal} />
                  <View style={styles.settingTextWrap}>
                    <Text style={styles.settingTitle}>Adult &amp; Scam Filter</Text>
                    <Text style={styles.settingDesc}>Always active across devices</Text>
                  </View>
                </View>
                <Text style={styles.lockedLabel}>Always On</Text>
              </View>
            </View>

            <View style={[styles.groupItemBlock, styles.rowDivider]}>
              <TouchableOpacity
                onPress={() => {
                  if (!ensureParentAuthorized()) return;
                  setPickerModal('syncRate');
                }}
                activeOpacity={0.8}
                style={styles.settingRow}
              >
                <View style={styles.rowLeft}>
                  <MaterialIcon name="sync" size={19} color={COLORS.softCharcoal} />
                  <View style={styles.settingTextWrap}>
                    <View style={styles.labelInfoRow}>
                      <Text style={styles.settingTitle}>Device Sync Speed</Text>
                      <TouchableOpacity
                        onPress={() => toggleHelpTip('syncRate')}
                        accessibilityLabel="More info about Device Sync Speed"
                        style={styles.infoIconBtn}
                      >
                        <MaterialIcon
                          name="info_outline"
                          size={15}
                          color={COLORS.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.settingDesc} numberOfLines={1}>
                      {syncRate}
                    </Text>
                  </View>
                </View>
                <MaterialIcon name="expand_more" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>

              {expandedHelp.syncRate && (
                <View style={styles.helpTipBox}>
                  <Text style={styles.helpTipText}>
                    Controls how fast rule changes reach your children&apos;s devices.
                  </Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={() => {
                showToast('Opening AgeGuard welcome tour...', 'auto_awesome');
                resetOnboarding();
              }}
              activeOpacity={0.75}
              style={[styles.groupActionRow, styles.rowDivider]}
            >
              <View style={styles.rowLeft}>
                <MaterialIcon name="slideshow" size={19} color={COLORS.softCharcoal} />
                <View style={styles.settingTextWrap}>
                  <Text style={styles.settingTitle}>Welcome Tour</Text>
                  <Text style={styles.settingDesc}>Replay 3-step setup guide</Text>
                </View>
              </View>
              <MaterialIcon name="chevron_right" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 6. Support & Session */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>Support &amp; Session</Text>

          <View style={styles.groupedCard}>
            <TouchableOpacity
              onPress={() => setHelpSheetOpen(true)}
              activeOpacity={0.75}
              style={styles.groupActionRow}
            >
              <View style={styles.rowLeft}>
                <MaterialIcon name="menu_book" size={19} color={COLORS.softCharcoal} />
                <View style={styles.settingTextWrap}>
                  <Text style={styles.settingTitle}>Parent Guide &amp; FAQs</Text>
                  <Text style={styles.settingDesc}>Protection details &amp; help</Text>
                </View>
              </View>
              <MaterialIcon name="chevron_right" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSignOutConfirmOpen(true)}
              activeOpacity={0.75}
              style={[styles.groupActionRow, styles.rowDivider]}
            >
              <View style={styles.rowLeft}>
                <MaterialIcon name="logout" size={19} color={COLORS.error} />
                <View style={styles.settingTextWrap}>
                  <Text style={[styles.settingTitle, { color: COLORS.error }]}>
                    Sign Out
                  </Text>
                  <Text style={styles.settingDesc}>Lock parent session on this device</Text>
                </View>
              </View>
              <MaterialIcon name="chevron_right" size={18} color={COLORS.error} />
            </TouchableOpacity>

            {__DEV__ && (
              <TouchableOpacity
                onPress={() => {
                  showToast('Resetting first-launch tour flag (dev only)...', 'restart_alt');
                  resetFirstLaunchTourForDev();
                }}
                activeOpacity={0.75}
                style={[styles.groupActionRow, styles.rowDivider]}
              >
                <View style={styles.rowLeft}>
                  <MaterialIcon name="bug_report" size={19} color={COLORS.roseDeep} />
                  <View style={styles.settingTextWrap}>
                    <Text style={[styles.settingTitle, { color: COLORS.roseDeep }]}>
                      Dev: Reset First-Launch Tour
                    </Text>
                    <Text style={styles.settingDesc}>
                      Test Splash → Loading → Welcome Tour
                    </Text>
                  </View>
                </View>
                <MaterialIcon name="chevron_right" size={18} color={COLORS.roseDeep} />
              </TouchableOpacity>
            )}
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
            style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}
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
                <MaterialIcon name="close" size={20} color={COLORS.textSecondary} />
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
                      color={COLORS.softCharcoal}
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
            style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Help &amp; Protection Guide</Text>
              <TouchableOpacity
                onPress={() => setHelpSheetOpen(false)}
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 10, paddingVertical: 4 }}>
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
            style={styles.centerModalBackdrop}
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
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              {profileFormError && (
                <View style={styles.formErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.formErrorText}>{profileFormError}</Text>
                </View>
              )}

              <FormInput
                label="Your Name"
                required
                icon="person"
                value={draftName}
                hasError={Boolean(profileMissingFields.name)}
                onChangeText={(txt) => {
                  setDraftName(txt);
                  if (profileFormError) setProfileFormError(null);
                  if (profileMissingFields.name) {
                    setProfileMissingFields((p) => ({ ...p, name: false }));
                  }
                }}
                placeholder="Enter your name"
              />

              <FormInput
                label="Your Email Address"
                required
                icon="mail"
                value={draftEmail}
                hasError={Boolean(profileMissingFields.email)}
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
              />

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
            style={styles.centerModalBackdrop}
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
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              {passwordError && (
                <View style={styles.formErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.formErrorText}>{passwordError}</Text>
                </View>
              )}

              <FormInput
                label="New Password (6+ characters)"
                required
                icon="lock"
                value={newPassword}
                onChangeText={(txt) => {
                  setNewPassword(txt);
                  if (passwordError) setPasswordError(null);
                }}
                secureTextEntry
                placeholder="Enter new password"
              />

              <FormInput
                label="Confirm New Password"
                required
                icon="lock_outline"
                value={confirmNewPassword}
                onChangeText={(txt) => {
                  setConfirmNewPassword(txt);
                  if (passwordError) setPasswordError(null);
                }}
                secureTextEntry
                placeholder="Re-enter new password"
              />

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
            style={styles.centerModalBackdrop}
            onPress={() => setPasscodeModalOpen(false)}
          >
            <Pressable
              style={styles.modalCard}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {hasCustomPin ? 'Change Parent PIN' : 'Create Parent PIN'}
                </Text>
                <TouchableOpacity
                  onPress={() => setPasscodeModalOpen(false)}
                  style={styles.closeBtn}
                >
                  <MaterialIcon
                    name="close"
                    size={20}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.pinSubtitle}>
                {hasCustomPin
                  ? 'Verify your current PIN, then choose and confirm a new 4-digit PIN.'
                  : 'Create and confirm a 4-digit PIN to protect important settings.'}
              </Text>

              {pinError && (
                <View style={styles.formErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.formErrorText}>{pinError}</Text>
                </View>
              )}

              {hasCustomPin && (
                <View style={{ gap: 6, marginBottom: 10 }}>
                  <Text style={styles.settingTitle}>Current PIN</Text>
                  <TextInput
                    value={currentPinInput}
                    onChangeText={(raw) => {
                      setCurrentPinInput(raw.replace(/\D/g, '').slice(0, 4));
                      if (pinError) setPinError(null);
                    }}
                    secureTextEntry
                    maxLength={4}
                    keyboardType="number-pad"
                    placeholder="••••"
                    placeholderTextColor={COLORS.textMuted}
                    style={[
                      styles.pinInput,
                      { width: '100%', letterSpacing: 10 },
                      pinHighlightMissing && currentPinInput.length < 4 && styles.pinInputError,
                    ]}
                  />
                </View>
              )}

              <Text style={styles.settingTitle}>
                {hasCustomPin ? 'New 4-Digit PIN' : 'Enter 4-Digit PIN'}
              </Text>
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

              <Text style={styles.settingTitle}>Confirm 4-Digit PIN</Text>
              <View style={styles.pinBoxRow}>
                {confirmPinDigits.map((digit, idx) => {
                  const isMissing = pinHighlightMissing && !digit;
                  return (
                    <TextInput
                      key={idx}
                      ref={(el) => {
                        confirmPinRefs.current[idx] = el;
                      }}
                      value={digit}
                      onChangeText={(raw) => {
                        const val = raw.replace(/\D/g, '').slice(-1);
                        setConfirmPinDigits((prev) => {
                          const next = [...prev];
                          next[idx] = val;
                          return next;
                        });
                        if (pinError) setPinError(null);
                        if (val && idx < 3) {
                          confirmPinRefs.current[idx + 1]?.focus();
                        }
                      }}
                      onKeyPress={({ nativeEvent }) => {
                        if (nativeEvent.key === 'Backspace' && !digit && idx > 0) {
                          confirmPinRefs.current[idx - 1]?.focus();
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
            style={styles.centerModalBackdrop}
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
                  <MaterialIcon name="close" size={20} color={COLORS.textSecondary} />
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
                  <MaterialIcon name="mark_email_read" size={16} color={COLORS.softCharcoal} />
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
                    placeholderTextColor={COLORS.textMuted}
                    style={[styles.textInput, { flex: 1 }]}
                  />
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={phoneCooldown > 0}
                    onPress={handleSendSettingsOtp}
                    style={[
                      styles.sendOtpBtn,
                      phoneCooldown > 0 && { opacity: 0.55 },
                    ]}
                  >
                    <Text style={styles.sendOtpBtnText}>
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
                          style={styles.testExpiryBtn}
                        >
                          <Text style={styles.testExpiryBtnText}>Test Expiry</Text>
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
                    placeholderTextColor={COLORS.textMuted}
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
                    <Text style={styles.saveBtnText}>Verify &amp; Save</Text>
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

      {/* Parent Profile Photo Preview & Confirm Modal */}
      <Modal
        visible={photoPreviewOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          setPhotoPreviewOpen(false);
          setDraftPhotoUri(undefined);
        }}
      >
        <Pressable
          style={styles.centerModalBackdrop}
          onPress={() => {
            setPhotoPreviewOpen(false);
            setDraftPhotoUri(undefined);
          }}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Preview Profile Photo</Text>
              <TouchableOpacity
                onPress={() => {
                  setPhotoPreviewOpen(false);
                  setDraftPhotoUri(undefined);
                }}
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.photoPreviewCenter}>
              <Image
                source={
                  draftPhotoUri
                    ? { uri: draftPhotoUri }
                    : guardianAccount.photoUri
                    ? { uri: guardianAccount.photoUri }
                    : ASSETS.sarahAvatar
                }
                style={styles.photoPreviewLarge}
              />
              <Text style={styles.photoPreviewCaption}>
                This photo appears in Parent Settings and the top navigation bar.
              </Text>
              {Boolean(photoError) && (
                <Text style={styles.formErrorText}>{photoError}</Text>
              )}
            </View>

            <TouchableOpacity
              onPress={handleOpenEditPhoto}
              activeOpacity={0.8}
              style={styles.chooseAnotherBtn}
            >
              <MaterialIcon name="photo_library" size={16} color={COLORS.softCharcoal} />
              <Text style={styles.chooseAnotherText}>Choose Another Photo</Text>
            </TouchableOpacity>

            {Boolean(guardianAccount.photoUri) && (
              <TouchableOpacity
                onPress={handleRemoveParentPhoto}
                activeOpacity={0.8}
                style={styles.removePhotoBtn}
              >
                <MaterialIcon name="delete_outline" size={16} color={COLORS.error} />
                <Text style={styles.removePhotoText}>Use Default Photo</Text>
              </TouchableOpacity>
            )}

            <View style={styles.modalFooterBtns}>
              <TouchableOpacity
                onPress={() => {
                  setPhotoPreviewOpen(false);
                  setDraftPhotoUri(undefined);
                }}
                activeOpacity={0.85}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveParentPhoto}
                activeOpacity={0.85}
                style={styles.saveBtn}
              >
                <Text style={styles.saveBtnText}>Save Photo</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <DemoPairingSimulator
        isOpen={Boolean(demoChildId)}
        child={demoChildId ? childProfiles[demoChildId] || null : null}
        activeToken={demoChildId ? activePairingTokens[demoChildId] : undefined}
        onEnsureToken={() =>
          demoChildId ? generatePairingTokenForChild(demoChildId) : null
        }
        onCompleteDemoPairing={(tok) =>
          demoChildId ? completeDemoPairingForChild(demoChildId, tok) : null
        }
        onUnpairDemoDevice={() => {
          if (!demoChildId) return;
          unpairChildDevice(demoChildId);
          showToast('Unpaired demo child device.', 'link_off', 'default');
        }}
        onClose={() => setDemoChildId(null)}
      />

      <ParentVerificationModal
        isOpen={Boolean(pendingSecurityVerify)}
        actionLabel={pendingSecurityVerify?.actionLabel}
        onVerified={() => {
          const action = pendingSecurityVerify;
          setPendingSecurityVerify(null);
          action?.onApply();
        }}
        onCancel={() => {
          setPendingSecurityVerify(null);
          showToast('Setting not changed.', 'info', 'default');
        }}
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
    paddingHorizontal: SPACING.md + 2,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: SPACING.md + 2,
  },
  titleBlock: {
    gap: 2,
  },
  pageTitle: {
    ...TYPOGRAPHY.pageTitle,
  },
  pageSubtitle: {
    ...TYPOGRAPHY.secondary,
  },
  accountCard: {
    ...CARD_STYLES.peach,
    gap: 14,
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
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: COLORS.blushWhite,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.softCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.peachClay,
  },
  photoPreviewCenter: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  photoPreviewLarge: {
    width: 112,
    height: 112,
    borderRadius: 32,
    backgroundColor: COLORS.peachClay,
    borderWidth: 2,
    borderColor: COLORS.dustyRose,
  },
  photoPreviewCaption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  chooseAnotherBtn: {
    minHeight: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chooseAnotherText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  removePhotoBtn: {
    minHeight: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  removePhotoText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.error,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileName: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    color: COLORS.softCharcoal,
  },
  profileEmail: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  profilePhone: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
    flexShrink: 1,
  },
  phoneBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  profileActionRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 74, 74, 0.1)',
  },
  accountActionSecondary: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  accountActionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  accountActionPrimary: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.softCharcoal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  accountActionPrimaryText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.blushWhite,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHeading: {
    ...TYPOGRAPHY.sectionHeading,
  },
  sectionMetaCount: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  groupedCard: {
    ...CARD_STYLES.base,
    padding: 0,
    overflow: 'hidden',
  },
  groupItemBlock: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  groupActionRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  settingTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  labelInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoIconBtn: {
    padding: 4,
    borderRadius: 10,
  },
  settingTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
  },
  settingDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  rowActionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowActionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.roseDeep,
  },
  lockedLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  helpTipBox: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  helpTipText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  timeToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeChipBtn: {
    paddingHorizontal: 10,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  timeChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  deviceEmptyRow: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  deviceEmptyText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  deviceItemBlock: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  deviceRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deviceChildAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
  },
  deviceChildMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  deviceChildNameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  deviceChildName: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  deviceChildAge: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  deviceLabelText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  devicePairedAtText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  deviceActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deviceDemoBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
    minHeight: 42,
    paddingVertical: 8,
    borderRadius: RADII.md,
    gap: 6,
  },
  deviceDemoBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.blushWhite,
  },
  deviceUnpairBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceUnpairBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.errorDeep,
  },
  disconnectFooter: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLORS.surfaceSubtle,
    gap: 10,
  },
  disconnectTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  disconnectTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.errorDeep,
  },
  disconnectInlineBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disconnectInlineBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.errorDeep,
  },
  keyboardWrapper: {
    flex: 1,
  },
  modalBackdrop: {
    ...MODAL_STYLES.backdrop,
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
  },
  centerModalBackdrop: {
    ...MODAL_STYLES.backdrop,
  },
  sheetCard: {
    ...MODAL_STYLES.sheet,
    padding: 20,
    gap: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  sheetTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceSubtle,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: RADII.md,
    gap: 8,
  },
  optionRowActive: {
    backgroundColor: COLORS.peachClay,
  },
  optionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.softCharcoal,
    flex: 1,
  },
  optionTextActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
  helpItemCard: {
    ...CARD_STYLES.subtle,
    padding: 12,
    gap: 4,
  },
  helpQuestion: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  helpAnswer: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  modalCard: {
    ...MODAL_STYLES.card,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
  },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  formErrorText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.errorDeep,
    flex: 1,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  textInput: {
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    fontFamily: FONTS.sansRegular,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
    borderWidth: 1,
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
    ...BUTTON_STYLES.outline,
    flex: 1,
    minHeight: 46,
    paddingVertical: 10,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  saveBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
    minHeight: 46,
    paddingVertical: 10,
  },
  saveBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.blushWhite,
  },
  pinSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18.5,
    color: COLORS.textSecondary,
  },
  pinBoxRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  pinInput: {
    width: 50,
    height: 54,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    textAlign: 'center',
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.softCharcoal,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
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
  sendOtpBtn: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOtpBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  simModalNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
  },
  simModalNoticeText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  simModalCodeBox: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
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
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  simModalCodeTimer: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.roseDeep,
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
    color: COLORS.softCharcoal,
  },
  profileActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  simModalUseBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.softCharcoal,
  },
  simModalUseBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.blushWhite,
  },
  testExpiryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  testExpiryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
});
