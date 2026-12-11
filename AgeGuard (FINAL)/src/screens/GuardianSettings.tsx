import React, { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DemoPairingSimulator } from '../components/DemoPairingSimulator';
import { NavigationBar } from '../components/NavigationBar';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import {
  clearSimulatedPhoneOtp,
  expireSimulatedPhoneOtpForTesting,
  maskPhoneNumber,
  requestPhoneOtp,
  validatePhoneNumber,
  verifyPhoneOtp,
} from '../services/phoneVerification';
import { GuardianPreferences } from '../types';

type PendingSettingConfirm =
  | {
      kind: 'toggle';
      key: 'biometricLaunch' | 'tamperAlerts' | 'realtimeAlerts' | 'dailyDigest' | 'smsFallback';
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

const HELP_ITEMS = [
  {
    q: 'How does AgeGuard protect my children?',
    a: 'AgeGuard checks websites, games, and video requests against each child’s age group and lets you approve or block items from one calm dashboard.',
  },
  {
    q: 'What is preview vs. device-level filtering?',
    a: 'This interface persists your family profiles, saved rules, and preferences locally on your device. Full DNS/VPN system filtering applies when deployed to a managed mobile build.',
  },
  {
    q: 'Forgot your Parent Password or PIN?',
    a: 'You can change your password or 4-digit backup PIN anytime inside the Security and Authentication sections on this page.',
  },
];

export const GuardianSettings: React.FC = () => {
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
    resetGuardianPassword,
    resetOnboarding,
    disconnectAllDevices,
    ensureParentAuthorized,
    signOut,
    showToast,
  } = useApp();

  const childList = Object.values(childProfiles);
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
  const pinRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmPasswordSave, setConfirmPasswordSave] = useState<string | null>(null);

  const [helpSheetOpen, setHelpSheetOpen] = useState(false);
  const [expandedHelp, setExpandedHelp] = useState<Record<string, boolean>>({});
  const [pendingSettingConfirm, setPendingSettingConfirm] =
    useState<PendingSettingConfirm | null>(null);
  const [wipeModalOpen, setWipeModalOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [demoChildId, setDemoChildId] = useState<string | null>(null);

  const toggleHelpTip = (key: string) => {
    setExpandedHelp((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const formatPairingDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
    })} · ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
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
    showToast(`Unpaired device for ${childName}.`, 'link_off', 'default', {
      label: 'UNDO',
      onUndo: () => {
        restorePairedDevice(removed.record, removed.wasChildDevicePairing);
        showToast('Device pairing restored.', 'restore', 'success');
      },
    });
  };

  // Simulated local phone verification modal state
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
    const id = window.setInterval(() => {
      setPhoneCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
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
    const id = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(id);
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

  const handleSaveGuardianProfile = (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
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
    showToast('Signed out — enter your password or Face ID to come back', 'logout');
    signOut();
  };

  const renderToggle = (checked: boolean, onChange: () => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`Toggle ${label}`}
      onClick={onChange}
      className={`relative w-12 h-7 rounded-full transition-colors duration-200 focus:outline-none cursor-pointer shrink-0 border ${
        checked ? 'bg-[#D82676] border-[#9C1350]' : 'bg-[#FFB3D1] border-[#F472A8]'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-[#FFF4F8] shadow-sm transform transition-transform duration-200 mt-0.5 ml-0.5 ${
          checked ? 'translate-x-6' : 'translate-x-0.5'
        }`}
      />
    </button>
  );

  return (
    <div className="flex flex-col h-full bg-[#FFF4F8] text-[#2E1622] relative">
      <AppHeader title="AgeGuard" subtitle="Parent Settings" />

      <main className="flex-1 overflow-y-auto overflow-x-hidden pb-10 pt-5 bg-[#FFF4F8] scroll-smooth">
        <div className="max-w-5xl mx-auto w-full px-5 sm:px-6 lg:px-8 space-y-6">
          {/* Title & Status */}
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#2E1622] tracking-tight">
              Parent Settings
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full clay-peach text-[#2E1622] text-xs font-bold shrink-0">
              <span className="material-symbols-outlined text-[15px]">verified_user</span>
              Account Verified
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. Account Information */}
            <div className="clay-card rounded-[24px] p-4 md:p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFE0EC] border border-[#F7BDD3] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[#2E1622] text-[18px]">person</span>
                  </div>
                  <h2 className="font-display text-base font-bold text-[#2E1622]">
                    Account
                  </h2>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFE6F0] text-[#2E1622] border border-[#FFB3D1]">
                  Main Parent
                </span>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <SafeImage
                    src={ASSETS.sarahAvatar}
                    alt={guardianAccount.name}
                    className="w-14 h-14 rounded-full object-cover shadow-sm border-2 border-[#FFF4F8]"
                    fallbackInitials="SJ"
                  />
                  <span className="absolute bottom-0 right-0 w-5 h-5 bg-[#D82676] rounded-full flex items-center justify-center text-[#FFF4F8] border-2 border-[#FFF4F8]">
                    <span className="material-symbols-outlined text-[12px]">verified</span>
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-base font-bold text-[#2E1622] truncate">
                    {guardianAccount.name}
                  </h3>
                  <p className="text-xs text-[#755364] truncate">{guardianAccount.email}</p>
                  <p className="text-xs text-[#755364] truncate mt-0.5">
                    {guardianAccount.phoneNumber || 'No phone added'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F7BFD4]">
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    guardianAccount.phoneVerified
                      ? 'bg-[#FFE0EC] text-[#2E1622] border-[#F7BDD3]'
                      : 'bg-[#FFE6F0] text-[#A61244] border-[#FFB3D1]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {guardianAccount.phoneVerified ? 'verified' : 'sms_failed'}
                  </span>
                  <span>
                    {guardianAccount.phoneVerified ? 'Phone Verified' : 'Phone Unverified'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPhoneVerifyModal}
                    className="clay-peach hover:brightness-97 text-[#2E1622] text-xs font-semibold px-3 py-2 min-h-[44px] rounded-2xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">phonelink_setup</span>
                    {guardianAccount.phoneVerified ? 'Update Phone' : 'Verify Phone'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!ensureParentAuthorized()) return;
                      setDraftName(guardianAccount.name);
                      setDraftEmail(guardianAccount.email);
                      setProfileFormError(null);
                      setProfileMissingFields({});
                      setEditProfileOpen(true);
                    }}
                    className="clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] text-xs font-semibold px-3 py-2 min-h-[44px] rounded-2xl transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    Edit
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Authentication */}
            <div className="clay-card rounded-[24px] p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFE0EC] border border-[#F7BDD3] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[#2E1622] text-[18px]">
                      fingerprint
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-[#2E1622]">
                    Authentication
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E1622]">
                  <span className="material-symbols-outlined text-[15px]">phonelink_lock</span>
                  Encrypted
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#2E1622] shrink-0">
                      lock_person
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-[#2E1622]">Face ID Lock</p>
                        <button
                          type="button"
                          onClick={() => toggleHelpTip('biometricLaunch')}
                          aria-label="More info about Face ID Lock"
                          className="text-[#755364] hover:text-[#2E1622] p-1 rounded-full cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">info</span>
                        </button>
                      </div>
                      <p className="text-xs font-medium text-[#755364]">
                        {biometricLaunch ? 'Required on open' : 'Turned off'}
                      </p>
                    </div>
                  </div>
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
                </div>
                {expandedHelp.biometricLaunch && (
                  <p className="text-xs text-[#755364] clay-subtle px-3 py-2 rounded-xl">
                    Asks for Face ID before opening parent settings so children cannot change rules on your phone.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F7BFD4]">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#2E1622] shrink-0">
                    password
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2E1622]">Parent Password</p>
                    <p className="text-xs text-[#755364]">Stored securely on device</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setNewPassword('');
                    setConfirmNewPassword('');
                    setPasswordError(null);
                    setPasswordModalOpen(true);
                  }}
                  className="clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] text-xs font-semibold px-3.5 py-2 min-h-[44px] rounded-2xl flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]">lock_reset</span>
                  Change
                </button>
              </div>

              <div className="clay-peach px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#2E1622] text-[19px]">
                    verified_user
                  </span>
                  <p className="text-xs font-semibold text-[#2E1622]">
                    Encrypted Sign-In Protection
                  </p>
                </div>
                <span className="text-xs font-bold text-[#2E1622]">Active</span>
              </div>
            </div>

            {/* 3. Security */}
            <div className="clay-card rounded-[24px] p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFE0EC] border border-[#F7BDD3] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[#2E1622] text-[18px]">
                      shield_lock
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-[#2E1622]">Security</h2>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    tamperAlerts
                      ? 'bg-[#FFE0EC] text-[#2E1622] border-[#F7BDD3]'
                      : 'bg-[#FFE6F0] text-[#A61244] border-[#FFB3D1]'
                  }`}
                >
                  {tamperAlerts ? 'Protected' : 'Alerts Off'}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#2E1622] shrink-0">
                      security
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-[#2E1622]">Tamper Protection</p>
                        <button
                          type="button"
                          onClick={() => toggleHelpTip('tamperAlerts')}
                          aria-label="More info about Tamper Protection"
                          className="text-[#755364] hover:text-[#2E1622] p-1 rounded-full cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">info</span>
                        </button>
                      </div>
                      <p className="text-xs text-[#755364]">
                        {tamperAlerts ? 'Alert if filters change' : 'Alerts paused'}
                      </p>
                    </div>
                  </div>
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
                        consequenceNote: 'This affects how your device monitors unauthorized changes.',
                        destructive: !nextVal,
                        toastLabel: nextVal ? 'Tamper alerts turned on.' : 'Tamper alerts turned off.',
                      });
                    },
                    'Tamper Protection'
                  )}
                </div>
                {expandedHelp.tamperAlerts && (
                  <p className="text-xs text-[#755364] clay-subtle px-3 py-2 rounded-xl">
                    Notifies you right away if someone tries to turn off safety filters or remove AgeGuard.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F7BFD4]">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#2E1622] shrink-0">
                    pin
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2E1622]">4-Digit Backup PIN</p>
                    <p className="text-xs text-[#755364]">Unlock fallback</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPinDigits(['', '', '', '']);
                    setPinError(null);
                    setPinHighlightMissing(false);
                    setPasscodeModalOpen(true);
                  }}
                  className="clay-charcoal text-[#FFF4F8] text-xs font-semibold px-3.5 py-2 min-h-[44px] rounded-2xl flex items-center gap-1.5 active:opacity-90 cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]">pin</span>
                  Change PIN
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F7BFD4]">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#2E1622] shrink-0">
                    file_download
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2E1622]">Family Safety Backup</p>
                    <p className="text-xs text-[#755364]">Export JSON summary</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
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
                      const blob = new Blob([summary], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'ageguard-safety-summary.json';
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                      showToast('Family safety summary downloaded.', 'file_download', 'success');
                    } catch {
                      showToast(
                        'Something went wrong. Your changes were not saved. Please try again.',
                        'error',
                        'danger'
                      );
                    }
                  }}
                  className="clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] text-xs font-semibold px-3.5 py-2 min-h-[44px] rounded-2xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">file_download</span>
                  Download
                </button>
              </div>

              <div className="bg-[#FFE6F0] border border-[#FFB3D1] p-4 rounded-2xl flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[#C21E64] text-[20px] shrink-0 mt-0.5">
                      warning
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#A61244]">
                        Disconnect Child Devices
                      </p>
                      <p className="text-xs font-semibold text-[#C21E64] mt-0.5">
                        {pairedDevicesCount === 0
                          ? '0 devices paired'
                          : `${pairedDevicesCount} ${
                              pairedDevicesCount === 1 ? 'device' : 'devices'
                            } paired`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleHelpTip('disconnectDevices')}
                    aria-label="More info about Disconnecting Devices"
                    className="text-[#C21E64] p-1 rounded-full cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">info</span>
                  </button>
                </div>
                {expandedHelp.disconnectDevices && (
                  <p className="text-xs text-[#A61244] leading-relaxed">
                    Removes all connected phones and tablets from this parent account. Each device would need to be paired again.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setWipeModalOpen(true);
                  }}
                  className="w-full sm:w-auto sm:self-start px-5 py-2.5 min-h-[44px] bg-[#C21E64] hover:bg-[#B8184B] text-[#FFF4F8] text-xs font-semibold rounded-2xl flex items-center justify-center gap-2 active:opacity-90 transition-all cursor-pointer shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">phonelink_erase</span>
                  Disconnect All Devices
                </button>
              </div>
            </div>

            {/* 4. Notification Preferences */}
            <div className="clay-card rounded-[24px] p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFE6F0] border border-[#FFB3D1] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#2E1622] text-[18px]">
                    notifications_active
                  </span>
                </div>
                <h2 className="font-display text-base font-bold text-[#2E1622]">
                  Notifications
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#755364] shrink-0">
                    notification_important
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2E1622]">Blocked Site Alerts</p>
                    <p className="text-xs text-[#755364]">
                      {realtimeAlerts ? 'Instant push alert' : 'Off'}
                    </p>
                  </div>
                </div>
                {renderToggle(
                  realtimeAlerts,
                  () => {
                    if (!ensureParentAuthorized()) return;
                    const nextVal = !realtimeAlerts;
                    setPendingSettingConfirm({
                      kind: 'toggle',
                      key: 'realtimeAlerts',
                      nextVal,
                      title: nextVal ? 'Enable instant alerts?' : 'Disable instant alerts?',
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
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F7BFD4]">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#755364] shrink-0">
                    schedule
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2E1622]">Daily Summary</p>
                    <p className="text-xs text-[#755364]">
                      {dailyDigest ? `Daily at ${digestTime}` : 'Off'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  <input
                    type="time"
                    value={digestTime}
                    onChange={(e) => {
                      if (!ensureParentAuthorized()) return;
                      const nextVal = e.target.value;
                      if (!nextVal) return;
                      setPendingSettingConfirm({
                        kind: 'select',
                        key: 'digestTime',
                        nextVal,
                        prevVal: digestTime,
                        title: 'Change daily summary time?',
                        message: `Send your daily family safety summary at ${nextVal} instead of ${digestTime}?`,
                        consequenceNote: 'Your recap will arrive at this new time each evening.',
                        toastLabel: `Daily summary time set to ${nextVal}.`,
                      });
                    }}
                    className="clay-input text-[#2E1622] text-xs font-semibold px-2.5 py-2 rounded-xl focus:outline-none tabular-nums min-h-[40px]"
                  />
                  {renderToggle(
                    dailyDigest,
                    () => {
                      if (!ensureParentAuthorized()) return;
                      const nextVal = !dailyDigest;
                      setPendingSettingConfirm({
                        kind: 'toggle',
                        key: 'dailyDigest',
                        nextVal,
                        title: nextVal ? 'Enable daily summary?' : 'Turn off daily summary?',
                        message: nextVal
                          ? `Receive a short recap at ${digestTime} each day.`
                          : 'You will stop receiving the evening family summary.',
                        consequenceNote: 'You can still check your Activity Log anytime.',
                        toastLabel: nextVal
                          ? 'Daily summary report turned on.'
                          : 'Daily summary report turned off.',
                      });
                    },
                    'Daily Summary'
                  )}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#F7BFD4]">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#755364] shrink-0">
                      wifi_off
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-[#2E1622]">Offline Text Alerts</p>
                        <button
                          type="button"
                          onClick={() => toggleHelpTip('smsFallback')}
                          aria-label="More info about Offline Text Alerts"
                          className="text-[#755364] hover:text-[#2E1622] p-1 rounded-full cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">info</span>
                        </button>
                      </div>
                      <p className="text-xs text-[#755364]">
                        {smsFallback ? 'SMS on Wi-Fi disconnect' : 'Off'}
                      </p>
                    </div>
                  </div>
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
                        consequenceNote: 'Your mobile carrier text settings remain unchanged.',
                        toastLabel: nextVal
                          ? 'Offline text alerts turned on.'
                          : 'Offline text alerts turned off.',
                      });
                    },
                    'Offline Text Alerts'
                  )}
                </div>
                {expandedHelp.smsFallback && (
                  <p className="text-xs text-[#755364] clay-subtle px-3 py-2 rounded-xl">
                    Sends a text message if a child&apos;s device disconnects from Wi-Fi.
                  </p>
                )}
              </div>
            </div>

            {/* Device Management */}
            <div className="md:col-span-2 clay-card rounded-[24px] p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFE0EC] border border-[#F7BDD3] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[#2E1622] text-[18px]">
                      devices
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-[#2E1622]">
                    Device Management
                  </h2>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFE0EC] border border-[#F7BDD3] text-[#2E1622] tabular-nums">
                  {pairedDevicesCount} Paired
                </span>
              </div>

              {childList.length === 0 ? (
                <div className="clay-subtle rounded-2xl p-4 flex items-center gap-2.5 text-xs text-[#755364]">
                  <span className="material-symbols-outlined text-[20px] shrink-0">
                    phonelink_setup
                  </span>
                  <span>
                    Add a child profile first to pair a device or run Demo Pairing.
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {childList.map((child) => {
                    const pairedRecord =
                      parentPairedDevices[child.id] ||
                      (childDevicePairing?.childId === child.id
                        ? childDevicePairing
                        : undefined);
                    const isDemo = Boolean(pairedRecord?.isDemo);
                    const deviceLabel =
                      pairedRecord?.deviceLabel || child.device || "Child's Phone";

                    return (
                      <div
                        key={child.id}
                        className="clay-subtle rounded-2xl p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <SafeImage
                            source-key={child.id}
                            src={child.photoUri || child.avatar}
                            alt={child.name}
                            className="w-11 h-11 rounded-2xl object-cover shrink-0 border border-[#F7BDD3]"
                            fallbackInitials={child.initials}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-display text-sm font-bold text-[#2E1622] truncate">
                                {child.name}
                              </p>
                              <span className="text-[11px] font-semibold text-[#755364] shrink-0 tabular-nums">
                                Age {child.age}
                              </span>
                            </div>
                            <p className="text-xs text-[#755364] truncate mt-0.5">
                              {deviceLabel}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  isDemo
                                    ? 'bg-[#FFE6F0] text-[#C21E64] border-[#FFB3D1]'
                                    : pairedRecord
                                    ? 'bg-[#FFE0EC] text-[#2E1622] border-[#F7BDD3]'
                                    : 'bg-[#FFF4F8] text-[#755364] border-[#F7BFD4]'
                                }`}
                              >
                                <span className="material-symbols-outlined text-[12px]">
                                  {isDemo
                                    ? 'phonelink_setup'
                                    : pairedRecord
                                    ? 'verified'
                                    : 'link_off'}
                                </span>
                                <span>
                                  {isDemo
                                    ? 'Demo Paired · Simulated Pairing'
                                    : pairedRecord
                                    ? `Paired · ${pairedRecord.shortCode}`
                                    : 'Not Paired Yet'}
                                </span>
                              </span>
                              {pairedRecord && (
                                <span className="text-[11px] text-[#755364] tabular-nums">
                                  Paired {formatPairingDate(pairedRecord.pairedAt)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleStartDemoPairing(child.id)}
                            className="flex-1 min-h-[44px] px-3 py-2 rounded-2xl clay-charcoal text-[#FFF4F8] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              qr_code_scanner
                            </span>
                            <span>{isDemo ? 'Run Demo Again' : 'Try Demo Pairing'}</span>
                          </button>
                          {pairedRecord && (
                            <button
                              type="button"
                              onClick={() => handleUnpairSingleDevice(child.id, child.name)}
                              className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#FFE6F0] hover:bg-[#FFD8E6] border border-[#FFB3D1] text-[#A61244] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">
                                link_off
                              </span>
                              <span>Unpair</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 5. Application Preferences */}
            <div className="clay-card rounded-[24px] p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFE0EC] border border-[#F7BDD3] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#2E1622] text-[18px]">tune</span>
                </div>
                <h2 className="font-display text-base font-bold text-[#2E1622]">
                  Preferences
                </h2>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#755364]">
                    Web Protection Mode
                  </label>
                  <button
                    type="button"
                    onClick={() => toggleHelpTip('protectionStrength')}
                    aria-label="More info about Web Protection Mode"
                    className="text-[#755364] hover:text-[#2E1622] p-1 rounded-full cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">info</span>
                  </button>
                </div>
                <div className="relative">
                  <select
                    value={protectionStrength}
                    onChange={(e) => {
                      if (!ensureParentAuthorized()) return;
                      const nextVal = e.target.value;
                      setPendingSettingConfirm({
                        kind: 'select',
                        key: 'protectionStrength',
                        nextVal,
                        prevVal: protectionStrength,
                        title: 'Change web protection mode?',
                        message: `Switch family web filtering from "${protectionStrength}" to "${nextVal}"?`,
                        consequenceNote: nextVal.includes('Light')
                          ? 'Light filtering allows more websites and only blocks adult content.'
                          : 'This updates how strictly websites are filtered across your children’s devices.',
                        toastLabel: `Web protection set to ${nextVal}.`,
                      });
                    }}
                    className="w-full appearance-none clay-input text-[#2E1622] text-xs md:text-sm px-3.5 py-2.5 min-h-[44px] rounded-2xl pr-10 focus:outline-none cursor-pointer"
                  >
                    <option value="Balanced Protection (Recommended)">
                      Balanced Protection (Recommended)
                    </option>
                    <option value="Strict Kid-Safe Only">
                      Strict Kid-Safe Only (Blocks unrated sites)
                    </option>
                    <option value="Light Teen Filtering">
                      Light Teen Filtering (Blocks adult sites only)
                    </option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#755364] pointer-events-none">
                    expand_more
                  </span>
                </div>
                {expandedHelp.protectionStrength && (
                  <p className="text-xs text-[#755364] clay-subtle px-3 py-2 rounded-xl">
                    Controls how strictly websites are filtered across your children&apos;s devices.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#755364]">
                  Adult &amp; Scam Filter
                </label>
                <div className="clay-peach px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2 min-h-[44px]">
                  <div className="flex items-center gap-2 truncate">
                    <span className="material-symbols-outlined text-[18px] text-[#2E1622] shrink-0">
                      lock
                    </span>
                    <span className="text-xs md:text-sm font-medium text-[#2E1622] truncate">
                      Always Active
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#2E1622] shrink-0">Locked On</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#755364]">
                    Device Sync Speed
                  </label>
                  <button
                    type="button"
                    onClick={() => toggleHelpTip('syncRate')}
                    aria-label="More info about Device Sync Speed"
                    className="text-[#755364] hover:text-[#2E1622] p-1 rounded-full cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">info</span>
                  </button>
                </div>
                <div className="relative">
                  <select
                    value={syncRate}
                    onChange={(e) => {
                      if (!ensureParentAuthorized()) return;
                      const nextVal = e.target.value;
                      setPendingSettingConfirm({
                        kind: 'select',
                        key: 'syncRate',
                        nextVal,
                        prevVal: syncRate,
                        title: 'Change device update speed?',
                        message: `Change sync rate to "${nextVal}"?`,
                        consequenceNote:
                          'This controls how quickly rule changes reach your children’s devices.',
                        toastLabel: `Device update speed set to ${nextVal}.`,
                      });
                    }}
                    className="w-full appearance-none clay-input text-[#2E1622] text-xs md:text-sm px-3.5 py-2.5 min-h-[44px] rounded-2xl pr-10 focus:outline-none cursor-pointer"
                  >
                    <option value="Every 2 Minutes (Recommended)">
                      Every 2 Minutes (Recommended)
                    </option>
                    <option value="Instant Updates (Uses More Battery)">
                      Instant Updates (Uses More Battery)
                    </option>
                    <option value="Every 5 Minutes (Battery Saver)">
                      Every 5 Minutes (Battery Saver)
                    </option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#755364] pointer-events-none">
                    expand_more
                  </span>
                </div>
                {expandedHelp.syncRate && (
                  <p className="text-xs text-[#755364] clay-subtle px-3 py-2 rounded-xl">
                    Controls how fast rule changes reach your children&apos;s devices.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F7BFD4]">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#755364] shrink-0">
                    slideshow
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2E1622]">Welcome Tour</p>
                    <p className="text-xs text-[#755364]">3-step guide</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    showToast('Opening AgeGuard welcome tour...', 'auto_awesome');
                    resetOnboarding();
                  }}
                  className="clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] text-xs font-semibold px-3.5 py-2 min-h-[44px] rounded-2xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px] text-[#2E1622]">
                    slideshow
                  </span>
                  Replay Tour
                </button>
              </div>
            </div>

            {/* 6. Help and Support + 7. Sign Out */}
            <div className="flex flex-col gap-5">
              <div className="clay-card rounded-[24px] p-4 md:p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFE6F0] border border-[#FFB3D1] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[#2E1622] text-[18px]">
                      help_outline
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-[#2E1622]">
                    Help &amp; Support
                  </h2>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#2E1622]">Parent Guide</p>
                    <p className="text-xs text-[#755364]">FAQs &amp; protection info</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHelpSheetOpen(true)}
                    className="clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] text-xs font-semibold px-3.5 py-2 min-h-[44px] rounded-2xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px] text-[#2E1622]">
                      menu_book
                    </span>
                    View Guide
                  </button>
                </div>
              </div>

              <div className="clay-card rounded-[24px] p-4 md:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FFE6F0] border border-[#FFB3D1] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[#C21E64] text-[18px]">
                        logout
                      </span>
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-[#2E1622]">Sign Out</h2>
                      <p className="text-xs text-[#755364]">Lock parent session</p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSignOutConfirmOpen(true)}
                  className="w-full py-2.5 min-h-[46px] bg-[#FFE6F0] hover:bg-[#FFD8E6] border border-[#FFB3D1] text-[#A61244] text-xs font-semibold rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  Sign Out of Parent Account
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Help & Support Guide Modal */}
      {helpSheetOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpSheetOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#2E1622]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-[#FFF4F8] clay-card w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#F7BFD4]">
              <h3 className="font-display text-base font-bold text-[#2E1622]">
                Help &amp; Protection Guide
              </h3>
              <button
                type="button"
                onClick={() => setHelpSheetOpen(false)}
                className="p-1.5 rounded-full text-[#755364] hover:bg-[#FFE0EC] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="space-y-3">
              {HELP_ITEMS.map((item) => (
                <div
                  key={item.q}
                  className="p-3.5 rounded-2xl clay-subtle"
                >
                  <p className="text-xs font-bold text-[#2E1622]">{item.q}</p>
                  <p className="text-xs text-[#755364] mt-1 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setHelpSheetOpen(false)}
              className="w-full clay-charcoal text-[#FFF4F8] py-2.5 min-h-[46px] rounded-2xl text-xs font-semibold cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Edit Parent Profile Modal */}
      {editProfileOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditProfileOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#2E1622]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveGuardianProfile}
            noValidate
            className="bg-[#FFF4F8] clay-card w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2E1622]">
                Edit Your Account Details
              </h3>
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="p-1.5 rounded-full text-[#755364] hover:bg-[#FFE0EC] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {profileFormError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs text-[#A61244] font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5 text-[#C21E64]">error</span>
                <span>{profileFormError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#755364] block mb-1">
                  Your Name <span className="text-[#C21E64]">*</span>
                </label>
                <input
                  type="text"
                  value={draftName}
                  aria-invalid={Boolean(profileMissingFields.name)}
                  onChange={(e) => {
                    setDraftName(e.target.value);
                    if (profileFormError) setProfileFormError(null);
                    if (profileMissingFields.name) {
                      setProfileMissingFields((prev) => ({ ...prev, name: false }));
                    }
                  }}
                  className={`w-full h-11 px-3 rounded-2xl text-sm text-[#2E1622] focus:outline-none transition-colors ${
                    profileMissingFields.name
                      ? 'bg-[#FFE6F0] border-2 border-[#C21E64]'
                      : 'clay-input focus:ring-2 focus:ring-[#FFB3D1]'
                  }`}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#755364] block mb-1">
                  Your Email Address <span className="text-[#C21E64]">*</span>
                </label>
                <input
                  type="email"
                  value={draftEmail}
                  aria-invalid={Boolean(profileMissingFields.email)}
                  onChange={(e) => {
                    setDraftEmail(e.target.value);
                    if (profileFormError) setProfileFormError(null);
                    if (profileMissingFields.email) {
                      setProfileMissingFields((prev) => ({ ...prev, email: false }));
                    }
                  }}
                  className={`w-full h-11 px-3 rounded-2xl text-sm text-[#2E1622] focus:outline-none transition-colors ${
                    profileMissingFields.email
                      ? 'bg-[#FFE6F0] border-2 border-[#C21E64]'
                      : 'clay-input focus:ring-2 focus:ring-[#FFB3D1]'
                  }`}
                />
              </div>
            </div>
            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="flex-1 clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 clay-charcoal text-[#FFF4F8] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPasswordModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#2E1622]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSavePassword}
            noValidate
            className="bg-[#FFF4F8] clay-card w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2E1622]">
                Change Parent Password
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="p-1.5 rounded-full text-[#755364] hover:bg-[#FFE0EC] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs text-[#A61244] font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5 text-[#C21E64]">error</span>
                <span>{passwordError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#755364] block mb-1">
                  New Password (6+ characters)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  placeholder="Enter new password"
                  className="w-full h-11 px-3 rounded-2xl text-sm text-[#2E1622] clay-input focus:outline-none focus:ring-2 focus:ring-[#FFB3D1]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#755364] block mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  placeholder="Re-enter new password"
                  className="w-full h-11 px-3 rounded-2xl text-sm text-[#2E1622] clay-input focus:outline-none focus:ring-2 focus:ring-[#FFB3D1]"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="flex-1 clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 clay-charcoal text-[#FFF4F8] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Update 4-Digit PIN Modal */}
      {passcodeModalOpen && (
        <div
          id="passcode-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPasscodeModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#2E1622]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-[#FFF4F8] clay-card w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2E1622]">
                Change 4-Digit Parent PIN
              </h3>
              <button
                type="button"
                onClick={() => setPasscodeModalOpen(false)}
                className="p-1.5 rounded-full text-[#755364] hover:bg-[#FFE0EC] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <p className="text-xs text-[#755364]">
              Enter 4 numbers you can easily remember (but your kids cannot guess).
            </p>

            {pinError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs text-[#A61244] font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5 text-[#C21E64]">error</span>
                <span>{pinError}</span>
              </div>
            )}

            <div className="flex justify-center gap-3 py-2">
              {pinDigits.map((digit, idx) => {
                const isMissing = pinHighlightMissing && !digit;
                return (
                  <input
                    key={idx}
                    ref={(el) => {
                      pinRefs.current[idx] = el;
                    }}
                    type="password"
                    maxLength={1}
                    inputMode="numeric"
                    aria-label={`PIN digit ${idx + 1}`}
                    aria-invalid={isMissing}
                    value={digit}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(-1);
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
                    className={`w-12 h-14 text-center font-display text-xl font-bold rounded-2xl text-[#2E1622] focus:outline-none transition-colors ${
                      isMissing
                        ? 'bg-[#FFE6F0] border-2 border-[#C21E64]'
                        : 'clay-input focus:ring-2 focus:ring-[#FFB3D1]'
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={() => setPasscodeModalOpen(false)}
                className="flex-1 clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePin}
                className="flex-1 clay-charcoal text-[#FFF4F8] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
              >
                Save New PIN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verify Phone (Simulated OTP) Modal */}
      {phoneModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPhoneModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#2E1622]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-[#FFF4F8] clay-card w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2E1622]">
                Verify Phone (Simulated OTP)
              </h3>
              <button
                type="button"
                onClick={() => setPhoneModalOpen(false)}
                className="p-1.5 rounded-full text-[#755364] hover:bg-[#FFE0EC] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <p className="text-xs text-[#755364] leading-relaxed">
              Generates a temporary 6-digit verification code locally on this device. No real SMS message is sent.
            </p>

            {phoneModalError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs text-[#A61244] font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5 text-[#C21E64]">error</span>
                <span>{phoneModalError}</span>
              </div>
            )}

            {phoneModalNotice && !phoneModalError && (
              <div className="p-3 rounded-2xl clay-peach text-xs text-[#2E1622] font-semibold flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                  mark_email_read
                </span>
                <span>{phoneModalNotice}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-[#755364] block mb-1">
                Mobile Phone Number
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="tel"
                  value={draftPhone}
                  onChange={(e) => {
                    if (draftPhone) clearSimulatedPhoneOtp(draftPhone);
                    setDraftPhone(e.target.value);
                    setPhoneOtpSent(false);
                    setPhoneDemoCode(null);
                    setPhoneOtpExpiresAt(null);
                    setPhoneOtpCode('');
                    setPhoneCooldown(0);
                    setPhoneModalError(null);
                    setPhoneModalNotice(null);
                  }}
                  placeholder="+1 555 234 5678"
                  className="flex-1 min-w-0 h-11 px-3 rounded-2xl text-sm text-[#2E1622] clay-input focus:outline-none focus:ring-2 focus:ring-[#FFB3D1]"
                />
                <button
                  type="button"
                  disabled={phoneCooldown > 0}
                  onClick={handleSendSettingsOtp}
                  className="h-11 px-3 rounded-2xl clay-peach text-[#2E1622] text-xs font-semibold shrink-0 disabled:opacity-55 cursor-pointer"
                >
                  {phoneCooldown > 0
                    ? `${phoneCooldown}s`
                    : phoneOtpSent
                    ? 'Resend'
                    : 'Send Code'}
                </button>
              </div>
            </div>

            {phoneOtpSent && phoneDemoCode && (
              <div className="p-3 rounded-2xl clay-peach flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#2E1622]">Simulated OTP Code</span>
                  <span className={phoneOtpSecondsLeft > 0 ? 'text-[#2E1622]' : 'text-[#C21E64]'}>
                    {phoneOtpSecondsLeft > 0
                      ? `Valid ${Math.floor(phoneOtpSecondsLeft / 60)}:${(
                          phoneOtpSecondsLeft % 60
                        )
                          .toString()
                          .padStart(2, '0')}`
                      : 'Expired'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-display text-lg font-bold tracking-[0.2em] text-[#2E1622]">
                    {phoneDemoCode.slice(0, 3)} {phoneDemoCode.slice(3)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneOtpCode(phoneDemoCode);
                        setPhoneModalError(null);
                      }}
                      className="px-2.5 py-1 rounded-xl clay-charcoal text-[#FFF4F8] text-[11px] font-semibold cursor-pointer"
                    >
                      Use Code
                    </button>
                    {phoneOtpSecondsLeft > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = expireSimulatedPhoneOtpForTesting(draftPhone);
                          if (res.ok) {
                            setPhoneOtpExpiresAt(res.expiresAt || Date.now() - 1000);
                            setPhoneOtpSecondsLeft(0);
                            setPhoneModalError(
                              'Simulated code expired for testing. Click Verify & Save to test expired-code handling.'
                            );
                          }
                        }}
                        className="px-2 py-1 rounded-xl clay-subtle text-[#2E1622] text-[11px] font-semibold cursor-pointer"
                      >
                        Test Expiry
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {phoneOtpSent && (
              <div>
                <label className="text-xs font-semibold text-[#755364] block mb-1">
                  Enter 6-Digit Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={phoneOtpCode}
                  onChange={(e) => {
                    setPhoneOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (phoneModalError) setPhoneModalError(null);
                  }}
                  placeholder="123456"
                  className="w-full h-11 px-3 rounded-2xl text-sm font-bold tracking-widest text-[#2E1622] clay-input focus:outline-none focus:ring-2 focus:ring-[#FFB3D1]"
                />
              </div>
            )}

            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={() => setPhoneModalOpen(false)}
                className="flex-1 clay-subtle hover:bg-[#FFE0EC] text-[#2E1622] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              {phoneOtpSent && (
                <button
                  type="button"
                  onClick={handleVerifySettingsOtp}
                  className="flex-1 clay-charcoal text-[#FFF4F8] py-2.5 min-h-[44px] rounded-2xl text-xs font-semibold cursor-pointer"
                >
                  Verify &amp; Save
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialogs */}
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

      <NavigationBar activeTab="settings" elementType="anchor" />
    </div>
  );
};
