import React, { useMemo, useState } from 'react';
import {
  Image,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { getChildAvatarSource } from '../assets';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContentCheckerCard } from '../components/ContentCheckerCard';
import { EmptyState } from '../components/EmptyState';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { ParentVerificationModal } from '../components/ParentVerificationModal';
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
  RADII,
  SPACING,
  TYPOGRAPHY,
} from '../theme';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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
    setNotificationsRead,
    lockedChildren,
    parentPairedDevices,
    overrideMinutes,
    resolveActivityRequest,
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const childList = Object.values(childProfiles);

  const [pendingDecision, setPendingDecision] = useState<{
    id: string;
    title: string;
    childName: string;
    decision: 'allowed' | 'blocked';
  } | null>(null);
  const [pendingControl, setPendingControl] = useState<PendingControlConfirm>(null);

  const [syncing, setSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState('Updated just now');
  const [checkerExpanded, setCheckerExpanded] = useState(false);

  const summaryCounts = useMemo(() => {
    const blocked = activities.filter((a) => a.status === 'blocked').length;
    const allowed = activities.filter((a) => a.status === 'allowed').length;
    const pending = activities.filter((a) => a.status === 'pending').length;
    return { blocked, allowed, pending };
  }, [activities]);

  const recentActivities = useMemo(() => activities.slice(0, 3), [activities]);
  const pendingChildActivities = useMemo(
    () => activities.filter((a) => a.status === 'pending'),
    [activities]
  );

  const handleSync = () => {
    setSyncing(true);
    setLastSyncedLabel('Checking...');
    setTimeout(() => {
      setSyncing(false);
      setLastSyncedLabel('Updated just now');
      showToast(
        childList.length > 0
          ? 'Safety status refreshed.'
          : 'Safety rules are active.',
        'cloud_done',
        'success'
      );
    }, 550);
  };

  const executeRequestDecision = () => {
    if (!pendingDecision) return;
    if (!ensureParentAuthorized()) {
      setPendingDecision(null);
      return;
    }
    const target = pendingDecision;
    setPendingDecision(null);
    resolveActivityRequest(target.id, target.decision);
    setNotificationsRead(true);
    showToast(
      target.decision === 'allowed'
        ? `Allowed "${target.title}" for ${target.childName}.`
        : `Blocked "${target.title}" for ${target.childName}.`,
      target.decision === 'allowed' ? 'check_circle' : 'block',
      target.decision === 'allowed' ? 'success' : 'default',
      {
        label: 'UNDO',
        onUndo: () => {
          resolveActivityRequest(target.id, 'pending');
          showToast('Decision reversed.', 'undo', 'success');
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

  return (
    <View style={styles.root}>
      <AppHeader title="AgeGuard" subtitle="Family Safety" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Compact Greeting */}
        <View style={styles.greetingRow}>
          <Text style={styles.greetingTitle}>Hello, {guardianFirstName}</Text>
          <Text style={styles.greetingSubtitle}>
            {netPaused
              ? 'Family internet is paused'
              : childList.length === 0
              ? 'Add a child to begin'
              : 'Safety filters are active'}
          </Text>
        </View>

        {/* 2. Compact Soft-Clay Protection Status Banner */}
        <View
          style={[
            styles.statusBanner,
            netPaused ? styles.statusBannerPaused : styles.statusBannerActive,
          ]}
        >
          <View style={styles.bannerTopRow}>
            <View style={styles.bannerTextCol}>
              <Text style={styles.bannerKicker}>
                {netPaused ? 'Internet Paused' : 'Protection Active'}
                {summaryCounts.pending > 0 ? ` · ${summaryCounts.pending} waiting` : ''}
                {anyDeviceLocked ? ' · Device locked' : ''}
              </Text>
              {childList.length === 0 ? (
                <Text style={styles.bannerHeading}>Ready to Protect</Text>
              ) : (
                <Text style={styles.bannerHeading}>
                  {childList.length} {childList.length === 1 ? 'Child Monitored' : 'Children Monitored'}
                </Text>
              )}
              <Text style={styles.bannerDesc}>
                {netPaused
                  ? 'Wi-Fi & online apps paused'
                  : childList.length === 0
                  ? 'Set up your first child below'
                  : 'Age filters & daily limits on'}
              </Text>
            </View>
            <MaterialIcon
              name={netPaused ? 'wifi_off' : 'verified_user'}
              size={28}
              filled
              color={netPaused ? COLORS.error : COLORS.softCharcoal}
            />
          </View>

          <View style={styles.bannerFooter}>
            <AnimatedPressable onPress={handleSync} style={styles.syncBtn}>
              <MaterialIcon name="sync" size={15} color={COLORS.softCharcoal} />
              <Text style={styles.syncText}>
                {syncing ? 'Checking...' : lastSyncedLabel}
              </Text>
            </AnimatedPressable>
            <Text style={styles.storageNote}>
              {guardianAccount.isDemoAccount && childList.length > 0
                ? 'Local preview'
                : 'Saved on device'}
            </Text>
          </View>
        </View>

        {/* 3. Quick Shortcuts Strip */}
        <View style={styles.shortcutsRow}>
          <AnimatedPressable
            onPress={() => navigate('profiles', 'push')}
            style={styles.shortcutCard}
          >
            <MaterialIcon name="group" size={20} color={COLORS.softCharcoal} />
            <Text numberOfLines={1} style={styles.shortcutLabel}>Children</Text>
            <Text numberOfLines={1} style={styles.shortcutMeta}>
              {childList.length} {childList.length === 1 ? 'profile' : 'profiles'}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => navigate('activity', 'push')}
            style={styles.shortcutCard}
          >
            <MaterialIcon name="timeline" size={20} color={COLORS.softCharcoal} />
            <Text numberOfLines={1} style={styles.shortcutLabel}>Activity</Text>
            <Text numberOfLines={1} style={styles.shortcutMeta}>
              {activities.length} {activities.length === 1 ? 'event' : 'events'}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => navigate('settings', 'push')}
            style={styles.shortcutCard}
          >
            <MaterialIcon name="tune" size={20} color={COLORS.softCharcoal} />
            <Text numberOfLines={1} style={styles.shortcutLabel}>Settings</Text>
            <Text numberOfLines={1} style={styles.shortcutMeta}>Safety &amp; PIN</Text>
          </AnimatedPressable>
        </View>

        {/* 4. Family Overview Strip */}
        <View style={styles.metricsStrip}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigate('activity', 'push')}
            style={[styles.metricCol, styles.metricColDivider]}
          >
            <Text style={[styles.metricValue, { color: COLORS.error }]}>
              {summaryCounts.blocked}
            </Text>
            <Text style={styles.metricLabel}>Blocked</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigate('activity', 'push')}
            style={[styles.metricCol, styles.metricColDivider]}
          >
            <Text style={styles.metricValue}>{summaryCounts.allowed}</Text>
            <Text style={styles.metricLabel}>Allowed</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigate('activity', 'push')}
            style={styles.metricCol}
          >
            <Text
              style={[
                styles.metricValue,
                summaryCounts.pending > 0 && { color: COLORS.roseDeep },
              ]}
            >
              {summaryCounts.pending}
            </Text>
            <Text
              style={[
                styles.metricLabel,
                summaryCounts.pending > 0 && { color: COLORS.roseDeep },
              ]}
            >
              Pending
            </Text>
          </TouchableOpacity>
        </View>

        {/* 5. Pending Requests */}
        {pendingChildActivities.length > 0 && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                Pending Requests ({pendingChildActivities.length})
              </Text>
              <Text style={styles.pendingNoteText}>Simulated</Text>
            </View>

            <View style={styles.pendingListCard}>
              {pendingChildActivities.slice(0, 3).map((req, idx) => (
                <View
                  key={req.id}
                  style={[
                    styles.pendingRow,
                    idx < Math.min(pendingChildActivities.length, 3) - 1 &&
                      styles.rowDivider,
                  ]}
                >
                  <View style={styles.pendingTopRow}>
                    <View style={styles.pendingIconWrap}>
                      <MaterialIcon
                        name={req.icon}
                        size={18}
                        color={COLORS.softCharcoal}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.pendingTitle}>
                        {req.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.pendingMeta}>
                        {req.childName} · {req.dateGroup ?? 'Today'}, {req.timestamp}
                      </Text>
                      <Text numberOfLines={1} style={styles.pendingReason}>
                        {req.alertDescription || req.category}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.pendingActionRow}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        if (!ensureParentAuthorized()) return;
                        setPendingDecision({
                          id: req.id,
                          title: req.title,
                          childName: req.childName,
                          decision: 'allowed',
                        });
                      }}
                      style={styles.allowBtn}
                    >
                      <MaterialIcon
                        name="check"
                        size={15}
                        color={COLORS.blushWhite}
                      />
                      <Text style={styles.allowBtnText}>Allow</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        if (!ensureParentAuthorized()) return;
                        setPendingDecision({
                          id: req.id,
                          title: req.title,
                          childName: req.childName,
                          decision: 'blocked',
                        });
                      }}
                      style={styles.blockBtn}
                    >
                      <Text style={styles.blockBtnText}>Block</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              {pendingChildActivities.length > 3 && (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => navigate('activity', 'push')}
                  style={styles.viewAllPendingBtn}
                >
                  <Text style={styles.viewAllPendingText}>
                    View all {pendingChildActivities.length} pending requests
                  </Text>
                  <MaterialIcon
                    name="chevron_right"
                    size={16}
                    color={COLORS.roseDeep}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* 5. Your Children */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Your Children</Text>
            {childList.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  setSelectedChild(childList[0]?.id || '');
                  navigate('profiles', 'push');
                }}
                style={styles.sectionLinkBtn}
              >
                <Text style={styles.sectionLinkText}>Manage All</Text>
                <MaterialIcon name="chevron_right" size={16} color={COLORS.softCharcoal} />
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
                const childPendingCount = pendingChildActivities.filter(
                  (a) => a.childId === child.id
                ).length;
                const needsAttention =
                  isLocked || childPendingCount > 0 || child.screenTimePct >= 100;

                const metaParts = [
                  `Age ${child.age}`,
                  child.tier,
                  pairedDevice
                    ? pairedDevice.isDemo
                      ? 'Demo Paired'
                      : `Paired (${pairedDevice.shortCode})`
                    : null,
                  extraMins > 0 ? `+${extraMins}m extra` : null,
                ].filter(Boolean);

                return (
                  <AnimatedPressable
                    key={child.id}
                    onPress={() => {
                      setSelectedChild(child.id);
                      navigate('profiles', 'push');
                    }}
                    style={styles.childCard}
                  >
                    <View style={styles.childCardTop}>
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
                          <StatusBadge
                            compact
                            status={
                              isLocked
                                ? 'blocked'
                                : needsAttention
                                ? 'pending'
                                : 'active'
                            }
                            icon={
                              isLocked
                                ? 'lock'
                                : needsAttention
                                ? 'notification_important'
                                : 'verified_user'
                            }
                            label={
                              isLocked
                                ? 'Locked'
                                : needsAttention
                                ? 'Attention'
                                : 'Protected'
                            }
                          />
                        </View>
                        <Text numberOfLines={1} style={styles.childMetaLine}>
                          {metaParts.join(' · ')}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.screenTimeBlock}>
                      <View style={styles.screenTimeLabels}>
                        <Text style={styles.screenTimeLeft}>Screen time today</Text>
                        <Text style={styles.screenTimeRight}>
                          <Text style={styles.screenTimeBig}>{child.screenTimeUsedLabel}</Text>{' '}
                          <Text style={styles.screenTimeLimit}>
                            / {child.screenTimeLimitLabel.replace(' daily limit', '')} ({child.screenTimePct}%)
                          </Text>
                        </Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width:
                                child.screenTimePct === 0
                                  ? '0%'
                                  : `${Math.min(100, Math.max(3, child.screenTimePct))}%`,
                              backgroundColor:
                                isLocked || child.screenTimePct >= 100
                                  ? COLORS.error
                                  : COLORS.softCharcoal,
                            },
                          ]}
                        />
                      </View>
                    </View>

                    <View style={styles.childFooter}>
                      <Text style={styles.childFooterLeft}>
                        {childPendingCount > 0
                          ? `${childPendingCount} waiting · ${child.linkedAccounts.length} apps`
                          : `${child.linkedAccounts.length} ${
                              child.linkedAccounts.length === 1 ? 'app' : 'apps'
                            }`}
                      </Text>
                      <View style={styles.manageLink}>
                        <Text style={styles.manageLinkText}>Manage</Text>
                        <MaterialIcon
                          name="chevron_right"
                          size={16}
                          color={COLORS.softCharcoal}
                        />
                      </View>
                    </View>
                  </AnimatedPressable>
                );
              })}
            </View>
          )}
        </View>

        {/* 6. Quick Safety Controls */}
        <SectionCard title="Quick Safety Controls" grouped>
          <SettingRow
            icon="lock_person"
            title="Protect Settings"
            subtitle={tamperLockArmed ? 'PIN required' : 'Off'}
            showDivider
            rightSlot={
              <SoftSwitch
                value={tamperLockArmed}
                accessibilityLabel="Protect Settings"
                onValueChange={() => {
                  if (!ensureParentAuthorized()) return;
                  setPendingControl({ type: 'tamper', nextArmed: !tamperLockArmed });
                }}
              />
            }
          />
          <SettingRow
            icon="nights_stay"
            title="Bedtime Mode"
            subtitle={bedtimeActive ? 'Active now (demo)' : '8:30 PM schedule (demo)'}
            showDivider
            rightSlot={
              <SoftSwitch
                value={bedtimeActive}
                accessibilityLabel="Bedtime Mode"
                onValueChange={() => {
                  if (!ensureParentAuthorized()) return;
                  setPendingControl({ type: 'bedtime', nextActive: !bedtimeActive });
                }}
              />
            }
          />
          <SettingRow
            icon={netPaused ? 'wifi_off' : 'wifi'}
            iconColor={netPaused ? COLORS.error : COLORS.softCharcoal}
            iconBg={netPaused ? COLORS.errorBg : COLORS.surfaceSubtle}
            title="Pause Family Internet"
            subtitle={netPaused ? 'Paused (demo)' : 'Active (demo)'}
            rightSlot={
              <SoftSwitch
                value={netPaused}
                accessibilityLabel="Pause Family Internet"
                onValueChange={() => {
                  if (!ensureParentAuthorized()) return;
                  setPendingControl({ type: 'internet', nextPaused: !netPaused });
                }}
              />
            }
          />
        </SectionCard>

        {/* 7. Progressive-Disclosure Content Checker */}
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
              <MaterialIcon name="travel_explore" size={20} color={COLORS.softCharcoal} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.checkerToggleTitle}>Check an App or Website</Text>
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
          {checkerExpanded && <ContentCheckerCard />}
        </View>

        {/* 8. Recent Activity */}
        <View style={styles.summaryCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigate('activity', 'push')}
              style={styles.sectionLinkBtn}
            >
              <Text style={styles.sectionLinkText}>Open Log</Text>
              <MaterialIcon name="chevron_right" size={16} color={COLORS.softCharcoal} />
            </TouchableOpacity>
          </View>

          <View style={styles.recentSection}>

            {recentActivities.length === 0 ? (
              <EmptyState
                icon="history"
                title="No recent activity yet"
                description="Safety checks, website blocks, and parent decisions will appear here."
                compact
              />
            ) : (
              <View>
                {recentActivities.map((item, idx) => {
                  const statusColor =
                    item.status === 'blocked'
                      ? COLORS.error
                      : item.status === 'pending'
                      ? COLORS.roseDeep
                      : COLORS.textSecondary;
                  const statusLabel =
                    item.status === 'blocked'
                      ? 'Blocked'
                      : item.status === 'pending'
                      ? 'Pending'
                      : 'Allowed';

                  return (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.75}
                      onPress={() => navigate('activity', 'push')}
                      style={[
                        styles.recentItem,
                        idx < recentActivities.length - 1 && styles.rowDivider,
                      ]}
                    >
                      <MaterialIcon
                        name={item.icon}
                        size={18}
                        color={item.status === 'blocked' ? COLORS.error : COLORS.softCharcoal}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={styles.recentItemTitle}>
                          {item.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.recentItemMeta}>
                          {item.childName} · {item.timestamp}
                        </Text>
                      </View>
                      <Text style={[styles.recentStatusText, { color: statusColor }]}>
                        {statusLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        isOpen={Boolean(pendingDecision)}
        title={
          pendingDecision?.decision === 'allowed'
            ? `Allow ${pendingDecision?.title}?`
            : `Block ${pendingDecision?.title}?`
        }
        message={
          pendingDecision?.decision === 'allowed'
            ? `${pendingDecision.childName} will be allowed to access this.`
            : `${pendingDecision?.childName} will be blocked from accessing this.`
        }
        confirmLabel={pendingDecision?.decision === 'allowed' ? 'Allow' : 'Block'}
        destructive={pendingDecision?.decision === 'blocked'}
        onConfirm={executeRequestDecision}
        onCancel={() => setPendingDecision(null)}
      />

      <ParentVerificationModal
        isOpen={Boolean(pendingControl)}
        actionLabel={
          pendingControl?.type === 'tamper'
            ? pendingControl.nextArmed
              ? 'turn on Protect Settings'
              : 'turn off Protect Settings'
            : pendingControl?.type === 'bedtime'
            ? pendingControl.nextActive
              ? 'turn on Bedtime Mode'
              : 'turn off Bedtime Mode'
            : pendingControl?.nextPaused
            ? 'pause family internet'
            : 'turn family internet back on'
        }
        onVerified={executeControlConfirm}
        onCancel={() => {
          setPendingControl(null);
          showToast('Setting not changed.', 'info', 'default');
        }}
      />

      <NavigationBar activeTab="dashboard" />
    </View>
  );
};

const styles = StyleSheet.create({
  pendingNoteText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  pendingListCard: {
    ...CARD_STYLES.base,
    padding: 0,
    overflow: 'hidden',
    borderColor: COLORS.roseBorder,
  },
  pendingRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  pendingTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pendingIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  pendingTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
  },
  pendingMeta: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  pendingReason: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  pendingActionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  allowBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.softCharcoal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  allowBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.blushWhite,
  },
  blockBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.error,
  },
  viewAllPendingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    backgroundColor: COLORS.surfaceSubtle,
  },
  viewAllPendingText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.roseDeep,
  },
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
    gap: SPACING.md,
  },
  greetingRow: {
    gap: 2,
  },
  greetingTitle: {
    ...TYPOGRAPHY.pageTitle,
  },
  greetingSubtitle: {
    ...TYPOGRAPHY.secondary,
  },
  statusBanner: {
    ...CARD_STYLES.peach,
    gap: 12,
  },
  statusBannerActive: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.roseBorder,
  },
  statusBannerPaused: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.dustyRose,
  },
  bannerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  bannerTextCol: {
    flex: 1,
    gap: 3,
  },
  bannerKicker: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.roseDeep,
  },
  bannerHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    lineHeight: 27,
    color: COLORS.softCharcoal,
  },
  bannerDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  bannerFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 74, 74, 0.1)',
    flexDirection: 'row',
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
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  storageNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shortcutCard: {
    flex: 1,
    ...CARD_STYLES.base,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'flex-start',
    gap: 5,
  },
  shortcutLabel: {
    fontFamily: FONTS.displayBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  shortcutMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  urgentAlertCard: {
    ...CARD_STYLES.rose,
    gap: 12,
  },
  urgentTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  urgentTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  urgentKicker: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.roseDeep,
  },
  urgentTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  urgentDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  reviewBtn: {
    ...BUTTON_STYLES.primary,
    minHeight: 44,
  },
  reviewBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.blushWhite,
  },
  resolvedAlertRow: {
    ...CARD_STYLES.subtle,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  resolvedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  resolvedTitle: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  changeDecisionBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  changeDecisionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.roseDeep,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    ...TYPOGRAPHY.sectionHeading,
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
    fontSize: 15.5,
    color: COLORS.softCharcoal,
  },
  checkerToggleSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  sectionLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 36,
    paddingLeft: 8,
  },
  sectionLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  childCardsList: {
    gap: 12,
  },
  childCard: {
    ...CARD_STYLES.base,
    gap: 12,
  },
  childCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  childAvatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
  },
  childNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  childName: {
    fontFamily: FONTS.displayBold,
    fontSize: 16.5,
    color: COLORS.softCharcoal,
    flex: 1,
  },
  childStatusLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  childMetaLine: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  screenTimeBlock: {
    gap: 6,
  },
  screenTimeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 8,
  },
  screenTimeLeft: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  screenTimeRight: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  screenTimeBig: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.softCharcoal,
  },
  screenTimeLimit: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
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
  childFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  childFooterLeft: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  manageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  manageLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  groupedCard: {
    ...CARD_STYLES.base,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  controlRow: {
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
  controlTextCol: {
    flex: 1,
    minWidth: 0,
  },
  controlTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
  },
  controlSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  summaryCard: {
    ...CARD_STYLES.base,
    gap: 14,
  },
  metricsStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    paddingVertical: 12,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricColDivider: {
    borderRightWidth: 1,
    borderRightColor: COLORS.hairline,
  },
  metricValue: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    color: COLORS.softCharcoal,
  },
  metricLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  recentSection: {
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
  },
  recentTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
    marginBottom: 2,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  recentItemTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  recentItemMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  recentStatusText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 74, 74, 0.35)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.lg,
    borderTopRightRadius: RADII.lg,
    padding: 20,
    gap: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sheetIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15.5,
    color: COLORS.softCharcoal,
  },
  sheetSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestDetailBox: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    padding: 14,
    gap: 4,
  },
  requestMeta: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.roseDeep,
  },
  requestChannelTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  requestSafeText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  confirmBox: {
    padding: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    gap: 10,
  },
  confirmBoxDanger: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.dustyRose,
  },
  confirmTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  confirmBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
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
    borderRadius: 12,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  confirmOkBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmOkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.blushWhite,
  },
  choiceList: {
    gap: 10,
  },
  choiceBtnPrimary: {
    ...BUTTON_STYLES.primary,
  },
  choiceBtnSecondary: {
    ...BUTTON_STYLES.secondary,
  },
  choiceBtnTextLight: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.blushWhite,
  },
  choiceBtnTextDark: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  choiceBtnDeny: {
    ...BUTTON_STYLES.outline,
    backgroundColor: COLORS.errorBg,
  },
  choiceBtnTextDeny: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.error,
  },
});
