import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContentCheckerCard } from '../components/ContentCheckerCard';
import { DemoPairingSimulator } from '../components/DemoPairingSimulator';
import { EmptyState } from '../components/EmptyState';
import { NavigationBar } from '../components/NavigationBar';
import { PairChildQrModal } from '../components/PairChildQrModal';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { ChildGender, GuardrailSettings, LinkedOnlineAccount, TimeLimits } from '../types';
import { compressImageFileToDataUrl } from '../utils/profilePhoto';

const GENDER_OPTIONS: ChildGender[] = [
  'Prefer not to say',
  'Girl',
  'Boy',
  'Non-binary',
];

const TIER_OPTIONS = [
  {
    value: 'Junior Guard (6–9 yrs)',
    label: 'Ages 6–9 (Young Child)',
    hint: 'Only kid-friendly apps and learning sites allowed',
  },
  {
    value: 'Pre-Teen Guard (10–11 yrs)',
    label: 'Ages 10–11 (Pre-Teen)',
    hint: 'Social media & mature games blocked automatically',
  },
  {
    value: 'Teen Guard (12–14 yrs)',
    label: 'Ages 12–14 (Early Teen)',
    hint: 'Blocks 16+ apps, adult sites, and unmoderated chat',
  },
  {
    value: 'Youth Guard (15–17 yrs)',
    label: 'Ages 15–17 (Older Teen)',
    hint: 'Blocks explicit adult sites and harmful apps',
  },
];

type PendingProfileConfirm =
  | { type: 'save-edit' }
  | { type: 'delete-child' }
  | { type: 'disconnect-pairing'; deviceLabel: string; shortCode: string }
  | { type: 'toggle-guardrail'; key: keyof GuardrailSettings; title: string; nextVal: boolean }
  | { type: 'save-limits'; nextLimits: TimeLimits }
  | { type: 'remove-account'; account: LinkedOnlineAccount }
  | { type: 'toggle-lock'; nextLocked: boolean }
  | null;

export const ChildProfileManagement: React.FC = () => {
  const {
    navigate,
    selectedChild,
    setSelectedChild,
    childProfiles,
    updateChildProfile,
    restoreChildSnapshot,
    deleteChildProfile,
    restoreDeletedChild,
    loadSampleFamilyData,
    addLinkedAccount,
    updateLinkedAccount,
    removeLinkedAccount,
    restoreLinkedAccount,
    lockedChildren,
    setChildLocked,
    guardrails,
    toggleGuardrail,
    setGuardrailsForChild,
    overrideMinutes,
    addOverrideMinutes,
    clearOverrideMinutes,
    timeLimits,
    updateTimeLimits,
    activities,
    pushActivity,
    removeActivityById,
    activePairingTokens,
    parentPairedDevices,
    generatePairingTokenForChild,
    completeDemoPairingForChild,
    unpairChildDevice,
    restorePairedDevice,
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const childList = Object.values(childProfiles);
  const profile = childProfiles[selectedChild] || childList[0];
  const activeChildId = profile?.id ?? '';
  const pairedRecord = activeChildId ? parentPairedDevices[activeChildId] : undefined;

  const editPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [syncText, setSyncText] = useState('Checked 2m ago');
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [fineTuneModalOpen, setFineTuneModalOpen] = useState(false);
  const [qrModalChildId, setQrModalChildId] = useState<string | null>(null);
  const [demoChildId, setDemoChildId] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingProfileConfirm>(null);
  const [childDropdownOpen, setChildDropdownOpen] = useState(false);

  useEffect(() => {
    if (!childDropdownOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setChildDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [childDropdownOpen]);

  // Editable Profile State + Inline Error
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile?.name ?? '');
  const [draftAge, setDraftAge] = useState(profile ? String(profile.age) : '10');
  const [draftGender, setDraftGender] = useState<string>(profile?.gender || 'Prefer not to say');
  const [draftPhotoUri, setDraftPhotoUri] = useState<string | undefined>(profile?.photoUri);
  const [draftDevice, setDraftDevice] = useState(profile?.device ?? '');
  const [draftTier, setDraftTier] = useState(profile?.tier ?? 'Pre-Teen Guard (10–11 yrs)');
  const [editProfileError, setEditProfileError] = useState<string | null>(null);
  const [editMissingFields, setEditMissingFields] = useState<{
    name?: boolean;
    age?: boolean;
    device?: boolean;
  }>({});

  // Add Linked Account Modal State + Inline Error
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [newPlatform, setNewPlatform] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newCategory, setNewCategory] = useState('Education');
  const [newStatus, setNewStatus] = useState<LinkedOnlineAccount['status']>('Monitored');
  const [addAccountError, setAddAccountError] = useState<string | null>(null);
  const [addAccountMissing, setAddAccountMissing] = useState<{
    platform?: boolean;
    handle?: boolean;
  }>({});

  const currentLimits = timeLimits[activeChildId] || { social: 30, games: 60, web: 60 };
  const [draftLimits, setDraftLimits] = useState(currentLimits);

  const handleOpenAddChild = () => {
    if (!ensureParentAuthorized()) return;
    navigate('add-child', 'push');
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await compressImageFileToDataUrl(file);
    if (res.ok && res.uri) {
      setDraftPhotoUri(res.uri);
      showToast('Profile photo ready. Tap Save Changes to keep it.', 'photo_camera', 'success');
    } else if (res.error) {
      setEditProfileError(res.error);
      showToast(res.error, 'photo_library', 'danger');
    }
  };

  const openEditProfile = () => {
    if (!profile) return;
    if (!ensureParentAuthorized()) return;
    setDraftName(profile.name);
    setDraftAge(String(profile.age));
    setDraftGender(profile.gender || 'Prefer not to say');
    setDraftPhotoUri(profile.photoUri);
    setDraftDevice(profile.device);
    setDraftTier(profile.tier);
    setEditProfileError(null);
    setEditMissingFields({});
    setIsEditingProfile(true);
  };

  const handleEditFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = draftName.trim();
    const trimmedDevice = draftDevice.trim();
    const parsedAge = parseInt(draftAge, 10);

    const missing = {
      name: !trimmedName,
      age: !draftAge.trim() || Number.isNaN(parsedAge),
      device: !trimmedDevice,
    };

    if (missing.name || missing.age || missing.device) {
      setEditMissingFields(missing);
      setEditProfileError('Please complete all required fields before continuing.');
      return;
    }

    if (trimmedName.length < 2) {
      setEditMissingFields({ name: true });
      setEditProfileError('Please enter your child’s name (at least 2 letters).');
      return;
    }
    if (parsedAge < 3 || parsedAge > 18) {
      setEditMissingFields({ age: true });
      setEditProfileError('Please enter a valid age between 3 and 18.');
      return;
    }

    const duplicate = childList.some(
      (c) =>
        c.id !== activeChildId &&
        c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      setEditMissingFields({ name: true });
      setEditProfileError('This profile already exists.');
      return;
    }

    setEditMissingFields({});
    setEditProfileError(null);
    setPendingConfirm({ type: 'save-edit' });
  };

  const executeConfirmedEdit = () => {
    if (!profile) return;
    const parsedAge = parseInt(draftAge, 10);
    const res = updateChildProfile(activeChildId, {
      name: draftName.trim(),
      age: parsedAge,
      gender: draftGender === 'Prefer not to say' ? undefined : draftGender,
      photoUri: draftPhotoUri,
      device: draftDevice.trim(),
      tier: draftTier,
    });
    setPendingConfirm(null);

    if (!res.ok || !res.previousProfile) {
      setEditProfileError(
        res.error || 'Something went wrong. Your changes were not saved. Please try again.'
      );
      showToast(
        res.error || 'Something went wrong. Your changes were not saved. Please try again.',
        'error',
        'danger'
      );
      return;
    }

    const prevProfile = res.previousProfile;
    setIsEditingProfile(false);
    showToast(
      'Profile updated successfully.',
      'check_circle',
      'success',
      {
        label: 'UNDO',
        onUndo: () => {
          restoreChildSnapshot(prevProfile);
          showToast('Changes successfully reversed.', 'undo', 'success');
        },
      }
    );
  };

  const executeConfirmedDeleteChild = () => {
    const res = deleteChildProfile(activeChildId);
    setPendingConfirm(null);

    if (!res.ok || !res.snapshot) {
      showToast(
        res.error || 'Something went wrong. Your changes were not saved. Please try again.',
        'error',
        'danger'
      );
      return;
    }

    const snapshot = res.snapshot;
    showToast(
      'Child profile deleted.',
      'delete',
      'default',
      {
        label: 'UNDO',
        onUndo: () => {
          restoreDeletedChild(snapshot);
          showToast('Profile successfully restored.', 'restore', 'success');
        },
      }
    );
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureParentAuthorized()) return;
    const missing = {
      platform: !newPlatform.trim(),
      handle: !newHandle.trim(),
    };
    if (missing.platform || missing.handle) {
      setAddAccountMissing(missing);
      setAddAccountError('Please complete all required fields before continuing.');
      return;
    }

    const res = addLinkedAccount(activeChildId, {
      platform: newPlatform.trim(),
      handle: newHandle.trim(),
      category: newCategory,
      status: newStatus,
    });

    if (!res.ok || !res.account) {
      setAddAccountMissing({ platform: true, handle: true });
      setAddAccountError(
        res.error || 'Something went wrong. Your changes were not saved. Please try again.'
      );
      return;
    }

    const addedAcc = res.account;
    setAddAccountMissing({});
    setAddAccountError(null);
    setNewPlatform('');
    setNewHandle('');
    setAddAccountOpen(false);

    showToast(
      `Added ${addedAcc.platform} for ${profile?.name.split(' ')[0] || 'child'}.`,
      'link',
      'success',
      {
        label: 'UNDO',
        onUndo: () => {
          removeLinkedAccount(activeChildId, addedAcc.id);
          showToast(`Removed ${addedAcc.platform}.`, 'undo');
        },
      }
    );
  };

  const openFineTune = () => {
    if (!ensureParentAuthorized()) return;
    setDraftLimits(timeLimits[activeChildId] || { social: 30, games: 60, web: 60 });
    setFineTuneModalOpen(true);
  };

  const activeGuardrails = guardrails[activeChildId] || {
    social: true,
    games: true,
    web: true,
    ai: true,
  };
  const activeCount = Object.values(activeGuardrails).filter(Boolean).length;
  const activeOverride = overrideMinutes[activeChildId] || 0;

  const childRecentChecks = useMemo(
    () =>
      activeChildId
        ? activities.filter((a) => a.childId === activeChildId).slice(0, 3)
        : [],
    [activities, activeChildId]
  );

  const overrideUntilString = useMemo(() => {
    if (activeOverride <= 0) return '';
    const d = new Date();
    d.setMinutes(d.getMinutes() + activeOverride);
    const hrs = d.getHours();
    const mins = d.getMinutes();
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    const h12 = hrs % 12 || 12;
    const mPad = mins < 10 ? `0${mins}` : `${mins}`;
    return `${h12}:${mPad} ${ampm}`;
  }, [activeOverride]);

  const handleSync = () => {
    if (!profile) return;
    setSyncing(true);
    setSyncText('Checking...');
    window.setTimeout(() => {
      setSyncing(false);
      setSyncText('Checked just now');
      showToast(
        `Safety rules updated on ${profile.name.split(' ')[0]}’s device`,
        'cloud_done',
        'success'
      );
    }, 600);
  };

  const formatTimeLabel = (mins: number) => {
    if (mins === 0) return '0 mins (Blocked)';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} mins / day`;
    if (m === 0) return `${h}h / day`;
    return `${h}h ${m}m / day`;
  };

  const formatCompactLimit = (mins: number) => {
    if (mins === 0) return 'Blocked';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const guardrailItems: Array<{
    key: keyof GuardrailSettings;
    title: string;
    tag: string;
    desc: string;
    icon: string;
    iconBg: string;
  }> = [
    {
      key: 'social',
      title: 'Social Media Apps',
      tag: '13+ Only',
      desc: 'TikTok, Discord, Snapchat',
      icon: 'groups',
      iconBg: 'bg-[#FFE0EC] text-[#2E1622]',
    },
    {
      key: 'games',
      title: 'Mature Games & Spending',
      tag: '16+ Blocked',
      desc: '16+ games & purchases',
      icon: 'sports_esports',
      iconBg: 'bg-[#FFE6F0] text-[#C21E64]',
    },
    {
      key: 'web',
      title: 'Safe Web Browsing',
      tag: 'SafeSearch',
      desc: 'SafeSearch & adult filter',
      icon: 'travel_explore',
      iconBg: 'bg-[#FFF0F6] text-[#2E1622] border border-[#F7BFD4]',
    },
    {
      key: 'ai',
      title: 'AI Chat Safety',
      tag: 'Protected',
      desc: 'Unfiltered AI chatbots',
      icon: 'smart_toy',
      iconBg: 'bg-[#FFE6F0] text-[#A61244]',
    },
  ];

  const isChildLocked = Boolean(lockedChildren[activeChildId]);
  const childFirstName = profile ? profile.name.split(' ')[0] : 'Child';

  const cycleAccountStatus = (acc: LinkedOnlineAccount) => {
    if (!ensureParentAuthorized()) return;
    const prevStatus = acc.status;
    const order: LinkedOnlineAccount['status'][] = ['Verified', 'Monitored', 'Restricted'];
    const nextStatus = order[(order.indexOf(acc.status) + 1) % order.length];
    updateLinkedAccount(activeChildId, acc.id, { status: nextStatus });
    const friendly =
      nextStatus === 'Verified'
        ? 'Trusted'
        : nextStatus === 'Monitored'
        ? 'Watched'
        : 'Blocked';
    showToast(
      `${acc.platform} changed to "${friendly}".`,
      'manage_accounts',
      'success',
      {
        label: 'UNDO',
        onUndo: () => {
          updateLinkedAccount(activeChildId, acc.id, { status: prevStatus });
          showToast(`${acc.platform} access rule restored.`, 'undo', 'success');
        },
      }
    );
  };

  const statusDisplayLabel = (status: LinkedOnlineAccount['status']) => {
    if (status === 'Verified') return 'Trusted';
    if (status === 'Monitored') return 'Watched';
    return 'Blocked';
  };

  const executePendingConfirm = () => {
    if (!pendingConfirm) return;
    if (!ensureParentAuthorized()) {
      setPendingConfirm(null);
      return;
    }

    if (pendingConfirm.type === 'save-edit') {
      executeConfirmedEdit();
      return;
    }

    if (pendingConfirm.type === 'delete-child') {
      executeConfirmedDeleteChild();
      return;
    }

    if (pendingConfirm.type === 'disconnect-pairing') {
      const removed = unpairChildDevice(activeChildId);
      setPendingConfirm(null);
      if (!removed) {
        showToast('No paired device was found for this child.', 'link_off', 'default');
        return;
      }
      showToast(
        `Disconnected pairing for ${childFirstName}.`,
        'link_off',
        'default',
        {
          label: 'UNDO',
          onUndo: () => {
            restorePairedDevice(removed.record, removed.wasChildDevicePairing);
            showToast(`Restored pairing for ${childFirstName}.`, 'restore', 'success');
          },
        }
      );
      return;
    }

    if (pendingConfirm.type === 'toggle-guardrail') {
      const prevGuardrails = { ...activeGuardrails };
      toggleGuardrail(activeChildId, pendingConfirm.key);
      const changedTitle = pendingConfirm.title;
      setPendingConfirm(null);
      showToast(
        'Age restrictions updated.',
        'shield',
        'success',
        {
          label: 'UNDO',
          onUndo: () => {
            setGuardrailsForChild(activeChildId, prevGuardrails);
            showToast(
              `Previous age restriction settings for "${changedTitle}" restored.`,
              'undo',
              'success'
            );
          },
        }
      );
      return;
    }

    if (pendingConfirm.type === 'save-limits') {
      const prevLimits = { ...currentLimits };
      updateTimeLimits(activeChildId, pendingConfirm.nextLimits);
      setPendingConfirm(null);
      setFineTuneModalOpen(false);
      showToast(
        `Daily time limits updated for ${childFirstName}.`,
        'check_circle',
        'success',
        {
          label: 'UNDO',
          onUndo: () => {
            updateTimeLimits(activeChildId, prevLimits);
            showToast('Previous daily time limits restored.', 'undo', 'success');
          },
        }
      );
      return;
    }

    if (pendingConfirm.type === 'remove-account') {
      const removed = removeLinkedAccount(activeChildId, pendingConfirm.account.id);
      setPendingConfirm(null);
      if (!removed) {
        showToast(
          'Something went wrong. Your changes were not saved. Please try again.',
          'error',
          'danger'
        );
        return;
      }
      showToast(
        `Removed "${removed.account.platform}".`,
        'link_off',
        'default',
        {
          label: 'UNDO',
          onUndo: () => {
            restoreLinkedAccount(activeChildId, removed.account, removed.index);
            showToast(`"${removed.account.platform}" restored.`, 'restore', 'success');
          },
        }
      );
      return;
    }

    if (pendingConfirm.type === 'toggle-lock') {
      const prevLocked = isChildLocked;
      const nextLocked = pendingConfirm.nextLocked;
      setChildLocked(activeChildId, nextLocked);
      setPendingConfirm(null);

      const actId = pushActivity({
        title: nextLocked
          ? `Locked ${childFirstName}'s Device`
          : `Unlocked ${childFirstName}'s Device`,
        category: 'Device Lock',
        childId: activeChildId,
        childName: childFirstName,
        status: nextLocked ? 'blocked' : 'allowed',
        icon: nextLocked ? 'lock' : 'lock_open',
        alertTitle: nextLocked ? 'Device locked by parent' : undefined,
        alertDescription: nextLocked
          ? `Apps and websites are paused on ${profile?.device || 'this device'} until unlocked.`
          : undefined,
        badgeText: nextLocked ? undefined : 'Device Unlocked',
        metaRight: nextLocked ? undefined : 'Updated by you',
      });

      showToast(
        nextLocked
          ? `${childFirstName}'s device is now locked.`
          : `${childFirstName}'s device is now unlocked.`,
        nextLocked ? 'lock' : 'lock_open',
        nextLocked ? 'danger' : 'success',
        {
          label: 'UNDO',
          onUndo: () => {
            setChildLocked(activeChildId, prevLocked);
            removeActivityById(actId);
            showToast(
              prevLocked
                ? `${childFirstName}'s device lock restored.`
                : `${childFirstName}'s device unlocked again.`,
              'undo',
              'success'
            );
          },
        }
      );
    }
  };

  return (
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      {/* Unified Top Sticky Header */}
      <AppHeader
        title="Child Settings"
        subtitle="Protection & Limits"
        backButton={{
          id: 'back-btn',
          ariaLabel: 'Go back to Home',
          onClick: () => navigate('dashboard', 'push_back'),
        }}
        profileButtonId="header-avatar-btn"
      />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden pb-28 scroll-smooth bg-background">
        <div className="max-w-5xl mx-auto w-full px-5 sm:px-6 lg:px-8 pt-5 space-y-6">
          {!profile ? (
            <EmptyState
              icon="family_restroom"
              title="No child profiles yet"
              description="Add your first child profile to set age limits, connected accounts, and daily screen time rules."
              primaryActionLabel="Add Child"
              onPrimaryAction={handleOpenAddChild}
              secondaryActionLabel="Load Sample Family Data"
              onSecondaryAction={loadSampleFamilyData}
            />
          ) : (
            <>
              {/* Child Dropdown Switcher */}
              <div className="relative z-30">
                <div className="flex items-center justify-between gap-2 mb-1.5 px-0.5">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Switch Child
                  </span>
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    {childList.length} {childList.length === 1 ? 'child' : 'children'}
                  </span>
                </div>

                {childDropdownOpen && (
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setChildDropdownOpen(false)}
                    aria-hidden="true"
                  />
                )}

                <div className="relative z-30">
                  <button
                    id="child-dropdown-trigger"
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={childDropdownOpen}
                    aria-label={`Switch child profile, currently ${profile.name}`}
                    onClick={() => setChildDropdownOpen((prev) => !prev)}
                    className={`w-full min-h-[58px] px-3.5 py-2 rounded-2xl clay-card text-left flex items-center justify-between gap-3 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D82676] ${
                      childDropdownOpen
                        ? 'ring-2 ring-[#FFB3D1]'
                        : 'hover:brightness-[0.99]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <SafeImage
                        src={profile.photoUri || profile.avatar}
                        alt={profile.name}
                        className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#F7BFD4]"
                        fallbackInitials={profile.initials}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm sm:text-base font-bold text-on-surface truncate leading-tight">
                          {profile.name}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate mt-0.5">
                          Tap to switch child
                        </p>
                      </div>
                    </div>

                    <span className="w-9 h-9 rounded-xl bg-[#FFF0F6] border border-[#F7BFD4] flex items-center justify-center text-[#2E1622] shrink-0">
                      <span
                        className={`material-symbols-outlined text-[20px] transition-transform duration-150 ${
                          childDropdownOpen ? 'rotate-180' : ''
                        }`}
                      >
                        expand_more
                      </span>
                    </span>
                  </button>

                  {childDropdownOpen && (
                    <div
                      id="child-dropdown-menu"
                      role="listbox"
                      aria-label="Child profiles"
                      className="absolute left-0 right-0 mt-2 rounded-2xl clay-card overflow-hidden divide-y divide-[#F7BFD4] max-h-72 overflow-y-auto"
                    >
                      {childList.map((c) => {
                        const active = c.id === activeChildId;
                        const cLocked = Boolean(lockedChildren[c.id]);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              setSelectedChild(c.id);
                              setChildDropdownOpen(false);
                              setIsEditingProfile(false);
                              setEditProfileError(null);
                            }}
                            className={`w-full min-h-[58px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FFE6F0]'
                                : 'bg-[#FFFFFF] hover:bg-[#FFF0F6]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <SafeImage
                                src={c.photoUri || c.avatar}
                                alt={c.name}
                                className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#F7BFD4]"
                                fallbackInitials={c.initials}
                              />
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-sm font-bold truncate leading-tight ${
                                    active ? 'text-[#2E1622]' : 'text-on-surface'
                                  }`}
                                >
                                  {c.name}
                                </p>
                                <p className="text-xs text-on-surface-variant truncate mt-0.5 tabular-nums">
                                  Age {c.age} · {c.device}
                                  {cLocked ? ' · Locked' : ''}
                                </p>
                              </div>
                            </div>

                            {active && (
                              <span className="material-symbols-outlined text-[20px] text-[#C21E64] shrink-0">
                                check_circle
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Top 2-Column Responsive Grid: Hero Card + Extra Time & Limits */}
              <motion.div
                key={activeChildId}
                initial={{ opacity: 0.72, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="space-y-6"
              >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Hero Status Card */}
                <section
                  className={`lg:col-span-7 rounded-[28px] p-4 md:p-5 relative overflow-hidden flex flex-col justify-between ${
                    isChildLocked
                      ? 'bg-[#B8184B] text-[#FFF4F8] border-t-2 border-t-[#E85383] border-b-4 border-b-[#7E0D32] shadow-lg'
                      : 'clay-charcoal text-[#FFF4F8]'
                  }`}
                >
                  <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#D8CDFF]/25 blur-2xl pointer-events-none" />
              <div className="relative z-10 flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    id="status-pill"
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      isChildLocked ? 'text-[#FFE6F0]' : 'text-[#FFE0EC]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px] filled">
                      {isChildLocked ? 'lock' : 'verified_user'}
                    </span>
                    <span id="status-text">
                      {isChildLocked
                        ? 'Device Locked'
                        : 'Restrictions Active'}
                    </span>
                  </div>

                  <button
                    id="sync-btn"
                    type="button"
                    onClick={handleSync}
                    className="text-xs text-[#FFE0EC] hover:text-[#FFF4F8] active:opacity-70 flex items-center gap-1.5 transition-colors cursor-pointer bg-[#FFF4F8]/12 hover:bg-[#FFF4F8]/18 px-3 py-1.5 rounded-full"
                  >
                    <span id="sync-text">{syncText}</span>
                    <span
                      id="sync-icon"
                      className={`material-symbols-outlined text-[14px] ${
                        syncing ? 'animate-spin' : ''
                      }`}
                    >
                      refresh
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="relative shrink-0">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#B8184B] shadow-inner border border-[#FFE0EC]/30">
                      <SafeImage
                        src={profile.photoUri || profile.avatar}
                        alt={profile.name}
                        className="w-full h-full object-cover"
                        fallbackInitials={profile.initials}
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display text-xl font-bold text-[#FFF4F8] tracking-tight truncate">
                        {profile.name}
                      </h2>
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF4F8]/15 text-xs font-bold text-[#FFE0EC] tabular-nums">
                        Age {profile.age}
                      </span>
                    </div>
                    <p className="text-xs text-[#FFE0EC] flex items-center gap-1.5 mt-1 truncate">
                      <span className="material-symbols-outlined text-[14px] text-[#FFB3D1]">
                        smartphone
                      </span>
                      <span>{profile.device}</span>
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#FFF4F8]/10 backdrop-blur-xs border border-[#FFF4F8]/15 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#FFB3D1]/25 text-[#FFE0EC] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px] filled">verified</span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#FFF4F8] truncate">
                        {profile.tier}
                      </div>
                      <div className="text-[11px] text-[#FFE0EC] truncate">
                        {profile.tierSubtitle}
                      </div>
                    </div>
                  </div>
                  <button
                    id="view-policy-btn"
                    type="button"
                    onClick={() => setPolicyModalOpen(true)}
                    className="shrink-0 px-3 py-2 min-h-[38px] rounded-xl bg-[#FFE0EC]/20 hover:bg-[#FFE0EC]/30 active:scale-95 text-[#FFF4F8] border border-[#FFE0EC]/35 text-xs font-semibold transition-all cursor-pointer"
                  >
                    What&apos;s Blocked?
                  </button>
                </div>
              </div>
            </section>

            {/* Give Extra Time & Daily Screen Limits */}
            <section className="lg:col-span-5 clay-card rounded-3xl p-4 md:p-5 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[#2E1622] text-[20px]">
                      hourglass_top
                    </span>
                    <span className="text-sm font-bold text-on-surface">
                      Screen Time &amp; Limits
                    </span>
                  </div>
                  {activeOverride > 0 && (
                    <span className="text-xs font-bold text-[#C21E64] tabular-nums">
                      +{activeOverride}m Added
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <div className="p-2.5 rounded-2xl bg-[#EDE8FF] border border-[#C6B7FC] text-center">
                    <span className="material-symbols-outlined text-[16px] text-[#5832C9] block">
                      groups
                    </span>
                    <span className="block font-display text-sm font-bold text-on-surface mt-0.5">
                      {formatCompactLimit(currentLimits.social)}
                    </span>
                    <span className="block text-[10.5px] text-[#5832C9] font-semibold">
                      Social
                    </span>
                  </div>
                  <div className="p-2.5 rounded-2xl clay-subtle text-center">
                    <span className="material-symbols-outlined text-[16px] text-[#C21E64] block">
                      sports_esports
                    </span>
                    <span className="block font-display text-sm font-bold text-on-surface mt-0.5">
                      {formatCompactLimit(currentLimits.games)}
                    </span>
                    <span className="block text-[10.5px] text-on-surface-variant font-medium">
                      Games
                    </span>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-[#EDE8FF] border border-[#C6B7FC] text-center">
                    <span className="material-symbols-outlined text-[16px] text-[#5832C9] block">
                      travel_explore
                    </span>
                    <span className="block font-display text-sm font-bold text-on-surface mt-0.5">
                      {formatCompactLimit(currentLimits.web)}
                    </span>
                    <span className="block text-[10.5px] text-[#5832C9] font-semibold">
                      Web
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
                  <button
                    id="quick-override-btn"
                    type="button"
                    onClick={() => {
                      if (!ensureParentAuthorized()) return;
                      const next = addOverrideMinutes(activeChildId, 30);
                      const actId = pushActivity({
                        title: `Gave ${childFirstName} +30 Mins Extra Time`,
                        category: 'Extra Time Granted',
                        childId: activeChildId,
                        childName: childFirstName,
                        status: 'allowed',
                        icon: 'timer',
                        badgeText: `${next} mins extra today`,
                        metaRight: 'Approved by you',
                      });
                      showToast(
                        `Added 30 extra minutes for ${childFirstName}.`,
                        'hourglass_bottom',
                        'success',
                        {
                          label: 'UNDO',
                          onUndo: () => {
                            addOverrideMinutes(activeChildId, -30);
                            removeActivityById(actId);
                            showToast('Extra 30 minutes removed.', 'undo');
                          },
                        }
                      );
                    }}
                    className="py-2.5 px-3 min-h-[46px] rounded-2xl clay-charcoal hover:brightness-110 active:scale-[0.98] text-[#FFF4F8] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-[#FFE0EC]">
                      timer
                    </span>
                    <span className="tabular-nums">
                      {activeOverride > 0 ? `+30m (${activeOverride}m)` : '+30 Mins'}
                    </span>
                  </button>

                  <button
                    id="fine-tune-btn"
                    type="button"
                    onClick={openFineTune}
                    className="py-2.5 px-3 min-h-[46px] rounded-2xl clay-accent hover:brightness-[0.98] active:scale-[0.98] text-[#5832C9] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-[#7048E8]">
                      tune
                    </span>
                    <span>Set Limits</span>
                  </button>
                </div>

                {activeOverride > 0 && (
                  <div
                    id="override-notice"
                    className="p-2.5 rounded-2xl clay-peach text-[#2E1622] text-xs flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined text-[#2E1622] text-[18px] shrink-0">
                        check_circle
                      </span>
                      <span className="truncate font-medium tabular-nums">
                        Extra time ends at {overrideUntilString} (+{activeOverride}m)
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Stop extra time"
                      onClick={() => {
                        if (!ensureParentAuthorized()) return;
                        const prevMins = activeOverride;
                        clearOverrideMinutes(activeChildId);
                        showToast(
                          'Extra time stopped.',
                          'schedule',
                          'default',
                          {
                            label: 'UNDO',
                            onUndo: () => {
                              addOverrideMinutes(activeChildId, prevMins);
                              showToast(`Restored +${prevMins} mins extra time.`, 'undo', 'success');
                            },
                          }
                        );
                      }}
                      className="text-[#A61244] font-bold px-2.5 py-1 rounded-lg bg-[#FFF4F8]/70 hover:bg-[#FFF4F8] cursor-pointer shrink-0"
                    >
                      Stop
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Device Pairing (QR Code) Card */}
          <section className="clay-card rounded-3xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[21px]">qr_code_2</span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-sm sm:text-base font-bold text-on-surface">
                    Device Pairing
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                      pairedRecord
                        ? pairedRecord.isDemo
                          ? 'bg-[#FFE6F0] text-[#C21E64] border-[#FFB3D1]'
                          : 'bg-[#FFE0EC] text-[#2E1622] border-[#F7A1C4]'
                        : 'bg-[#FFF0F6] text-[#755364] border-[#F7BFD4]'
                    }`}
                  >
                    {pairedRecord
                      ? pairedRecord.isDemo
                        ? `Demo Paired · ${pairedRecord.shortCode}`
                        : `Paired · ${pairedRecord.shortCode}`
                      : 'Not Paired'}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {pairedRecord
                    ? `${pairedRecord.deviceLabel} · ${new Date(
                        pairedRecord.pairedAt
                      ).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })} ${new Date(pairedRecord.pairedAt).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}`
                    : 'Scan QR on child’s phone'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!ensureParentAuthorized()) return;
                  setQrModalChildId(activeChildId);
                }}
                className="px-4 py-2.5 min-h-[44px] rounded-2xl clay-charcoal hover:brightness-110 text-[#FFF4F8] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-[#FFE0EC]">
                  qr_code_scanner
                </span>
                <span>{pairedRecord ? 'Show QR' : 'Generate QR'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!ensureParentAuthorized()) return;
                  const existing = activePairingTokens[activeChildId];
                  if (!existing || existing.payload.expiresAt <= Date.now()) {
                    generatePairingTokenForChild(activeChildId);
                  }
                  setDemoChildId(activeChildId);
                }}
                className="px-3.5 py-2.5 min-h-[44px] rounded-2xl clay-accent hover:brightness-[0.97] text-[#5832C9] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-[#7048E8]">
                  phonelink_setup
                </span>
                <span>{pairedRecord?.isDemo ? 'Run Demo' : 'Try Demo Pairing'}</span>
              </button>
              {pairedRecord && (
                <button
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingConfirm({
                      type: 'disconnect-pairing',
                      deviceLabel: pairedRecord.deviceLabel,
                      shortCode: pairedRecord.shortCode,
                    });
                  }}
                  className="px-3 py-2.5 min-h-[44px] rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] text-[#A61244] text-xs font-semibold flex items-center gap-1 cursor-pointer hover:brightness-95"
                >
                  <span className="material-symbols-outlined text-[16px]">link_off</span>
                  <span>Unpair</span>
                </button>
              )}
            </div>
          </section>

          {/* Child Profile Details & Edit Form + Connected Accounts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Child Profile Details Card */}
            <section className="lg:col-span-6 clay-card rounded-3xl p-4 md:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#2E1622] text-[20px]">
                    badge
                  </span>
                  <h3 className="font-display text-base font-bold text-on-surface">
                    Profile Details
                  </h3>
                </div>
                {!isEditingProfile && (
                  <div className="flex items-center gap-2">
                    <button
                      id="edit-profile-btn"
                      type="button"
                      onClick={openEditProfile}
                      className="px-3 py-1.5 min-h-[38px] rounded-xl clay-subtle hover:brightness-[0.97] text-[#2E1622] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]">edit</span>
                      Edit
                    </button>
                    <button
                      id="delete-profile-btn"
                      type="button"
                      onClick={() => {
                        if (!ensureParentAuthorized()) return;
                        setPendingConfirm({ type: 'delete-child' });
                      }}
                      className="px-3 py-1.5 min-h-[38px] rounded-xl bg-[#FFE6F0] hover:brightness-95 text-[#A61244] border border-[#FFB3D1] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]">delete</span>
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {isEditingProfile ? (
                <form onSubmit={handleEditFormSubmit} noValidate className="space-y-3">
                  {editProfileError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs text-[#A61244] font-semibold flex items-start gap-2"
                    >
                      <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                        error
                      </span>
                      <span>{editProfileError}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FFF0F6] border border-[#F7BFD4]">
                    <div className="w-13 h-13 rounded-xl overflow-hidden bg-[#FFE0EC] shrink-0">
                      <SafeImage
                        src={draftPhotoUri || profile.avatar}
                        alt={profile.name}
                        className="w-full h-full object-cover"
                        fallbackInitials={profile.initials}
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <span className="text-xs font-semibold text-on-surface-variant block">
                        Profile Photo (Optional)
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={editPhotoInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handlePhotoFileChange}
                        />
                        <button
                          type="button"
                          onClick={() => editPhotoInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#F7BFD4] text-xs font-semibold text-[#2E1622] hover:bg-[#FFE0EC] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">
                            photo_library
                          </span>
                          <span>{draftPhotoUri ? 'Change Photo' : 'Upload Photo'}</span>
                        </button>
                        {draftPhotoUri && (
                          <button
                            type="button"
                            onClick={() => setDraftPhotoUri(undefined)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs font-semibold text-[#A61244] cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-on-surface-variant block mb-1">
                        Child&apos;s Full Name *
                      </label>
                      <input
                        type="text"
                        value={draftName}
                        aria-invalid={Boolean(editMissingFields.name)}
                        onChange={(e) => {
                          setDraftName(e.target.value);
                          setEditMissingFields((p) => ({ ...p, name: false }));
                          if (editProfileError) setEditProfileError(null);
                        }}
                        className={`w-full h-11 px-3 rounded-xl clay-input text-sm text-on-surface focus:outline-none ${
                          editMissingFields.name
                            ? 'border-[#C21E64] ring-2 ring-[#FFB3D1]'
                            : 'focus:ring-2 focus:ring-[#FFB3D1]'
                        }`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-on-surface-variant block mb-1">
                        Age (3–18) *
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={18}
                        value={draftAge}
                        aria-invalid={Boolean(editMissingFields.age)}
                        onChange={(e) => {
                          setDraftAge(e.target.value);
                          setEditMissingFields((p) => ({ ...p, age: false }));
                          const ageNum = parseInt(e.target.value, 10);
                          if (!Number.isNaN(ageNum) && ageNum >= 3 && ageNum <= 18) {
                            if (ageNum <= 9) setDraftTier('Junior Guard (6–9 yrs)');
                            else if (ageNum <= 11) setDraftTier('Pre-Teen Guard (10–11 yrs)');
                            else if (ageNum <= 14) setDraftTier('Teen Guard (12–14 yrs)');
                            else setDraftTier('Youth Guard (15–17 yrs)');
                          }
                          if (editProfileError) setEditProfileError(null);
                        }}
                        className={`w-full h-11 px-3 rounded-xl clay-input text-sm text-on-surface focus:outline-none tabular-nums ${
                          editMissingFields.age
                            ? 'border-[#C21E64] ring-2 ring-[#FFB3D1]'
                            : 'focus:ring-2 focus:ring-[#FFB3D1]'
                        }`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-on-surface-variant block mb-1.5">
                        Gender (Optional)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {GENDER_OPTIONS.map((g) => {
                          const active = draftGender === g;
                          return (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setDraftGender(g)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                                active
                                  ? 'clay-charcoal text-[#FFF4F8]'
                                  : 'clay-subtle text-[#2E1622] hover:brightness-[0.97]'
                              }`}
                            >
                              {g}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-on-surface-variant block mb-1">
                        Main Device *
                      </label>
                      <input
                        type="text"
                        value={draftDevice}
                        aria-invalid={Boolean(editMissingFields.device)}
                        onChange={(e) => {
                          setDraftDevice(e.target.value);
                          setEditMissingFields((p) => ({ ...p, device: false }));
                          if (editProfileError) setEditProfileError(null);
                        }}
                        className={`w-full h-11 px-3 rounded-xl clay-input text-sm text-on-surface focus:outline-none ${
                          editMissingFields.device
                            ? 'border-[#C21E64] ring-2 ring-[#FFB3D1]'
                            : 'focus:ring-2 focus:ring-[#FFB3D1]'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-on-surface-variant block mb-1">
                        Age Safety Level
                      </label>
                      <select
                        value={draftTier}
                        onChange={(e) => setDraftTier(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl clay-input text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-[#FFB3D1]"
                      >
                        {TIER_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditProfileError(null);
                        setEditMissingFields({});
                        setIsEditingProfile(false);
                      }}
                      className="flex-1 py-2.5 min-h-[44px] rounded-2xl clay-subtle text-[#2E1622] text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 min-h-[44px] rounded-2xl clay-charcoal text-[#FFF4F8] text-xs font-semibold cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-2xl clay-subtle">
                    <span className="text-[11px] font-bold text-on-surface-variant block">
                      Device
                    </span>
                    <span className="text-sm font-semibold text-on-surface mt-0.5 block truncate">
                      {profile.device}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl clay-subtle">
                    <span className="text-[11px] font-bold text-on-surface-variant block">
                      Gender
                    </span>
                    <span className="text-sm font-semibold text-on-surface mt-0.5 block truncate">
                      {profile.gender || 'Not specified'}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl clay-subtle">
                    <span className="text-[11px] font-bold text-on-surface-variant block">
                      Screen Time Today
                    </span>
                    <span className="text-sm font-semibold text-on-surface mt-0.5 block tabular-nums truncate">
                      {profile.screenTimeUsedLabel} / {profile.screenTimeLimitLabel}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl clay-subtle">
                    <span className="text-[11px] font-bold text-on-surface-variant block">
                      Safety Status
                    </span>
                    <span
                      className={`text-sm font-semibold mt-0.5 block truncate ${
                        isChildLocked ? 'text-[#C21E64]' : 'text-[#2E1622]'
                      }`}
                    >
                      {isChildLocked ? 'Locked' : 'Protected'}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* Connected Accounts Section */}
            <section className="lg:col-span-6 clay-card rounded-3xl p-4 md:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#C21E64] text-[20px]">
                    link
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-on-surface">
                      Connected Accounts
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Tap badge to change access
                    </p>
                  </div>
                </div>
                <button
                  id="add-account-btn"
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setAddAccountError(null);
                    setAddAccountMissing({});
                    setAddAccountOpen(true);
                  }}
                  className="px-3 py-1.5 min-h-[38px] rounded-xl clay-charcoal text-[#FFF4F8] text-xs font-semibold flex items-center gap-1 hover:brightness-110 transition-all cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  Add Account
                </button>
              </div>

              {profile.linkedAccounts.length === 0 ? (
                <div className="p-4 rounded-2xl clay-subtle text-center text-xs text-on-surface-variant">
                  No online accounts added yet. Tap &quot;Add Account&quot; to keep track of a
                  school or game account.
                </div>
              ) : (
                <div className="divide-y divide-[#F7BFD4]">
                  {profile.linkedAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-bold text-on-surface truncate">
                            {acc.platform}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            · {acc.category}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant truncate mt-0.5">
                          {acc.handle}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => cycleAccountStatus(acc)}
                          title="Tap to change supervision level"
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1 border ${
                            acc.status === 'Verified'
                              ? 'bg-[#FFE0EC] text-[#2E1622] border-[#F7A1C4] hover:brightness-95'
                              : acc.status === 'Monitored'
                              ? 'bg-[#FFF0F6] text-[#C21E64] border-[#F7BFD4] hover:bg-[#FFE6F0]'
                              : 'bg-[#FFE6F0] text-[#A61244] border-[#FFB3D1] hover:brightness-95'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {acc.status === 'Verified'
                              ? 'check_circle'
                              : acc.status === 'Monitored'
                              ? 'visibility'
                              : 'block'}
                          </span>
                          {statusDisplayLabel(acc.status)}
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${acc.platform}`}
                          onClick={() => {
                            if (!ensureParentAuthorized()) return;
                            setPendingConfirm({ type: 'remove-account', account: acc });
                          }}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-[#A61244] hover:bg-[#FFE6F0] transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Age Restrictions for This Child (Confirmation + Undo) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-on-surface">
                Safety Rules
              </h3>
              <span
                id="guardrails-counter"
                className={`text-xs font-bold tabular-nums px-2.5 py-1 rounded-xl border ${
                  activeCount === 4
                    ? 'bg-[#FFE0EC] text-[#2E1622] border-[#F7A1C4]'
                    : activeCount === 0
                    ? 'bg-[#FFE6F0] text-[#A61244] border-[#FFB3D1]'
                    : 'bg-[#FFF0F6] text-[#C21E64] border-[#F7BFD4]'
                }`}
              >
                {activeCount}/4 Active
              </span>
            </div>

            <div id="guardrails-container" className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {guardrailItems.map((item) => {
                const isOn = activeGuardrails[item.key];
                const requestToggle = () => {
                  if (!ensureParentAuthorized()) return;
                  setPendingConfirm({
                    type: 'toggle-guardrail',
                    key: item.key,
                    title: item.title,
                    nextVal: !isOn,
                  });
                };

                return (
                  <div
                    key={item.key}
                    data-id={item.key}
                    role="button"
                    tabIndex={0}
                    onClick={requestToggle}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        requestToggle();
                      }
                    }}
                    className="guardrail-card clay-card rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer select-none hover:brightness-[0.99] transition-all"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${item.iconBg}`}
                      >
                        <span className="material-symbols-outlined text-[21px]">{item.icon}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-on-surface">
                            {item.title}
                          </span>
                          <span className="text-[11px] font-semibold text-[#C21E64]">
                            · {item.tag}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant mt-0.5 leading-snug">
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      aria-label={`Toggle ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        requestToggle();
                      }}
                      className={`shrink-0 w-12 h-7 rounded-full p-0.5 relative transition-colors cursor-pointer ${
                        isOn ? 'bg-[#D82676]' : 'bg-[#FFB3D1]'
                      }`}
                    >
                      <span
                        className={`block w-6 h-6 rounded-full bg-[#FFF4F8] shadow-sm transform transition-transform ${
                          isOn ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Check & Save Games or Websites for This Child */}
          <ContentCheckerCard defaultChildId={activeChildId} />

          {/* Recent Activity for This Child */}
          <section className="clay-card rounded-3xl p-4 md:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#C21E64] text-[20px]">
                  history
                </span>
                <h3 className="text-sm font-bold text-on-surface">
                  Recent Safety Checks
                </h3>
              </div>
              <button
                id="audit-log-link"
                type="button"
                onClick={() => navigate('activity', 'push')}
                className="text-xs text-[#2E1622] hover:text-[#C21E64] font-semibold flex items-center gap-0.5 transition-colors cursor-pointer min-h-[38px] px-2"
              >
                <span>See All Activity</span>
                <span className="material-symbols-outlined text-[15px]">chevron_right</span>
              </button>
            </div>

            {childRecentChecks.length === 0 ? (
              <EmptyState
                icon="history"
                title={`No safety checks for ${childFirstName} yet`}
                description="Website checks, blocked items, and parent decisions for this child will appear here."
                compact
              />
            ) : (
              <div className="divide-y divide-[#F7BFD4]">
                {childRecentChecks.map((item) => {
                  const isBlocked = item.status === 'blocked';
                  const isPending = item.status === 'pending';
                  const circleCls = isBlocked
                    ? 'bg-[#FFE6F0] text-[#A61244]'
                    : isPending
                    ? 'bg-[#FFF0F6] text-[#C21E64]'
                    : 'bg-[#FFE0EC] text-[#2E1622]';
                  const statusColorCls = isBlocked
                    ? 'text-[#A61244]'
                    : isPending
                    ? 'text-[#C21E64]'
                    : 'text-[#2E1622]';
                  const statusLabel = isBlocked
                    ? 'Blocked'
                    : isPending
                    ? 'Pending Approval'
                    : 'Approved';

                  return (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${circleCls}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            {item.icon}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-on-surface truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-on-surface-variant truncate">
                            {item.alertTitle || item.badgeText || item.category}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <span className={`text-xs font-bold ${statusColorCls}`}>
                          {statusLabel}
                        </span>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          {item.timestamp}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Lock Child's Device Now */}
          <section className="pt-1 pb-4">
            <button
              id="open-lockdown-modal-btn"
              type="button"
              onClick={() => {
                if (!ensureParentAuthorized()) return;
                setPendingConfirm({ type: 'toggle-lock', nextLocked: !isChildLocked });
              }}
              className={`w-full py-3.5 px-4 min-h-[48px] rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] ${
                isChildLocked
                  ? 'clay-charcoal text-[#FFF4F8] hover:brightness-110'
                  : 'bg-[#FFE6F0] hover:brightness-95 border border-[#FFB3D1] text-[#A61244] shadow-sm'
              }`}
            >
              <span className="material-symbols-outlined text-[19px]">
                {isChildLocked ? 'lock_open' : 'lock_clock'}
              </span>
              <span>
                {isChildLocked
                  ? `Unlock ${childFirstName}'s Device`
                  : `Lock ${childFirstName}'s Device Now`}
              </span>
            </button>
            <p className="text-center text-xs text-on-surface-variant mt-2">
              Updates immediately on {childFirstName}&apos;s device
            </p>
          </section>
              </motion.div>
            </>
          )}
        </div>
      </main>

      {/* Unified Bottom Sticky Navigation Bar */}
      <NavigationBar activeTab="profiles" elementType="button" />

      {/* Link Online Account Modal */}
      {addAccountOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddAccountOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#2E1622]/45 backdrop-blur-xs"
        >
          <form
            onSubmit={handleAddAccount}
            noValidate
            className="w-full max-w-sm bg-[#FFF4F8] clay-card rounded-t-3xl sm:rounded-3xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#F7BFD4]">
              <div>
                <h3 className="text-sm font-bold text-on-surface">Add a Connected Account</h3>
                <p className="text-xs text-on-surface-variant">
                  Keep track of an app or school account for {profile?.name || 'your child'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddAccountOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FFF0F6] hover:bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {addAccountError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs text-[#A61244] font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
                <span>{addAccountError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  App or Website Name *
                </label>
                <input
                  type="text"
                  value={newPlatform}
                  aria-invalid={Boolean(addAccountMissing.platform)}
                  onChange={(e) => {
                    setNewPlatform(e.target.value);
                    setAddAccountMissing((p) => ({ ...p, platform: false }));
                    if (addAccountError) setAddAccountError(null);
                  }}
                  placeholder="e.g. Duolingo, Nintendo Switch, Scratch"
                  className={`w-full h-11 px-3 rounded-xl clay-input text-sm focus:outline-none ${
                    addAccountMissing.platform
                      ? 'border-[#C21E64] ring-2 ring-[#FFB3D1]'
                      : 'focus:ring-2 focus:ring-[#FFB3D1]'
                  }`}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Username or Email *
                </label>
                <input
                  type="text"
                  value={newHandle}
                  aria-invalid={Boolean(addAccountMissing.handle)}
                  onChange={(e) => {
                    setNewHandle(e.target.value);
                    setAddAccountMissing((p) => ({ ...p, handle: false }));
                    if (addAccountError) setAddAccountError(null);
                  }}
                  placeholder="e.g. @leo_learns or leo@school.edu"
                  className={`w-full h-11 px-3 rounded-xl clay-input text-sm focus:outline-none ${
                    addAccountMissing.handle
                      ? 'border-[#C21E64] ring-2 ring-[#FFB3D1]'
                      : 'focus:ring-2 focus:ring-[#FFB3D1]'
                  }`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">Type</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full h-11 px-2.5 rounded-xl clay-input text-xs focus:outline-none"
                  >
                    <option value="Education">Learning</option>
                    <option value="School">School</option>
                    <option value="Gaming">Games</option>
                    <option value="Media">Videos &amp; Music</option>
                    <option value="Social (13+)">Social (Ages 13+)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    Access Rule
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) =>
                      setNewStatus(e.target.value as LinkedOnlineAccount['status'])
                    }
                    className="w-full h-11 px-2.5 rounded-xl clay-input text-xs focus:outline-none"
                  >
                    <option value="Verified">Trusted (Allowed)</option>
                    <option value="Monitored">Watched (With Limits)</option>
                    <option value="Restricted">Blocked</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={() => setAddAccountOpen(false)}
                className="py-2.5 min-h-[44px] rounded-2xl clay-subtle text-[#2E1622] font-semibold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2.5 min-h-[44px] rounded-2xl clay-charcoal hover:brightness-110 text-[#FFF4F8] font-semibold text-xs cursor-pointer"
              >
                Save Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Plain-Language Policy Modal */}
      {policyModalOpen && (
        <div
          id="policy-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPolicyModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E1622]/45 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm bg-[#FFF4F8] clay-card rounded-3xl p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#F7BFD4]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">policy</span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-on-surface leading-tight">
                    What AgeGuard Blocks for {childFirstName}
                  </h3>
                  <p className="text-xs text-on-surface-variant">{profile?.tier || 'Child Protection'}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close policy modal"
                onClick={() => setPolicyModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FFF0F6] hover:bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="py-3.5 space-y-3 text-xs text-on-surface-variant leading-relaxed">
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[#C21E64] text-[18px] shrink-0 mt-0.5">
                  check_circle
                </span>
                <span>
                  <strong className="text-on-surface">Social Media:</strong> Apps meant for older teens (ages 13+ or 16+)
                  require your approval before opening.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[#C21E64] text-[18px] shrink-0 mt-0.5">
                  check_circle
                </span>
                <span>
                  <strong className="text-on-surface">Purchases:</strong> Game coins, subscriptions, and store purchases cannot
                  go through without your permission.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[#C21E64] text-[18px] shrink-0 mt-0.5">
                  check_circle
                </span>
                <span>
                  <strong className="text-on-surface">Websites &amp; AI:</strong> Adult websites and unfiltered AI chat sites are
                  blocked automatically.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPolicyModalOpen(false)}
              className="w-full py-2.5 min-h-[44px] rounded-2xl clay-charcoal hover:brightness-110 text-[#FFF4F8] font-semibold text-xs transition-all cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Fine-Tune Limits Modal */}
      {fineTuneModalOpen && (
        <div
          id="finetune-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFineTuneModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex flex-col justify-end sm:items-center sm:justify-center p-0 sm:p-4 bg-[#2E1622]/45 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm bg-[#FFF4F8] clay-card rounded-t-3xl sm:rounded-3xl p-5">
            <div className="w-10 h-1 bg-[#FFB3D1] rounded-full mx-auto -mt-1 mb-3 sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-[#F7BFD4]">
              <div>
                <h3 className="text-sm font-bold text-on-surface">Set Daily Screen Time Limits</h3>
                <p className="text-xs text-on-surface-variant">
                  Choose how long {childFirstName} can spend each day
                </p>
              </div>
              <button
                type="button"
                aria-label="Close fine-tune modal"
                onClick={() => setFineTuneModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FFF0F6] hover:bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="py-4 space-y-4">
              {(
                [
                  { key: 'social', label: 'Social & Messaging Apps', max: 180 },
                  { key: 'games', label: 'Games & Entertainment', max: 240 },
                  { key: 'web', label: 'Web Browsing', max: 180 },
                ] as const
              ).map((item) => {
                const val = draftLimits[item.key];
                return (
                  <div key={item.key} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-on-surface">{item.label}</span>
                      <span className="font-bold text-[#C21E64] tabular-nums">
                        {formatTimeLabel(val)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.label}`}
                        onClick={() =>
                          setDraftLimits((prev) => ({
                            ...prev,
                            [item.key]: Math.max(0, prev[item.key] - 15),
                          }))
                        }
                        className="w-10 h-10 rounded-xl clay-subtle hover:brightness-[0.97] font-bold text-on-surface text-base flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={item.max}
                        step={15}
                        value={val}
                        onChange={(e) =>
                          setDraftLimits((prev) => ({
                            ...prev,
                            [item.key]: parseInt(e.target.value, 10),
                          }))
                        }
                        className="w-full accent-[#D82676] h-2 bg-[#FFF0F6] rounded-lg cursor-pointer"
                      />
                      <button
                        type="button"
                        aria-label={`Increase ${item.label}`}
                        onClick={() =>
                          setDraftLimits((prev) => ({
                            ...prev,
                            [item.key]: Math.min(item.max, prev[item.key] + 15),
                          }))
                        }
                        className="w-10 h-10 rounded-xl clay-subtle hover:brightness-[0.97] font-bold text-on-surface text-base flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 pb-safe">
              <button
                type="button"
                onClick={() => setFineTuneModalOpen(false)}
                className="py-2.5 min-h-[44px] px-4 rounded-2xl clay-subtle text-[#2E1622] font-semibold text-xs hover:brightness-[0.97] transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  setPendingConfirm({ type: 'save-limits', nextLimits: draftLimits })
                }
                className="py-2.5 min-h-[44px] px-4 rounded-2xl clay-charcoal hover:brightness-110 text-[#FFF4F8] font-semibold text-xs transition-all cursor-pointer"
              >
                Save Limits
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unified Confirmation Dialog for Child Profile, Age Restrictions, Accounts & Lock */}
      <ConfirmDialog
        isOpen={Boolean(pendingConfirm)}
        title={
          pendingConfirm?.type === 'delete-child'
            ? 'Are you sure?'
            : pendingConfirm?.type === 'disconnect-pairing'
            ? `Disconnect ${childFirstName}'s phone?`
            : pendingConfirm?.type === 'save-edit'
            ? `Save changes to ${childFirstName}'s profile?`
            : pendingConfirm?.type === 'toggle-guardrail'
            ? pendingConfirm.nextVal
              ? `Turn On ${pendingConfirm.title}?`
              : `Turn Off ${pendingConfirm.title}?`
            : pendingConfirm?.type === 'save-limits'
            ? `Save New Screen Time Limits for ${childFirstName}?`
            : pendingConfirm?.type === 'remove-account'
            ? 'Remove Connected Account?'
            : pendingConfirm?.type === 'toggle-lock'
            ? pendingConfirm.nextLocked
              ? `Lock ${childFirstName}'s Device Right Now?`
              : `Unlock ${childFirstName}'s Device?`
            : 'Confirm Action'
        }
        message={
          pendingConfirm?.type === 'delete-child'
            ? "Are you sure you want to delete this child's profile? This action will remove the associated profile information and settings."
            : pendingConfirm?.type === 'disconnect-pairing'
            ? `Are you sure you want to disconnect "${pendingConfirm.deviceLabel}" (Code ${pendingConfirm.shortCode}) from ${childFirstName}'s profile? You will need a new QR code to pair it again later.`
            : pendingConfirm?.type === 'save-edit'
            ? `Your changes to ${draftName.trim()}'s age, device, or safety level will take effect right away.`
            : pendingConfirm?.type === 'toggle-guardrail'
            ? pendingConfirm.nextVal
              ? `Turn on "${pendingConfirm.title}" to add extra protection for ${childFirstName}.`
              : `If you turn off "${pendingConfirm.title}", ${childFirstName} will no longer be blocked from those apps or sites.`
            : pendingConfirm?.type === 'save-limits'
            ? `Apply the new daily screen time limits to ${childFirstName}'s ${profile?.device || 'device'}.`
            : pendingConfirm?.type === 'remove-account'
            ? `Are you sure you want to remove "${pendingConfirm.account.platform}" from ${childFirstName}'s connected accounts?`
            : pendingConfirm?.type === 'toggle-lock'
            ? pendingConfirm.nextLocked
              ? `This will pause all apps, websites, and games on ${childFirstName}'s ${profile?.device || 'device'} until you unlock it again.`
              : `${childFirstName} will be able to use ${profile?.device || 'their device'} again under their normal age limits.`
            : ''
        }
        confirmLabel={
          pendingConfirm?.type === 'delete-child'
            ? 'Delete'
            : pendingConfirm?.type === 'disconnect-pairing'
            ? 'Disconnect'
            : pendingConfirm?.type === 'remove-account'
            ? 'Remove'
            : pendingConfirm?.type === 'toggle-lock'
            ? pendingConfirm.nextLocked
              ? 'Yes, Lock Device'
              : 'Yes, Unlock Device'
            : pendingConfirm?.type === 'toggle-guardrail' && !pendingConfirm.nextVal
            ? 'Turn Off Rule'
            : 'Save Changes'
        }
        destructive={
          pendingConfirm?.type === 'delete-child' ||
          pendingConfirm?.type === 'disconnect-pairing' ||
          pendingConfirm?.type === 'remove-account' ||
          (pendingConfirm?.type === 'toggle-lock' && pendingConfirm.nextLocked) ||
          (pendingConfirm?.type === 'toggle-guardrail' && !pendingConfirm.nextVal)
        }
        onConfirm={executePendingConfirm}
        onCancel={() => setPendingConfirm(null)}
      />

      <PairChildQrModal
        isOpen={Boolean(qrModalChildId)}
        child={qrModalChildId ? childProfiles[qrModalChildId] || null : null}
        onClose={() => setQrModalChildId(null)}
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

      {Boolean(profile) && (
        <button
          id="add-child-fab"
          type="button"
          onClick={handleOpenAddChild}
          aria-label="Add Child"
          className="absolute bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 sm:right-6 z-30 min-h-[52px] pl-4 pr-5 rounded-2xl clay-charcoal text-[#FFF4F8] hover:brightness-110 flex items-center gap-2 font-semibold text-sm active:scale-95 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D82676] focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-[22px] leading-none" aria-hidden="true">
            add
          </span>
          <span>Add Child</span>
        </button>
      )}
    </div>
  );
};
