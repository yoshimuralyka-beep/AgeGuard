import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getChildAvatarSource } from '../assets';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContentCheckerCard } from '../components/ContentCheckerCard';
import { DemoPairingSimulator } from '../components/DemoPairingSimulator';
import { EmptyState } from '../components/EmptyState';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { PairChildQrModal } from '../components/PairChildQrModal';
import { SectionCard } from '../components/SectionCard';
import { SettingRow } from '../components/SettingRow';
import { SoftSwitch } from '../components/SoftSwitch';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import {
  BUTTON_STYLES,
  CARD_STYLES,
  COLORS,
  FONTS,
  MODAL_STYLES,
  RADII,
  SHADOWS,
  SPACING,
  TYPOGRAPHY,
} from '../theme';
import { ChildGender, GuardrailSettings, LinkedOnlineAccount, TimeLimits } from '../types';
import { pickChildProfilePhoto } from '../utils/profilePhoto';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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

const ACCOUNT_CATEGORIES = [
  { value: 'Education', label: 'Learning' },
  { value: 'School', label: 'School' },
  { value: 'Gaming', label: 'Games' },
  { value: 'Media', label: 'Videos & Music' },
  { value: 'Social (13+)', label: 'Social (13+)' },
];

const ACCOUNT_STATUSES: Array<{ value: LinkedOnlineAccount['status']; label: string }> = [
  { value: 'Verified', label: 'Trusted' },
  { value: 'Monitored', label: 'Watched' },
  { value: 'Restricted', label: 'Blocked' },
];

type PendingProfileConfirm =
  | { type: 'save-edit' }
  | { type: 'delete-child' }
  | { type: 'disconnect-pairing'; deviceLabel: string; shortCode: string }
  | { type: 'toggle-guardrail'; key: keyof GuardrailSettings; title: string; nextVal: boolean }
  | { type: 'remove-account'; account: LinkedOnlineAccount }
  | { type: 'toggle-lock'; nextLocked: boolean }
  | null;

export const ChildProfileManagementScreen: React.FC = () => {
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

  const insets = useSafeAreaInsets();
  const childList = Object.values(childProfiles);
  const profile = childProfiles[selectedChild] || childList[0];
  const activeChildId = profile?.id ?? '';
  const pairedRecord = activeChildId ? parentPairedDevices[activeChildId] : undefined;

  const [syncing, setSyncing] = useState(false);
  const [syncText, setSyncText] = useState('Checked 2m ago');
  const [childSelectorOpen, setChildSelectorOpen] = useState(false);
  const [checkerExpanded, setCheckerExpanded] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [fineTuneModalOpen, setFineTuneModalOpen] = useState(false);
  const [qrModalChildId, setQrModalChildId] = useState<string | null>(null);
  const [demoChildId, setDemoChildId] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingProfileConfirm>(null);

  // Edit Child Profile Inline State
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

  // Add Linked Account Modal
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
  const [limitsError, setLimitsError] = useState<string | null>(null);

  useEffect(() => {
    setFineTuneModalOpen(false);
    setLimitsError(null);
    setDraftLimits(timeLimits[activeChildId] || { social: 30, games: 60, web: 60 });
  }, [activeChildId, timeLimits]);

  const handleOpenAddChild = () => {
    if (!ensureParentAuthorized()) return;
    navigate('add-child', 'push');
  };

  const handlePickEditPhoto = async () => {
    const res = await pickChildProfilePhoto();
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

  const handleEditFormSubmit = () => {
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
    showToast('Profile updated successfully.', 'check_circle', 'success', {
      label: 'UNDO',
      onUndo: () => {
        restoreChildSnapshot(prevProfile);
        showToast('Changes successfully reversed.', 'undo', 'success');
      },
    });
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
    showToast('Child profile deleted.', 'delete', 'default', {
      label: 'UNDO',
      onUndo: () => {
        restoreDeletedChild(snapshot);
        showToast('Profile successfully restored.', 'restore', 'success');
      },
    });
  };

  const handleAddAccount = () => {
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
    setLimitsError(null);
    setDraftLimits(timeLimits[activeChildId] || { social: 30, games: 60, web: 60 });
    setFineTuneModalOpen(true);
  };

  const handleSaveLimits = () => {
    if (!activeChildId) return;
    const social = Math.round(Number(draftLimits.social));
    const games = Math.round(Number(draftLimits.games));
    const web = Math.round(Number(draftLimits.web));

    if (
      !Number.isFinite(social) ||
      !Number.isFinite(games) ||
      !Number.isFinite(web) ||
      social < 0 ||
      games < 0 ||
      web < 0
    ) {
      setLimitsError('Enter valid positive limits.');
      return;
    }

    const totalMinutes = social + games + web;
    if (totalMinutes <= 0) {
      setLimitsError('Total daily limit must be at least 15 minutes.');
      return;
    }

    const prevLimits = { ...currentLimits };
    const nextLimits = { social, games, web };
    setLimitsError(null);
    updateTimeLimits(activeChildId, nextLimits);
    setFineTuneModalOpen(false);
    showToast(
      `Daily limit set to ${formatTimeLabel(totalMinutes)} for ${childFirstName}.`,
      'check_circle',
      'success',
      {
        label: 'UNDO',
        onUndo: () => {
          updateTimeLimits(activeChildId, prevLimits);
          showToast('Previous daily limit restored.', 'undo', 'success');
        },
      }
    );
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
    setTimeout(() => {
      setSyncing(false);
      setSyncText('Checked just now');
      showToast(
        `Safety rules updated on ${profile.name.split(' ')[0]}’s device`,
        'cloud_done',
        'success'
      );
    }, 550);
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
    desc: string;
    icon: string;
  }> = [
    {
      key: 'social',
      title: 'Social Media Apps',
      desc: '13+ only · TikTok, Discord, Snapchat',
      icon: 'groups',
    },
    {
      key: 'games',
      title: 'Mature Games & Spending',
      desc: 'Blocks 16+ games & store purchases',
      icon: 'sports_esports',
    },
    {
      key: 'web',
      title: 'Safe Web Browsing',
      desc: 'SafeSearch & adult website filter',
      icon: 'travel_explore',
    },
    {
      key: 'ai',
      title: 'AI Chat Safety',
      desc: 'Blocks unfiltered AI chatbots',
      icon: 'smart_toy',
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
    showToast(`${acc.platform} changed to "${friendly}".`, 'manage_accounts', 'success', {
      label: 'UNDO',
      onUndo: () => {
        updateLinkedAccount(activeChildId, acc.id, { status: prevStatus });
        showToast(`${acc.platform} access rule restored.`, 'undo', 'success');
      },
    });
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
      showToast('Safety rules updated.', 'shield', 'success', {
        label: 'UNDO',
        onUndo: () => {
          setGuardrailsForChild(activeChildId, prevGuardrails);
          showToast(
            `Restored "${changedTitle}" setting.`,
            'undo',
            'success'
          );
        },
      });
      return;
    }

    if (pendingConfirm.type === 'remove-account') {
      const removed = removeLinkedAccount(activeChildId, pendingConfirm.account.id);
      setPendingConfirm(null);
      if (!removed) {
        showToast(
          'Something went wrong. Your changes were not saved.',
          'error',
          'danger'
        );
        return;
      }
      showToast(`Removed "${removed.account.platform}".`, 'link_off', 'default', {
        label: 'UNDO',
        onUndo: () => {
          restoreLinkedAccount(activeChildId, removed.account, removed.index);
          showToast(`"${removed.account.platform}" restored.`, 'restore', 'success');
        },
      });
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
    <View style={styles.root}>
      <AppHeader
        title="Children"
        subtitle="Profiles & Limits"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!profile ? (
          <View style={{ paddingTop: 12 }}>
            <EmptyState
              icon="family_restroom"
              title="No child profiles yet"
              description="Add your first child profile to set age limits, connected accounts, and daily screen time rules."
              primaryActionLabel="Add Child"
              onPrimaryAction={handleOpenAddChild}
              secondaryActionLabel="Load Sample Family Data"
              onSecondaryAction={loadSampleFamilyData}
            />
          </View>
        ) : (
          <>
            {/* 1. Compact Child Profile Selector Dropdown */}
            <View style={styles.selectorWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setChildSelectorOpen((prev) => !prev);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Switch child profile. Current: ${profile.name}`}
                accessibilityState={{ expanded: childSelectorOpen }}
                style={[
                  styles.selectorBtn,
                  childSelectorOpen && styles.selectorBtnOpen,
                ]}
              >
                <Image
                  source={
                    profile.photoUri
                      ? { uri: profile.photoUri }
                      : getChildAvatarSource(profile.avatar, profile.age)
                  }
                  style={styles.selectorAvatar}
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={styles.selectorName}>
                    {profile.name}
                  </Text>
                  <Text numberOfLines={1} style={styles.selectorMeta}>
                    Age {profile.age} ·{' '}
                    {pairedRecord
                      ? pairedRecord.isDemo
                        ? 'Demo Paired'
                        : `Paired (${pairedRecord.shortCode})`
                      : 'Not paired'}
                    {isChildLocked ? ' · Locked' : ''}
                  </Text>
                </View>
                <View style={styles.selectorRight}>
                  {childList.length > 1 && (
                    <Text style={styles.selectorCount}>
                      {childList.findIndex((c) => c.id === activeChildId) + 1}/{childList.length}
                    </Text>
                  )}
                  <MaterialIcon
                    name={childSelectorOpen ? 'expand_less' : 'expand_more'}
                    size={22}
                    color={COLORS.softCharcoal}
                  />
                </View>
              </TouchableOpacity>

              {childSelectorOpen && (
                <View style={styles.selectorMenu}>
                  {childList.map((c, idx) => {
                    const active = c.id === activeChildId;
                    const cLocked = Boolean(lockedChildren[c.id]);
                    const cPaired = parentPairedDevices[c.id];
                    const isLast = idx === childList.length - 1;

                    return (
                      <TouchableOpacity
                        key={c.id}
                        activeOpacity={0.8}
                        onPress={() => {
                          LayoutAnimation.configureNext(
                            LayoutAnimation.Presets.easeInEaseOut
                          );
                          setSelectedChild(c.id);
                          setChildSelectorOpen(false);
                          setIsEditingProfile(false);
                          setEditProfileError(null);
                        }}
                        style={[
                          styles.selectorOption,
                          active && styles.selectorOptionActive,
                          isLast && { borderBottomWidth: 0 },
                        ]}
                      >
                        <Image
                          source={
                            c.photoUri
                              ? { uri: c.photoUri }
                              : getChildAvatarSource(c.avatar, c.age)
                          }
                          style={styles.selectorOptionAvatar}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={styles.selectorOptionName}>
                            {c.name}
                          </Text>
                          <Text numberOfLines={1} style={styles.selectorOptionSub}>
                            Age {c.age} ·{' '}
                            {cPaired
                              ? cPaired.isDemo
                                ? 'Demo Paired'
                                : 'Paired'
                              : 'Not paired'}
                            {cLocked ? ' · Device Locked' : ''}
                          </Text>
                        </View>
                        {active && (
                          <MaterialIcon
                            name="check_circle"
                            size={19}
                            filled
                            color={COLORS.softCharcoal}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* 2. Unified Child Overview Card (Soft Peach Clay) */}
            <View style={styles.overviewCard}>
              <View style={styles.overviewTopBar}>
                <View style={styles.statusBadgesRow}>
                  <StatusBadge
                    compact
                    status={isChildLocked ? 'blocked' : 'active'}
                    icon={isChildLocked ? 'lock' : 'verified_user'}
                    label={isChildLocked ? 'Device Locked' : 'Protected'}
                  />
                  <StatusBadge
                    compact
                    status={pairedRecord ? 'success' : 'pending'}
                    icon={pairedRecord ? 'phonelink_setup' : 'link_off'}
                    label={
                      pairedRecord
                        ? pairedRecord.isDemo
                          ? 'Demo Paired'
                          : `Paired · ${pairedRecord.shortCode}`
                        : 'Not Paired'
                    }
                  />
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleSync}
                  style={styles.syncLinkBtn}
                >
                  <MaterialIcon name="refresh" size={14} color={COLORS.softCharcoal} />
                  <Text style={styles.syncLinkText}>
                    {syncing ? 'Checking...' : syncText}
                  </Text>
                </TouchableOpacity>
              </View>

              {isEditingProfile ? (
                <View style={{ gap: 12 }}>
                  {Boolean(editProfileError) && (
                    <View style={styles.inlineErrorBox}>
                      <MaterialIcon name="error" size={16} color={COLORS.error} />
                      <Text style={styles.inlineErrorText}>{editProfileError}</Text>
                    </View>
                  )}

                  <View style={styles.photoPickerRow}>
                    <Image
                      source={
                        draftPhotoUri
                          ? { uri: draftPhotoUri }
                          : getChildAvatarSource(profile.avatar, profile.age)
                      }
                      style={styles.photoPreview}
                    />
                    <View style={{ flex: 1, gap: 6 }}>
                      <Text style={styles.inputLabel}>Profile Photo (Optional)</Text>
                      <View style={styles.photoBtnRow}>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={handlePickEditPhoto}
                          style={styles.photoPickBtn}
                        >
                          <MaterialIcon name="photo_library" size={15} color={COLORS.softCharcoal} />
                          <Text style={styles.photoPickBtnText}>
                            {draftPhotoUri ? 'Change Photo' : 'Upload Photo'}
                          </Text>
                        </TouchableOpacity>
                        {Boolean(draftPhotoUri) && (
                          <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => setDraftPhotoUri(undefined)}
                            style={styles.photoRemoveBtn}
                          >
                            <Text style={styles.photoRemoveBtnText}>Remove</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Child&apos;s Full Name *</Text>
                    <TextInput
                      value={draftName}
                      onChangeText={(txt) => {
                        setDraftName(txt);
                        setEditMissingFields((p) => ({ ...p, name: false }));
                        if (editProfileError) setEditProfileError(null);
                      }}
                      style={[
                        styles.inputBox,
                        editMissingFields.name && styles.inputBoxError,
                      ]}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Age (3–18) *</Text>
                    <TextInput
                      value={draftAge}
                      keyboardType="number-pad"
                      onChangeText={(txt) => {
                        setDraftAge(txt);
                        setEditMissingFields((p) => ({ ...p, age: false }));
                        const ageNum = parseInt(txt, 10);
                        if (!Number.isNaN(ageNum) && ageNum >= 3 && ageNum <= 18) {
                          if (ageNum <= 9) setDraftTier('Junior Guard (6–9 yrs)');
                          else if (ageNum <= 11) setDraftTier('Pre-Teen Guard (10–11 yrs)');
                          else if (ageNum <= 14) setDraftTier('Teen Guard (12–14 yrs)');
                          else setDraftTier('Youth Guard (15–17 yrs)');
                        }
                        if (editProfileError) setEditProfileError(null);
                      }}
                      style={[
                        styles.inputBox,
                        editMissingFields.age && styles.inputBoxError,
                      ]}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Gender (Optional)</Text>
                    <View style={styles.chipRow}>
                      {GENDER_OPTIONS.map((g) => {
                        const active = draftGender === g;
                        return (
                          <TouchableOpacity
                            key={g}
                            activeOpacity={0.75}
                            onPress={() => setDraftGender(g)}
                            style={[styles.selectChip, active && styles.selectChipActive]}
                          >
                            <Text
                              style={[
                                styles.selectChipText,
                                active && styles.selectChipTextActive,
                              ]}
                            >
                              {g}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Main Device *</Text>
                    <TextInput
                      value={draftDevice}
                      onChangeText={(txt) => {
                        setDraftDevice(txt);
                        setEditMissingFields((p) => ({ ...p, device: false }));
                        if (editProfileError) setEditProfileError(null);
                      }}
                      style={[
                        styles.inputBox,
                        editMissingFields.device && styles.inputBoxError,
                      ]}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Age Safety Level</Text>
                    <View style={styles.tierSelectorList}>
                      {TIER_OPTIONS.map((opt) => {
                        const selected = draftTier === opt.value;
                        return (
                          <TouchableOpacity
                            key={opt.value}
                            activeOpacity={0.75}
                            onPress={() => setDraftTier(opt.value)}
                            style={[
                              styles.tierOptionItem,
                              selected && styles.tierOptionItemActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.tierOptionLabel,
                                selected && styles.tierOptionLabelActive,
                              ]}
                            >
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.twoBtnRow}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        setEditProfileError(null);
                        setEditMissingFields({});
                        setIsEditingProfile(false);
                      }}
                      style={styles.editCancelBtn}
                    >
                      <Text style={styles.editCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={handleEditFormSubmit}
                      style={styles.editSaveBtn}
                    >
                      <Text style={styles.editSaveText}>Save Changes</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.overviewProfileRow}>
                    <Image
                      source={
                        profile.photoUri
                          ? { uri: profile.photoUri }
                          : getChildAvatarSource(profile.avatar, profile.age)
                      }
                      style={styles.overviewAvatar}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.overviewName}>
                        {profile.name}
                      </Text>
                      <Text numberOfLines={2} style={styles.overviewMeta}>
                        Age {profile.age} · {profile.device}
                        {profile.gender ? ` · ${profile.gender}` : ''}
                      </Text>
                    </View>
                    <View style={styles.overviewActionIcons}>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        accessibilityLabel="Edit child profile"
                        onPress={openEditProfile}
                        style={styles.iconCircleBtn}
                      >
                        <MaterialIcon name="edit" size={18} color={COLORS.softCharcoal} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        accessibilityLabel="Delete child profile"
                        onPress={() => {
                          if (!ensureParentAuthorized()) return;
                          setPendingConfirm({ type: 'delete-child' });
                        }}
                        style={styles.iconCircleBtn}
                      >
                        <MaterialIcon name="delete_outline" size={18} color={COLORS.error} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.tierRow}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.tierTitle}>
                        {profile.tier}
                      </Text>
                      <Text numberOfLines={1} style={styles.tierSub}>
                        {profile.tierSubtitle}
                      </Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setPolicyModalOpen(true)}
                      style={styles.whatsBlockedBtn}
                    >
                      <Text style={styles.whatsBlockedText}>What&apos;s Blocked?</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>

            {/* 3. Unified Screen Time Today & Daily Limits */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>Screen Time Today</Text>
                <Text style={styles.screenTimeFraction}>
                  {profile.screenTimeUsedLabel} · {profile.screenTimePct}%
                </Text>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressBar,
                    {
                      width:
                        profile.screenTimePct === 0
                          ? '0%'
                          : `${Math.min(100, Math.max(3, profile.screenTimePct))}%`,
                      backgroundColor:
                        isChildLocked || profile.screenTimePct >= 100
                          ? COLORS.error
                          : COLORS.softCharcoal,
                    },
                  ]}
                />
              </View>

              <Text style={styles.cardSubTiny}>
                Daily limit: {profile.screenTimeLimitLabel.replace(' daily limit', '')}
                {activeOverride > 0 ? ` (+${activeOverride}m extra)` : ''} · Local preview
              </Text>

              <View style={styles.limitsStrip}>
                <View style={[styles.limitCell, styles.limitCellDivider]}>
                  <Text style={styles.limitCellVal}>{formatCompactLimit(currentLimits.social)}</Text>
                  <Text style={styles.limitCellLabel}>Social</Text>
                </View>
                <View style={[styles.limitCell, styles.limitCellDivider]}>
                  <Text style={styles.limitCellVal}>{formatCompactLimit(currentLimits.games)}</Text>
                  <Text style={styles.limitCellLabel}>Games</Text>
                </View>
                <View style={styles.limitCell}>
                  <Text style={styles.limitCellVal}>{formatCompactLimit(currentLimits.web)}</Text>
                  <Text style={styles.limitCellLabel}>Web</Text>
                </View>
              </View>

              <View style={styles.twoBtnRow}>
                <AnimatedPressable
                  onPress={() => {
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
                  style={styles.overrideBtn}
                >
                  <MaterialIcon name="timer" size={17} color={COLORS.blushWhite} />
                  <Text style={styles.overrideBtnText}>
                    {activeOverride > 0 ? `+30m (${activeOverride}m)` : '+30 Mins'}
                  </Text>
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={openFineTune}
                  style={styles.limitsBtn}
                >
                  <MaterialIcon name="tune" size={17} color={COLORS.softCharcoal} />
                  <Text style={styles.limitsBtnText}>Set Limits</Text>
                </AnimatedPressable>
              </View>

              {activeOverride > 0 && (
                <View style={styles.overrideNotice}>
                  <Text numberOfLines={1} style={styles.overrideNoticeText}>
                    Extra time ends at {overrideUntilString} (+{activeOverride}m)
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      if (!ensureParentAuthorized()) return;
                      const prevMins = activeOverride;
                      clearOverrideMinutes(activeChildId);
                      showToast('Extra time stopped.', 'schedule', 'default', {
                        label: 'UNDO',
                        onUndo: () => {
                          addOverrideMinutes(activeChildId, prevMins);
                          showToast(`Restored +${prevMins} mins extra time.`, 'undo', 'success');
                        },
                      });
                    }}
                  >
                    <Text style={styles.stopText}>Stop</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* 4. Device Pairing */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>Device Pairing</Text>
                  <Text numberOfLines={1} style={styles.cardSubTiny}>
                    {pairedRecord
                      ? `${pairedRecord.deviceLabel} · ${new Date(
                          pairedRecord.pairedAt
                        ).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}`
                      : 'Pair by scanning a QR code on the child device'}
                  </Text>
                </View>
                <Text style={styles.pairingStatusLabel}>
                  {pairedRecord
                    ? pairedRecord.isDemo
                      ? `Demo · ${pairedRecord.shortCode}`
                      : `Paired · ${pairedRecord.shortCode}`
                    : 'Not Paired'}
                </Text>
              </View>

              <View style={styles.twoBtnRow}>
                <AnimatedPressable
                  onPress={() => {
                    if (!ensureParentAuthorized()) return;
                    setQrModalChildId(activeChildId);
                  }}
                  style={styles.overrideBtn}
                >
                  <MaterialIcon name="qr_code_scanner" size={17} color={COLORS.blushWhite} />
                  <Text style={styles.overrideBtnText}>
                    {pairedRecord ? 'Show QR' : 'Generate QR'}
                  </Text>
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={() => {
                    if (!ensureParentAuthorized()) return;
                    const existing = activePairingTokens[activeChildId];
                    if (!existing || existing.payload.expiresAt <= Date.now()) {
                      generatePairingTokenForChild(activeChildId);
                    }
                    setDemoChildId(activeChildId);
                  }}
                  style={styles.limitsBtn}
                >
                  <MaterialIcon name="phonelink_setup" size={17} color={COLORS.softCharcoal} />
                  <Text style={styles.limitsBtnText}>
                    {pairedRecord?.isDemo ? 'Run Demo' : 'Try Demo Pairing'}
                  </Text>
                </AnimatedPressable>
              </View>

              {pairedRecord && (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingConfirm({
                      type: 'disconnect-pairing',
                      deviceLabel: pairedRecord.deviceLabel,
                      shortCode: pairedRecord.shortCode,
                    });
                  }}
                  style={styles.disconnectPairingBtn}
                >
                  <Text style={styles.disconnectPairingText}>
                    Unpair {pairedRecord.deviceLabel}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* 5. Grouped Safety Rules Card */}
            <SectionCard
              title="Safety Rules"
              metaText={`${activeCount}/4 active`}
              grouped
            >
              {guardrailItems.map((item, idx) => {
                const isOn = activeGuardrails[item.key];
                return (
                  <SettingRow
                    key={item.key}
                    icon={item.icon}
                    iconColor={isOn ? COLORS.softCharcoal : COLORS.textMuted}
                    title={item.title}
                    subtitle={item.desc}
                    showDivider={idx < guardrailItems.length - 1}
                    rightSlot={
                      <SoftSwitch
                        value={isOn}
                        accessibilityLabel={item.title}
                        onValueChange={() => {
                          if (!ensureParentAuthorized()) return;
                          setPendingConfirm({
                            type: 'toggle-guardrail',
                            key: item.key,
                            title: item.title,
                            nextVal: !isOn,
                          });
                        }}
                      />
                    }
                  />
                );
              })}
            </SectionCard>

            {/* 6. Connected Accounts */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.cardTitle}>Connected Accounts</Text>
                  <Text style={styles.cardSubTiny}>Tap access label to switch rule</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    if (!ensureParentAuthorized()) return;
                    setAddAccountError(null);
                    setAddAccountMissing({});
                    setAddAccountOpen(true);
                  }}
                  style={styles.addAccBtn}
                >
                  <MaterialIcon name="add" size={16} color={COLORS.blushWhite} />
                  <Text style={styles.addAccBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              {profile.linkedAccounts.length === 0 ? (
                <Text style={styles.emptyAccountsText}>
                  No online accounts added yet. Tap &quot;Add&quot; to add a school or game account.
                </Text>
              ) : (
                <View>
                  {profile.linkedAccounts.map((acc, index) => (
                    <View
                      key={acc.id}
                      style={[
                        styles.accountRow,
                        index > 0 && styles.accountRowBorder,
                      ]}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={styles.accountPlat}>
                          {acc.platform}{' '}
                          <Text style={styles.accountCat}>· {acc.category}</Text>
                        </Text>
                        <Text numberOfLines={1} style={styles.accountHandle}>
                          {acc.handle}
                        </Text>
                      </View>
                      <View style={styles.accountRight}>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => cycleAccountStatus(acc)}
                          style={[
                            styles.statusTapBtn,
                            acc.status === 'Restricted' && styles.statusTapBtnBlocked,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusTapText,
                              {
                                color:
                                  acc.status === 'Restricted'
                                    ? COLORS.error
                                    : COLORS.softCharcoal,
                              },
                            ]}
                          >
                            {statusDisplayLabel(acc.status)}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => {
                            if (!ensureParentAuthorized()) return;
                            setPendingConfirm({ type: 'remove-account', account: acc });
                          }}
                          style={styles.accDeleteBtn}
                        >
                          <MaterialIcon name="delete_outline" size={18} color={COLORS.textSecondary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* 7. Expandable Content Checker */}
            <View style={styles.sectionBlock}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setCheckerExpanded((prev) => !prev);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded: checkerExpanded }}
                style={styles.checkerToggleCard}
              >
                <View style={styles.checkerToggleIcon}>
                  <MaterialIcon name="travel_explore" size={19} color={COLORS.softCharcoal} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.checkerToggleTitle}>
                    Check an App or Website for {childFirstName}
                  </Text>
                  <Text style={styles.checkerToggleSub}>
                    Check age ratings &amp; saved rules
                  </Text>
                </View>
                <MaterialIcon
                  name={checkerExpanded ? 'expand_less' : 'expand_more'}
                  size={22}
                  color={COLORS.softCharcoal}
                />
              </TouchableOpacity>
              {checkerExpanded && <ContentCheckerCard defaultChildId={activeChildId} />}
            </View>

            {/* 8. Recent Safety Checks */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>Recent Safety Checks</Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => navigate('activity', 'push')}
                  style={styles.seeAllBtn}
                >
                  <Text style={styles.seeAllText}>See All</Text>
                  <MaterialIcon name="chevron_right" size={16} color={COLORS.softCharcoal} />
                </TouchableOpacity>
              </View>

              {childRecentChecks.length === 0 ? (
                <EmptyState
                  icon="history"
                  title={`No safety checks for ${childFirstName} yet`}
                  description="Website checks, blocked items, and parent decisions for this child will appear here."
                  compact
                />
              ) : (
                childRecentChecks.map((item, idx) => {
                  const isBlocked = item.status === 'blocked';
                  const isPending = item.status === 'pending';
                  const statusColor = isBlocked
                    ? COLORS.error
                    : isPending
                    ? COLORS.roseDeep
                    : COLORS.textSecondary;
                  const statusLabel = isBlocked
                    ? 'Blocked'
                    : isPending
                    ? 'Pending'
                    : 'Allowed';

                  return (
                    <View
                      key={item.id}
                      style={[styles.recentRow, idx > 0 && styles.recentRowBorder]}
                    >
                      <MaterialIcon
                        name={item.icon}
                        size={18}
                        color={isBlocked ? COLORS.error : COLORS.softCharcoal}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={styles.recentTitle}>
                          {item.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.recentSub}>
                          {item.alertTitle || item.badgeText || item.category} · {item.timestamp}
                        </Text>
                      </View>
                      <Text style={[styles.recentStatus, { color: statusColor }]}>
                        {statusLabel}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>

            {/* 9. Lock / Unlock Device CTA (Clean, Never Obscured) */}
            <View style={{ gap: 6, paddingBottom: 8 }}>
              <AnimatedPressable
                onPress={() => {
                  if (!ensureParentAuthorized()) return;
                  setPendingConfirm({ type: 'toggle-lock', nextLocked: !isChildLocked });
                }}
                style={[
                  styles.lockDeviceBtn,
                  isChildLocked ? styles.lockDeviceUnlock : styles.lockDeviceLock,
                ]}
              >
                <MaterialIcon
                  name={isChildLocked ? 'lock_open' : 'lock_clock'}
                  size={18}
                  color={isChildLocked ? COLORS.blushWhite : COLORS.error}
                />
                <Text
                  style={[
                    styles.lockDeviceText,
                    { color: isChildLocked ? COLORS.blushWhite : COLORS.error },
                  ]}
                >
                  {isChildLocked
                    ? `Unlock ${childFirstName}'s Device`
                    : `Lock ${childFirstName}'s Device Now`}
                </Text>
              </AnimatedPressable>
              <Text style={styles.lockFooterHint}>
                Updates immediately on {childFirstName}&apos;s device
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {/* Add Connected Account Modal */}
      <Modal
        visible={addAccountOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setAddAccountOpen(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.sheetBackdrop} onPress={() => setAddAccountOpen(false)}>
            <Pressable
              style={[
                styles.sheetCard,
                { paddingBottom: Math.max(insets.bottom + 12, 24) },
              ]}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Add a Connected Account</Text>
                  <Text style={styles.modalSubtitle}>
                    Track an app or school account for {profile?.name || 'your child'}
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setAddAccountOpen(false)}
                  style={styles.modalCloseBtn}
                >
                  <MaterialIcon name="close" size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              {Boolean(addAccountError) && (
                <View style={[styles.inlineErrorBox, { marginTop: 10 }]}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.inlineErrorText}>{addAccountError}</Text>
                </View>
              )}

              <View style={{ gap: 12, marginTop: 12 }}>
                <View style={styles.inputField}>
                  <Text style={styles.inputLabel}>App or Website Name *</Text>
                  <TextInput
                    value={newPlatform}
                    onChangeText={(txt) => {
                      setNewPlatform(txt);
                      setAddAccountMissing((p) => ({ ...p, platform: false }));
                      if (addAccountError) setAddAccountError(null);
                    }}
                    placeholder="e.g. Duolingo, Nintendo Switch, Scratch"
                    placeholderTextColor={COLORS.textMuted}
                    style={[
                      styles.inputBox,
                      addAccountMissing.platform && styles.inputBoxError,
                    ]}
                  />
                </View>

                <View style={styles.inputField}>
                  <Text style={styles.inputLabel}>Username or Email *</Text>
                  <TextInput
                    value={newHandle}
                    autoCapitalize="none"
                    onChangeText={(txt) => {
                      setNewHandle(txt);
                      setAddAccountMissing((p) => ({ ...p, handle: false }));
                      if (addAccountError) setAddAccountError(null);
                    }}
                    placeholder="e.g. @leo_learns or leo@school.edu"
                    placeholderTextColor={COLORS.textMuted}
                    style={[
                      styles.inputBox,
                      addAccountMissing.handle && styles.inputBoxError,
                    ]}
                  />
                </View>

                <View style={styles.inputField}>
                  <Text style={styles.inputLabel}>Type</Text>
                  <View style={styles.chipRow}>
                    {ACCOUNT_CATEGORIES.map((cat) => {
                      const active = newCategory === cat.value;
                      return (
                        <TouchableOpacity
                          key={cat.value}
                          activeOpacity={0.75}
                          onPress={() => setNewCategory(cat.value)}
                          style={[styles.selectChip, active && styles.selectChipActive]}
                        >
                          <Text
                            style={[
                              styles.selectChipText,
                              active && styles.selectChipTextActive,
                            ]}
                          >
                            {cat.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.inputField}>
                  <Text style={styles.inputLabel}>Access Rule</Text>
                  <View style={styles.chipRow}>
                    {ACCOUNT_STATUSES.map((st) => {
                      const active = newStatus === st.value;
                      return (
                        <TouchableOpacity
                          key={st.value}
                          activeOpacity={0.75}
                          onPress={() => setNewStatus(st.value)}
                          style={[styles.selectChip, active && styles.selectChipActive]}
                        >
                          <Text
                            style={[
                              styles.selectChipText,
                              active && styles.selectChipTextActive,
                            ]}
                          >
                            {st.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.twoBtnRow}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setAddAccountOpen(false)}
                    style={styles.editCancelBtn}
                  >
                    <Text style={styles.editCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleAddAccount}
                    style={styles.editSaveBtn}
                  >
                    <Text style={styles.editSaveText}>Save Account</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* What's Blocked Policy Modal */}
      <Modal
        visible={policyModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPolicyModalOpen(false)}
      >
        <Pressable style={styles.centerBackdrop} onPress={() => setPolicyModalOpen(false)}>
          <Pressable style={styles.centerModalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  What AgeGuard Blocks for {childFirstName}
                </Text>
                <Text style={styles.modalSubtitle}>{profile?.tier || 'Child Protection'}</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setPolicyModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <MaterialIcon name="close" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 12, paddingVertical: 14 }}>
              <View style={styles.policyPoint}>
                <MaterialIcon name="check_circle" size={18} color={COLORS.softCharcoal} />
                <Text style={styles.policyPointText}>
                  <Text style={{ fontFamily: FONTS.sansBold }}>Social Media: </Text>
                  Apps meant for older teens (ages 13+ or 16+) require your approval before opening.
                </Text>
              </View>
              <View style={styles.policyPoint}>
                <MaterialIcon name="check_circle" size={18} color={COLORS.softCharcoal} />
                <Text style={styles.policyPointText}>
                  <Text style={{ fontFamily: FONTS.sansBold }}>Purchases: </Text>
                  Game coins, subscriptions, and store purchases cannot go through without your
                  permission.
                </Text>
              </View>
              <View style={styles.policyPoint}>
                <MaterialIcon name="check_circle" size={18} color={COLORS.softCharcoal} />
                <Text style={styles.policyPointText}>
                  <Text style={{ fontFamily: FONTS.sansBold }}>Websites &amp; AI: </Text>
                  Adult websites and unfiltered AI chat sites are blocked automatically.
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setPolicyModalOpen(false)}
              style={styles.editSaveBtn}
            >
              <Text style={styles.editSaveText}>Got It</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Set Daily Limits Modal */}
      <Modal
        visible={fineTuneModalOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setFineTuneModalOpen(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setFineTuneModalOpen(false)}>
          <Pressable
            style={[
              styles.sheetCard,
              { paddingBottom: Math.max(insets.bottom + 12, 24) },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Daily Screen Time</Text>
                <Text style={styles.modalSubtitle}>
                  Total: {formatTimeLabel(draftLimits.social + draftLimits.games + draftLimits.web)} for {childFirstName}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setFineTuneModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <MaterialIcon name="close" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 16, paddingVertical: 14 }}>
              {(
                [
                  { key: 'social', label: 'Social & Messaging Apps', max: 180 },
                  { key: 'games', label: 'Games & Entertainment', max: 240 },
                  { key: 'web', label: 'Web Browsing', max: 180 },
                ] as const
              ).map((item) => {
                const val = draftLimits[item.key];
                return (
                  <View key={item.key} style={{ gap: 6 }}>
                    <View style={styles.limitRowTop}>
                      <Text style={styles.limitLabel}>{item.label}</Text>
                      <Text style={styles.limitValue}>{formatTimeLabel(val)}</Text>
                    </View>
                    <View style={styles.sliderControlsRow}>
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() =>
                          setDraftLimits((prev) => ({
                            ...prev,
                            [item.key]: Math.max(0, prev[item.key] - 15),
                          }))
                        }
                        style={styles.stepBtn}
                      >
                        <Text style={styles.stepBtnText}>-</Text>
                      </TouchableOpacity>
                      <Slider
                        style={{ flex: 1, height: 38 }}
                        minimumValue={0}
                        maximumValue={item.max}
                        step={15}
                        value={val}
                        minimumTrackTintColor={COLORS.softCharcoal}
                        maximumTrackTintColor={COLORS.peachClay}
                        thumbTintColor={COLORS.softCharcoal}
                        onValueChange={(v) =>
                          setDraftLimits((prev) => ({
                            ...prev,
                            [item.key]: Math.round(v),
                          }))
                        }
                      />
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() =>
                          setDraftLimits((prev) => ({
                            ...prev,
                            [item.key]: Math.min(item.max, prev[item.key] + 15),
                          }))
                        }
                        style={styles.stepBtn}
                      >
                        <Text style={styles.stepBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>

            {limitsError ? (
              <View
                style={{
                  backgroundColor: COLORS.errorBg,
                  borderRadius: RADII.sm,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  marginTop: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: FONTS.sansSemiBold,
                    fontSize: 12.5,
                    color: COLORS.error,
                  }}
                >
                  {limitsError}
                </Text>
              </View>
            ) : null}

            <View style={styles.twoBtnRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  setLimitsError(null);
                  setFineTuneModalOpen(false);
                }}
                style={styles.editCancelBtn}
              >
                <Text style={styles.editCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSaveLimits}
                style={styles.editSaveBtn}
              >
                <Text style={styles.editSaveText}>Save Limits</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(pendingConfirm)}
        title={
          pendingConfirm?.type === 'delete-child'
            ? 'Delete Child Profile?'
            : pendingConfirm?.type === 'disconnect-pairing'
            ? `Disconnect ${childFirstName}'s phone?`
            : pendingConfirm?.type === 'save-edit'
            ? `Save changes to ${childFirstName}'s profile?`
            : pendingConfirm?.type === 'toggle-guardrail'
            ? pendingConfirm.nextVal
              ? `Turn On ${pendingConfirm.title}?`
              : `Turn Off ${pendingConfirm.title}?`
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
            ? "Are you sure you want to delete this child's profile? This will remove their profile details and settings."
            : pendingConfirm?.type === 'disconnect-pairing'
            ? `Disconnect "${pendingConfirm.deviceLabel}" (Code ${pendingConfirm.shortCode}) from ${childFirstName}'s profile?`
            : pendingConfirm?.type === 'save-edit'
            ? `Changes to ${draftName.trim()}'s age, device, or safety level will take effect right away.`
            : pendingConfirm?.type === 'toggle-guardrail'
            ? pendingConfirm.nextVal
              ? `Turn on "${pendingConfirm.title}" to add extra protection for ${childFirstName}.`
              : `If you turn off "${pendingConfirm.title}", ${childFirstName} will no longer be blocked from those apps or sites.`
            : pendingConfirm?.type === 'remove-account'
            ? `Remove "${pendingConfirm.account.platform}" from ${childFirstName}'s connected accounts?`
            : pendingConfirm?.type === 'toggle-lock'
            ? pendingConfirm.nextLocked
              ? `This will pause apps, websites, and games on ${childFirstName}'s ${profile?.device || 'device'} until unlocked.`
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

      {childList.length > 0 && (
        <FloatingActionButton
          label="Add Child"
          icon="add"
          onPress={handleOpenAddChild}
          accessibilityLabel="Add a new child profile"
        />
      )}

      <NavigationBar activeTab="profiles" />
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
    paddingBottom: 112,
    gap: SPACING.md,
  },
  selectorWrap: {
    gap: SPACING.sm,
  },
  selectorBtn: {
    ...CARD_STYLES.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  selectorBtnOpen: {
    borderColor: COLORS.dustyRose,
  },
  selectorAvatar: {
    width: 40,
    height: 40,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
  },
  selectorName: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.softCharcoal,
  },
  selectorMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  selectorRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectorCount: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  selectorMenu: {
    ...CARD_STYLES.base,
    padding: 0,
    borderColor: COLORS.dustyRose,
    overflow: 'hidden',
  },
  selectorOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 58,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  selectorOptionActive: {
    backgroundColor: COLORS.peachClay,
  },
  selectorOptionAvatar: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
  },
  selectorOptionName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
  },
  selectorOptionSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  statusBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  checkerToggleCard: {
    ...CARD_STYLES.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  checkerToggleIcon: {
    width: 40,
    height: 40,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkerToggleTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  checkerToggleSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  overviewCard: {
    ...CARD_STYLES.peach,
    gap: 14,
  },
  overviewTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  overviewStatus: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.roseDeep,
  },
  syncLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 28,
  },
  syncLinkText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  overviewProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  overviewAvatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.blushWhite,
  },
  overviewName: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.softCharcoal,
  },
  overviewMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  overviewActionIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 74, 74, 0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  tierTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  tierSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  whatsBlockedBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    minHeight: 36,
    borderRadius: 10,
    backgroundColor: COLORS.blushWhite,
    justifyContent: 'center',
  },
  whatsBlockedText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  card: {
    ...CARD_STYLES.base,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16.5,
    color: COLORS.softCharcoal,
  },
  cardSubTiny: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  screenTimeFraction: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceSubtle,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  limitsStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    paddingVertical: 10,
  },
  limitCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  limitCellDivider: {
    borderRightWidth: 1,
    borderRightColor: COLORS.hairline,
  },
  limitCellVal: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  limitCellLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  twoBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  overrideBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 10,
  },
  overrideBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.blushWhite,
  },
  limitsBtn: {
    ...BUTTON_STYLES.secondary,
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 10,
  },
  limitsBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  overrideNotice: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  overrideNoticeText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
    flex: 1,
  },
  stopText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.roseDeep,
    paddingHorizontal: 6,
  },
  pairingStatusLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  disconnectPairingBtn: {
    minHeight: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  disconnectPairingText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.error,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17.5,
    color: COLORS.softCharcoal,
  },
  sectionCountText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  groupedCard: {
    ...CARD_STYLES.base,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  guardrailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    minHeight: 60,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  guardrailTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
  },
  guardrailDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  addAccBtn: {
    ...BUTTON_STYLES.primary,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  addAccBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.blushWhite,
  },
  emptyAccountsText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  accountRow: {
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  accountRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  accountPlat: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  accountCat: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  accountHandle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  accountRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusTapBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    justifyContent: 'center',
  },
  statusTapBtnBlocked: {
    backgroundColor: COLORS.errorBg,
  },
  statusTapText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
  },
  accDeleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 36,
  },
  seeAllText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  recentRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  recentTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  recentSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  recentStatus: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
  },
  lockDeviceBtn: {
    minHeight: 48,
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lockDeviceLock: {
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  lockDeviceUnlock: {
    ...BUTTON_STYLES.primary,
  },
  lockDeviceText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
  },
  lockFooterHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  inlineErrorBox: {
    padding: 10,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  inlineErrorText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.errorDeep,
  },
  inputField: {
    gap: 5,
  },
  inputLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  inputBox: {
    height: 46,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  inputBoxError: {
    borderColor: COLORS.error,
    borderWidth: 1.5,
    backgroundColor: COLORS.errorBg,
  },
  tierSelectorList: {
    gap: 6,
  },
  tierOptionItem: {
    padding: 11,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tierOptionItemActive: {
    backgroundColor: COLORS.softCharcoal,
    borderColor: COLORS.softCharcoal,
  },
  tierOptionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  tierOptionLabelActive: {
    color: COLORS.blushWhite,
  },
  editCancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCancelText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  editSaveBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  editSaveText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.blushWhite,
  },
  photoPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.blushWhite,
  },
  photoPreview: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.peachClay,
  },
  photoBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoPickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.peachClay,
  },
  photoPickBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  photoRemoveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.errorBg,
  },
  photoRemoveBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
  },
  sheetBackdrop: {
    ...MODAL_STYLES.backdrop,
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
  },
  sheetCard: {
    ...MODAL_STYLES.sheet,
    maxHeight: '88%',
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.dustyRose,
    alignSelf: 'center',
    marginBottom: 12,
  },
  centerBackdrop: {
    ...MODAL_STYLES.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  centerModalCard: {
    ...MODAL_STYLES.card,
    maxWidth: 380,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.softCharcoal,
  },
  modalSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  selectChipActive: {
    backgroundColor: COLORS.softCharcoal,
    borderColor: COLORS.softCharcoal,
  },
  selectChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  selectChipTextActive: {
    color: COLORS.blushWhite,
  },
  policyPoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  policyPointText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.softCharcoal,
  },
  limitRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  limitLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  limitValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.roseDeep,
  },
  sliderControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 18,
    color: COLORS.softCharcoal,
  },
});
