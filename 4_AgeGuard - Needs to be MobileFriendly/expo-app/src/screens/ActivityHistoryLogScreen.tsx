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
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { ActivityLogEntry } from '../types';
import { exportTextFile } from '../utils/exportFile';

type FilterChild = string;
type FilterStatus = 'all' | 'blocked' | 'allowed' | 'pending';

const DATE_OPTIONS = ['Today', 'Yesterday', 'Past 7 Days', 'Past 30 Days'];

const STATUS_FILTERS: ReadonlyArray<{
  key: FilterStatus;
  label: string;
  activeBg: string;
  activeText: string;
}> = [
  {
    key: 'all',
    label: 'All',
    activeBg: COLORS.secondaryDeep,
    activeText: COLORS.onSecondary,
  },
  {
    key: 'blocked',
    label: 'Blocked',
    activeBg: COLORS.errorBg,
    activeText: COLORS.onErrorContainer,
  },
  {
    key: 'allowed',
    label: 'Approved',
    activeBg: COLORS.primary,
    activeText: COLORS.onPrimary,
  },
  {
    key: 'pending',
    label: 'Pending',
    activeBg: COLORS.warningBg,
    activeText: COLORS.amber900,
  },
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
    resolvePlaylistActivity,
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const childList = Object.values(childProfiles);

  const [childFilter, setChildFilter] = useState<FilterChild>('all');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [dateRange, setDateRange] = useState('Today');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [diagModalOpen, setDiagModalOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirmPlaylistAction, setConfirmPlaylistAction] = useState<{
    decision: 'allowed' | 'blocked';
    title: string;
    childName: string;
  } | null>(null);
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<ActivityLogEntry | null>(null);

  const metrics = useMemo(() => {
    let blocked = 0;
    let allowed = 0;
    let pending = 0;
    activities.forEach((item) => {
      if (childFilter === 'all' || item.childId === childFilter) {
        if (item.status === 'blocked') blocked++;
        else if (item.status === 'allowed') allowed++;
        else if (item.status === 'pending') pending++;
      }
    });
    return { blocked, allowed, pending };
  }, [activities, childFilter]);

  const filteredActivities = useMemo(() => {
    return activities.filter((item) => {
      const childOk = childFilter === 'all' || item.childId === childFilter;
      const statusOk = statusFilter === 'all' || item.status === statusFilter;
      return childOk && statusOk;
    });
  }, [activities, childFilter, statusFilter]);

  const handleSimulateLiveEvent = () => {
    const childA = childProfiles.Maya || childList[0];
    const childB = childProfiles.Leo || childList[1] || childList[0];
    const childAId = childA?.id || 'Family';
    const childBId = childB?.id || 'Family';
    const childAName = childA ? childA.name.split(' ')[0] : 'Family';
    const childBName = childB ? childB.name.split(' ')[0] : 'Family';

    const sampleEvents: Array<Omit<ActivityLogEntry, 'id' | 'timestamp' | 'isLiveNew'>> = [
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
      setExportError('Something went wrong. Your changes were not saved. Please try again.');
      showToast('Something went wrong. Could not save the report.', 'error', 'danger');
    } finally {
      setTimeout(() => setExporting(false), 500);
    }
  };

  const handleConfirmDeleteActivity = () => {
    if (!pendingDeleteEntry) return;
    const target = pendingDeleteEntry;
    setPendingDeleteEntry(null);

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

  const handleConfirmPlaylistDecision = () => {
    if (!confirmPlaylistAction) return;
    const action = confirmPlaylistAction;
    setConfirmPlaylistAction(null);

    if (!ensureParentAuthorized()) return;

    resolvePlaylistActivity(action.decision);
    showToast(
      action.decision === 'allowed'
        ? `Allowed "${action.title}" for ${action.childName}.`
        : `Blocked "${action.title}" for ${action.childName}.`,
      action.decision === 'allowed' ? 'task_alt' : 'block',
      action.decision === 'allowed' ? 'success' : 'default',
      {
        label: 'UNDO',
        onUndo: () => {
          resolvePlaylistActivity('pending');
          showToast('Approval decision reversed.', 'undo', 'success');
        },
      }
    );
  };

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
              {liveStreamActive
                ? 'Live Updates On (auto)'
                : 'Live Updates Paused'}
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

        <Text style={styles.pageTitle}>Activity History</Text>
        <Text style={styles.pageSubtitle}>
          See what websites and apps your children used, what was blocked, and what needs your
          approval. (Showing sample family activity)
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

        {/* Child Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.childFilterRow}
        >
          <TouchableOpacity
            onPress={() => setChildFilter('all')}
            activeOpacity={0.85}
            style={[
              styles.childChip,
              childFilter === 'all' ? styles.childChipActive : styles.childChipInactive,
            ]}
          >
            <MaterialIcon
              name="groups"
              size={16}
              color={childFilter === 'all' ? COLORS.onPrimary : COLORS.onSurface}
            />
            <Text
              style={[
                styles.childChipText,
                { color: childFilter === 'all' ? COLORS.onPrimary : COLORS.onSurface },
              ]}
            >
              All Children ({activities.length})
            </Text>
          </TouchableOpacity>

          {childList.map((child) => {
            const active = childFilter === child.id;
            return (
              <TouchableOpacity
                key={child.id}
                onPress={() => setChildFilter(child.id)}
                activeOpacity={0.85}
                style={[
                  styles.childChip,
                  active ? styles.childChipActive : styles.childChipInactive,
                ]}
              >
                <Image
                  source={getChildAvatarSource(child.avatar, child.age)}
                  style={styles.childChipAvatar}
                />
                <Text
                  style={[
                    styles.childChipText,
                    { color: active ? COLORS.onPrimary : COLORS.onSurface },
                  ]}
                >
                  {child.name.split(' ')[0]} ({child.age})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Plain-Language Summary Metric Cards */}
        <View style={styles.metricsCard}>
          <View style={[styles.metricTile, { backgroundColor: COLORS.errorBg }]}>
            <View style={styles.metricLabelRow}>
              <MaterialIcon name="block" size={13} color={COLORS.onErrorContainer} />
              <Text style={[styles.metricLabel, { color: COLORS.onErrorContainer }]}>Blocked</Text>
            </View>
            <Text style={[styles.metricValue, { color: COLORS.error }]}>
              {metrics.blocked}
            </Text>
          </View>

          <View style={[styles.metricTile, { backgroundColor: COLORS.successBg }]}>
            <View style={styles.metricLabelRow}>
              <MaterialIcon name="check_circle" size={13} color={COLORS.emerald900} />
              <Text style={[styles.metricLabel, { color: COLORS.emerald900 }]}>Approved</Text>
            </View>
            <Text style={[styles.metricValue, { color: COLORS.success }]}>
              {metrics.allowed}
            </Text>
          </View>

          <View style={[styles.metricTile, { backgroundColor: COLORS.warningBg }]}>
            <View style={styles.metricLabelRow}>
              <MaterialIcon name="pending_actions" size={13} color={COLORS.amber900} />
              <Text style={[styles.metricLabel, { color: COLORS.amber900 }]}>Pending</Text>
            </View>
            <Text style={[styles.metricValue, { color: COLORS.warning }]}>
              {metrics.pending}
            </Text>
          </View>
        </View>

        {/* Date Picker & Status Filter Row */}
        <View style={styles.filterToolbar}>
          <TouchableOpacity
            onPress={() => setDateMenuOpen(true)}
            activeOpacity={0.8}
            style={styles.datePickerBtn}
          >
            <MaterialIcon
              name="calendar_today"
              size={16}
              color={COLORS.onSurfaceVariant}
            />
            <Text style={styles.datePickerLabel}>{dateRange}</Text>
            <MaterialIcon name="expand_more" size={16} color={COLORS.onSurfaceVariant} />
          </TouchableOpacity>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statusFilterRow}
          >
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st.key;
              return (
                <TouchableOpacity
                  key={st.key}
                  onPress={() => setStatusFilter(st.key)}
                  activeOpacity={0.85}
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: active ? st.activeBg : COLORS.surfaceContainer,
                    },
                    active ? SHADOWS.xs : undefined,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      {
                        color: active ? st.activeText : COLORS.onSurfaceVariant,
                      },
                    ]}
                  >
                    {st.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Timeline Spine & Events */}
        {filteredActivities.length > 0 ? (
          <View style={styles.timelineContainer}>
            <View style={styles.timelineSpine} />

            {filteredActivities.map((item) => {
              const isBlocked = item.status === 'blocked';
              const isPending = item.status === 'pending';

              return (
                <View
                  key={item.id}
                  style={[
                    styles.timelineCard,
                    item.isLiveNew && styles.timelineCardLive,
                  ]}
                >
                  {/* Node Icon */}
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
                        name={isBlocked ? 'block' : isPending ? 'schedule' : 'check'}
                        size={10}
                        color="#ffffff"
                      />
                    </View>
                  </View>

                  {/* Event Body */}
                  <View style={styles.cardBody}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.cardTitleWrap}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <View style={styles.cardMetaRow}>
                          <Text style={styles.cardCategory}>{item.category}</Text>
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

                    {/* Pending Playlist Action Area */}
                    {item.actionType === 'pending-playlist' && item.status === 'pending' && (
                      <View style={styles.pendingBox}>
                        <View style={styles.pendingHeaderRow}>
                          <View style={styles.pendingHeaderLeft}>
                            <MaterialIcon
                              name="pending_actions"
                              size={16}
                              color={COLORS.amber900}
                            />
                            <Text style={styles.pendingHeaderTitle}>
                              Pending Approval
                            </Text>
                          </View>
                          <Text style={styles.pendingExpiresText}>Expires in 2h</Text>
                        </View>

                        <Text style={styles.pendingBodyText}>
                          {item.childName} asked to watch &quot;Origami Safari Tutorials&quot;. Do
                          you want to allow this video playlist?
                        </Text>

                        <View style={styles.pendingBtnRow}>
                          <TouchableOpacity
                            onPress={() => {
                              if (!ensureParentAuthorized()) return;
                              setConfirmPlaylistAction({
                                decision: 'allowed',
                                title: item.title,
                                childName: item.childName,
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
                            <Text style={styles.allowPlaylistBtnText}>Allow Playlist</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => {
                              if (!ensureParentAuthorized()) return;
                              setConfirmPlaylistAction({
                                decision: 'blocked',
                                title: item.title,
                                childName: item.childName,
                              });
                            }}
                            activeOpacity={0.85}
                            style={styles.keepBlockedBtn}
                          >
                            <Text style={styles.keepBlockedBtnText}>Keep Blocked</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {/* Blocked Alert Callout */}
                    {isBlocked && item.alertTitle && (
                      <View style={styles.blockedAlertBox}>
                        <MaterialIcon
                          name={
                            item.actionType === 'diagnostics'
                              ? 'shield_lock'
                              : 'gpp_maybe'
                          }
                          size={18}
                          color={COLORS.error}
                          style={{ marginTop: 1 }}
                        />
                        <View style={styles.blockedAlertContent}>
                          <Text style={styles.blockedAlertTitle}>{item.alertTitle}</Text>
                          {item.alertDescription ? (
                            <Text style={styles.blockedAlertDesc}>
                              {item.alertDescription}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    )}

                    {/* Bottom Row */}
                    {isBlocked ? (
                      <View style={styles.bottomRow}>
                        <View style={styles.blockedLabelRow}>
                          <MaterialIcon name="block" size={14} color={COLORS.error} />
                          <Text style={styles.blockedBottomText} numberOfLines={1}>
                            Blocked · Cannot open
                          </Text>
                        </View>
                        {item.actionType === 'rule' ? (
                          <TouchableOpacity
                            onPress={() => navigate('content-warning', 'push')}
                            activeOpacity={0.75}
                            style={styles.actionLinkBtn}
                          >
                            <Text style={styles.actionLinkText}>Why was this blocked?</Text>
                          </TouchableOpacity>
                        ) : item.actionType === 'diagnostics' ? (
                          <TouchableOpacity
                            onPress={() => setDiagModalOpen(true)}
                            activeOpacity={0.75}
                            style={styles.actionLinkBtn}
                          >
                            <Text style={styles.actionLinkText}>See Details</Text>
                          </TouchableOpacity>
                        ) : (
                          <Text style={styles.metaRightText}>
                            {item.metaRight || 'Blocked'}
                          </Text>
                        )}
                      </View>
                    ) : (
                      item.status === 'allowed' ? (
                        <View style={styles.bottomRow}>
                          <View style={styles.allowedLabelRow}>
                            <MaterialIcon
                              name="check_circle"
                              size={15}
                              color={COLORS.success}
                            />
                            <Text style={styles.allowedBottomText}>
                              {item.badgeText || 'Approved · Safe'}
                            </Text>
                          </View>
                          <Text style={styles.metaRightText}>
                            {item.metaRight || 'Active'}
                          </Text>
                        </View>
                      ) : null
                    )}
                  </View>
                </View>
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
            description="There are no activity items for this child or status right now. Tap below to show everything again."
            primaryActionLabel="Show All Activity"
            onPrimaryAction={() => {
              setChildFilter('all');
              setStatusFilter('all');
            }}
          />
        )}
      </ScrollView>

      {/* Floating Export CSV Button */}
      <TouchableOpacity
        onPress={handleExportCsv}
        activeOpacity={0.9}
        style={[
          styles.floatingExportBtn,
          { bottom: 76 + Math.max(insets.bottom, 6) },
        ]}
      >
        <MaterialIcon
          name={exporting ? 'hourglass_empty' : 'download'}
          size={19}
          color={COLORS.onPrimary}
        />
        <Text style={styles.floatingExportText}>
          {exporting ? 'Saving...' : 'Save Report'}
        </Text>
      </TouchableOpacity>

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
            style={styles.sheetCard}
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
                      name="check"
                      size={18}
                      color={COLORS.onTertiaryContainer}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Plain-Language Safety Check Details Modal */}
      <Modal
        visible={diagModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setDiagModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setDiagModalOpen(false)}
        >
          <Pressable
            style={styles.diagCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.diagHeader}>
              <View style={styles.diagTitleRow}>
                <MaterialIcon name="shield" size={22} color={COLORS.secondaryDeep} />
                <Text style={styles.diagTitle}>Why This Was Stopped</Text>
              </View>
              <TouchableOpacity
                onPress={() => setDiagModalOpen(false)}
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <View style={styles.diagSummaryBox}>
              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Device Safety</Text>
                <Text style={[styles.diagVal, { color: COLORS.success }]}>
                  Safe &amp; Protected
                </Text>
              </View>
              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>What Happened</Text>
                <Text style={[styles.diagVal, { color: COLORS.onSurface }]}>
                  Blocked Before Opening
                </Text>
              </View>
              <View style={styles.diagRow}>
                <Text style={styles.diagKey}>Action Needed</Text>
                <Text style={[styles.diagVal, { color: COLORS.secondaryDeep }]}>
                  None — Handled for You
                </Text>
              </View>
            </View>

            <Text style={styles.diagDesc}>
              AgeGuard stopped this file or unsafe website before it could open on your child&apos;s
              device. No harm was done and no settings were changed.
            </Text>

            <TouchableOpacity
              onPress={() => setDiagModalOpen(false)}
              activeOpacity={0.85}
              style={styles.diagGotItBtn}
            >
              <Text style={styles.diagGotItText}>Got It</Text>
            </TouchableOpacity>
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

      {/* Playlist Access Approval Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmPlaylistAction)}
        title={
          confirmPlaylistAction?.decision === 'allowed'
            ? 'Allow video playlist?'
            : 'Deny video playlist?'
        }
        message={
          confirmPlaylistAction
            ? confirmPlaylistAction.decision === 'allowed'
              ? `Are you sure you want to allow "${confirmPlaylistAction.title}" for ${confirmPlaylistAction.childName}?`
              : `Are you sure you want to deny "${confirmPlaylistAction.title}" and keep it blocked for ${confirmPlaylistAction.childName}?`
            : ''
        }
        consequenceNote={
          confirmPlaylistAction?.decision === 'allowed'
            ? 'Your child will be able to watch videos in this playlist immediately.'
            : 'This playlist will remain blocked on your child’s device.'
        }
        confirmLabel={
          confirmPlaylistAction?.decision === 'allowed' ? 'Allow' : 'Keep Blocked'
        }
        cancelLabel="Cancel"
        destructive={confirmPlaylistAction?.decision === 'blocked'}
        onConfirm={handleConfirmPlaylistDecision}
        onCancel={() => setConfirmPlaylistAction(null)}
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
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 96,
  },
  topControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  liveToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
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
    paddingHorizontal: 11,
    paddingVertical: 6,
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
    fontSize: 24,
    color: COLORS.onSurface,
    marginTop: 4,
  },
  pageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
    marginTop: 4,
    marginBottom: 14,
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
    marginBottom: 14,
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
  childFilterRow: {
    gap: 8,
    paddingVertical: 2,
    marginBottom: 12,
  },
  childChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 999,
  },
  childChipActive: {
    backgroundColor: COLORS.primaryContainer,
    ...SHADOWS.xs,
  },
  childChipInactive: {
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  childChipAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  childChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  metricsCard: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    marginBottom: 12,
    ...SHADOWS.xs,
  },
  metricTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 12,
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
    fontSize: 19,
    marginTop: 2,
  },
  filterToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    minHeight: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    ...SHADOWS.xs,
  },
  datePickerLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  statusFilterRow: {
    gap: 6,
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
  },
  timelineContainer: {
    position: 'relative',
    gap: 12,
  },
  timelineSpine: {
    position: 'absolute',
    left: 34,
    top: 24,
    bottom: 24,
    width: 2,
    backgroundColor: COLORS.surfaceContainerHighest,
  },
  timelineCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    ...SHADOWS.xs,
  },
  timelineCardLive: {
    borderColor: 'rgba(31, 110, 97, 0.45)',
  },
  nodeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    position: 'relative',
    ...SHADOWS.xs,
  },
  nodeBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontFamily: FONTS.sansRegular,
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
    width: 30,
    height: 30,
    borderRadius: 8,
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
  pendingHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    ...SHADOWS.xs,
  },
  allowPlaylistBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onPrimary,
  },
  keepBlockedBtn: {
    minHeight: 40,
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
  blockedAlertBox: {
    marginTop: 10,
    padding: 11,
    borderRadius: 12,
    backgroundColor: COLORS.red50,
    borderWidth: 1,
    borderColor: COLORS.red100,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  blockedAlertContent: {
    flex: 1,
  },
  blockedAlertTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.error,
  },
  blockedAlertDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  bottomRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  blockedLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  blockedBottomText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.error,
  },
  actionLinkBtn: {
    minHeight: 32,
    paddingHorizontal: 6,
    justifyContent: 'center',
  },
  actionLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondaryDeep,
    textDecorationLine: 'underline',
  },
  allowedLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  allowedBottomText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.success,
  },
  metaRightText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    marginTop: 8,
    ...SHADOWS.xs,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.onSurface,
  },
  emptySubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 4,
  },
  resetFiltersBtn: {
    marginTop: 14,
    paddingHorizontal: 18,
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetFiltersBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onPrimary,
  },
  floatingExportBtn: {
    position: 'absolute',
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: COLORS.primaryContainer,
    ...SHADOWS.lg,
  },
  floatingExportText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(35, 70, 109, 0.52)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheetCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 22,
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
    borderBottomColor: COLORS.surfaceContainer,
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
    backgroundColor: COLORS.surfaceContainerLow,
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
    backgroundColor: COLORS.surfaceContainerLow,
  },
  dateOptionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  dateOptionTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.primaryContainer,
  },
  diagCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 22,
    padding: 20,
    gap: 14,
    ...SHADOWS.xl,
  },
  diagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceContainer,
  },
  diagTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  diagTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onSurface,
  },
  diagSummaryBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  diagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  diagKey: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
  },
  diagVal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  diagDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  diagGotItBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diagGotItText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.onPrimary,
  },
});
