import React, { useRef, useState } from 'react';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NavigationBar } from '../components/NavigationBar';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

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

export const GuardianSettings: React.FC = () => {
  const {
    guardianAccount,
    updateGuardianProfile,
    restoreGuardianAccount,
    disconnectAllDevices,
    ensureParentAuthorized,
    signOut,
    showToast,
  } = useApp();

  const [biometricLaunch, setBiometricLaunch] = useState(true);
  const [tamperAlerts, setTamperAlerts] = useState(true);
  const [realtimeAlerts, setRealtimeAlerts] = useState(true);
  const [dailyDigest, setDailyDigest] = useState(true);
  const [digestTime, setDigestTime] = useState('20:00');
  const [smsFallback, setSmsFallback] = useState(true);
  const [protectionStrength, setProtectionStrength] = useState('Balanced Protection (Recommended)');
  const [syncRate, setSyncRate] = useState('Every 2 Minutes (Recommended)');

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

  const [pendingSettingConfirm, setPendingSettingConfirm] =
    useState<PendingSettingConfirm | null>(null);
  const [wipeModalOpen, setWipeModalOpen] = useState(false);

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
    key:
      | 'biometricLaunch'
      | 'tamperAlerts'
      | 'realtimeAlerts'
      | 'dailyDigest'
      | 'smsFallback'
      | 'protectionStrength'
      | 'syncRate'
      | 'digestTime',
    val: boolean | string
  ) => {
    switch (key) {
      case 'biometricLaunch':
        setBiometricLaunch(Boolean(val));
        break;
      case 'tamperAlerts':
        setTamperAlerts(Boolean(val));
        break;
      case 'realtimeAlerts':
        setRealtimeAlerts(Boolean(val));
        break;
      case 'dailyDigest':
        setDailyDigest(Boolean(val));
        break;
      case 'smsFallback':
        setSmsFallback(Boolean(val));
        break;
      case 'protectionStrength':
        setProtectionStrength(String(val));
        break;
      case 'syncRate':
        setSyncRate(String(val));
        break;
      case 'digestTime':
        setDigestTime(String(val));
        break;
    }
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

  const renderToggle = (checked: boolean, onChange: () => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`Toggle ${label}`}
      onClick={onChange}
      className={`relative w-12 h-7 rounded-full transition-colors duration-200 focus:outline-none cursor-pointer shrink-0 ${
        checked ? 'bg-on-tertiary-container' : 'bg-outline-variant'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform duration-200 mt-1 ml-0.5 ${
          checked ? 'translate-x-6' : 'translate-x-0.5'
        }`}
      />
    </button>
  );

  return (
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      {/* Unified Top Sticky Header */}
      <AppHeader title="AgeGuard" subtitle="Parent Settings" />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden pb-10 pt-5 bg-surface scroll-smooth">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Title & Status */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-2xl md:text-3xl font-bold text-on-surface tracking-tight">
                Parent Settings
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                <span className="material-symbols-outlined text-[15px]">verified_user</span>
                Account Verified
              </span>
            </div>
            <p className="text-xs md:text-sm text-on-surface-variant">
              Manage your parent account, sign-in PIN, and family alerts in plain, simple steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Parent Profile Card */}
            <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container/70 p-4 md:p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <SafeImage
                    src={ASSETS.sarahAvatar}
                    alt={guardianAccount.name}
                    className="w-14 h-14 rounded-full object-cover shadow-sm"
                    fallbackInitials="SJ"
                  />
                  <span className="absolute bottom-0 right-0 w-5 h-5 bg-on-tertiary-container rounded-full flex items-center justify-center text-white">
                    <span className="material-symbols-outlined text-[13px]">verified</span>
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-on-surface truncate">
                    {guardianAccount.name}
                  </h2>
                  <p className="text-xs font-semibold text-secondary">Main Parent Account</p>
                  <p className="text-xs text-on-surface-variant truncate">{guardianAccount.email}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-surface-container">
                <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-semibold">
                  <span className="material-symbols-outlined text-[16px]">shield</span>
                  <span>Your parent account is verified</span>
                </div>
                <div className="flex items-center gap-2">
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
                    className="bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold px-3 py-2 min-h-[40px] rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      showToast('Signed out — enter your password or Face ID to come back', 'logout');
                      signOut();
                    }}
                    className="bg-surface-container-low hover:bg-error-container/40 text-error text-xs font-semibold px-3 py-2 min-h-[40px] rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">logout</span>
                    Lock App
                  </button>
                </div>
              </div>
            </div>

            {/* Sign-In & App Security */}
            <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container/70 p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary-container text-[20px]">
                  fingerprint
                </span>
                <h2 className="font-display text-base font-bold text-on-surface">
                  Sign-In &amp; App Security
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    Ask for Face ID When Opening App
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Keeps children from opening parent settings on your phone
                  </p>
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

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    Protect App From Being Removed
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Alerts you if someone tries to turn off safety filters
                  </p>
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

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">4-Digit Parent Backup PIN</p>
                  <p className="text-xs text-on-surface-variant">
                    Used when Face ID is unavailable
                  </p>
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
                  className="bg-primary-container text-on-primary text-xs font-semibold px-3.5 py-2 min-h-[40px] rounded-xl flex items-center gap-1.5 active:opacity-90 cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]">pin</span>
                  Change PIN
                </button>
              </div>

              <div className="bg-surface-container-low p-3 rounded-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-secondary text-[22px]">
                    phonelink_lock
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-on-surface">Extra Sign-In Protection</p>
                    <p className="text-[11px] text-on-surface-variant">
                      Text code backup is turned on
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-800">Active</span>
              </div>
            </div>

            {/* Alerts & Daily Reports */}
            <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container/70 p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary-container text-[20px]">
                  notifications_active
                </span>
                <h2 className="font-display text-base font-bold text-on-surface">
                  Alerts &amp; Daily Summary
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    Instant Alerts When Blocked
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Notify me right away when a child tries to open a blocked site
                  </p>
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

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">Daily Summary Report</p>
                  <p className="text-xs text-on-surface-variant">
                    Short daily recap of screen time &amp; requests
                  </p>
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
                    className="bg-surface-container text-on-surface text-xs font-semibold px-2.5 py-1.5 rounded-lg focus:outline-none tabular-nums"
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

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    Text Alert if Device Goes Offline
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Send a text message if a child&apos;s device disconnects from Wi-Fi
                  </p>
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
            </div>

            {/* Safe Internet & Filtering */}
            <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container/70 p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary-container text-[20px]">
                  shield
                </span>
                <h2 className="font-display text-base font-bold text-on-surface">
                  Safe Internet Filtering
                </h2>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Web Protection Mode
                </label>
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
                        consequenceNote:
                          nextVal.includes('Light')
                            ? 'Light filtering allows more websites and only blocks adult content.'
                            : 'This updates how strictly websites are filtered across your children’s devices.',
                        toastLabel: `Web protection set to ${nextVal}.`,
                      });
                    }}
                    className="w-full appearance-none bg-surface-container-low text-on-surface text-xs md:text-sm px-3.5 py-2.5 rounded-xl pr-10 focus:outline-none cursor-pointer"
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
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">
                    expand_more
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Family Web Safety Filter
                </label>
                <div className="bg-surface-container-low px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="material-symbols-outlined text-[18px] text-on-tertiary-container shrink-0">
                      lock
                    </span>
                    <span className="text-xs md:text-sm text-on-surface truncate">
                      Family Safe Filter (Adult &amp; Scam Sites Blocked)
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-800 shrink-0">On</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">
                  How Often Devices Update
                </label>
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
                    className="w-full appearance-none bg-surface-container-low text-on-surface text-xs md:text-sm px-3.5 py-2.5 rounded-xl pr-10 focus:outline-none cursor-pointer"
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
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">
                    expand_more
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy & Reset Options */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container/70 p-4 md:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary-container text-[20px]">
                privacy_tip
              </span>
              <h2 className="font-display text-base font-bold text-on-surface">
                Privacy &amp; Device Reset
              </h2>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-surface">
                  Download Family Safety Summary
                </p>
                <p className="text-xs text-on-surface-variant">
                  Save a copy of your family&apos;s safety settings and blocked items
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    const summary = JSON.stringify(
                      {
                        account: guardianAccount.email,
                        biometricLaunch,
                        tamperAlerts,
                        protectionStrength,
                        syncRate,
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
                className="bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold px-3.5 py-2 min-h-[40px] rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">file_download</span>
                Download
              </button>
            </div>

            <div className="bg-error-container/30 p-4 rounded-xl flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-error text-[22px] shrink-0 mt-0.5">
                  warning
                </span>
                <div>
                  <p className="text-sm font-semibold text-on-error-container">
                    Disconnect All Child Devices
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                    Removes all connected phones and tablets from this parent account. This cannot be
                    undone automatically — each device would need to be paired again.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!ensureParentAuthorized()) return;
                  setWipeModalOpen(true);
                }}
                className="w-full sm:w-auto sm:self-start px-5 py-2.5 min-h-[44px] bg-error text-on-error text-xs font-semibold rounded-xl flex items-center justify-center gap-2 active:opacity-90 transition-opacity cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">phonelink_erase</span>
                Disconnect All Devices
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Edit Parent Profile Modal with Missing-Field Highlighting & Validation */}
      {editProfileOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditProfileOpen(false);
          }}
          className="fixed inset-0 z-50 bg-primary-container/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveGuardianProfile}
            noValidate
            className="bg-surface-container-lowest w-full max-w-sm rounded-t-3xl sm:rounded-2xl p-5 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-on-surface">
                Edit Your Account Details
              </h3>
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="p-1.5 rounded-full text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {profileFormError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-error-container/50 border border-error/25 text-xs text-error font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
                <span>{profileFormError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-on-surface-variant block mb-1">
                  Your Name <span className="text-red-600">*</span>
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
                  className={`w-full h-11 px-3 rounded-xl text-sm text-on-surface focus:outline-none transition-colors ${
                    profileMissingFields.name
                      ? 'bg-red-50 border-2 border-red-500 ring-2 ring-red-200'
                      : 'bg-surface-container-low border border-transparent focus:ring-2 focus:ring-primary-container'
                  }`}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface-variant block mb-1">
                  Your Email Address <span className="text-red-600">*</span>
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
                  className={`w-full h-11 px-3 rounded-xl text-sm text-on-surface focus:outline-none transition-colors ${
                    profileMissingFields.email
                      ? 'bg-red-50 border-2 border-red-500 ring-2 ring-red-200'
                      : 'bg-surface-container-low border border-transparent focus:ring-2 focus:ring-primary-container'
                  }`}
                />
              </div>
            </div>
            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="flex-1 bg-surface-container text-on-surface py-2.5 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-primary-container text-on-primary py-2.5 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Update 4-Digit PIN Modal with Missing-Digit Highlighting */}
      {passcodeModalOpen && (
        <div
          id="passcode-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPasscodeModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-primary-container/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-surface-container-lowest w-full max-w-sm rounded-t-3xl sm:rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-on-surface">
                Change 4-Digit Parent PIN
              </h3>
              <button
                type="button"
                onClick={() => setPasscodeModalOpen(false)}
                className="p-1.5 rounded-full text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Enter 4 numbers you can easily remember (but your kids cannot guess).
            </p>

            {pinError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-error-container/50 border border-error/25 text-xs text-error font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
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
                    className={`w-12 h-14 text-center font-display text-xl font-bold rounded-xl focus:outline-none transition-colors ${
                      isMissing
                        ? 'bg-red-50 border-2 border-red-500 ring-2 ring-red-200'
                        : 'bg-surface-container border border-transparent focus:ring-2 focus:ring-primary-container'
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={() => setPasscodeModalOpen(false)}
                className="flex-1 bg-surface-container text-on-surface py-2.5 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePin}
                className="flex-1 bg-primary-container text-on-primary py-2.5 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Save New PIN
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* Parental Settings Toggle / Dropdown Confirmation Dialog */}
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

      {/* Unified Bottom Sticky Navigation Bar */}
      <NavigationBar activeTab="settings" elementType="anchor" />
    </div>
  );
};
