import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getChildAvatarSource } from '../assets';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContentCheckerCard } from '../components/ContentCheckerCard';
import { EmptyState } from '../components/EmptyState';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';
import { CARD_STYLES, COLORS, FONTS, MODAL_STYLES, RADII, SHADOWS } from '../theme';

type PendingControlConfirm =
  | { type: 'tamper'; nextArmed: boolean }
  | { type: 'bedtime'; nextActive: boolean }
  | { type: 'internet'; nextPaused: boolean }
  | null;

export const ParentDashboardScreen: React.FC = () => {
  const {
    navigate,
    setSelectedChild,
    childProfiles,
    guardianAccount,
    activities,
    loadSampleFamilyData,
    tamperLockArmed,
    setTamperLockArmed,
    bedtimeActive,
    setBedtimeActive,
    netPaused,
    setNetPaused,
    mayaRequestStatus,
    setMayaRequestStatus,
    notificationsRead,
    setNotificationsRead,
    lockedChildren,
    parentPairedDevices,
    overrideMinutes,
    pushActivity,
    removeActivityById,
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const childList = Object.values(childProfiles);
  const mayaProfile = childProfiles.Maya || childList[0];

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [confirmRequestChoice, setConfirmRequestChoice] = useState<
    'approved_30m' | 'whitelisted' | 'denied' | null
  >(null);
  const [pendingControl, setPendingControl] = useState<PendingControlConfirm>(null);

  const [syncing, setSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState('Checked just now');

  const summaryCounts = useMemo(() => {
    const blocked = activities.filter((a) => a.status === 'blocked').length;
    const allowed = activities.filter((a) => a.status === 'allowed').length;
    const activityPending = activities.filter((a) => a.status === 'pending').length;
    const extraMayaPending =
      mayaProfile && mayaRequestStatus === 'pending' ? 1 : 0;
    return {
      blocked,
      allowed,
      pending: activityPending + extraMayaPending,
    };
  }, [activities, mayaProfile, mayaRequestStatus]);

  const recentActivities = useMemo(() => activities.slice(0, 3), [activities]);
  const pendingChildActivities = useMemo(
    () => activities.filter((a) => a.status === 'pending'),
    [activities]
  );

  const handleSync = () => {
    setSyncing(true);
    setLastSyncedLabel('Checking devices...');
    setTimeout(() => {
      setSyncing(false);
      setLastSyncedLabel('Updated just now');
      showToast(
        childList.length > 0
          ? 'All child devices are up to date and protected.'
          : 'Safety rules are active and ready.',
        'cloud_done',
        'success'
      );
    }, 600);
  };

  const applyRequestDecision = (status: 'approved_30m' | 'whitelisted' | 'denied') => {
    if (!ensureParentAuthorized()) return;
    if (!mayaProfile) return;

    const prevStatus = mayaRequestStatus;
    const prevRead = notificationsRead;
    const childFirst = mayaProfile.name.split(' ')[0];

    setMayaRequestStatus(status);
    setNotificationsRead(true);
    setConfirmRequestChoice(null);
    setReviewModalOpen(false);

    const createdActivityId = pushActivity({
      title: 'YouTube Kids: Cosmic Crafting',
      category: 'Permission Decision',
      childId: mayaProfile.id,
      childName: childFirst,
      status: status === 'denied' ? 'blocked' : 'allowed',
      icon: 'smart_display',
      badgeText:
        status === 'approved_30m'
          ? 'Allowed for 30 mins'
          : status === 'whitelisted'
          ? 'Always Allowed by You'
          : undefined,
      metaRight: status === 'denied' ? 'Declined by you' : 'Approved by you',
      alertTitle: status === 'denied' ? 'Declined by parent' : undefined,
      alertDescription:
        status === 'denied'
          ? 'Your child cannot access this video channel unless you allow it later.'
          : undefined,
    });

    const msg =
      status === 'approved_30m'
        ? `Allowed "Cosmic Crafting" for ${childFirst} (30 mins).`
        : status === 'whitelisted'
        ? `"Cosmic Crafting" saved as allowed for ${childFirst}.`
        : `Request declined for ${childFirst}.`;

    showToast(
      msg,
      status === 'denied' ? 'block' : 'check_circle',
      status === 'denied' ? 'default' : 'success',
      {
        label: 'UNDO',
        onUndo: () => {
          setMayaRequestStatus(prevStatus);
          setNotificationsRead(prevRead);
          removeActivityById(createdActivityId);
          showToast('Previous request decision restored.', 'undo', 'success');
        },
      }
    );
  };

  const executeControlConfirm = () => {
    if (!pendingControl) return;
    if (!ensureParentAuthorized()) {
      setPendingControl(null);
      return;
    }

    if (pendingControl.type === 'tamper') {
      const next = pendingControl.nextArmed;
      setTamperLockArmed(next);
      setPendingControl(null);
      showToast(
        next ? 'Settings protection turned on.' : 'Settings protection turned off.',
        next ? 'lock_person' : 'lock_open_right',
        next ? 'success' : 'default'
      );
      return;
    }

    if (pendingControl.type === 'bedtime') {
      const next = pendingControl.nextActive;
      setBedtimeActive(next);
      setPendingControl(null);
      showToast(
        next
          ? 'Bedtime Mode turned on now.'
          : 'Bedtime Mode returned to 8:30 PM schedule.',
        'nights_stay',
        'success'
      );
      return;
    }

    if (pendingControl.type === 'internet') {
      const next = pendingControl.nextPaused;
      setNetPaused(next);
      setPendingControl(null);
      showToast(
        next ? 'Family internet paused.' : 'Family internet turned back on.',
        next ? 'wifi_off' : 'wifi',
        next ? 'danger' : 'success'
      );
    }
  };

  const guardianFirstName = guardianAccount.name.split(' ')[0] || 'Parent';
  const anyDeviceLocked = Object.values(lockedChildren).some(Boolean);
  const childNoun = childList.length === 1 ? 'child' : 'children';

  return (
    <View style={styles.root}>
      <AppHeader title="AgeGuard" subtitle="Family Safety" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Greeting & Protection Status */}
        <View style={styles.greetingRow}>
          <View style={styles.greetingTextWrap}>
            <Text style={styles.greetingTitle}>Hello, {guardianFirstName}</Text>
            <Text style={styles.greetingSubtitle}>
              {netPaused
                ? 'Internet Paused'
                : childList.length === 0
                ? 'Add a child to begin'
                : 'Protection Active'}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              showToast(
                childList.length > 0
                  ? `Protection is active for ${childList.length} ${childNoun}.`
                  : 'Protection rules are ready for your first child profile.',
                'verified_user',
                'success'
              )
            }
            style={styles.protectedBadge}
          >
            <MaterialIcon name="verified_user" size={17} color={COLORS.success} />
            <Text style={styles.protectedBadgeText}>Protected</Text>
          </TouchableOpacity>
        </View>

        {/* Hero Protection Status Card */}
        <View
          style={[
            styles.heroCard,
            netPaused ? styles.heroCardPaused : styles.heroCardActive,
          ]}
        >
          <View style={styles.heroGlow} />
          <View style={styles.heroTopRow}>
            <View style={styles.heroTextCol}>
              <View style={styles.heroTagRow}>
                <MaterialIcon
                  name={netPaused ? 'wifi_off' : 'shield'}
                  size={16}
                  filled
                  color={COLORS.peachClay}
                />
                <Text style={styles.heroTagText}>
                  {netPaused ? 'Internet Paused' : 'Protection Active'}
                </Text>
                {summaryCounts.pending > 0 && (
                  <View style={styles.heroAlertPill}>
                    <MaterialIcon name="schedule" size={11} color={COLORS.lavenderDeep} />
                    <Text style={styles.heroAlertPillText}>
                      {summaryCounts.pending} Waiting
                    </Text>
                  </View>
                )}
                {anyDeviceLocked && (
                  <View style={styles.heroLockPill}>
                    <MaterialIcon name="lock" size={11} color={COLORS.errorDeep} />
                    <Text style={styles.heroLockPillText}>Locked</Text>
                  </View>
                )}
              </View>
              {childList.length === 0 ? (
                <Text style={styles.heroHeading}>Ready to Protect</Text>
              ) : (
                <View style={styles.heroStatRow}>
                  <Text style={styles.heroBigStat}>{childList.length}</Text>
                  <Text style={styles.heroHeading}>
                    {childList.length === 1 ? 'Child Monitored' : 'Children Monitored'}
                  </Text>
                </View>
              )}
              <Text style={styles.heroDesc}>
                {netPaused
                  ? 'Wi-Fi & online apps paused'
                  : childList.length === 0
                  ? 'Add your first child profile below'
                  : anyDeviceLocked
                  ? 'Filters active · Device locked'
                  : 'Age filters, web search & limits active'}
              </Text>
            </View>
            <View style={styles.heroIconBox}>
              <MaterialIcon
                name={netPaused ? 'pause_circle' : 'verified_user'}
                size={30}
                filled
                color={COLORS.peachClay}
              />
            </View>
          </View>

          <View style={styles.heroFooter}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleSync}
              style={styles.syncBtn}
            >
              <MaterialIcon
                name="sync"
                size={16}
                color={syncing ? '#FFF5F5' : COLORS.peachClay}
              />
              <Text style={styles.syncText}>{lastSyncedLabel}</Text>
            </TouchableOpacity>
            <View style={styles.sampleNoticeRow}>
              <MaterialIcon name="info" size={14} color="rgba(255,245,245,0.82)" />
              <Text style={styles.sampleNoticeText}>
                {guardianAccount.isDemoAccount && childList.length > 0
                  ? 'Local preview'
                  : 'Saved on device'}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Shortcuts Strip */}
        <View style={styles.shortcutsRow}>
          <AnimatedPressable
            onPress={() => navigate('profiles', 'push')}
            style={styles.shortcutCard}
          >
            <View style={[styles.shortcutIcon, { backgroundColor: COLORS.primarySoft }]}>
              <MaterialIcon name="group" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.shortcutLabel}>Children</Text>
            <Text style={styles.shortcutMeta}>
              {childList.length} {childList.length === 1 ? 'profile' : 'profiles'}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => navigate('activity', 'push')}
            style={styles.shortcutCard}
          >
            <View style={[styles.shortcutIcon, { backgroundColor: COLORS.lavenderSoft }]}>
              <MaterialIcon name="timeline" size={20} color={COLORS.lavenderDeep} />
            </View>
            <Text style={styles.shortcutLabel}>Activity</Text>
            <Text style={styles.shortcutMeta}>
              {activities.length} {activities.length === 1 ? 'event' : 'events'}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => navigate('settings', 'push')}
            style={styles.shortcutCard}
          >
            <View style={[styles.shortcutIcon, { backgroundColor: COLORS.surfaceSubtle }]}>
              <MaterialIcon name="tune" size={20} color={COLORS.textPrimary} />
            </View>
            <Text style={styles.shortcutLabel}>Settings</Text>
            <Text style={styles.shortcutMeta}>Safety &amp; PIN</Text>
          </AnimatedPressable>
        </View>

        {/* 2. Urgent Permission Request Card (when a child exists) */}
        {Boolean(mayaProfile) &&
          (mayaRequestStatus === 'pending' ? (
            <View style={styles.urgentAlertCard}>
              <View style={styles.urgentTopRow}>
                <View style={styles.pendingIconBox}>
                  <MaterialIcon name="pending_actions" size={22} color={COLORS.lavenderDeep} />
                </View>
                <View style={styles.urgentTextCol}>
                  <View style={styles.waitingChip}>
                    <MaterialIcon name="schedule" size={13} color={COLORS.lavenderDeep} />
                    <Text style={styles.waitingChipText}>Needs Approval</Text>
                  </View>
                  <Text style={styles.urgentTitle}>
                    {mayaProfile.name.split(' ')[0]} · Cosmic Crafting
                  </Text>
                  <Text style={styles.urgentDesc}>
                    YouTube Kids · 12m ago
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (!ensureParentAuthorized()) return;
                  setConfirmRequestChoice(null);
                  setReviewModalOpen(true);
                }}
                style={styles.reviewBtn}
              >
                <Text style={styles.reviewBtnText}>Review</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.resolvedAlertCard}>
              <View style={styles.resolvedLeft}>
                <View style={styles.resolvedIconBox}>
                  <MaterialIcon name="check_circle" size={20} color={COLORS.sageDeep} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.resolvedTitle}>No Requests Waiting</Text>
                  <Text numberOfLines={1} style={styles.resolvedDesc}>
                    {mayaRequestStatus === 'approved_30m'
                      ? `${mayaProfile.name.split(' ')[0]} · Cosmic Crafting (30m)`
                      : mayaRequestStatus === 'whitelisted'
                      ? `${mayaProfile.name.split(' ')[0]} · Cosmic Crafting Allowed`
                      : `${mayaProfile.name.split(' ')[0]} · Cosmic Crafting Blocked`}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  if (!ensureParentAuthorized()) return;
                  setConfirmRequestChoice(null);
                  setReviewModalOpen(true);
                }}
                style={styles.changeDecisionBtn}
              >
                <Text style={styles.changeDecisionText}>Change</Text>
              </TouchableOpacity>
            </View>
          ))}

        {/* Dynamic Pending Activity / Child Mode Requests */}
        {pendingChildActivities.length > 0 && (
          <View style={styles.urgentAlertCard}>
            <View style={styles.urgentTopRow}>
              <View style={styles.pendingIconBox}>
                <MaterialIcon name="mark_email_unread" size={22} color={COLORS.lavenderDeep} />
              </View>
              <View style={styles.urgentTextCol}>
                <View style={styles.waitingChip}>
                  <MaterialIcon name="schedule" size={13} color={COLORS.lavenderDeep} />
                  <Text style={styles.waitingChipText}>
                    {pendingChildActivities.length} Waiting
                  </Text>
                </View>
                <Text style={styles.urgentTitle}>
                  {pendingChildActivities[0].childName} · {pendingChildActivities[0].title}
                </Text>
                <Text style={styles.urgentDesc}>
                  {pendingChildActivities.length > 1
                    ? `+${pendingChildActivities.length - 1} more in Activity`
                    : pendingChildActivities[0].category}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigate('activity', 'push')}
              style={styles.reviewBtn}
            >
              <Text style={styles.reviewBtnText}>Review</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3. Your Children Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.sectionTitle}>Your Children</Text>
            </View>
            {childList.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  setSelectedChild(childList[0]?.id || '');
                  navigate('profiles', 'push');
                }}
                style={styles.manageAllBtn}
              >
                <Text style={styles.manageAllText}>Manage All</Text>
                <MaterialIcon name="chevron_right" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            )}
          </View>

          {childList.length === 0 ? (
            <EmptyState
              icon="family_restroom"
              title="No children added yet"
              description="Add your first child profile to set age limits, safe web filters, and daily screen time."
              primaryActionLabel="Add Your First Child"
              onPrimaryAction={() => navigate('profiles', 'push')}
              secondaryActionLabel="Load Sample Family Data"
              onSecondaryAction={loadSampleFamilyData}
            />
          ) : (
            <View style={styles.childCardsList}>
              {childList.map((child) => {
                const firstName = child.name.split(' ')[0];
                const isLocked = Boolean(lockedChildren[child.id]);
                const pairedDevice = parentPairedDevices[child.id];
                const extraMins = overrideMinutes[child.id] || 0;
                const childPendingCount =
                  (child.id === 'Maya' && mayaRequestStatus === 'pending' ? 1 : 0) +
                  pendingChildActivities.filter((a) => a.childId === child.id).length;
                const hasPending = childPendingCount > 0;

                return (
                  <TouchableOpacity
                    key={child.id}
                    activeOpacity={0.85}
                    onPress={() => {
                      setSelectedChild(child.id);
                      navigate('profiles', 'push');
                    }}
                    style={styles.childCard}
                  >
                    <View style={styles.childCardTop}>
                      <View style={styles.childIdentity}>
                        <Image
                          source={
                            child.photoUri
                              ? { uri: child.photoUri }
                              : getChildAvatarSource(child.avatar, child.age)
                          }
                          style={styles.childAvatar}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={styles.childNameRow}>
                            <Text numberOfLines={1} style={styles.childName}>
                              {firstName}
                            </Text>
                            <Text style={styles.childAge}>
                              Age {child.age}
                            </Text>
                          </View>
                          <Text numberOfLines={1} style={styles.childTier}>
                            {child.tier}
                          </Text>
                          {(Boolean(pairedDevice) || extraMins > 0) && (
                            <View style={styles.childMetaBadgeRow}>
                              {Boolean(pairedDevice) && (
                                <View style={styles.childPairedBadge}>
                                  <MaterialIcon
                                    name="qr_code_2"
                                    size={11}
                                    color={COLORS.softCharcoal}
                                  />
                                  <Text style={styles.childPairedBadgeText}>
                                    {pairedDevice.isDemo
                                      ? 'Demo Paired'
                                      : `Paired (${pairedDevice.shortCode})`}
                                  </Text>
                                </View>
                              )}
                              {extraMins > 0 && (
                                <View style={styles.childExtraBadge}>
                                  <Text style={styles.childExtraBadgeText}>
                                    +{extraMins}m extra
                                  </Text>
                                </View>
                              )}
                            </View>
                          )}
                        </View>
                      </View>

                      <View
                        style={[
                          styles.childStatusPill,
                          isLocked ? styles.childStatusLocked : styles.childStatusOk,
                        ]}
                      >
                        <MaterialIcon
                          name={isLocked ? 'lock' : 'check_circle'}
                          size={13}
                          color={isLocked ? COLORS.error : COLORS.success}
                        />
                        <Text
                          style={[
                            styles.childStatusText,
                            { color: isLocked ? COLORS.error : COLORS.success },
                          ]}
                        >
                          {isLocked ? 'Locked' : 'Protected'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.screenTimeBlock}>
                      <View style={styles.screenTimeLabels}>
                        <Text style={styles.screenTimeLeft}>Screen time</Text>
                        <Text style={styles.screenTimeRight}>
                          <Text style={styles.screenTimeBig}>{child.screenTimeUsedLabel}</Text>{' '}
                          <Text style={styles.screenTimeLimit}>
                            / {child.screenTimeLimitLabel}
                          </Text>
                        </Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width: `${child.screenTimePct}%`,
                              backgroundColor:
                                child.id === 'Maya'
                                  ? COLORS.secondary
                                  : COLORS.primary,
                            },
                          ]}
                        />
                      </View>
                    </View>

                    <View style={styles.childFooter}>
                      {hasPending ? (
                        <View style={styles.childFooterLeft}>
                          <MaterialIcon
                            name="pending_actions"
                            size={16}
                            color={COLORS.lavenderDeep}
                          />
                          <Text style={styles.pendingWarnText}>
                            {childPendingCount} waiting · {child.linkedAccounts.length} apps
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.childFooterLeft}>
                          <MaterialIcon
                            name="shield"
                            size={16}
                            color={COLORS.sageDeep}
                          />
                          <Text style={styles.accountsCountText}>
                            {child.linkedAccounts.length}{' '}
                            {child.linkedAccounts.length === 1 ? 'app' : 'apps'}
                          </Text>
                        </View>
                      )}
                      <View style={styles.manageLink}>
                        <Text style={styles.manageLinkText}>Manage</Text>
                        <MaterialIcon
                          name="chevron_right"
                          size={16}
                          color={COLORS.primary}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Content Checker */}
        <ContentCheckerCard />

        {/* Quick Safety Controls */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionTitle}>Quick Safety Controls</Text>

          <View style={styles.quickGrid}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setPendingControl({ type: 'tamper', nextArmed: !tamperLockArmed });
              }}
              style={styles.quickCard}
            >
              <View style={styles.quickCardTop}>
                <MaterialIcon
                  name="lock_person"
                  size={23}
                  color={tamperLockArmed ? COLORS.sageDeep : COLORS.textSecondary}
                />
                <View
                  style={[
                    styles.miniSwitch,
                    tamperLockArmed ? styles.miniSwitchTeal : styles.miniSwitchOff,
                  ]}
                >
                  <View
                    style={[
                      styles.miniKnob,
                      tamperLockArmed ? styles.miniKnobOn : styles.miniKnobOff,
                    ]}
                  />
                </View>
              </View>
              <View>
                <Text style={styles.quickCardTitle}>Protect Settings</Text>
                <Text
                  style={[
                    styles.quickCardStatus,
                    {
                      color: tamperLockArmed
                        ? COLORS.sageDeep
                        : COLORS.textSecondary,
                    },
                  ]}
                >
                  {tamperLockArmed ? 'Active' : 'Off'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setPendingControl({ type: 'bedtime', nextActive: !bedtimeActive });
              }}
              style={styles.quickCard}
            >
              <View style={styles.quickCardTop}>
                <MaterialIcon
                  name="nights_stay"
                  size={23}
                  color={bedtimeActive ? COLORS.primary : COLORS.textSecondary}
                />
                <View
                  style={[
                    styles.miniSwitch,
                    bedtimeActive ? styles.miniSwitchNavy : styles.miniSwitchOff,
                  ]}
                >
                  <View
                    style={[
                      styles.miniKnob,
                      bedtimeActive ? styles.miniKnobOn : styles.miniKnobOff,
                    ]}
                  />
                </View>
              </View>
              <View>
                <Text style={styles.quickCardTitle}>Bedtime Mode</Text>
                <Text
                  style={[
                    styles.quickCardStatus,
                    {
                      color: bedtimeActive ? COLORS.primary : COLORS.textSecondary,
                    },
                  ]}
                >
                  {bedtimeActive ? 'Active' : 'Auto 8:30 PM'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (!ensureParentAuthorized()) return;
                setPendingControl({ type: 'internet', nextPaused: !netPaused });
              }}
              style={[
                styles.quickCardDark,
                netPaused ? styles.quickCardDarkPaused : styles.quickCardDarkActive,
              ]}
            >
              <View style={styles.quickCardTop}>
                <MaterialIcon
                  name={netPaused ? 'wifi' : 'wifi_off'}
                  size={23}
                  color={netPaused ? '#FFF5F5' : COLORS.peachClay}
                />
                <View
                  style={[
                    styles.statusChipMini,
                    {
                      backgroundColor: netPaused
                        ? '#FFF5F5'
                        : 'rgba(247,214,208,0.2)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusChipMiniText,
                      { color: netPaused ? COLORS.errorDeep : '#FFF5F5' },
                    ]}
                  >
                    {netPaused ? 'PAUSED' : 'ACTIVE'}
                  </Text>
                </View>
              </View>
              <View>
                <Text style={styles.quickCardTitleDark}>
                  {netPaused ? 'Resume Internet' : 'Pause Internet'}
                </Text>
                <Text style={styles.quickCardSubDark}>
                  {netPaused ? 'Tap to restore' : 'Pause Wi-Fi & data'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Family Safety Summary (Real Computed Counts) */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Family Safety Summary</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigate('activity', 'push')}
              style={styles.rangeFilterBtn}
            >
              <Text style={styles.rangeFilterText}>Open Log</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.metricsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigate('activity', 'push')}
              style={[styles.metricTile, styles.metricTileBlocked]}
            >
              <View style={styles.metricLabelRow}>
                <MaterialIcon name="block" size={13} color={COLORS.error} />
                <Text style={[styles.metricLabel, { color: COLORS.error }]}>Blocked</Text>
              </View>
              <Text style={styles.metricValue}>{summaryCounts.blocked}</Text>
              <Text style={[styles.metricUnit, { color: COLORS.errorDeep }]}>stopped</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigate('activity', 'push')}
              style={[styles.metricTile, styles.metricTileSafe]}
            >
              <View style={styles.metricLabelRow}>
                <MaterialIcon name="check_circle" size={13} color={COLORS.softCharcoal} />
                <Text style={[styles.metricLabel, { color: COLORS.softCharcoal }]}>Allowed</Text>
              </View>
              <Text style={styles.metricValue}>{summaryCounts.allowed}</Text>
              <Text style={[styles.metricUnit, { color: COLORS.softCharcoal }]}>safe</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigate('activity', 'push')}
              style={[styles.metricTile, styles.metricTilePending]}
            >
              <View style={styles.metricLabelRow}>
                <MaterialIcon name="schedule" size={13} color={COLORS.lavenderDeep} />
                <Text style={[styles.metricLabel, { color: COLORS.lavenderDeep }]}>Waiting</Text>
              </View>
              <Text style={styles.metricValue}>{summaryCounts.pending}</Text>
              <Text style={[styles.metricUnit, { color: COLORS.lavenderDeep }]}>waiting</Text>
            </TouchableOpacity>
          </View>

          {/* Recent Relevant Activity Preview */}
          <View style={styles.recentSection}>
            <View style={styles.recentHeader}>
              <Text style={styles.recentTitle}>Recent Activity</Text>
              {activities.length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => navigate('activity', 'push')}
                >
                  <Text style={styles.recentViewAll}>See all</Text>
                </TouchableOpacity>
              )}
            </View>

            {recentActivities.length === 0 ? (
              <EmptyState
                icon="history"
                title="No recent activity yet"
                description="Safety checks, website blocks, and parent decisions will appear here."
                compact
              />
            ) : (
              <View style={styles.recentList}>
                {recentActivities.map((item) => {
                  const statusColor =
                    item.status === 'blocked'
                      ? COLORS.errorDeep
                      : item.status === 'pending'
                      ? COLORS.lavenderDeep
                      : COLORS.sageDeep;
                  const statusBg =
                    item.status === 'blocked'
                      ? COLORS.errorBg
                      : item.status === 'pending'
                      ? COLORS.lavenderSoft
                      : COLORS.sageSoft;
                  const statusLabel =
                    item.status === 'blocked'
                      ? 'Blocked'
                      : item.status === 'pending'
                      ? 'Pending Approval'
                      : 'Approved';

                  return (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.8}
                      onPress={() => navigate('activity', 'push')}
                      style={styles.recentItem}
                    >
                      <View
                        style={[styles.recentItemIcon, { backgroundColor: statusBg }]}
                      >
                        <MaterialIcon name={item.icon} size={18} color={statusColor} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={styles.recentItemTitle}>
                          {item.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.recentItemMeta}>
                          {item.childName} · {item.timestamp}
                        </Text>
                      </View>
                      <View style={[styles.recentBadge, { backgroundColor: statusBg }]}>
                        <Text style={[styles.recentBadgeText, { color: statusColor }]}>
                          {statusLabel}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Review Request Bottom Sheet Modal */}
      <Modal
        visible={reviewModalOpen && Boolean(mayaProfile)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => {
          setConfirmRequestChoice(null);
          setReviewModalOpen(false);
        }}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => {
            setConfirmRequestChoice(null);
            setReviewModalOpen(false);
          }}
        >
          <Pressable
            style={[
              styles.sheetCard,
              { paddingBottom: Math.max(insets.bottom + 12, 24) },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <View style={styles.sheetIconBox}>
                  <MaterialIcon name="smart_display" size={22} color={COLORS.lavenderDeep} />
                </View>
                <View>
                  <Text style={styles.sheetTitle}>Parent Permission Request</Text>
                  <Text style={styles.sheetSub}>
                    From {mayaProfile?.name.split(' ')[0]} ({mayaProfile?.device})
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  setConfirmRequestChoice(null);
                  setReviewModalOpen(false);
                }}
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.requestDetailBox}>
              <View style={styles.requestDetailTop}>
                <Text style={styles.requestLabel}>YouTube Kids Channel</Text>
                <View style={styles.requestTag}>
                  <Text style={styles.requestTagText}>
                    {mayaRequestStatus === 'pending' ? 'Waiting for you' : 'Already decided'}
                  </Text>
                </View>
              </View>
              <Text style={styles.requestChannelTitle}>
                &quot;Cosmic Crafting&quot; · Ep. 14 DIY Nebula Lanterns
              </Text>
              <View style={styles.requestSafeRow}>
                <MaterialIcon name="verified" size={16} color={COLORS.success} />
                <Text style={styles.requestSafeText}>
                  Kids science &amp; craft channel · Suitable for ages 6+
                </Text>
              </View>
            </View>

            {confirmRequestChoice ? (
              <View
                style={[
                  styles.confirmBox,
                  confirmRequestChoice === 'denied' && {
                    backgroundColor: COLORS.terracottaSoft,
                    borderColor: COLORS.terracottaBorder,
                  },
                ]}
              >
                <Text style={styles.confirmTitle}>Are you sure?</Text>
                <Text style={styles.confirmBody}>
                  {confirmRequestChoice === 'approved_30m'
                    ? `${mayaProfile?.name.split(' ')[0]} will be able to watch "Cosmic Crafting" for 30 minutes, then it will lock again.`
                    : confirmRequestChoice === 'whitelisted'
                    ? `"Cosmic Crafting" will be added to ${mayaProfile?.name.split(' ')[0]}'s always-allowed list.`
                    : `${mayaProfile?.name.split(' ')[0]} will be told this channel is blocked for now.`}
                </Text>
                <View style={styles.confirmBtnRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setConfirmRequestChoice(null)}
                    style={styles.confirmCancelBtn}
                  >
                    <Text style={styles.confirmCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => applyRequestDecision(confirmRequestChoice)}
                    style={[
                      styles.confirmOkBtn,
                      {
                        backgroundColor:
                          confirmRequestChoice === 'denied'
                            ? COLORS.error
                            : COLORS.primary,
                      },
                    ]}
                  >
                    <Text style={styles.confirmOkText}>
                      {confirmRequestChoice === 'denied' ? 'Yes, Deny' : 'Yes, Confirm'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.choiceList}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setConfirmRequestChoice('approved_30m')}
                  style={styles.choiceBtnNavy}
                >
                  <MaterialIcon name="timer" size={18} color="#FFF5F5" />
                  <Text style={styles.choiceBtnTextWhite}>Allow for 30 Minutes Only</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setConfirmRequestChoice('whitelisted')}
                  style={styles.choiceBtnTeal}
                >
                  <MaterialIcon name="check_circle" size={18} color={COLORS.softCharcoal} />
                  <Text style={styles.choiceBtnTextRose}>Always Allow This Channel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setConfirmRequestChoice('denied')}
                  style={styles.choiceBtnDeny}
                >
                  <MaterialIcon name="block" size={18} color={COLORS.error} />
                  <Text style={styles.choiceBtnTextDeny}>Say No (Keep Blocked)</Text>
                </TouchableOpacity>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(pendingControl)}
        title={
          pendingControl?.type === 'tamper'
            ? pendingControl.nextArmed
              ? 'Turn On Settings Protection?'
              : 'Turn Off Settings Protection?'
            : pendingControl?.type === 'bedtime'
            ? pendingControl.nextActive
              ? 'Turn On Bedtime Mode Now?'
              : 'Return Bedtime Mode to Schedule?'
            : pendingControl?.nextPaused
            ? 'Pause All Family Internet?'
            : 'Turn Internet Back On?'
        }
        message={
          pendingControl?.type === 'tamper'
            ? pendingControl.nextArmed
              ? 'This will prevent children from modifying or deleting AgeGuard settings.'
              : 'If you turn this off, your children may be able to change settings or remove AgeGuard.'
            : pendingControl?.type === 'bedtime'
            ? pendingControl.nextActive
              ? 'Non-school apps and games will pause right now across your children’s devices.'
              : 'Apps and games will follow your normal 8:30 PM bedtime schedule again.'
            : pendingControl?.nextPaused
            ? 'All websites, videos, and online games on your children’s devices will stop immediately.'
            : 'Your children will be able to use approved websites and apps again under their normal age limits.'
        }
        confirmLabel={
          pendingControl?.type === 'tamper' && !pendingControl.nextArmed
            ? 'Turn Off Protection'
            : pendingControl?.type === 'internet' && pendingControl.nextPaused
            ? 'Pause Internet'
            : 'Confirm'
        }
        destructive={
          (pendingControl?.type === 'tamper' && !pendingControl.nextArmed) ||
          (pendingControl?.type === 'internet' && pendingControl.nextPaused)
        }
        onConfirm={executeControlConfirm}
        onCancel={() => setPendingControl(null)}
      />

      <NavigationBar activeTab="dashboard" />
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
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  greetingTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 25,
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  greetingSubtitle: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 19,
  },
  protectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 44,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
    flexShrink: 0,
    ...SHADOWS.xs,
  },
  protectedBadgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  heroCard: {
    borderRadius: RADII.xl,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    ...SHADOWS.md,
  },
  heroCardActive: {
    backgroundColor: COLORS.softCharcoal,
    borderTopColor: '#666666',
    borderLeftColor: '#666666',
    borderRightColor: '#363636',
    borderBottomColor: '#2E2E2E',
  },
  heroCardPaused: {
    backgroundColor: COLORS.errorDeep,
    borderTopColor: '#9B5866',
    borderLeftColor: '#9B5866',
    borderRightColor: '#5B2B35',
    borderBottomColor: '#4A2029',
  },
  heroGlow: {
    position: 'absolute',
    right: -30,
    top: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(226, 180, 189, 0.2)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTextCol: {
    flex: 1,
    gap: 6,
  },
  heroTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroTagText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.peachClay,
  },
  heroAlertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.lavenderSoft,
  },
  heroAlertPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: COLORS.lavenderDeep,
  },
  heroLockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.errorBg,
  },
  heroLockPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: COLORS.errorDeep,
  },
  heroStatRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flexWrap: 'wrap',
  },
  heroBigStat: {
    fontFamily: FONTS.displayBold,
    fontSize: 32,
    lineHeight: 36,
    color: '#FFF5F5',
  },
  heroHeading: {
    fontFamily: FONTS.displaySemiBold,
    fontSize: 18,
    lineHeight: 24,
    color: '#FFF5F5',
  },
  heroDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.peachClay,
  },
  heroIconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(247, 214, 208, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(226, 180, 189, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  heroFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 245, 245, 0.14)',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
  },
  syncText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.peachClay,
  },
  sampleNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sampleNoticeText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: 'rgba(255, 245, 245, 0.82)',
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shortcutCard: {
    flex: 1,
    ...CARD_STYLES.base,
    padding: 12,
    alignItems: 'flex-start',
    gap: 6,
  },
  shortcutIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: {
    fontFamily: FONTS.displayBold,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  shortcutMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  urgentAlertCard: {
    borderRadius: RADII.lg,
    padding: 16,
    backgroundColor: COLORS.lavenderSoft,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#E6C3CA',
    borderBottomColor: '#E2B4BD',
    gap: 12,
    ...SHADOWS.sm,
  },
  urgentTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  pendingIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFAFA',
    borderWidth: 1,
    borderColor: COLORS.lavenderBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  urgentTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  waitingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#FFFAFA',
    borderWidth: 1,
    borderColor: COLORS.lavenderBorder,
  },
  waitingChipText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.lavenderDeep,
  },
  urgentTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  urgentDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  reviewBtn: {
    minHeight: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.softCharcoal,
    borderTopWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#666666',
    borderBottomColor: '#2E2E2E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    ...SHADOWS.xs,
  },
  reviewBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: '#FFF5F5',
  },
  resolvedAlertCard: {
    ...CARD_STYLES.base,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  resolvedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  resolvedIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  resolvedTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  resolvedDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  changeDecisionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  changeDecisionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  sectionBlock: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17.5,
    color: COLORS.textPrimary,
  },
  sectionSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  manageAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexShrink: 0,
  },
  manageAllText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  childCardsList: {
    gap: 12,
  },
  childCard: {
    ...CARD_STYLES.base,
    gap: 14,
  },
  childCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  childIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  childAvatar: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
  },
  childNameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  childName: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  childAge: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  childTier: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondaryDeep,
    marginTop: 2,
  },
  childMetaBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 5,
  },
  childPairedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: COLORS.primarySoft,
  },
  childPairedBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  childExtraBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: COLORS.sageSoft,
    borderWidth: 1,
    borderColor: COLORS.sageBorder,
  },
  childExtraBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.sageDeep,
  },
  childStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
    flexShrink: 0,
  },
  childStatusOk: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  childStatusLocked: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.errorBorder,
  },
  childStatusText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
  },
  screenTimeBlock: {
    gap: 6,
  },
  screenTimeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  screenTimeLeft: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  screenTimeRight: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  screenTimeBig: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.textPrimary,
  },
  screenTimeLimit: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.surfaceSubtle,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 5,
  },
  childFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  childFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  pendingWarnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.lavenderDeep,
  },
  accountsCountText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.sageDeep,
  },
  manageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  manageLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  quickGrid: {
    gap: 10,
  },
  quickCard: {
    ...CARD_STYLES.base,
    padding: 14,
    gap: 10,
  },
  quickCardDark: {
    borderRadius: RADII.lg,
    padding: 14,
    gap: 10,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    ...SHADOWS.sm,
  },
  quickCardDarkActive: {
    backgroundColor: COLORS.softCharcoal,
    borderTopColor: '#666666',
    borderLeftColor: '#666666',
    borderRightColor: '#363636',
    borderBottomColor: '#2E2E2E',
  },
  quickCardDarkPaused: {
    backgroundColor: COLORS.errorDeep,
    borderTopColor: '#9B5866',
    borderLeftColor: '#9B5866',
    borderRightColor: '#5B2B35',
    borderBottomColor: '#4A2029',
  },
  quickCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniSwitch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  miniSwitchTeal: {
    backgroundColor: COLORS.softCharcoal,
  },
  miniSwitchNavy: {
    backgroundColor: COLORS.softCharcoal,
  },
  miniSwitchOff: {
    backgroundColor: COLORS.dustyRose,
  },
  miniKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFF5F5',
  },
  miniKnobOn: {
    alignSelf: 'flex-end',
  },
  miniKnobOff: {
    alignSelf: 'flex-start',
  },
  quickCardTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  quickCardStatus: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    marginTop: 2,
  },
  statusChipMini: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusChipMiniText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
  },
  quickCardTitleDark: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: '#FFF5F5',
  },
  quickCardSubDark: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: 'rgba(255,245,245,0.84)',
    marginTop: 2,
  },
  summaryCard: {
    ...CARD_STYLES.base,
    gap: 14,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  rangeFilterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: '#DFAFA9',
  },
  rangeFilterText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricTile: {
    flex: 1,
    borderRadius: RADII.md,
    padding: 11,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 2.5,
    gap: 3,
  },
  metricTileBlocked: {
    backgroundColor: COLORS.errorBg,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: COLORS.errorBorder,
    borderBottomColor: COLORS.dustyRose,
  },
  metricTileSafe: {
    backgroundColor: COLORS.peachClay,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
  },
  metricTilePending: {
    backgroundColor: COLORS.surfaceSubtle,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: COLORS.border,
    borderBottomColor: COLORS.lavenderBorder,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
  },
  metricValue: {
    fontFamily: FONTS.displayBold,
    fontSize: 23,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  metricUnit: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
  },
  recentSection: {
    gap: 10,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
  },
  recentViewAll: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  recentList: {
    gap: 8,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recentItemIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  recentItemTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  recentItemMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  recentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexShrink: 0,
  },
  recentBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
  },
  sheetBackdrop: {
    ...MODAL_STYLES.backdrop,
    justifyContent: 'flex-end',
  },
  sheetCard: {
    ...MODAL_STYLES.sheet,
    gap: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sheetIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: COLORS.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15.5,
    color: COLORS.textPrimary,
  },
  sheetSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestDetailBox: {
    ...CARD_STYLES.subtle,
    padding: 14,
    gap: 6,
  },
  requestDetailTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  requestTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: COLORS.lavenderSoft,
  },
  requestTagText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.lavenderDeep,
  },
  requestChannelTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  requestSafeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  requestSafeText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  confirmBox: {
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.lavenderSoft,
    borderWidth: 1,
    borderColor: COLORS.lavenderBorder,
    gap: 10,
  },
  confirmTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  confirmBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmCancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: COLORS.border,
    borderBottomColor: COLORS.lavenderBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  confirmOkBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmOkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: '#FFF5F5',
  },
  choiceList: {
    gap: 10,
  },
  choiceBtnNavy: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.softCharcoal,
    borderTopWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#666666',
    borderBottomColor: '#2E2E2E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.xs,
  },
  choiceBtnTeal: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.dustyRose,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#F7E2E6',
    borderLeftColor: '#F7E2E6',
    borderRightColor: '#CFA0A9',
    borderBottomColor: '#C28F99',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.xs,
  },
  choiceBtnTextWhite: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: '#FFF5F5',
  },
  choiceBtnTextRose: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  choiceBtnDeny: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: COLORS.errorBorder,
    borderBottomColor: COLORS.dustyRose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  choiceBtnTextDeny: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.errorDeep,
  },
});
