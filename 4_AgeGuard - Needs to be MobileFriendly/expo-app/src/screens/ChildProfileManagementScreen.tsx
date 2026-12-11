import React, { useMemo, useState } from 'react';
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
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getChildAvatarSource } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContentCheckerCard } from '../components/ContentCheckerCard';
import { EmptyState } from '../components/EmptyState';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { GuardrailSettings, LinkedOnlineAccount, TimeLimits } from '../types';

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
  | { type: 'toggle-guardrail'; key: keyof GuardrailSettings; title: string; nextVal: boolean }
  | { type: 'save-limits'; nextLimits: TimeLimits }
  | { type: 'remove-account'; account: LinkedOnlineAccount }
  | { type: 'toggle-lock'; nextLocked: boolean }
  | null;

export const ChildProfileManagementScreen: React.FC = () => {
  const {
    navigate,
    selectedChild,
    setSelectedChild,
    childProfiles,
    addChildProfile,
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
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const childList = Object.values(childProfiles);
  const profile = childProfiles[selectedChild] || childList[0];
  const activeChildId = profile?.id ?? '';

  const [syncing, setSyncing] = useState(false);
  const [syncText, setSyncText] = useState('Checked 2m ago');
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [fineTuneModalOpen, setFineTuneModalOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingProfileConfirm>(null);

  // Add Child Modal
  const [addChildOpen, setAddChildOpen] = useState(false);
  const [newChildName, setNewChildName] = useState('');
  const [newChildAge, setNewChildAge] = useState('10');
  const [newChildGrade, setNewChildGrade] = useState('5th Grade');
  const [newChildDevice, setNewChildDevice] = useState('Family iPad');
  const [newChildTier, setNewChildTier] = useState('Pre-Teen Guard (10–11 yrs)');
  const [addChildError, setAddChildError] = useState<string | null>(null);
  const [addChildMissingFields, setAddChildMissingFields] = useState<{
    name?: boolean;
    age?: boolean;
    device?: boolean;
  }>({});

  // Edit Child Profile Inline State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile?.name ?? '');
  const [draftAge, setDraftAge] = useState(profile ? String(profile.age) : '10');
  const [draftGrade, setDraftGrade] = useState(profile?.grade ?? '');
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

  const openEditProfile = () => {
    if (!profile) return;
    if (!ensureParentAuthorized()) return;
    setDraftName(profile.name);
    setDraftAge(String(profile.age));
    setDraftGrade(profile.grade);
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
      grade: draftGrade.trim() || profile.grade,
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

  const handleCreateChild = () => {
    if (!ensureParentAuthorized()) return;
    const trimmedName = newChildName.trim();
    const trimmedDevice = newChildDevice.trim();
    const parsedAge = parseInt(newChildAge, 10);

    const missing = {
      name: !trimmedName,
      age: !newChildAge.trim() || Number.isNaN(parsedAge),
      device: !trimmedDevice,
    };

    if (missing.name || missing.age || missing.device) {
      setAddChildMissingFields(missing);
      setAddChildError('Please complete all required fields before continuing.');
      return;
    }

    if (trimmedName.length < 2) {
      setAddChildMissingFields({ name: true });
      setAddChildError('Please enter your child’s name (at least 2 letters).');
      return;
    }
    if (parsedAge < 3 || parsedAge > 18) {
      setAddChildMissingFields({ age: true });
      setAddChildError('Please enter a valid age between 3 and 18.');
      return;
    }

    const prevSelected = activeChildId;
    const res = addChildProfile({
      name: trimmedName,
      age: parsedAge,
      grade: newChildGrade.trim() || 'Student',
      device: trimmedDevice,
      tier: newChildTier,
    });

    if (!res.ok || !res.profile) {
      setAddChildMissingFields({ name: true });
      setAddChildError(
        res.error || 'Something went wrong. Your changes were not saved. Please try again.'
      );
      return;
    }

    const createdProfile = res.profile;
    setAddChildMissingFields({});
    setAddChildError(null);
    setAddChildOpen(false);
    setNewChildName('');

    showToast(`Added ${createdProfile.name}.`, 'person_add', 'success', {
      label: 'UNDO',
      onUndo: () => {
        deleteChildProfile(createdProfile.id);
        setSelectedChild(prevSelected);
        showToast('New child profile removed.', 'undo');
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
    setTimeout(() => {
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

  const guardrailItems: Array<{
    key: keyof GuardrailSettings;
    title: string;
    tag: string;
    desc: string;
    icon: string;
    iconBg: string;
    iconColor: string;
  }> = [
    {
      key: 'social',
      title: 'Social Media Apps',
      tag: 'Ages 13+ Only',
      desc: 'Blocks TikTok, Discord, and Snapchat unless you approve them first.',
      icon: 'groups',
      iconBg: COLORS.indigo50,
      iconColor: COLORS.indigo700,
    },
    {
      key: 'games',
      title: 'Mature Games & Spending',
      tag: 'Blocks 16+ Games',
      desc: 'Blocks games rated for ages 16+ and stops accidental in-app purchases.',
      icon: 'sports_esports',
      iconBg: COLORS.blue50,
      iconColor: COLORS.blue700,
    },
    {
      key: 'web',
      title: 'Safe Web Browsing',
      tag: 'SafeSearch On',
      desc: 'Keeps Google & Bing SafeSearch turned on and blocks adult websites.',
      icon: 'travel_explore',
      iconBg: COLORS.teal50,
      iconColor: COLORS.teal700,
    },
    {
      key: 'ai',
      title: 'AI Chat Safety',
      tag: 'Protected',
      desc: 'Blocks unfiltered AI chatbots and unverified AI companion apps.',
      icon: 'smart_toy',
      iconBg: COLORS.purple50,
      iconColor: COLORS.purple700,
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

    if (pendingConfirm.type === 'toggle-guardrail') {
      const prevGuardrails = { ...activeGuardrails };
      toggleGuardrail(activeChildId, pendingConfirm.key);
      const changedTitle = pendingConfirm.title;
      setPendingConfirm(null);
      showToast('Age restrictions updated.', 'shield', 'success', {
        label: 'UNDO',
        onUndo: () => {
          setGuardrailsForChild(activeChildId, prevGuardrails);
          showToast(
            `Previous age restriction settings for "${changedTitle}" restored.`,
            'undo',
            'success'
          );
        },
      });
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
        title="Child Settings"
        subtitle="Protection & Limits"
        backButton={{
          ariaLabel: 'Go back to Home',
          onClick: () => navigate('dashboard', 'push_back'),
        }}
        rightSlot={
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              if (!ensureParentAuthorized()) return;
              setAddChildError(null);
              setAddChildMissingFields({});
              setAddChildOpen(true);
            }}
            style={styles.headerAddBtn}
          >
            <MaterialIcon name="person_add" size={16} color="#ffffff" />
            <Text style={styles.headerAddBtnText}>Add Child</Text>
          </TouchableOpacity>
        }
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
              onPrimaryAction={() => {
                if (!ensureParentAuthorized()) return;
                setAddChildError(null);
                setAddChildMissingFields({});
                setAddChildOpen(true);
              }}
              secondaryActionLabel="Load Sample Family Data"
              onSecondaryAction={loadSampleFamilyData}
            />
          </View>
        ) : (
          <>
        {/* Child Switcher Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.switcherRow}
        >
          {childList.map((c) => {
            const active = c.id === activeChildId;
            return (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.85}
                onPress={() => {
                  setSelectedChild(c.id);
                  setIsEditingProfile(false);
                  setEditProfileError(null);
                }}
                style={[styles.switcherPill, active && styles.switcherPillActive]}
              >
                <Image
                  source={getChildAvatarSource(c.avatar, c.age)}
                  style={styles.switcherAvatar}
                />
                <Text
                  style={[
                    styles.switcherText,
                    active && styles.switcherTextActive,
                  ]}
                >
                  {c.name.split(' ')[0]} (Age {c.age})
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              if (!ensureParentAuthorized()) return;
              setAddChildError(null);
              setAddChildMissingFields({});
              setAddChildOpen(true);
            }}
            style={styles.addAnotherPill}
          >
            <MaterialIcon name="add_circle" size={16} color={COLORS.secondary} />
            <Text style={styles.addAnotherText}>Add Another Child</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Hero Status Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopBar}>
            <View style={styles.heroStatusRow}>
              <MaterialIcon
                name={isChildLocked ? 'lock' : 'verified_user'}
                size={16}
                color={isChildLocked ? COLORS.red300 : COLORS.teal300}
              />
              <Text
                style={[
                  styles.heroStatusText,
                  { color: isChildLocked ? COLORS.red300 : COLORS.teal300 },
                ]}
              >
                {isChildLocked
                  ? 'Device is currently locked'
                  : 'Your child’s access restrictions are turned on'}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSync}
              style={styles.heroSyncPill}
            >
              <Text style={styles.heroSyncText}>{syncText}</Text>
              <MaterialIcon
                name="refresh"
                size={14}
                color={syncing ? '#ffffff' : '#cbd5e1'}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.heroProfileRow}>
            <Image
              source={getChildAvatarSource(profile.avatar, profile.age)}
              style={styles.heroAvatar}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.heroNameLine}>
                <Text numberOfLines={1} style={styles.heroName}>
                  {profile.name}
                </Text>
                <Text style={styles.heroAgeGrade}>
                  · Age {profile.age} · {profile.grade}
                </Text>
              </View>
              <View style={styles.heroDeviceRow}>
                <MaterialIcon name="smartphone" size={14} color={COLORS.slate400} />
                <Text numberOfLines={1} style={styles.heroDeviceText}>
                  Device: {profile.device}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tierBanner}>
            <View style={styles.tierLeft}>
              <View style={styles.tierIconBox}>
                <MaterialIcon name="verified" size={18} color={COLORS.teal300} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={styles.tierTitle}>
                  {profile.tier}
                </Text>
                <Text numberOfLines={1} style={styles.tierSub}>
                  {profile.tierSubtitle}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setPolicyModalOpen(true)}
              style={styles.whatsBlockedBtn}
            >
              <Text style={styles.whatsBlockedText}>What&apos;s Blocked?</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Give Extra Time & Daily Limits */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <MaterialIcon
                name="hourglass_top"
                size={20}
                color={COLORS.onTertiaryContainer}
              />
              <Text style={styles.cardTitle}>Extra Time &amp; Daily Limits</Text>
            </View>
            {activeOverride > 0 && (
              <Text style={styles.overrideBadge}>+{activeOverride}m Added</Text>
            )}
          </View>

          <Text style={styles.cardDesc}>
            Give {childFirstName} extra time today for homework or a treat, or change their daily
            screen time limits.
          </Text>

          <View style={styles.twoBtnRow}>
            <TouchableOpacity
              activeOpacity={0.85}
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
              <MaterialIcon name="timer" size={18} color={COLORS.teal400} />
              <Text style={styles.overrideBtnText}>
                {activeOverride > 0 ? `+30m (${activeOverride}m)` : 'Give +30 Mins'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={openFineTune}
              style={styles.limitsBtn}
            >
              <MaterialIcon name="tune" size={18} color={COLORS.secondary} />
              <Text style={styles.limitsBtnText}>Set Daily Limits</Text>
            </TouchableOpacity>
          </View>

          {activeOverride > 0 && (
            <View style={styles.overrideNotice}>
              <View style={styles.overrideNoticeLeft}>
                <MaterialIcon name="check_circle" size={18} color={COLORS.teal700} />
                <Text numberOfLines={1} style={styles.overrideNoticeText}>
                  Extra time ends at {overrideUntilString} (+{activeOverride}m)
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.75}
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

        {/* Child Information Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <MaterialIcon name="badge" size={20} color={COLORS.secondary} />
              <Text style={styles.cardTitle}>Child Information</Text>
            </View>
            {!isEditingProfile && (
              <View style={styles.cardHeaderBtns}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={openEditProfile}
                  style={styles.smallEditBtn}
                >
                  <MaterialIcon name="edit" size={15} color={COLORS.onSurface} />
                  <Text style={styles.smallEditText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingConfirm({ type: 'delete-child' });
                  }}
                  style={styles.smallDeleteBtn}
                >
                  <MaterialIcon name="delete" size={15} color={COLORS.red700} />
                  <Text style={styles.smallDeleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {isEditingProfile ? (
            <View style={{ gap: 12 }}>
              {Boolean(editProfileError) && (
                <View style={styles.inlineErrorBox}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.inlineErrorText}>{editProfileError}</Text>
                </View>
              )}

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

              <View style={styles.twoColInputs}>
                <View style={[styles.inputField, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Age (3–18) *</Text>
                  <TextInput
                    value={draftAge}
                    keyboardType="number-pad"
                    onChangeText={(txt) => {
                      setDraftAge(txt);
                      setEditMissingFields((p) => ({ ...p, age: false }));
                      if (editProfileError) setEditProfileError(null);
                    }}
                    style={[
                      styles.inputBox,
                      editMissingFields.age && styles.inputBoxError,
                    ]}
                  />
                </View>
                <View style={[styles.inputField, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>School Grade</Text>
                  <TextInput
                    value={draftGrade}
                    onChangeText={setDraftGrade}
                    placeholder="e.g. 7th Grade"
                    placeholderTextColor={COLORS.outline}
                    style={styles.inputBox}
                  />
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
                        activeOpacity={0.8}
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
                  activeOpacity={0.8}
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
            <View style={styles.infoGrid}>
              <View style={styles.infoCell}>
                <Text style={styles.infoCellLabel}>Child Name</Text>
                <Text numberOfLines={1} style={styles.infoCellValue}>
                  {profile.name}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoCellLabel}>Age &amp; Grade</Text>
                <Text numberOfLines={1} style={styles.infoCellValue}>
                  {profile.age} yrs · {profile.grade}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoCellLabel}>Device Used</Text>
                <Text numberOfLines={1} style={styles.infoCellValue}>
                  {profile.device}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoCellLabel}>Age Safety Group</Text>
                <Text
                  numberOfLines={1}
                  style={[styles.infoCellValue, { color: COLORS.secondary }]}
                >
                  {profile.tier}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Connected Accounts */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.cardTitleGroup, { flex: 1 }]}>
              <MaterialIcon name="link" size={20} color={COLORS.onTertiaryContainer} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Connected Accounts</Text>
                <Text style={styles.cardSubTiny}>
                  Tap a badge to change Trusted, Watched, or Blocked.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setAddAccountError(null);
                setAddAccountMissing({});
                setAddAccountOpen(true);
              }}
              style={styles.addAccBtn}
            >
              <MaterialIcon name="add" size={16} color="#ffffff" />
              <Text style={styles.addAccBtnText}>Add</Text>
            </TouchableOpacity>
          </View>

          {profile.linkedAccounts.length === 0 ? (
            <View style={styles.emptyAccountsBox}>
              <Text style={styles.emptyAccountsText}>
                No online accounts added yet. Tap &quot;Add&quot; to keep track of a school or game
                account.
              </Text>
            </View>
          ) : (
            <View style={styles.accountsList}>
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
                      activeOpacity={0.8}
                      onPress={() => cycleAccountStatus(acc)}
                      style={[
                        styles.statusBadge,
                        acc.status === 'Verified'
                          ? styles.statusBadgeOk
                          : acc.status === 'Monitored'
                          ? styles.statusBadgeWatch
                          : styles.statusBadgeBlock,
                      ]}
                    >
                      <MaterialIcon
                        name={
                          acc.status === 'Verified'
                            ? 'check_circle'
                            : acc.status === 'Monitored'
                            ? 'visibility'
                            : 'block'
                        }
                        size={13}
                        color={
                          acc.status === 'Verified'
                            ? COLORS.emerald800
                            : acc.status === 'Monitored'
                            ? COLORS.blue800
                            : COLORS.red800
                        }
                      />
                      <Text
                        style={[
                          styles.statusBadgeText,
                          {
                            color:
                              acc.status === 'Verified'
                                ? COLORS.emerald800
                                : acc.status === 'Monitored'
                                ? COLORS.blue800
                                : COLORS.red800,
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
                      <MaterialIcon name="delete" size={17} color={COLORS.onSurfaceVariant} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Age Restrictions */}
        <View style={styles.sectionBlock}>
          <View style={styles.guardHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Age Restrictions &amp; Safety Rules for {childFirstName}
              </Text>
              <Text style={styles.sectionSubtitle}>
                Changing a rule asks for confirmation first so nothing is switched off by mistake.
              </Text>
            </View>
            <View
              style={[
                styles.countPill,
                {
                  backgroundColor:
                    activeCount === 4
                      ? COLORS.emerald50
                      : activeCount === 0
                      ? COLORS.red50
                      : COLORS.amber50,
                },
              ]}
            >
              <Text
                style={[
                  styles.countPillText,
                  {
                    color:
                      activeCount === 4
                        ? COLORS.emerald800
                        : activeCount === 0
                        ? COLORS.red700
                        : COLORS.amber800,
                  },
                ]}
              >
                {activeCount} of 4 ON
              </Text>
            </View>
          </View>

          <View style={{ gap: 10 }}>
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
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.85}
                  onPress={requestToggle}
                  style={styles.guardrailCard}
                >
                  <View style={styles.guardrailLeft}>
                    <View
                      style={[
                        styles.guardrailIconBox,
                        { backgroundColor: item.iconBg },
                      ]}
                    >
                      <MaterialIcon name={item.icon} size={21} color={item.iconColor} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.guardrailTitle}>
                        {item.title}{' '}
                        <Text style={styles.guardrailTag}>· {item.tag}</Text>
                      </Text>
                      <Text style={styles.guardrailDesc}>{item.desc}</Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.toggleTrack,
                      { backgroundColor: isOn ? COLORS.primaryContainer : COLORS.slate300 },
                    ]}
                  >
                    <View
                      style={[
                        styles.toggleThumb,
                        isOn ? styles.toggleThumbOn : styles.toggleThumbOff,
                      ]}
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Content Checker */}
        <ContentCheckerCard defaultChildId={activeChildId} />

        {/* Recent Safety Checks */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <MaterialIcon name="history" size={20} color={COLORS.textPrimary} />
              <Text style={styles.cardTitle}>Recent Safety Checks</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigate('activity', 'push')}
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>See All</Text>
              <MaterialIcon name="chevron_right" size={16} color={COLORS.secondaryDeep} />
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
              const circleBg = isBlocked
                ? COLORS.errorBg
                : isPending
                ? COLORS.warningBg
                : COLORS.successBg;
              const iconColor = isBlocked
                ? COLORS.error
                : isPending
                ? COLORS.warning
                : COLORS.success;
              const statusLabel = isBlocked
                ? 'Blocked'
                : isPending
                ? 'Pending Approval'
                : 'Approved';

              return (
                <View
                  key={item.id}
                  style={[styles.recentRow, idx > 0 && styles.recentRowBorder]}
                >
                  <View style={[styles.recentIconCircle, { backgroundColor: circleBg }]}>
                    <MaterialIcon name={item.icon} size={18} color={iconColor} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={styles.recentTitle}>
                      {item.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.recentSub}>
                      {item.alertTitle || item.badgeText || item.category}
                    </Text>
                  </View>
                  <View style={styles.recentRight}>
                    <Text style={[styles.recentStatus, { color: iconColor }]}>
                      {statusLabel}
                    </Text>
                    <Text style={styles.recentTime}>{item.timestamp}</Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Lock / Unlock Device Button */}
        <View style={{ gap: 6, paddingBottom: 12 }}>
          <TouchableOpacity
            activeOpacity={0.85}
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
              size={19}
              color={isChildLocked ? '#ffffff' : COLORS.red700}
            />
            <Text
              style={[
                styles.lockDeviceText,
                { color: isChildLocked ? '#ffffff' : COLORS.red700 },
              ]}
            >
              {isChildLocked
                ? `Unlock ${childFirstName}'s Device`
                : `Lock ${childFirstName}'s Device Now`}
            </Text>
          </TouchableOpacity>
          <Text style={styles.lockFooterHint}>
            Changes take effect right away on {childFirstName}&apos;s device.
          </Text>
        </View>
          </>
        )}
      </ScrollView>

      {/* Add Child Modal */}
      <Modal
        visible={addChildOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setAddChildOpen(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.sheetBackdrop} onPress={() => setAddChildOpen(false)}>
            <Pressable
              style={[
                styles.sheetCard,
                { paddingBottom: Math.max(insets.bottom + 12, 24) },
              ]}
              onPress={(e) => e.stopPropagation()}
            >
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={styles.modalTitle}>Add a Child Profile</Text>
                    <Text style={styles.modalSubtitle}>
                      Set up age-based protection in just a few simple steps
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setAddChildOpen(false)}
                    style={styles.modalCloseBtn}
                  >
                    <MaterialIcon name="close" size={18} color={COLORS.slate500} />
                  </TouchableOpacity>
                </View>

                {Boolean(addChildError) && (
                  <View style={[styles.inlineErrorBox, { marginTop: 12 }]}>
                    <MaterialIcon name="error" size={16} color={COLORS.error} />
                    <Text style={styles.inlineErrorText}>{addChildError}</Text>
                  </View>
                )}

                <View style={{ gap: 12, marginTop: 14 }}>
                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Child&apos;s Name *</Text>
                    <TextInput
                      value={newChildName}
                      onChangeText={(txt) => {
                        setNewChildName(txt);
                        setAddChildMissingFields((p) => ({ ...p, name: false }));
                        if (addChildError) setAddChildError(null);
                      }}
                      placeholder="e.g. Noah Jenkins"
                      placeholderTextColor={COLORS.outline}
                      style={[
                        styles.inputBox,
                        addChildMissingFields.name && styles.inputBoxError,
                      ]}
                    />
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={[styles.inputField, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Age (3–18) *</Text>
                      <TextInput
                        value={newChildAge}
                        keyboardType="number-pad"
                        onChangeText={(txt) => {
                          setNewChildAge(txt);
                          setAddChildMissingFields((p) => ({ ...p, age: false }));
                          const ageNum = parseInt(txt, 10);
                          if (!Number.isNaN(ageNum)) {
                            if (ageNum <= 9) setNewChildTier('Junior Guard (6–9 yrs)');
                            else if (ageNum <= 11) setNewChildTier('Pre-Teen Guard (10–11 yrs)');
                            else if (ageNum <= 14) setNewChildTier('Teen Guard (12–14 yrs)');
                            else setNewChildTier('Youth Guard (15–17 yrs)');
                          }
                          if (addChildError) setAddChildError(null);
                        }}
                        style={[
                          styles.inputBox,
                          addChildMissingFields.age && styles.inputBoxError,
                        ]}
                      />
                    </View>
                    <View style={[styles.inputField, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>School Grade</Text>
                      <TextInput
                        value={newChildGrade}
                        onChangeText={setNewChildGrade}
                        placeholder="e.g. 5th Grade"
                        placeholderTextColor={COLORS.outline}
                        style={styles.inputBox}
                      />
                    </View>
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Device They Use *</Text>
                    <TextInput
                      value={newChildDevice}
                      onChangeText={(txt) => {
                        setNewChildDevice(txt);
                        setAddChildMissingFields((p) => ({ ...p, device: false }));
                        if (addChildError) setAddChildError(null);
                      }}
                      placeholder="e.g. Family iPad or Android Phone"
                      placeholderTextColor={COLORS.outline}
                      style={[
                        styles.inputBox,
                        addChildMissingFields.device && styles.inputBoxError,
                      ]}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>Safety Level</Text>
                    <View style={styles.tierSelectorList}>
                      {TIER_OPTIONS.map((opt) => {
                        const selected = newChildTier === opt.value;
                        return (
                          <TouchableOpacity
                            key={opt.value}
                            activeOpacity={0.8}
                            onPress={() => setNewChildTier(opt.value)}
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
                            <Text
                              style={[
                                styles.tierOptionHint,
                                selected && { color: 'rgba(255,255,255,0.85)' },
                              ]}
                            >
                              {opt.hint}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.twoBtnRow}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setAddChildOpen(false)}
                      style={styles.editCancelBtn}
                    >
                      <Text style={styles.editCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={handleCreateChild}
                      style={styles.editSaveBtn}
                    >
                      <Text style={styles.editSaveText}>Create Profile</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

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
                    Keep track of an app or school account for {profile?.name || 'your child'}
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setAddAccountOpen(false)}
                  style={styles.modalCloseBtn}
                >
                  <MaterialIcon name="close" size={18} color={COLORS.slate500} />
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
                    placeholderTextColor={COLORS.outline}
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
                    placeholderTextColor={COLORS.outline}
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
                          activeOpacity={0.8}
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
                          activeOpacity={0.8}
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
                    activeOpacity={0.8}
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={styles.policyIconBox}>
                  <MaterialIcon name="policy" size={20} color={COLORS.teal700} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>
                    What AgeGuard Blocks for {childFirstName}
                  </Text>
                  <Text style={styles.modalSubtitle}>{profile?.tier || 'Child Protection'}</Text>
                </View>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setPolicyModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <MaterialIcon name="close" size={18} color={COLORS.slate500} />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 12, paddingVertical: 14 }}>
              <View style={styles.policyPoint}>
                <MaterialIcon name="check_circle" size={18} color={COLORS.teal700} />
                <Text style={styles.policyPointText}>
                  <Text style={{ fontFamily: FONTS.sansBold }}>Social Media: </Text>
                  Apps meant for older teens (ages 13+ or 16+) require your approval before opening.
                </Text>
              </View>
              <View style={styles.policyPoint}>
                <MaterialIcon name="check_circle" size={18} color={COLORS.teal700} />
                <Text style={styles.policyPointText}>
                  <Text style={{ fontFamily: FONTS.sansBold }}>Purchases: </Text>
                  Game coins, subscriptions, and store purchases cannot go through without your
                  permission.
                </Text>
              </View>
              <View style={styles.policyPoint}>
                <MaterialIcon name="check_circle" size={18} color={COLORS.teal700} />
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
              <View>
                <Text style={styles.modalTitle}>Set Daily Screen Time Limits</Text>
                <Text style={styles.modalSubtitle}>
                  Choose how long {childFirstName} can spend each day
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setFineTuneModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <MaterialIcon name="close" size={18} color={COLORS.slate500} />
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
                        activeOpacity={0.8}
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
                        minimumTrackTintColor={COLORS.primaryContainer}
                        maximumTrackTintColor={COLORS.surfaceContainer}
                        thumbTintColor={COLORS.primaryContainer}
                        onValueChange={(v) =>
                          setDraftLimits((prev) => ({
                            ...prev,
                            [item.key]: Math.round(v),
                          }))
                        }
                      />
                      <TouchableOpacity
                        activeOpacity={0.8}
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

            <View style={styles.twoBtnRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setFineTuneModalOpen(false)}
                style={styles.editCancelBtn}
              >
                <Text style={styles.editCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  setPendingConfirm({ type: 'save-limits', nextLimits: draftLimits })
                }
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
            ? 'Are you sure?'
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
            : pendingConfirm?.type === 'save-edit'
            ? `Your changes to ${draftName.trim()}'s age, grade, device, or safety level will take effect right away.`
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
          pendingConfirm?.type === 'remove-account' ||
          (pendingConfirm?.type === 'toggle-lock' && pendingConfirm.nextLocked) ||
          (pendingConfirm?.type === 'toggle-guardrail' && !pendingConfirm.nextVal)
        }
        onConfirm={executePendingConfirm}
        onCancel={() => setPendingConfirm(null)}
      />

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
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
  },
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: COLORS.secondaryDeep,
  },
  headerAddBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: '#ffffff',
  },
  switcherRow: {
    gap: 8,
    paddingVertical: 2,
  },
  switcherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
  },
  switcherPillActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primaryContainer,
  },
  switcherAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  switcherText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  switcherTextActive: {
    color: '#ffffff',
  },
  addAnotherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
  },
  addAnotherText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.secondary,
  },
  heroCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 18,
    padding: 16,
    gap: 14,
    ...SHADOWS.sm,
  },
  heroTopBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  heroStatusText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    flex: 1,
  },
  heroSyncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroSyncText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.slate200,
  },
  heroProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroAvatar: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.slate700,
  },
  heroNameLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroName: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    color: '#ffffff',
  },
  heroAgeGrade: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.teal300,
  },
  heroDeviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  heroDeviceText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.slate300,
    flex: 1,
  },
  tierBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tierLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    minWidth: 0,
  },
  tierIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: 'rgba(45, 212, 191, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: '#ffffff',
  },
  tierSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.slate300,
    marginTop: 1,
  },
  whatsBlockedBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: 'rgba(20, 184, 166, 0.26)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.35)',
  },
  whatsBlockedText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.teal100,
  },
  card: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    gap: 12,
    ...SHADOWS.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15.5,
    color: COLORS.onSurface,
  },
  cardSubTiny: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.onSurfaceVariant,
    marginTop: 1,
  },
  cardDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
    lineHeight: 18,
  },
  overrideBadge: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.onTertiaryContainer,
  },
  twoBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  overrideBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  overrideBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: '#ffffff',
  },
  limitsBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  limitsBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  overrideNotice: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.teal50,
    borderWidth: 1,
    borderColor: COLORS.teal200,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  overrideNoticeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  overrideNoticeText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.teal900,
    flex: 1,
  },
  stopText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.teal800,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  cardHeaderBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  smallEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainer,
  },
  smallEditText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  smallDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.red50,
    borderWidth: 1,
    borderColor: COLORS.red200,
  },
  smallDeleteText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.red700,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoCell: {
    width: '48%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  infoCellLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  infoCellValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.onSurface,
    marginTop: 3,
  },
  inlineErrorBox: {
    padding: 10,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 218, 214, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.25)',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  inlineErrorText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
  },
  inputField: {
    gap: 5,
  },
  inputLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  inputBox: {
    height: 44,
    borderRadius: 11,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.onSurface,
  },
  inputBoxError: {
    borderColor: COLORS.red600,
    borderWidth: 2,
    backgroundColor: COLORS.red50,
  },
  twoColInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  tierSelectorList: {
    gap: 6,
  },
  tierOptionItem: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
  },
  tierOptionItemActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primaryContainer,
  },
  tierOptionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  tierOptionLabelActive: {
    color: '#ffffff',
  },
  tierOptionHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  editCancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCancelText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  editSaveBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  editSaveText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: '#ffffff',
  },
  addAccBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
  },
  addAccBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: '#ffffff',
  },
  emptyAccountsBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: 'center',
  },
  emptyAccountsText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
  },
  accountsList: {
    gap: 0,
  },
  accountRow: {
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  accountRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceContainer,
  },
  accountPlat: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  accountCat: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.onSurfaceVariant,
  },
  accountHandle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  accountRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBadgeOk: {
    backgroundColor: COLORS.emerald50,
  },
  statusBadgeWatch: {
    backgroundColor: COLORS.blue50,
  },
  statusBadgeBlock: {
    backgroundColor: COLORS.red50,
  },
  statusBadgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
  },
  accDeleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBlock: {
    gap: 10,
  },
  guardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16.5,
    color: COLORS.onSurface,
  },
  sectionSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
    lineHeight: 17,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
  },
  countPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
  },
  guardrailCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...SHADOWS.xs,
  },
  guardrailLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  guardrailIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  guardrailTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.onSurface,
  },
  guardrailTag: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.secondary,
  },
  guardrailDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 3,
    lineHeight: 17,
  },
  toggleTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 2,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
  },
  toggleThumbOn: {
    alignSelf: 'flex-end',
  },
  toggleThumbOff: {
    alignSelf: 'flex-start',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondary,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
  },
  recentRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceContainer,
  },
  recentIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  recentSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  recentRight: {
    alignItems: 'flex-end',
  },
  recentStatus: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
  },
  recentTime: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  lockDeviceBtn: {
    minHeight: 48,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.xs,
  },
  lockDeviceLock: {
    backgroundColor: COLORS.red50,
    borderWidth: 1,
    borderColor: COLORS.red200,
  },
  lockDeviceUnlock: {
    backgroundColor: COLORS.emerald700,
  },
  lockDeviceText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
  },
  lockFooterHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(35, 70, 109, 0.52)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    ...SHADOWS.xl,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.slate200,
    alignSelf: 'center',
    marginBottom: 12,
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(35, 70, 109, 0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  centerModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    ...SHADOWS.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate100,
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15.5,
    color: COLORS.slate900,
  },
  modalSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.slate500,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.slate100,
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
    borderRadius: 9,
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.slate200,
  },
  selectChipActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primaryContainer,
  },
  selectChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.slate700,
  },
  selectChipTextActive: {
    color: '#ffffff',
  },
  policyIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.teal50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  policyPoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  policyPointText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.slate700,
  },
  limitRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  limitLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.slate700,
  },
  limitValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.blue700,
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
    backgroundColor: COLORS.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 18,
    color: COLORS.slate700,
  },
});
