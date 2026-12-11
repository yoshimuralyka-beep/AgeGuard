import React, { useMemo, useState } from 'react';
import {
  Image,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getChildAvatarSource } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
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
import { ActivityDateGroup, ActivityLogEntry } from '../types';
import {
  classifyActivityCategory,
  getCategoryDef,
  getProtectionExplanation,
} from '../utils/activityCategories';
import { exportTextFile } from '../utils/exportFile';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type FilterChild = string;
type FilterStatus = 'all' | 'blocked' | 'allowed' | 'pending';

const DATE_OPTIONS = ['Today', 'Yesterday', 'Past 7 Days', 'Past 30 Days'];
const DATE_GROUP_ORDER: ActivityDateGroup[] = ['Today', 'Yesterday', 'Earlier'];

const STATUS_TABS: ReadonlyArray<{
  key: FilterStatus;
  label: string;
}> = [
  { key: 'all', label: 'All' },
  { key: 'blocked', label: 'Blocked' },
  { key: 'allowed', label: 'Approved' },
  { key: 'pending', label: 'Waiting' },
];

export const ActivityHistoryLogScreen: React.FC = () => {
  const {
    navigate,
    childProfiles,
    activities,
    liveStreamActive,
    setLiveStreamActive,
    triggerSampleActivity,
    removeActivityById,
    restoreActivityEntry,
    resolveActivityRequest,
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const childList = Object.values(childProfiles);

  const [childFilter, setChildFilter] = useState<FilterChild>('all');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [dateRange, setDateRange] = useState('Past 7 Days');
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<ActivityDateGroup, boolean>
  >({
    Today: false,
    Yesterday: false,
    Earlier: false,
  });

  const [childMenuOpen, setChildMenuOpen] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityLogEntry | null>(
    null
  );
  const [inlineDetailConfirm, setInlineDetailConfirm] = useState<
    'allowed' | 'blocked' | 'delete' | null
  >(null);
  const [isApplyingDecision, setIsApplyingDecision] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirmPendingAction, setConfirmPendingAction] = useState<{
    id: string;
    decision: 'allowed' | 'blocked';
    title: string;
    childName: string;
    isPlaylist: boolean;
  } | null>(null);
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<ActivityLogEntry | null>(
    null
  );

  const activeChildProfile =
    childFilter !== 'all' ? childProfiles[childFilter] || null : null;

  const childScopedActivities = useMemo(() => {
    return activities.filter((item) => {
      const childOk = childFilter === 'all' || item.childId === childFilter;
      if (!childOk) return false;
      const group: ActivityDateGroup = item.dateGroup ?? 'Today';
      if (dateRange === 'Today') return group === 'Today';
      if (dateRange === 'Yesterday') return group === 'Yesterday';
      return true;
    });
  }, [activities, childFilter, dateRange]);

  const metrics = useMemo(() => {
    let blocked = 0;
    let allowed = 0;
    let pending = 0;
    childScopedActivities.forEach((item) => {
      if (item.status === 'blocked') blocked++;
      else if (item.status === 'allowed') allowed++;
      else if (item.status === 'pending') pending++;
    });
    return {
      total: childScopedActivities.length,
      blocked,
      allowed,
      pending,
    };
  }, [childScopedActivities]);

  const pendingRequests = useMemo(
    () => childScopedActivities.filter((item) => item.status === 'pending'),
    [childScopedActivities]
  );

  const filteredActivities = useMemo(() => {
    return childScopedActivities.filter(
      (item) => statusFilter === 'all' || item.status === statusFilter
    );
  }, [childScopedActivities, statusFilter]);

  const groupedActivities = useMemo(() => {
    const groups: Record<ActivityDateGroup, ActivityLogEntry[]> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };
    filteredActivities.forEach((item) => {
      const group: ActivityDateGroup = item.dateGroup ?? 'Today';
      groups[group].push(item);
    });
    return DATE_GROUP_ORDER.map((group) => ({
      group,
      items: groups[group],
    })).filter((g) => g.items.length > 0);
  }, [filteredActivities]);

  const hasActiveSubFilters =
    childFilter !== 'all' || statusFilter !== 'all' || dateRange !== 'Past 7 Days';

  const toggleChildMenu = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDateMenuOpen(false);
    setChildMenuOpen((prev) => !prev);
  };

  const toggleDateGroup = (group: ActivityDateGroup) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const handleResetFilters = () => {
    setChildFilter('all');
    setStatusFilter('all');
    setDateRange('Past 7 Days');
  };

  const handleSimulateLiveEvent = () => {
    const result = triggerSampleActivity();
    if (!result.ok) {
      showToast('Add a child profile first to generate sample activity.', 'info');
      return;
    }
    showToast(
      `Sample updated: ${result.count} events across ${result.childCount} ${
        result.childCount === 1 ? 'child' : 'children'
      }.`,
      'sensors',
      'success'
    );
  };

  const handleExportCsv = async () => {
    setExportError(null);
    if (activities.length === 0) {
      setExportError('There are no activity records to export right now.');
      showToast('No activity entries available to save.', 'info', 'danger');
      return;
    }

    setExporting(true);
    const csvRows = [
      'Time,Child,App or Website,Category,Decision',
      ...activities.map(
        (a) =>
          `"${a.timestamp}","${a.childName.replace(/"/g, '""')}","${a.title.replace(
            /"/g,
            '""'
          )}","${a.category.replace(/"/g, '""')}","${a.status}"`
      ),
    ].join('\n');

    try {
      await exportTextFile('ageguard-family-activity.csv', csvRows, 'text/csv');
      showToast('Activity summary saved to your device', 'download_done', 'success');
    } catch {
      setExportError(
        'Something went wrong. Your changes were not saved. Please try again.'
      );
      showToast('Something went wrong. Could not save the report.', 'error', 'danger');
    } finally {
      setTimeout(() => setExporting(false), 500);
    }
  };

  const handleConfirmDeleteActivity = () => {
    if (!pendingDeleteEntry) return;
    const target = pendingDeleteEntry;
    setPendingDeleteEntry(null);
    if (selectedActivity?.id === target.id) {
      setSelectedActivity(null);
    }

    if (!ensureParentAuthorized()) return;

    const removed = removeActivityById(target.id);
    if (!removed) {
      showToast(
        'Something went wrong. Your changes were not saved. Please try again.',
        'error',
        'danger'
      );
      return;
    }

    showToast('Activity record deleted.', 'delete', 'default', {
      label: 'UNDO',
      onUndo: () => {
        restoreActivityEntry(removed.entry, removed.index);
        showToast('Activity record restored.', 'restore', 'success');
      },
    });
  };

  const closeDetailModal = () => {
    setInlineDetailConfirm(null);
    setIsApplyingDecision(false);
    setSelectedActivity(null);
  };

  const handleInlineDetailConfirm = () => {
    if (!selectedActivity || !inlineDetailConfirm || isApplyingDecision) return;
    if (!ensureParentAuthorized()) return;
    setIsApplyingDecision(true);
    const target = selectedActivity;
    const actionType = inlineDetailConfirm;

    if (actionType === 'delete') {
      const removed = removeActivityById(target.id);
      closeDetailModal();
      if (!removed) return;
      showToast('Record deleted.', 'delete', 'default', {
        label: 'UNDO',
        onUndo: () => {
          restoreActivityEntry(removed.entry, removed.index);
          showToast('Record restored.', 'undo', 'success');
        },
      });
      return;
    }

    resolveActivityRequest(target.id, actionType);
    closeDetailModal();
    showToast(
      actionType === 'allowed' ? 'Request approved.' : 'Request blocked.',
      actionType === 'allowed' ? 'check_circle' : 'block',
      actionType === 'allowed' ? 'success' : 'default',
      {
        label: 'UNDO',
        onUndo: () => {
          resolveActivityRequest(target.id, 'pending');
          showToast('Decision reversed.', 'undo', 'success');
        },
      }
    );
  };

  const handleConfirmPendingDecision = () => {
    if (!confirmPendingAction || isApplyingDecision) return;
    setIsApplyingDecision(true);
    const action = confirmPendingAction;
    setConfirmPendingAction(null);

    if (!ensureParentAuthorized()) {
      setIsApplyingDecision(false);
      return;
    }

    resolveActivityRequest(action.id, action.decision);
    if (selectedActivity?.id === action.id) {
      closeDetailModal();
    }
    setIsApplyingDecision(false);
    showToast(
      action.decision === 'allowed' ? 'Request approved.' : 'Request blocked.',
      action.decision === 'allowed' ? 'task_alt' : 'block',
      action.decision === 'allowed' ? 'success' : 'default',
      {
        label: 'UNDO',
        onUndo: () => {
          resolveActivityRequest(action.id, 'pending');
          showToast('Decision reversed.', 'undo', 'success');
        },
      }
    );
  };

  const overviewHeadline =
    metrics.pending > 0
      ? `${metrics.pending} ${metrics.pending === 1 ? 'Request' : 'Requests'} Waiting`
      : metrics.blocked > 0
      ? `${metrics.blocked} ${metrics.blocked === 1 ? 'Item' : 'Items'} Blocked`
      : metrics.total > 0
      ? 'All Safe'
      : 'No Activity';

  const selectedActivityCategory = selectedActivity
    ? getCategoryDef(classifyActivityCategory(selectedActivity))
    : null;
  const selectedActivityExplanation = selectedActivity
    ? getProtectionExplanation(selectedActivity)
    : null;
  const selectedActivityChildProfile = selectedActivity
    ? childProfiles[selectedActivity.childId] || null
    : null;

  return (
    <View style={styles.root}>
      <AppHeader title="AgeGuard" subtitle="Family Activity" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title & Quiet Live Controls */}
        <View style={styles.titleBar}>
          <Text style={styles.pageTitle}>Activity</Text>

          <View style={styles.topActionsRow}>
            <TouchableOpacity
              onPress={() => {
                const next = !liveStreamActive;
                setLiveStreamActive(next);
                showToast(
                  next
                    ? 'Live updates turned on — new activity appears automatically'
                    : 'Live updates paused',
                  next ? 'sensors' : 'pause_circle'
                );
              }}
              activeOpacity={0.75}
              style={[
                styles.liveChipBtn,
                liveStreamActive && styles.liveChipBtnActive,
              ]}
            >
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: liveStreamActive
                      ? COLORS.softCharcoal
                      : COLORS.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.liveChipText,
                  {
                    color: liveStreamActive
                      ? COLORS.softCharcoal
                      : COLORS.textSecondary,
                  },
                ]}
              >
                {liveStreamActive ? 'Live' : 'Paused'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSimulateLiveEvent}
              activeOpacity={0.8}
              style={styles.sampleBtn}
            >
              <MaterialIcon name="add" size={16} color={COLORS.softCharcoal} />
              <Text style={styles.sampleBtnText}>Sample</Text>
            </TouchableOpacity>
          </View>
        </View>

        {exportError && (
          <View style={styles.exportErrorBanner}>
            <View style={styles.exportErrorLeft}>
              <MaterialIcon name="error" size={18} color={COLORS.error} />
              <Text style={styles.exportErrorText}>{exportError}</Text>
            </View>
            <TouchableOpacity
              onPress={handleExportCsv}
              activeOpacity={0.8}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Compact Filter Row: Child + Period */}
        <View style={styles.selectorsBlock}>
          <View style={styles.compactFilterRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={toggleChildMenu}
              accessibilityRole="button"
              accessibilityState={{ expanded: childMenuOpen }}
              style={[
                styles.compactFilterBtn,
                styles.compactFilterChild,
                childMenuOpen && styles.compactFilterBtnOpen,
              ]}
            >
              {activeChildProfile ? (
                <Image
                  source={
                    activeChildProfile.photoUri
                      ? { uri: activeChildProfile.photoUri }
                      : getChildAvatarSource(
                          activeChildProfile.avatar,
                          activeChildProfile.age
                        )
                  }
                  style={styles.compactAvatar}
                />
              ) : (
                <MaterialIcon name="groups" size={18} color={COLORS.softCharcoal} />
              )}
              <Text numberOfLines={1} style={styles.compactFilterText}>
                {activeChildProfile
                  ? activeChildProfile.name.split(' ')[0]
                  : `All Children (${childList.length})`}
              </Text>
              <MaterialIcon
                name={childMenuOpen ? 'expand_less' : 'expand_more'}
                size={18}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setChildMenuOpen(false);
                setDateMenuOpen(true);
              }}
              activeOpacity={0.85}
              style={[styles.compactFilterBtn, styles.compactFilterDate]}
            >
              <MaterialIcon
                name="calendar_today"
                size={15}
                color={COLORS.textSecondary}
              />
              <Text numberOfLines={1} style={styles.compactFilterText}>
                {dateRange}
              </Text>
              <MaterialIcon
                name="expand_more"
                size={18}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>

          {childMenuOpen && (
            <View style={styles.dropdownMenu}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setChildFilter('all');
                  setChildMenuOpen(false);
                }}
                style={[
                  styles.dropdownOption,
                  childFilter === 'all' && styles.dropdownOptionActive,
                ]}
              >
                <View style={styles.dropdownLeft}>
                  <MaterialIcon name="groups" size={18} color={COLORS.softCharcoal} />
                  <View style={styles.dropdownTextWrap}>
                    <Text style={styles.dropdownOptionName}>All Children</Text>
                    <Text style={styles.dropdownOptionSub}>
                      {activities.length} total activities
                    </Text>
                  </View>
                </View>
                {childFilter === 'all' && (
                  <MaterialIcon
                    name="check"
                    size={18}
                    color={COLORS.softCharcoal}
                  />
                )}
              </TouchableOpacity>

              {childList.map((child, idx) => {
                const selected = childFilter === child.id;
                const count = activities.filter((a) => a.childId === child.id).length;
                const isLast = idx === childList.length - 1;
                return (
                  <TouchableOpacity
                    key={child.id}
                    activeOpacity={0.8}
                    onPress={() => {
                      LayoutAnimation.configureNext(
                        LayoutAnimation.Presets.easeInEaseOut
                      );
                      setChildFilter(child.id);
                      setChildMenuOpen(false);
                    }}
                    style={[
                      styles.dropdownOption,
                      selected && styles.dropdownOptionActive,
                      isLast && { borderBottomWidth: 0 },
                    ]}
                  >
                    <View style={styles.dropdownLeft}>
                      <Image
                        source={
                          child.photoUri
                            ? { uri: child.photoUri }
                            : getChildAvatarSource(child.avatar, child.age)
                        }
                        style={styles.dropdownAvatar}
                      />
                      <View style={styles.dropdownTextWrap}>
                        <Text numberOfLines={1} style={styles.dropdownOptionName}>
                          {child.name}
                        </Text>
                        <Text style={styles.dropdownOptionSub}>
                          Age {child.age} · {count} {count === 1 ? 'item' : 'items'}
                        </Text>
                      </View>
                    </View>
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
            </View>
          )}
        </View>

        {/* Concise Summary Strip */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeaderRow}>
            <View style={styles.summaryTitleCol}>
              <Text style={styles.summaryHeadline}>{overviewHeadline}</Text>
              <Text style={styles.summaryMeta}>
                {metrics.total} {metrics.total === 1 ? 'record' : 'records'} · {dateRange}
              </Text>
            </View>

            <View style={styles.summaryActionRow}>
              {metrics.pending > 0 && statusFilter !== 'pending' && (
                <TouchableOpacity
                  onPress={() => setStatusFilter('pending')}
                  activeOpacity={0.8}
                  style={styles.reviewChipBtn}
                >
                  <Text style={styles.reviewChipBtnText}>Review</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleExportCsv}
                activeOpacity={0.8}
                style={styles.exportBtn}
                accessibilityLabel="Export CSV activity report"
              >
                <MaterialIcon
                  name={exporting ? 'hourglass_empty' : 'download'}
                  size={15}
                  color={COLORS.softCharcoal}
                />
                <Text style={styles.exportBtnText}>
                  {exporting ? 'Saving...' : 'CSV'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.summaryMetricsStrip}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                setStatusFilter((prev) => (prev === 'blocked' ? 'all' : 'blocked'))
              }
              style={[
                styles.summaryMetricCell,
                statusFilter === 'blocked' && styles.summaryMetricCellActive,
              ]}
            >
              <Text style={[styles.summaryMetricValue, { color: COLORS.error }]}>
                {metrics.blocked}
              </Text>
              <Text style={styles.summaryMetricLabel}>Blocked</Text>
            </TouchableOpacity>

            <View style={styles.metricDivider} />

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                setStatusFilter((prev) => (prev === 'allowed' ? 'all' : 'allowed'))
              }
              style={[
                styles.summaryMetricCell,
                statusFilter === 'allowed' && styles.summaryMetricCellActive,
              ]}
            >
              <Text style={styles.summaryMetricValue}>{metrics.allowed}</Text>
              <Text style={styles.summaryMetricLabel}>Approved</Text>
            </TouchableOpacity>

            <View style={styles.metricDivider} />

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                setStatusFilter((prev) => (prev === 'pending' ? 'all' : 'pending'))
              }
              style={[
                styles.summaryMetricCell,
                statusFilter === 'pending' && styles.summaryMetricCellActive,
              ]}
            >
              <Text
                style={[
                  styles.summaryMetricValue,
                  metrics.pending > 0 && { color: COLORS.roseDeep },
                ]}
              >
                {metrics.pending}
              </Text>
              <Text style={styles.summaryMetricLabel}>Waiting</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pending Requests Section */}
        {pendingRequests.length > 0 && (
          <View style={styles.pendingSectionCard}>
            <View style={styles.pendingSectionHeader}>
              <View style={styles.pendingSectionTitleRow}>
                <MaterialIcon
                  name="pending_actions"
                  size={18}
                  color={COLORS.roseDeep}
                />
                <Text style={styles.pendingSectionTitle}>
                  Pending Requests ({pendingRequests.length})
                </Text>
              </View>
              <Text style={styles.pendingSectionNote}>Simulated</Text>
            </View>

            {pendingRequests.map((req, idx) => (
              <View
                key={req.id}
                style={[
                  styles.pendingRequestRow,
                  idx < pendingRequests.length - 1 && styles.feedRowDivider,
                ]}
              >
                <View style={styles.pendingReqTop}>
                  <View style={styles.pendingReqIcon}>
                    <MaterialIcon
                      name={req.icon}
                      size={18}
                      color={COLORS.softCharcoal}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {req.title}
                    </Text>
                    <Text style={styles.cardMetaLine} numberOfLines={1}>
                      {req.childName} · {req.dateGroup ?? 'Today'}, {req.timestamp}
                    </Text>
                    <Text style={styles.pendingReasonText} numberOfLines={2}>
                      {req.alertDescription || req.category}
                    </Text>
                  </View>
                </View>

                <View style={styles.pendingBtnRow}>
                  <TouchableOpacity
                    onPress={() => {
                      if (!ensureParentAuthorized()) return;
                      setConfirmPendingAction({
                        id: req.id,
                        decision: 'allowed',
                        title: req.title,
                        childName: req.childName,
                        isPlaylist: req.actionType === 'pending-playlist',
                      });
                    }}
                    activeOpacity={0.85}
                    style={styles.allowPlaylistBtn}
                  >
                    <MaterialIcon
                      name="check"
                      size={15}
                      color={COLORS.blushWhite}
                    />
                    <Text style={styles.allowPlaylistBtnText}>Allow</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      if (!ensureParentAuthorized()) return;
                      setConfirmPendingAction({
                        id: req.id,
                        decision: 'blocked',
                        title: req.title,
                        childName: req.childName,
                        isPlaylist: req.actionType === 'pending-playlist',
                      });
                    }}
                    activeOpacity={0.85}
                    style={styles.keepBlockedBtn}
                  >
                    <Text style={styles.keepBlockedBtnText}>Block</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Status Segmented Tabs */}
        <View style={styles.filterSection}>
          <View style={styles.segmentedBar}>
            {STATUS_TABS.map((st) => {
              const active = statusFilter === st.key;
              return (
                <TouchableOpacity
                  key={st.key}
                  onPress={() => setStatusFilter(st.key)}
                  activeOpacity={0.85}
                  style={[styles.segmentTab, active && styles.segmentTabActive]}
                >
                  <Text
                    style={[
                      styles.segmentTabText,
                      active && styles.segmentTabTextActive,
                    ]}
                  >
                    {st.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Activity Feed Header */}
        <View style={styles.feedHeaderRow}>
          <Text style={styles.feedHeading}>
            Timeline ({filteredActivities.length})
          </Text>
          {hasActiveSubFilters && (
            <TouchableOpacity
              onPress={handleResetFilters}
              activeOpacity={0.75}
              style={styles.resetLinkBtn}
            >
              <Text style={styles.resetLinkText}>Reset Filters</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Grouped Activity Timeline */}
        {groupedActivities.length > 0 ? (
          <View style={styles.timelineGroupStack}>
            {groupedActivities.map(({ group, items }) => {
              const collapsed = collapsedGroups[group];
              return (
                <View key={group} style={styles.timelineGroupBlock}>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => toggleDateGroup(group)}
                    accessibilityRole="button"
                    accessibilityLabel={`${group} activity group, ${items.length} records`}
                    style={styles.dateGroupHeader}
                  >
                    <View style={styles.dateGroupTitleRow}>
                      <Text style={styles.dateGroupTitle}>{group}</Text>
                      <View style={styles.dateGroupCountPill}>
                        <Text style={styles.dateGroupCountText}>
                          {items.length}
                        </Text>
                      </View>
                    </View>
                    <MaterialIcon
                      name={collapsed ? 'chevron_right' : 'expand_more'}
                      size={20}
                      color={COLORS.textSecondary}
                    />
                  </TouchableOpacity>

                  {!collapsed && (
                    <View style={styles.feedCard}>
                      {items.map((item, index) => {
                        const isBlocked = item.status === 'blocked';
                        const isPending = item.status === 'pending';
                        const isLast = index === items.length - 1;
                        const statusLabel = isBlocked
                          ? 'Blocked'
                          : isPending
                          ? 'Waiting'
                          : 'Approved';
                        const timeText = item.isLiveNew ? 'Just Now' : item.timestamp;
                        const durationText = item.durationMinutes
                          ? `${item.durationMinutes}m`
                          : null;
                        const metaParts = [
                          childFilter === 'all' ? item.childName : null,
                          durationText,
                          timeText,
                        ].filter(Boolean);

                        return (
                          <TouchableOpacity
                            key={item.id}
                            activeOpacity={0.84}
                            onPress={() => {
                              setInlineDetailConfirm(null);
                              setIsApplyingDecision(false);
                              setSelectedActivity(item);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`View activity details for ${item.title}`}
                            style={[
                              styles.feedRow,
                              !isLast && styles.feedRowDivider,
                              item.isLiveNew && styles.feedRowLive,
                            ]}
                          >
                            <View style={styles.detailTopRow}>
                              <View
                                style={[
                                  styles.nodeIconWrap,
                                  {
                                    backgroundColor: isBlocked
                                      ? COLORS.errorBg
                                      : isPending
                                      ? COLORS.peachClay
                                      : COLORS.surfaceSubtle,
                                  },
                                ]}
                              >
                                <MaterialIcon
                                  name={item.icon}
                                  size={19}
                                  color={
                                    isBlocked ? COLORS.error : COLORS.softCharcoal
                                  }
                                />
                              </View>

                              <View style={styles.cardBody}>
                                <View style={styles.cardTopRow}>
                                  <View style={styles.cardTitleWrap}>
                                    <Text style={styles.cardTitle} numberOfLines={1}>
                                      {item.title}
                                    </Text>
                                    <Text
                                      style={styles.cardMetaLine}
                                      numberOfLines={1}
                                    >
                                      {metaParts.join(' · ')}
                                    </Text>
                                  </View>

                                  <View style={styles.cardRightActions}>
                                    <StatusBadge
                                      compact
                                      status={
                                        isBlocked
                                          ? 'blocked'
                                          : isPending
                                          ? 'pending'
                                          : 'success'
                                      }
                                      icon={
                                        isBlocked
                                          ? 'block'
                                          : isPending
                                          ? 'hourglass_top'
                                          : 'check_circle'
                                      }
                                      label={statusLabel}
                                    />
                                    <TouchableOpacity
                                      onPress={() => {
                                        if (!ensureParentAuthorized()) return;
                                        setPendingDeleteEntry(item);
                                      }}
                                      accessibilityLabel={`Delete activity record: ${item.title}`}
                                      hitSlop={{
                                        top: 8,
                                        bottom: 8,
                                        left: 8,
                                        right: 8,
                                      }}
                                      style={styles.deleteBtn}
                                    >
                                      <MaterialIcon
                                        name="delete_outline"
                                        size={18}
                                        color={COLORS.textMuted}
                                      />
                                    </TouchableOpacity>
                                  </View>
                                </View>

                                {/* Pending Inline Controls */}
                                {isPending && (
                                  <View style={styles.pendingBox}>
                                    <Text style={styles.pendingHeaderText}>
                                      Needs Approval ·{' '}
                                      {item.actionType === 'pending-playlist'
                                        ? 'Expires in 2h'
                                        : item.metaRight || 'Waiting'}
                                    </Text>

                                    <View style={styles.pendingBtnRow}>
                                      <TouchableOpacity
                                        onPress={() => {
                                          if (!ensureParentAuthorized()) return;
                                          setConfirmPendingAction({
                                            id: item.id,
                                            decision: 'allowed',
                                            title: item.title,
                                            childName: item.childName,
                                            isPlaylist:
                                              item.actionType === 'pending-playlist',
                                          });
                                        }}
                                        activeOpacity={0.85}
                                        style={styles.allowPlaylistBtn}
                                      >
                                        <MaterialIcon
                                          name="check"
                                          size={15}
                                          color={COLORS.blushWhite}
                                        />
                                        <Text style={styles.allowPlaylistBtnText}>
                                          Allow
                                        </Text>
                                      </TouchableOpacity>

                                      <TouchableOpacity
                                        onPress={() => {
                                          if (!ensureParentAuthorized()) return;
                                          setConfirmPendingAction({
                                            id: item.id,
                                            decision: 'blocked',
                                            title: item.title,
                                            childName: item.childName,
                                            isPlaylist:
                                              item.actionType === 'pending-playlist',
                                          });
                                        }}
                                        activeOpacity={0.85}
                                        style={styles.keepBlockedBtn}
                                      >
                                        <Text style={styles.keepBlockedBtnText}>
                                          Block
                                        </Text>
                                      </TouchableOpacity>
                                    </View>
                                  </View>
                                )}
                              </View>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ) : activities.length === 0 ? (
          <EmptyState
            icon="history"
            title="No Activity Yet"
            description="Apps, websites, and requests will appear here. Tap Sample to preview."
            primaryActionLabel="Add Sample"
            onPrimaryAction={handleSimulateLiveEvent}
          />
        ) : dateRange === 'Yesterday' ? (
          <EmptyState
            icon="calendar_today"
            title="No Activity Yesterday"
            description="No records found for Yesterday. Switch to Today or Past 7 Days."
            primaryActionLabel="Show Past 7 Days"
            onPrimaryAction={() => setDateRange('Past 7 Days')}
          />
        ) : (
          <EmptyState
            icon="manage_search"
            title="Nothing Matches"
            description="No activity matches these filters. Tap below to show everything."
            primaryActionLabel="Show All Activity"
            onPrimaryAction={handleResetFilters}
          />
        )}
      </ScrollView>

      {/* Date Range Selector Modal */}
      <Modal
        visible={dateMenuOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setDateMenuOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setDateMenuOpen(false)}
        >
          <Pressable
            style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom, 16) }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Time Period</Text>
              <TouchableOpacity
                onPress={() => setDateMenuOpen(false)}
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            {DATE_OPTIONS.map((opt) => {
              const selected = dateRange === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => {
                    setDateRange(opt);
                    setDateMenuOpen(false);
                    showToast(`Showing activity for: ${opt}`, 'filter_list');
                  }}
                  activeOpacity={0.75}
                  style={[
                    styles.dateOptionRow,
                    selected && styles.dateOptionRowActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.dateOptionText,
                      selected && styles.dateOptionTextActive,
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

      {/* Activity Details Bottom Sheet Modal */}
      <Modal
        visible={Boolean(selectedActivity)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeDetailModal}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={closeDetailModal}
        >
          <Pressable
            style={[
              MODAL_STYLES.sheet,
              {
                maxHeight: '86%',
                paddingBottom: Math.max(insets.bottom + 12, 24),
              },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            {selectedActivity &&
              selectedActivityCategory &&
              selectedActivityExplanation && (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.detailModalHeader}>
                    <View style={styles.detailModalHeaderLeft}>
                      <View
                        style={[
                          styles.detailModalIconBox,
                          {
                            backgroundColor:
                              selectedActivity.status === 'blocked'
                                ? COLORS.errorBg
                                : selectedActivity.status === 'pending'
                                ? COLORS.peachClay
                                : COLORS.surfaceSubtle,
                          },
                        ]}
                      >
                        <MaterialIcon
                          name={selectedActivity.icon}
                          size={22}
                          color={
                            selectedActivity.status === 'blocked'
                              ? COLORS.error
                              : COLORS.softCharcoal
                          }
                        />
                      </View>
                      <View style={styles.detailModalTitleWrap}>
                        <Text style={styles.detailModalTitle} numberOfLines={2}>
                          {selectedActivity.title}
                        </Text>
                        <Text style={styles.detailModalSub}>
                          {selectedActivity.category} ·{' '}
                          {selectedActivity.dateGroup ?? 'Today'},{' '}
                          {selectedActivity.timestamp}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={closeDetailModal}
                      style={styles.closeBtn}
                      accessibilityLabel="Close activity details"
                    >
                      <MaterialIcon
                        name="close"
                        size={20}
                        color={COLORS.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Status Explanation */}
                  <View
                    style={[
                      styles.detailStatusBox,
                      selectedActivity.status === 'blocked'
                        ? styles.detailStatusBlocked
                        : selectedActivity.status === 'pending'
                        ? styles.detailStatusPending
                        : styles.detailStatusAllowed,
                    ]}
                  >
                    <View style={styles.detailStatusHeader}>
                      <MaterialIcon
                        name={
                          selectedActivity.status === 'blocked'
                            ? 'block'
                            : selectedActivity.status === 'pending'
                            ? 'pending_actions'
                            : 'check_circle'
                        }
                        size={18}
                        color={
                          selectedActivity.status === 'blocked'
                            ? COLORS.error
                            : COLORS.softCharcoal
                        }
                      />
                      <Text style={styles.detailStatusHeadline}>
                        {selectedActivityExplanation.headline}
                      </Text>
                    </View>
                    <Text style={styles.detailStatusBody}>
                      {selectedActivity.alertDescription ||
                        selectedActivityExplanation.explanation}
                    </Text>
                  </View>

                  {/* Facts Table */}
                  <View style={styles.factsBox}>
                    <View style={styles.factRow}>
                      <Text style={styles.factKey}>Child</Text>
                      <View style={styles.factChildWrap}>
                        {selectedActivityChildProfile && (
                          <Image
                            source={
                              selectedActivityChildProfile.photoUri
                                ? { uri: selectedActivityChildProfile.photoUri }
                                : getChildAvatarSource(
                                    selectedActivityChildProfile.avatar,
                                    selectedActivityChildProfile.age
                                  )
                            }
                            style={styles.factAvatar}
                          />
                        )}
                        <Text style={styles.factValue}>
                          {selectedActivityChildProfile
                            ? `${selectedActivityChildProfile.name} (Age ${selectedActivityChildProfile.age})`
                            : selectedActivity.childName}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.factRow}>
                      <Text style={styles.factKey}>Category</Text>
                      <Text style={styles.factValue}>
                        {selectedActivity.category}
                      </Text>
                    </View>

                    <View style={styles.factRow}>
                      <Text style={styles.factKey}>Safety Check</Text>
                      <Text style={styles.factValue}>
                        {selectedActivityExplanation.ruleLabel}
                      </Text>
                    </View>

                    <View style={[styles.factRow, { borderBottomWidth: 0 }]}>
                      <Text style={styles.factKey}>Time</Text>
                      <Text style={styles.factValue}>
                        {selectedActivity.dateGroup ?? 'Today'} ·{' '}
                        {selectedActivity.timestamp}
                      </Text>
                    </View>
                  </View>

                  {/* Inline Confirmation inside Details Sheet (prevents iOS stacked Modal freeze) */}
                  {inlineDetailConfirm ? (
                    <View
                      style={{
                        backgroundColor:
                          inlineDetailConfirm === 'allowed'
                            ? COLORS.surfaceSubtle
                            : COLORS.errorBg,
                        borderRadius: RADII.md,
                        padding: 14,
                        gap: 10,
                        marginTop: 10,
                        borderWidth: 1,
                        borderColor:
                          inlineDetailConfirm === 'allowed'
                            ? COLORS.roseBorder
                            : COLORS.errorBorder,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: FONTS.displayBold,
                          fontSize: 14.5,
                          color: COLORS.softCharcoal,
                        }}
                      >
                        {inlineDetailConfirm === 'allowed'
                          ? `Allow "${selectedActivity.title}"?`
                          : inlineDetailConfirm === 'blocked'
                          ? `Block "${selectedActivity.title}"?`
                          : `Delete this activity record?`}
                      </Text>
                      <Text
                        style={{
                          fontFamily: FONTS.sansRegular,
                          fontSize: 13,
                          color: COLORS.textSecondary,
                        }}
                      >
                        {inlineDetailConfirm === 'allowed'
                          ? `${selectedActivity.childName} will be allowed to access this.`
                          : inlineDetailConfirm === 'blocked'
                          ? `This will stay blocked for ${selectedActivity.childName}.`
                          : `This removes the record from ${selectedActivity.childName}'s history.`}
                      </Text>
                      <View style={styles.modalPendingRow}>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isApplyingDecision}
                          onPress={() => setInlineDetailConfirm(null)}
                          style={styles.modalBlockBtn}
                        >
                          <Text
                            style={[
                              styles.modalBlockBtnText,
                              { color: COLORS.softCharcoal },
                            ]}
                          >
                            Cancel
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          disabled={isApplyingDecision}
                          onPress={handleInlineDetailConfirm}
                          style={[
                            styles.modalAllowBtn,
                            inlineDetailConfirm !== 'allowed' && {
                              backgroundColor: COLORS.error,
                            },
                          ]}
                        >
                          <Text style={styles.modalAllowBtnText}>
                            {inlineDetailConfirm === 'allowed'
                              ? 'Confirm Allow'
                              : inlineDetailConfirm === 'blocked'
                              ? 'Confirm Block'
                              : 'Confirm Delete'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <>
                      {/* Contextual Parent Actions */}
                      {selectedActivity.status === 'pending' && (
                        <View style={styles.modalPendingRow}>
                          <TouchableOpacity
                            activeOpacity={0.85}
                            disabled={isApplyingDecision}
                            onPress={() => {
                              if (!ensureParentAuthorized()) return;
                              setInlineDetailConfirm('allowed');
                            }}
                            style={styles.modalAllowBtn}
                          >
                            <MaterialIcon
                              name="check_circle"
                              size={17}
                              color={COLORS.blushWhite}
                            />
                            <Text style={styles.modalAllowBtnText}>Allow</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            activeOpacity={0.85}
                            disabled={isApplyingDecision}
                            onPress={() => {
                              if (!ensureParentAuthorized()) return;
                              setInlineDetailConfirm('blocked');
                            }}
                            style={styles.modalBlockBtn}
                          >
                            <Text style={styles.modalBlockBtnText}>Block</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      {selectedActivity.status === 'blocked' &&
                        selectedActivity.actionType === 'rule' && (
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => {
                              closeDetailModal();
                              navigate('content-warning', 'push');
                            }}
                            style={styles.ruleDetailsBtn}
                          >
                            <MaterialIcon
                              name="policy"
                              size={18}
                              color={COLORS.softCharcoal}
                            />
                            <Text style={styles.ruleDetailsBtnText}>
                              Why Was This Blocked?
                            </Text>
                          </TouchableOpacity>
                        )}

                      <View style={styles.modalFooterActions}>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isApplyingDecision}
                          onPress={() => {
                            if (!ensureParentAuthorized()) return;
                            setInlineDetailConfirm('delete');
                          }}
                          style={styles.modalDeleteBtn}
                        >
                          <MaterialIcon
                            name="delete_outline"
                            size={17}
                            color={COLORS.error}
                          />
                          <Text style={styles.modalDeleteBtnText}>Delete</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={closeDetailModal}
                          style={styles.modalDoneBtn}
                        >
                          <Text style={styles.modalDoneBtnText}>Close</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                </ScrollView>
              )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Delete Activity Record Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteEntry)}
        title="Delete activity record?"
        message={
          pendingDeleteEntry
            ? `Are you sure you want to delete "${pendingDeleteEntry.title}" from ${pendingDeleteEntry.childName}'s activity history?`
            : ''
        }
        consequenceNote="This entry will be removed from your activity timeline. You can tap Undo right after deleting to restore it."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmDeleteActivity}
        onCancel={() => setPendingDeleteEntry(null)}
      />

      {/* Pending Access Approval Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmPendingAction)}
        title={
          confirmPendingAction?.decision === 'allowed'
            ? confirmPendingAction.isPlaylist
              ? 'Allow video playlist?'
              : 'Allow access request?'
            : confirmPendingAction?.isPlaylist
            ? 'Deny video playlist?'
            : 'Keep request blocked?'
        }
        message={
          confirmPendingAction
            ? confirmPendingAction.decision === 'allowed'
              ? `Are you sure you want to allow "${confirmPendingAction.title}" for ${confirmPendingAction.childName}?`
              : `Are you sure you want to deny "${confirmPendingAction.title}" and keep it blocked for ${confirmPendingAction.childName}?`
            : ''
        }
        consequenceNote={
          confirmPendingAction?.decision === 'allowed'
            ? 'Your child will be able to access this content immediately.'
            : 'This content will remain blocked on your child’s device.'
        }
        confirmLabel={
          confirmPendingAction?.decision === 'allowed' ? 'Allow' : 'Keep Blocked'
        }
        cancelLabel="Cancel"
        destructive={confirmPendingAction?.decision === 'blocked'}
        onConfirm={handleConfirmPendingDecision}
        onCancel={() => setConfirmPendingAction(null)}
      />

      <NavigationBar activeTab="activity" />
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
    gap: 14,
  },
  titleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pageTitle: {
    ...TYPOGRAPHY.pageTitle,
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  liveChipBtnActive: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.roseBorder,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  sampleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  sampleBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  exportErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  exportErrorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  exportErrorText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
    flex: 1,
  },
  retryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  retryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.errorDeep,
  },
  selectorsBlock: {
    gap: 8,
  },
  compactFilterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  compactFilterBtn: {
    minHeight: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.xs,
  },
  compactFilterChild: {
    flex: 1.3,
  },
  compactFilterDate: {
    flex: 1,
  },
  compactFilterBtnOpen: {
    borderColor: COLORS.dustyRose,
  },
  compactAvatar: {
    width: 24,
    height: 24,
    borderRadius: 8,
  },
  compactFilterText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  dropdownMenu: {
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  dropdownOptionActive: {
    backgroundColor: COLORS.peachClay,
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dropdownAvatar: {
    width: 32,
    height: 32,
    borderRadius: 10,
  },
  dropdownTextWrap: {
    flex: 1,
  },
  dropdownOptionName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  dropdownOptionSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  summaryCard: {
    ...CARD_STYLES.peach,
    padding: 16,
    gap: 12,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryTitleCol: {
    flex: 1,
    gap: 2,
  },
  summaryHeadline: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    color: COLORS.softCharcoal,
  },
  summaryMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  summaryActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewChipBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.softCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewChipBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.blushWhite,
  },
  exportBtn: {
    minHeight: 36,
    paddingHorizontal: 11,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  exportBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  summaryMetricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 74, 74, 0.1)',
  },
  summaryMetricCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  summaryMetricCellActive: {
    backgroundColor: 'rgba(255, 245, 245, 0.72)',
  },
  summaryMetricValue: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.softCharcoal,
  },
  summaryMetricLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(74, 74, 74, 0.12)',
  },
  filterSection: {
    gap: 10,
  },
  categoryChipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  categoryChipActive: {
    backgroundColor: COLORS.softCharcoal,
    borderColor: COLORS.softCharcoal,
  },
  categoryChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  categoryChipTextActive: {
    color: COLORS.blushWhite,
  },
  segmentedBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    ...SHADOWS.xs,
  },
  segmentTabText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  segmentTabTextActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
  feedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  feedHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
  },
  pendingSectionCard: {
    ...CARD_STYLES.base,
    padding: 0,
    overflow: 'hidden',
    borderColor: COLORS.roseBorder,
  },
  pendingSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  pendingSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pendingSectionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  pendingSectionNote: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  pendingRequestRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  pendingReqTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pendingReqIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  pendingReasonText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  timelineGroupStack: {
    gap: 14,
  },
  timelineGroupBlock: {
    gap: 8,
  },
  dateGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  dateGroupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateGroupTitle: {
    fontFamily: FONTS.displaySemiBold,
    fontSize: 14,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  dateGroupCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
  },
  dateGroupCountText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  resetLinkBtn: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  resetLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.roseDeep,
  },
  feedCard: {
    ...CARD_STYLES.base,
    padding: 0,
    overflow: 'hidden',
  },
  feedRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  feedRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  feedRowLive: {
    backgroundColor: COLORS.surfaceSubtle,
  },
  detailTopRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  nodeIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  cardMetaLine: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  cardRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusTextLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    gap: 8,
  },
  pendingHeaderText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.roseDeep,
  },
  pendingBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  allowPlaylistBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
    minHeight: 42,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  allowPlaylistBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.blushWhite,
  },
  keepBlockedBtn: {
    minHeight: 42,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  keepBlockedBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  modalBackdrop: {
    ...MODAL_STYLES.backdrop,
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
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
  dateOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: RADII.md,
  },
  dateOptionRowActive: {
    backgroundColor: COLORS.peachClay,
  },
  dateOptionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
  },
  dateOptionTextActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
  detailModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  detailModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  detailModalIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailModalTitleWrap: {
    flex: 1,
  },
  detailModalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
  },
  detailModalSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  detailStatusBox: {
    marginTop: 14,
    padding: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    gap: 6,
  },
  detailStatusBlocked: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.dustyRose,
  },
  detailStatusPending: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.roseBorder,
  },
  detailStatusAllowed: {
    backgroundColor: COLORS.surfaceSubtle,
    borderColor: COLORS.hairline,
  },
  detailStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailStatusHeadline: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
    flex: 1,
  },
  detailStatusBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18.5,
    color: COLORS.textSecondary,
  },
  factsBox: {
    marginTop: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    overflow: 'hidden',
  },
  factRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  factKey: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  factChildWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  factAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  factValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  modalPendingRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  modalAllowBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
    minHeight: 46,
    borderRadius: RADII.md,
    gap: 6,
  },
  modalAllowBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.blushWhite,
  },
  modalBlockBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBlockBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  ruleDetailsBtn: {
    marginTop: 12,
    minHeight: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ruleDetailsBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  modalFooterActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  modalDeleteBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalDeleteBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.errorDeep,
  },
  modalDoneBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
    minHeight: 46,
    borderRadius: RADII.md,
  },
  modalDoneBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.blushWhite,
  },
});
