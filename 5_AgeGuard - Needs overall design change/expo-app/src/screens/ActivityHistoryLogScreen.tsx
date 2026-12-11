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
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, MODAL_STYLES, RADII, SHADOWS } from '../theme';
import { ActivityLogEntry } from '../types';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategoryId,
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
    pushActivity,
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
  const [categoryFilter, setCategoryFilter] = useState<ActivityCategoryId>('all');
  const [dateRange, setDateRange] = useState('Today');

  const [childMenuOpen, setChildMenuOpen] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityLogEntry | null>(
    null
  );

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
    return activities.filter(
      (item) => childFilter === 'all' || item.childId === childFilter
    );
  }, [activities, childFilter]);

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

  const categoryStats = useMemo(() => {
    return ACTIVITY_CATEGORIES.map((cat) => {
      const items = childScopedActivities.filter(
        (item) => classifyActivityCategory(item) === cat.id
      );
      const blockedCount = items.filter((i) => i.status === 'blocked').length;
      const pendingCount = items.filter((i) => i.status === 'pending').length;
      return {
        ...cat,
        total: items.length,
        blockedCount,
        pendingCount,
      };
    });
  }, [childScopedActivities]);

  const filteredActivities = useMemo(() => {
    return childScopedActivities.filter((item) => {
      const statusOk = statusFilter === 'all' || item.status === statusFilter;
      const categoryOk =
        categoryFilter === 'all' ||
        classifyActivityCategory(item) === categoryFilter;
      return statusOk && categoryOk;
    });
  }, [childScopedActivities, statusFilter, categoryFilter]);

  const hasActiveSubFilters =
    childFilter !== 'all' || statusFilter !== 'all' || categoryFilter !== 'all';

  const toggleChildMenu = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDateMenuOpen(false);
    setChildMenuOpen((prev) => !prev);
  };

  const handleResetFilters = () => {
    setChildFilter('all');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  const handleSimulateLiveEvent = () => {
    const childA = childProfiles.Maya || childList[0];
    const childB = childProfiles.Leo || childList[1] || childList[0];
    const childAId = childA?.id || 'Family';
    const childBId = childB?.id || 'Family';
    const childAName = childA ? childA.name.split(' ')[0] : 'Family';
    const childBName = childB ? childB.name.split(' ')[0] : 'Family';

    const sampleEvents: Array<Omit<ActivityLogEntry, 'id' | 'timestamp' | 'isLiveNew'>> =
      [
        {
          title: 'YouTube Science Channel',
          category: 'School & Learning',
          childId: childAId,
          childName: childAName,
          status: 'allowed',
          icon: 'science',
          badgeText: 'Approved · Safe for Kids',
          metaRight: 'Just checked',
        },
        {
          title: 'Unsafe Ad Tracking Website',
          category: 'Safe Web Filter',
          childId: childBId,
          childName: childBName,
          status: 'blocked',
          icon: 'gpp_maybe',
          alertTitle: 'Blocked automatically by Safe Web Filter',
          alertDescription:
            'An unsafe tracking website tried to load and was stopped automatically.',
          actionType: 'diagnostics',
        },
      ];
    const picked = sampleEvents[activities.length % sampleEvents.length];
    pushActivity(picked);
    showToast(`New sample activity added: ${picked.title}`, 'sensors');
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

  const handleConfirmPendingDecision = () => {
    if (!confirmPendingAction) return;
    const action = confirmPendingAction;
    setConfirmPendingAction(null);

    if (!ensureParentAuthorized()) return;

    resolveActivityRequest(action.id, action.decision);
    if (selectedActivity?.id === action.id) {
      setSelectedActivity(null);
    }
    showToast(
      action.decision === 'allowed'
        ? `Allowed "${action.title}" for ${action.childName}.`
        : `Blocked "${action.title}" for ${action.childName}.`,
      action.decision === 'allowed' ? 'task_alt' : 'block',
      action.decision === 'allowed' ? 'success' : 'default',
      {
        label: 'UNDO',
        onUndo: () => {
          resolveActivityRequest(action.id, 'pending');
          showToast('Approval decision reversed.', 'undo', 'success');
        },
      }
    );
  };

  const activeCategoryDef =
    categoryFilter !== 'all' ? getCategoryDef(categoryFilter) : null;

  const overviewHeadline =
    metrics.pending > 0
      ? `${metrics.pending} ${
          metrics.pending === 1 ? 'request needs' : 'requests need'
        } your decision`
      : metrics.blocked > 0
      ? `Protected — ${metrics.blocked} unsafe ${
          metrics.blocked === 1 ? 'item' : 'items'
        } stopped automatically`
      : metrics.total > 0
      ? 'Everything looks calm and safe'
      : 'No activity recorded yet';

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
        {/* Top Live Controls */}
        <View style={styles.topControlsRow}>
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
            style={styles.liveToggleBtn}
          >
            <View
              style={[
                styles.liveDot,
                {
                  backgroundColor: liveStreamActive
                    ? COLORS.onTertiaryContainer
                    : COLORS.outlineVariant,
                },
              ]}
            />
            <Text
              style={[
                styles.liveToggleText,
                {
                  color: liveStreamActive
                    ? COLORS.onTertiaryContainer
                    : COLORS.onSurfaceVariant,
                },
              ]}
            >
              {liveStreamActive ? 'Live Updates On' : 'Live Updates Paused'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSimulateLiveEvent}
            activeOpacity={0.8}
            style={styles.sampleEventBtn}
          >
            <MaterialIcon name="add_circle" size={16} color={COLORS.secondaryDeep} />
            <Text style={styles.sampleEventText}>Add Sample Event</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.pageTitle}>Activity</Text>
        <Text style={styles.pageSubtitle}>
          See a clear overview, browse by category, and tap any item to see full details.
        </Text>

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

        {/* Child Dropdown & Time Period Selectors */}
        <View style={styles.selectorsGroup}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={toggleChildMenu}
            accessibilityRole="button"
            accessibilityState={{ expanded: childMenuOpen }}
            style={[
              styles.dropdownTrigger,
              childMenuOpen && styles.dropdownTriggerOpen,
            ]}
          >
            <View style={styles.dropdownLeft}>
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
                  style={styles.dropdownAvatar}
                />
              ) : (
                <View style={styles.dropdownGroupIcon}>
                  <MaterialIcon name="groups" size={18} color={COLORS.primary} />
                </View>
              )}
              <View style={styles.dropdownTextWrap}>
                <Text style={styles.dropdownOverline}>Showing activity for</Text>
                <Text numberOfLines={1} style={styles.dropdownMainText}>
                  {activeChildProfile
                    ? `${activeChildProfile.name} (Age ${activeChildProfile.age})`
                    : `All Children (${childList.length})`}
                </Text>
              </View>
            </View>

            <MaterialIcon
              name={childMenuOpen ? 'expand_less' : 'expand_more'}
              size={22}
              color={COLORS.primary}
            />
          </TouchableOpacity>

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
                  <View style={styles.dropdownGroupIcon}>
                    <MaterialIcon name="groups" size={18} color={COLORS.primary} />
                  </View>
                  <View style={styles.dropdownTextWrap}>
                    <Text
                      style={[
                        styles.dropdownOptionName,
                        childFilter === 'all' && styles.dropdownOptionNameActive,
                      ]}
                    >
                      All Children
                    </Text>
                    <Text style={styles.dropdownOptionSub}>
                      {activities.length} total activities
                    </Text>
                  </View>
                </View>
                {childFilter === 'all' && (
                  <MaterialIcon
                    name="check_circle"
                    size={20}
                    color={COLORS.secondaryDeep}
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
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.dropdownOptionName,
                            selected && styles.dropdownOptionNameActive,
                          ]}
                        >
                          {child.name}
                        </Text>
                        <Text style={styles.dropdownOptionSub}>
                          Age {child.age} · {count} {count === 1 ? 'item' : 'items'}
                        </Text>
                      </View>
                    </View>
                    {selected && (
                      <MaterialIcon
                        name="check_circle"
                        size={20}
                        color={COLORS.secondaryDeep}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Time Period Trigger */}
          <TouchableOpacity
            onPress={() => setDateMenuOpen(true)}
            activeOpacity={0.85}
            style={styles.dateRowBtn}
          >
            <View style={styles.dateRowLeft}>
              <MaterialIcon
                name="calendar_today"
                size={16}
                color={COLORS.onSurfaceVariant}
              />
              <Text style={styles.dateRowOverline}>Time period:</Text>
              <Text style={styles.dateRowValue}>{dateRange}</Text>
            </View>
            <MaterialIcon name="expand_more" size={18} color={COLORS.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        {/* SECTION 1: ACTIVITY OVERVIEW */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Activity Overview</Text>
              <Text style={styles.sectionMeta}>{dateRange}</Text>
            </View>
            <Text style={styles.recordCountText}>
              {metrics.total} {metrics.total === 1 ? 'record' : 'records'}
            </Text>
          </View>

          <View
            style={[
              styles.overviewCallout,
              metrics.pending > 0
                ? styles.overviewCalloutPending
                : metrics.blocked > 0
                ? styles.overviewCalloutProtected
                : styles.overviewCalloutCalm,
            ]}
          >
            <View style={styles.overviewCalloutLeft}>
              <MaterialIcon
                name={
                  metrics.pending > 0
                    ? 'pending_actions'
                    : metrics.blocked > 0
                    ? 'verified_user'
                    : 'check_circle'
                }
                size={20}
                color={
                  metrics.pending > 0
                    ? COLORS.amber700
                    : metrics.blocked > 0
                    ? COLORS.secondaryDeep
                    : COLORS.primary
                }
              />
              <Text
                style={[
                  styles.overviewCalloutText,
                  {
                    color:
                      metrics.pending > 0
                        ? COLORS.amber900
                        : metrics.blocked > 0
                        ? COLORS.emerald900
                        : COLORS.onSurface,
                  },
                ]}
              >
                {overviewHeadline}
              </Text>
            </View>

            {metrics.pending > 0 && statusFilter !== 'pending' && (
              <TouchableOpacity
                onPress={() => setStatusFilter('pending')}
                activeOpacity={0.8}
                style={styles.reviewQuickBtn}
              >
                <Text style={styles.reviewQuickBtnText}>Review</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Interactive 3-Stat Overview Grid */}
          <View style={styles.metricsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                setStatusFilter((prev) => (prev === 'blocked' ? 'all' : 'blocked'))
              }
              style={[
                styles.metricTile,
                { backgroundColor: COLORS.errorBg },
                statusFilter === 'blocked' && styles.metricTileBlockedActive,
              ]}
            >
              <View style={styles.metricLabelRow}>
                <MaterialIcon name="block" size={14} color={COLORS.onErrorContainer} />
                <Text style={[styles.metricLabel, { color: COLORS.onErrorContainer }]}>
                  Blocked
                </Text>
              </View>
              <Text style={[styles.metricValue, { color: COLORS.error }]}>
                {metrics.blocked}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                setStatusFilter((prev) => (prev === 'allowed' ? 'all' : 'allowed'))
              }
              style={[
                styles.metricTile,
                { backgroundColor: COLORS.successBg },
                statusFilter === 'allowed' && styles.metricTileAllowedActive,
              ]}
            >
              <View style={styles.metricLabelRow}>
                <MaterialIcon name="check_circle" size={14} color={COLORS.emerald900} />
                <Text style={[styles.metricLabel, { color: COLORS.emerald900 }]}>
                  Approved
                </Text>
              </View>
              <Text style={[styles.metricValue, { color: COLORS.success }]}>
                {metrics.allowed}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                setStatusFilter((prev) => (prev === 'pending' ? 'all' : 'pending'))
              }
              style={[
                styles.metricTile,
                { backgroundColor: COLORS.warningBg },
                statusFilter === 'pending' && styles.metricTilePendingActive,
              ]}
            >
              <View style={styles.metricLabelRow}>
                <MaterialIcon
                  name="pending_actions"
                  size={14}
                  color={COLORS.amber900}
                />
                <Text style={[styles.metricLabel, { color: COLORS.amber900 }]}>
                  Waiting
                </Text>
              </View>
              <Text style={[styles.metricValue, { color: COLORS.warning }]}>
                {metrics.pending}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Save Report Button */}
          <TouchableOpacity
            onPress={handleExportCsv}
            activeOpacity={0.85}
            style={styles.saveReportBtn}
          >
            <MaterialIcon
              name={exporting ? 'hourglass_empty' : 'download'}
              size={18}
              color={COLORS.primary}
            />
            <Text style={styles.saveReportText}>
              {exporting ? 'Saving Report...' : 'Save Activity Report (CSV)'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* SECTION 2: ACTIVITY CATEGORIES */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Activity Categories</Text>
              <Text style={styles.sectionMeta}>
                Tap a category to filter the details list
              </Text>
            </View>
            {categoryFilter !== 'all' && (
              <TouchableOpacity
                onPress={() => setCategoryFilter('all')}
                activeOpacity={0.75}
                style={styles.inlineLinkBtn}
              >
                <Text style={styles.inlineLinkText}>Show All</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.categoriesList}>
            {categoryStats.map((cat) => {
              const selected = categoryFilter === cat.id;
              const statusHint =
                cat.pendingCount > 0
                  ? `${cat.pendingCount} waiting`
                  : cat.blockedCount > 0
                  ? `${cat.blockedCount} blocked`
                  : cat.total > 0
                  ? 'All safe'
                  : 'No activity';

              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.82}
                  onPress={() =>
                    setCategoryFilter((prev) => (prev === cat.id ? 'all' : cat.id))
                  }
                  style={[
                    styles.categoryRow,
                    selected && styles.categoryRowSelected,
                  ]}
                >
                  <View style={styles.categoryLeft}>
                    <View
                      style={[
                        styles.categoryIconBox,
                        { backgroundColor: cat.bgTint },
                      ]}
                    >
                      <MaterialIcon
                        name={cat.icon}
                        size={19}
                        color={cat.iconColor}
                      />
                    </View>
                    <View style={styles.categoryTextWrap}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.categoryLabel,
                          selected && styles.categoryLabelSelected,
                        ]}
                      >
                        {cat.label}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.categoryHint,
                          cat.pendingCount > 0 && {
                            color: COLORS.amber700,
                            fontFamily: FONTS.sansSemiBold,
                          },
                          cat.blockedCount > 0 &&
                            cat.pendingCount === 0 && {
                              color: COLORS.onErrorContainer,
                              fontFamily: FONTS.sansSemiBold,
                            },
                        ]}
                      >
                        {statusHint}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.categoryRight}>
                    <Text style={styles.categoryCount}>{cat.total}</Text>
                    <MaterialIcon
                      name={selected ? 'check_circle' : 'chevron_right'}
                      size={18}
                      color={
                        selected ? COLORS.secondaryDeep : COLORS.onSurfaceVariant
                      }
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* SECTION 3: ACTIVITY DETAILS */}
        <View style={styles.detailsHeaderCard}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Activity Details</Text>
              <Text style={styles.sectionMeta}>
                {activeCategoryDef ? activeCategoryDef.label : 'All Categories'} ·{' '}
                {filteredActivities.length}{' '}
                {filteredActivities.length === 1 ? 'item' : 'items'}
              </Text>
            </View>
            {hasActiveSubFilters && (
              <TouchableOpacity
                onPress={handleResetFilters}
                activeOpacity={0.75}
                style={styles.inlineLinkBtn}
              >
                <Text style={styles.inlineLinkText}>Reset Filters</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Status Segmented Tabs */}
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

        {/* Activity Details Feed */}
        {filteredActivities.length > 0 ? (
          <View style={styles.feedList}>
            {filteredActivities.map((item) => {
              const isBlocked = item.status === 'blocked';
              const isPending = item.status === 'pending';
              const catDef = getCategoryDef(classifyActivityCategory(item));

              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.86}
                  onPress={() => setSelectedActivity(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`View activity details for ${item.title}`}
                  style={[
                    styles.detailItemCard,
                    item.isLiveNew && styles.detailItemCardLive,
                  ]}
                >
                  <View style={styles.detailTopRow}>
                    <View
                      style={[
                        styles.nodeIconWrap,
                        {
                          backgroundColor: isBlocked
                            ? COLORS.errorContainer
                            : isPending
                            ? COLORS.amber100
                            : COLORS.emerald50,
                        },
                      ]}
                    >
                      <MaterialIcon
                        name={item.icon}
                        size={20}
                        color={
                          isBlocked
                            ? COLORS.error
                            : isPending
                            ? COLORS.amber800
                            : COLORS.emerald700
                        }
                      />
                      <View
                        style={[
                          styles.nodeBadge,
                          {
                            backgroundColor: isBlocked
                              ? COLORS.error
                              : isPending
                              ? COLORS.amber600
                              : COLORS.emerald700,
                          },
                        ]}
                      >
                        <MaterialIcon
                          name={
                            isBlocked ? 'block' : isPending ? 'schedule' : 'check'
                          }
                          size={10}
                          color="#ffffff"
                        />
                      </View>
                    </View>

                    <View style={styles.cardBody}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.cardTitleWrap}>
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <View style={styles.cardMetaRow}>
                            <Text style={styles.cardCategory}>{catDef.shortLabel}</Text>
                            <Text style={styles.metaDot}>·</Text>
                            <Text style={styles.cardChildName}>{item.childName}</Text>
                            {item.isLiveNew && (
                              <>
                                <Text style={styles.metaDot}>·</Text>
                                <Text style={styles.justNowText}>Just Now</Text>
                              </>
                            )}
                          </View>
                        </View>

                        <View style={styles.cardRightActions}>
                          <Text style={styles.timestampText}>{item.timestamp}</Text>
                          <TouchableOpacity
                            onPress={() => {
                              if (!ensureParentAuthorized()) return;
                              setPendingDeleteEntry(item);
                            }}
                            accessibilityLabel={`Delete activity record: ${item.title}`}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            style={styles.deleteBtn}
                          >
                            <MaterialIcon
                              name="delete"
                              size={17}
                              color={COLORS.onSurfaceVariant}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Pending Inline Controls */}
                      {isPending && (
                        <View style={styles.pendingBox}>
                          <View style={styles.pendingHeaderRow}>
                            <Text style={styles.pendingHeaderTitle}>
                              Waiting for your approval
                            </Text>
                            <Text style={styles.pendingExpiresText}>
                              {item.actionType === 'pending-playlist'
                                ? 'Expires in 2h'
                                : item.metaRight || 'Waiting'}
                            </Text>
                          </View>

                          <Text style={styles.pendingBodyText}>
                            {item.actionType === 'pending-playlist'
                              ? `${item.childName} asked to watch "Origami Safari Tutorials".`
                              : `${item.childName} asked for permission to open "${item.title}".`}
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
                                  isPlaylist: item.actionType === 'pending-playlist',
                                });
                              }}
                              activeOpacity={0.85}
                              style={styles.allowPlaylistBtn}
                            >
                              <MaterialIcon
                                name="check_circle"
                                size={16}
                                color={COLORS.onPrimary}
                              />
                              <Text style={styles.allowPlaylistBtnText}>
                                {item.actionType === 'pending-playlist'
                                  ? 'Allow Playlist'
                                  : 'Allow Access'}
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
                                  isPlaylist: item.actionType === 'pending-playlist',
                                });
                              }}
                              activeOpacity={0.85}
                              style={styles.keepBlockedBtn}
                            >
                              <Text style={styles.keepBlockedBtnText}>
                                Keep Blocked
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}

                      {/* Status Preview Footer */}
                      {isBlocked && (
                        <View style={styles.previewFooter}>
                          <Text style={styles.blockedPreviewText} numberOfLines={1}>
                            {item.alertTitle || 'Stopped automatically by AgeGuard'}
                          </Text>
                          <View style={styles.detailsAffordance}>
                            <Text style={styles.detailsAffordanceText}>Details</Text>
                            <MaterialIcon
                              name="chevron_right"
                              size={16}
                              color={COLORS.primary}
                            />
                          </View>
                        </View>
                      )}

                      {item.status === 'allowed' && (
                        <View style={styles.previewFooter}>
                          <Text style={styles.allowedPreviewText} numberOfLines={1}>
                            {item.badgeText || 'Approved · Safe'}
                            {item.metaRight ? ` · ${item.metaRight}` : ''}
                          </Text>
                          <View style={styles.detailsAffordance}>
                            <Text style={styles.detailsAffordanceText}>Details</Text>
                            <MaterialIcon
                              name="chevron_right"
                              size={16}
                              color={COLORS.primary}
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : activities.length === 0 ? (
          <EmptyState
            icon="history"
            title="No Activity Recorded Yet"
            description="Websites, apps, and approval requests will appear here once your child uses their device, or you can add a sample event to preview."
            primaryActionLabel="Add Sample Event"
            onPrimaryAction={handleSimulateLiveEvent}
          />
        ) : (
          <EmptyState
            icon="manage_search"
            title="Nothing Matches These Filters"
            description="There are no activity items for this child, category, or status right now. Tap below to show everything again."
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
                <MaterialIcon name="close" size={20} color={COLORS.onSurfaceVariant} />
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
                      name="check_circle"
                      size={18}
                      color={COLORS.secondaryDeep}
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
        onRequestClose={() => setSelectedActivity(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSelectedActivity(null)}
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
                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.detailModalHeader}>
                    <View style={styles.detailModalHeaderLeft}>
                      <View
                        style={[
                          styles.detailModalIconBox,
                          {
                            backgroundColor:
                              selectedActivity.status === 'blocked'
                                ? COLORS.errorContainer
                                : selectedActivity.status === 'pending'
                                ? COLORS.amber100
                                : COLORS.emerald50,
                          },
                        ]}
                      >
                        <MaterialIcon
                          name={selectedActivity.icon}
                          size={22}
                          color={
                            selectedActivity.status === 'blocked'
                              ? COLORS.error
                              : selectedActivity.status === 'pending'
                              ? COLORS.amber800
                              : COLORS.emerald700
                          }
                        />
                      </View>
                      <View style={styles.detailModalTitleWrap}>
                        <Text style={styles.detailModalTitle} numberOfLines={2}>
                          {selectedActivity.title}
                        </Text>
                        <Text style={styles.detailModalSub}>
                          {selectedActivityCategory.label} · {dateRange} at{' '}
                          {selectedActivity.timestamp}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => setSelectedActivity(null)}
                      style={styles.closeBtn}
                      accessibilityLabel="Close activity details"
                    >
                      <MaterialIcon
                        name="close"
                        size={20}
                        color={COLORS.onSurfaceVariant}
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
                            : selectedActivity.status === 'pending'
                            ? COLORS.amber700
                            : COLORS.success
                        }
                      />
                      <Text style={styles.detailStatusHeadline}>
                        {selectedActivityExplanation.headline}
                      </Text>
                    </View>
                    <Text style={styles.detailStatusBody}>
                      {selectedActivityExplanation.explanation}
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
                        {selectedActivityCategory.label}
                      </Text>
                    </View>

                    <View style={styles.factRow}>
                      <Text style={styles.factKey}>Safety Check</Text>
                      <Text style={[styles.factValue, { color: COLORS.primary }]}>
                        {selectedActivityExplanation.ruleLabel}
                      </Text>
                    </View>

                    <View style={[styles.factRow, { borderBottomWidth: 0 }]}>
                      <Text style={styles.factKey}>Time</Text>
                      <Text style={styles.factValue}>
                        {dateRange} · {selectedActivity.timestamp}
                      </Text>
                    </View>
                  </View>

                  {/* Contextual Parent Actions */}
                  {selectedActivity.status === 'pending' && (
                    <View style={styles.modalPendingRow}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          if (!ensureParentAuthorized()) return;
                          setConfirmPendingAction({
                            id: selectedActivity.id,
                            decision: 'allowed',
                            title: selectedActivity.title,
                            childName: selectedActivity.childName,
                            isPlaylist:
                              selectedActivity.actionType === 'pending-playlist',
                          });
                        }}
                        style={styles.modalAllowBtn}
                      >
                        <MaterialIcon
                          name="check_circle"
                          size={17}
                          color={COLORS.onPrimary}
                        />
                        <Text style={styles.modalAllowBtnText}>
                          {selectedActivity.actionType === 'pending-playlist'
                            ? 'Allow Playlist'
                            : 'Allow Access'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          if (!ensureParentAuthorized()) return;
                          setConfirmPendingAction({
                            id: selectedActivity.id,
                            decision: 'blocked',
                            title: selectedActivity.title,
                            childName: selectedActivity.childName,
                            isPlaylist:
                              selectedActivity.actionType === 'pending-playlist',
                          });
                        }}
                        style={styles.modalBlockBtn}
                      >
                        <Text style={styles.modalBlockBtnText}>Keep Blocked</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {selectedActivity.status === 'blocked' &&
                    selectedActivity.actionType === 'rule' && (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          setSelectedActivity(null);
                          navigate('content-warning', 'push');
                        }}
                        style={styles.ruleDetailsBtn}
                      >
                        <MaterialIcon name="policy" size={18} color={COLORS.primary} />
                        <Text style={styles.ruleDetailsBtnText}>
                          Why Was This Blocked?
                        </Text>
                      </TouchableOpacity>
                    )}

                  <View style={styles.modalFooterActions}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        if (!ensureParentAuthorized()) return;
                        setPendingDeleteEntry(selectedActivity);
                      }}
                      style={styles.modalDeleteBtn}
                    >
                      <MaterialIcon name="delete" size={17} color={COLORS.error} />
                      <Text style={styles.modalDeleteBtnText}>Delete</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => setSelectedActivity(null)}
                      style={styles.modalDoneBtn}
                    >
                      <Text style={styles.modalDoneBtnText}>Done</Text>
                    </TouchableOpacity>
                  </View>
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 96,
    gap: 18,
  },
  topControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  liveToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveToggleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
  },
  sampleEventBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sampleEventText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondaryDeep,
  },
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    color: COLORS.onSurface,
    marginTop: -4,
  },
  pageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.onSurfaceVariant,
    marginTop: -8,
  },
  exportErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.red50,
    borderWidth: 1,
    borderColor: COLORS.red200,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.red200,
  },
  retryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.red800,
  },
  selectorsGroup: {
    gap: 8,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.xs,
  },
  dropdownTriggerOpen: {
    borderColor: COLORS.primary,
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dropdownAvatar: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dropdownGroupIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTextWrap: {
    flex: 1,
  },
  dropdownOverline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  dropdownMainText: {
    fontFamily: FONTS.displayBold,
    fontSize: 14.5,
    color: COLORS.onSurface,
    marginTop: 1,
  },
  dropdownMenu: {
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.md,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownOptionActive: {
    backgroundColor: '#EEF8F6',
  },
  dropdownOptionName: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  dropdownOptionNameActive: {
    color: COLORS.secondaryDeep,
  },
  dropdownOptionSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 1,
  },
  dateRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateRowOverline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
  },
  dateRowValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOWS.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onSurface,
  },
  sectionMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 1,
  },
  recordCountText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  overviewCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  overviewCalloutPending: {
    backgroundColor: COLORS.amber50,
    borderColor: COLORS.amber200,
  },
  overviewCalloutProtected: {
    backgroundColor: '#EEF8F6',
    borderColor: COLORS.successBorder,
  },
  overviewCalloutCalm: {
    backgroundColor: COLORS.surfaceSubtle,
    borderColor: COLORS.border,
  },
  overviewCalloutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  overviewCalloutText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    lineHeight: 17,
    flex: 1,
  },
  reviewQuickBtn: {
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.amber200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewQuickBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.amber900,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    minHeight: 66,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  metricTileBlockedActive: {
    borderColor: COLORS.error,
  },
  metricTileAllowedActive: {
    borderColor: COLORS.success,
  },
  metricTilePendingActive: {
    borderColor: COLORS.warning,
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
    fontSize: 20,
    marginTop: 2,
  },
  saveReportBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveReportText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
  },
  inlineLinkBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  inlineLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.secondaryDeep,
  },
  categoriesList: {
    gap: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  categoryRowSelected: {
    backgroundColor: '#EEF8F6',
    borderColor: COLORS.secondaryDeep,
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  categoryIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTextWrap: {
    flex: 1,
  },
  categoryLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  categoryLabelSelected: {
    color: COLORS.secondaryDeep,
  },
  categoryHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 1,
  },
  categoryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  categoryCount: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  detailsHeaderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOWS.xs,
  },
  segmentedBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.xs,
  },
  segmentTabText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  segmentTabTextActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.primary,
  },
  feedList: {
    gap: 10,
  },
  detailItemCard: {
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.xs,
  },
  detailItemCardLive: {
    borderColor: 'rgba(31, 110, 97, 0.45)',
  },
  detailTopRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  nodeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    position: 'relative',
  },
  nodeBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cardBody: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitleWrap: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15.5,
    color: COLORS.onSurface,
  },
  cardMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  cardCategory: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  metaDot: {
    color: COLORS.outlineVariant,
    fontSize: 12,
  },
  cardChildName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondaryDeep,
  },
  justNowText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onTertiaryContainer,
  },
  cardRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timestampText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  deleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.amber50,
    borderWidth: 1,
    borderColor: COLORS.amber200,
    gap: 8,
  },
  pendingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pendingHeaderTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.amber900,
  },
  pendingExpiresText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.amber800,
  },
  pendingBodyText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurface,
  },
  pendingBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  allowPlaylistBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  allowPlaylistBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onPrimary,
  },
  keepBlockedBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.amber200,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  keepBlockedBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  previewFooter: {
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  blockedPreviewText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
  },
  allowedPreviewText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.success,
  },
  detailsAffordance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  detailsAffordanceText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(35, 70, 109, 0.52)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xxl,
    borderTopRightRadius: RADII.xxl,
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
  dateOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 46,
    borderRadius: 12,
  },
  dateOptionRowActive: {
    backgroundColor: '#EEF8F6',
  },
  dateOptionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  dateOptionTextActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.secondaryDeep,
  },
  detailModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
    color: COLORS.onSurface,
  },
  detailModalSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  detailStatusBox: {
    marginTop: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  detailStatusBlocked: {
    backgroundColor: COLORS.red50,
    borderColor: COLORS.red200,
  },
  detailStatusPending: {
    backgroundColor: COLORS.amber50,
    borderColor: COLORS.amber200,
  },
  detailStatusAllowed: {
    backgroundColor: COLORS.emerald50,
    borderColor: COLORS.emerald200,
  },
  detailStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailStatusHeadline: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.onSurface,
    flex: 1,
  },
  detailStatusBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  factsBox: {
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  factRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  factKey: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
  },
  factChildWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  factAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  factValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  modalPendingRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  modalAllowBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalAllowBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.onPrimary,
  },
  modalBlockBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBlockBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  ruleDetailsBtn: {
    marginTop: 12,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ruleDetailsBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
  },
  modalFooterActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  modalDeleteBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.red200,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalDeleteBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.error,
  },
  modalDoneBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDoneBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.onPrimary,
  },
});
