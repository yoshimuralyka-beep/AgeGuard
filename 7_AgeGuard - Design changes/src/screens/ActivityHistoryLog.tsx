import React, { useEffect, useMemo, useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { NavigationBar } from '../components/NavigationBar';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { ActivityLogEntry } from '../types';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategoryId,
  classifyActivityCategory,
  getCategoryDef,
  getProtectionExplanation,
} from '../utils/activityCategories';

type FilterChild = string;
type FilterStatus = 'all' | 'blocked' | 'allowed' | 'pending';

const DATE_OPTIONS = ['Today', 'Yesterday', 'Past 7 Days', 'Past 30 Days'];

export const ActivityHistoryLog: React.FC = () => {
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

  const childList = Object.values(childProfiles);

  const [childFilter, setChildFilter] = useState<FilterChild>('all');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<ActivityCategoryId>('all');
  const [dateRange, setDateRange] = useState('Today');

  const [childMenuOpen, setChildMenuOpen] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityLogEntry | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirmPendingAction, setConfirmPendingAction] = useState<{
    id: string;
    decision: 'allowed' | 'blocked';
    title: string;
    childName: string;
    isPlaylist: boolean;
  } | null>(null);
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<ActivityLogEntry | null>(null);

  useEffect(() => {
    if (!childMenuOpen && !dateMenuOpen && !selectedActivity) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setChildMenuOpen(false);
        setDateMenuOpen(false);
        setSelectedActivity(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [childMenuOpen, dateMenuOpen, selectedActivity]);

  const activeChildProfile =
    childFilter !== 'all' ? childProfiles[childFilter] || null : null;

  // Step 1: Activities scoped by selected child
  const childScopedActivities = useMemo(() => {
    return activities.filter(
      (item) => childFilter === 'all' || item.childId === childFilter
    );
  }, [activities, childFilter]);

  // Step 2: Overview metrics for selected child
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

  // Step 3: Category breakdown for selected child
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

  // Step 4: Final filtered activity list for Details section
  const filteredActivities = useMemo(() => {
    return childScopedActivities.filter((item) => {
      const statusOk = statusFilter === 'all' || item.status === statusFilter;
      const categoryOk =
        categoryFilter === 'all' || classifyActivityCategory(item) === categoryFilter;
      return statusOk && categoryOk;
    });
  }, [childScopedActivities, statusFilter, categoryFilter]);

  const hasActiveSubFilters =
    childFilter !== 'all' || statusFilter !== 'all' || categoryFilter !== 'all';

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

  const handleExportCsv = () => {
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
          `"${a.timestamp}","${a.childName}","${a.title}","${a.category}","${a.status}"`
      ),
    ].join('\n');

    try {
      const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ageguard-family-activity.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Activity summary saved to your device', 'download_done', 'success');
    } catch {
      setExportError('Something went wrong. Your changes were not saved. Please try again.');
      showToast('Something went wrong. Could not save the report.', 'error', 'danger');
    } finally {
      window.setTimeout(() => setExporting(false), 750);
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
    <div className="flex flex-col h-full bg-[#FFF5F5] text-[#4A4A4A] relative">
      {/* Unified Top Sticky Header */}
      <AppHeader title="AgeGuard" subtitle="Family Activity" />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-[#FFF5F5] pb-24 lg:pb-12 scroll-smooth">
        <div className="max-w-5xl mx-auto w-full px-5 sm:px-6 lg:px-8 pt-5 pb-6">
          {/* Quiet Live Controls & Page Title */}
          <div className="flex flex-col mb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  const next = !liveStreamActive;
                  setLiveStreamActive(next);
                  showToast(
                    next
                      ? 'Live updates turned on — new activity appears automatically'
                      : 'Live updates paused',
                    next ? 'sensors' : 'pause_circle'
                  );
                }}
                className={`flex items-center gap-1.5 font-semibold cursor-pointer px-3 py-1.5 rounded-full clay-subtle hover:bg-[#F7D6D0] transition-colors min-h-[44px] ${
                  liveStreamActive ? 'text-[#4A4A4A]' : 'text-[#665E60]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    liveStreamActive ? 'bg-[#4A4A4A] animate-pulse' : 'bg-[#E2B4BD]'
                  }`}
                />
                <span>{liveStreamActive ? 'Live On' : 'Live Paused'}</span>
              </button>

              <button
                id="simulate-live-event-btn"
                type="button"
                onClick={handleSimulateLiveEvent}
                className="text-xs font-semibold text-[#4A4A4A] flex items-center gap-1.5 cursor-pointer px-3.5 py-1.5 min-h-[44px] rounded-full clay-peach hover:brightness-97 transition-all"
              >
                <span className="material-symbols-outlined text-[16px]">add_circle</span>
                <span>Sample Event</span>
              </button>
            </div>

            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#4A4A4A] mt-2 tracking-tight">
              Activity
            </h1>
          </div>

          {exportError && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-2xl bg-[#F4DCE1] border border-[#E2B4BD] flex items-center justify-between gap-3 text-xs text-[#66333D] font-semibold"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-[18px] shrink-0 text-[#7E414E]">error</span>
                <span>{exportError}</span>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded-xl clay-subtle text-[#66333D] hover:bg-[#F7D6D0] text-xs font-semibold shrink-0 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Child & Time Period Selector Bar */}
          {(childMenuOpen || dateMenuOpen) && (
            <div
              className="fixed inset-0 z-20"
              onClick={() => {
                setChildMenuOpen(false);
                setDateMenuOpen(false);
              }}
              aria-hidden="true"
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 mb-5 relative z-30">
            {/* Child Dropdown */}
            <div className="sm:col-span-7 relative">
              <button
                id="activity-child-dropdown-trigger"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={childMenuOpen}
                onClick={() => {
                  setDateMenuOpen(false);
                  setChildMenuOpen((prev) => !prev);
                }}
                className={`w-full min-h-[54px] px-3.5 py-2 rounded-2xl clay-card text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  childMenuOpen ? 'ring-2 ring-[#E2B4BD]' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {activeChildProfile ? (
                    <SafeImage
                      src={activeChildProfile.photoUri || activeChildProfile.avatar}
                      alt={activeChildProfile.name}
                      className="w-8 h-8 rounded-xl object-cover shrink-0 border border-[#E9C6C0]"
                      fallbackInitials={activeChildProfile.initials}
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-xl bg-[#F7D6D0] text-[#4A4A4A] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">groups</span>
                    </span>
                  )}
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-[#665E60] leading-none">
                      Child
                    </span>
                    <span className="block text-sm font-bold text-[#4A4A4A] truncate mt-0.5">
                      {activeChildProfile
                        ? `${activeChildProfile.name} (Age ${activeChildProfile.age})`
                        : `All Children (${childList.length})`}
                    </span>
                  </div>
                </div>
                <span
                  className={`material-symbols-outlined text-[20px] text-[#4A4A4A] transition-transform ${
                    childMenuOpen ? 'rotate-180' : ''
                  }`}
                >
                  expand_more
                </span>
              </button>

              {childMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Filter by child"
                  className="absolute left-0 right-0 mt-1.5 rounded-2xl bg-[#FFF5F5] clay-card overflow-hidden divide-y divide-[#EED3CE] max-h-72 overflow-y-auto z-40"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={childFilter === 'all'}
                    onClick={() => {
                      setChildFilter('all');
                      setChildMenuOpen(false);
                    }}
                    className={`w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer ${
                      childFilter === 'all'
                        ? 'bg-[#F4DCE1]'
                        : 'bg-[#FFFAFA] hover:bg-[#FBEAE6]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#F7D6D0] text-[#4A4A4A] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">groups</span>
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#4A4A4A]">
                          All Children
                        </p>
                        <p className="text-xs text-[#665E60] tabular-nums">
                          {activities.length} total activities
                        </p>
                      </div>
                    </div>
                    {childFilter === 'all' && (
                      <span className="material-symbols-outlined text-[20px] text-[#7E414E]">
                        check_circle
                      </span>
                    )}
                  </button>

                  {childList.map((child) => {
                    const selected = childFilter === child.id;
                    const childCount = activities.filter((a) => a.childId === child.id).length;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setChildFilter(child.id);
                          setChildMenuOpen(false);
                        }}
                        className={`w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer ${
                          selected
                            ? 'bg-[#F4DCE1]'
                            : 'bg-[#FFFAFA] hover:bg-[#FBEAE6]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeImage
                            src={child.photoUri || child.avatar}
                            alt={child.name}
                            className="w-8 h-8 rounded-xl object-cover shrink-0 border border-[#E9C6C0]"
                            fallbackInitials={child.initials}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate text-[#4A4A4A]">
                              {child.name}
                            </p>
                            <p className="text-xs text-[#665E60] tabular-nums">
                              Age {child.age} · {childCount}{' '}
                              {childCount === 1 ? 'item' : 'items'}
                            </p>
                          </div>
                        </div>
                        {selected && (
                          <span className="material-symbols-outlined text-[20px] text-[#7E414E]">
                            check_circle
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Date Dropdown */}
            <div id="date-dropdown-container" className="sm:col-span-5 relative">
              <button
                id="date-picker-trigger"
                type="button"
                aria-expanded={dateMenuOpen}
                aria-haspopup="true"
                onClick={() => {
                  setChildMenuOpen(false);
                  setDateMenuOpen((prev) => !prev);
                }}
                className={`w-full min-h-[54px] px-3.5 py-2 rounded-2xl clay-card text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  dateMenuOpen ? 'ring-2 ring-[#E2B4BD]' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#FBEAE6] text-[#4A4A4A] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]">
                      calendar_today
                    </span>
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-[#665E60] leading-none">
                      Period
                    </span>
                    <span id="date-label" className="block text-sm font-bold text-[#4A4A4A] mt-0.5">
                      {dateRange}
                    </span>
                  </div>
                </div>
                <span
                  id="date-chevron"
                  className={`material-symbols-outlined text-[20px] text-[#665E60] transition-transform ${
                    dateMenuOpen ? 'rotate-180' : ''
                  }`}
                >
                  expand_more
                </span>
              </button>

              {dateMenuOpen && (
                <div
                  id="date-dropdown-menu"
                  className="absolute left-0 right-0 mt-1.5 bg-[#FFF5F5] clay-card rounded-2xl py-1.5 z-40 divide-y divide-[#EED3CE]"
                >
                  {DATE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setDateRange(opt);
                        setDateMenuOpen(false);
                        showToast(`Showing activity for: ${opt}`, 'filter_list');
                      }}
                      className={`w-full text-left px-4 py-3 min-h-[44px] flex items-center justify-between text-xs sm:text-sm hover:bg-[#FBEAE6] transition-colors cursor-pointer ${
                        dateRange === opt
                          ? 'text-[#4A4A4A] font-bold bg-[#F4DCE1]'
                          : 'text-[#4A4A4A]'
                      }`}
                    >
                      <span>{opt}</span>
                      {dateRange === opt && (
                        <span className="material-symbols-outlined text-[18px] text-[#7E414E]">
                          check_circle
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Responsive Two-Column Desktop / Stacked Mobile Layout */}
          <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
            {/* LEFT COLUMN: 1. ACTIVITY OVERVIEW & 2. ACTIVITY CATEGORIES */}
            <div className="lg:col-span-5 flex flex-col gap-5 mb-6 lg:mb-0">
              {/* SECTION 1: ACTIVITY OVERVIEW */}
              <section
                aria-labelledby="activity-overview-heading"
                className="clay-card rounded-3xl p-4"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h2
                      id="activity-overview-heading"
                      className="font-display text-base font-bold text-on-surface"
                    >
                      Activity Overview
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">{dateRange}</p>
                  </div>
                  <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
                    {metrics.total} {metrics.total === 1 ? 'record' : 'records'}
                  </span>
                </div>

                {/* Plain-language Status Callout */}
                <div
                  className={`rounded-2xl p-3 mb-3 border flex items-center justify-between gap-2.5 ${
                    metrics.pending > 0
                      ? 'bg-[#F4DCE1] border-[#E2B4BD]'
                      : metrics.blocked > 0
                      ? 'bg-[#F7D6D0] border-[#E6C3CA]'
                      : 'bg-[#FBEAE6] border-[#EED3CE]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[20px] shrink-0 ${
                        metrics.pending > 0 ? 'text-[#7E414E]' : 'text-[#4A4A4A]'
                      }`}
                    >
                      {metrics.pending > 0
                        ? 'pending_actions'
                        : metrics.blocked > 0
                        ? 'verified_user'
                        : 'check_circle'}
                    </span>
                    <p
                      className={`text-xs font-semibold leading-snug ${
                        metrics.pending > 0 ? 'text-[#66333D]' : 'text-[#4A4A4A]'
                      }`}
                    >
                      {overviewHeadline}
                    </p>
                  </div>
                  {metrics.pending > 0 && statusFilter !== 'pending' && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter('pending')}
                      className="px-3 py-2 min-h-[44px] rounded-xl bg-[#FFFAFA] border border-[#E6C3CA] text-[#7E414E] text-xs font-bold shrink-0 cursor-pointer hover:bg-[#FFF5F5]"
                    >
                      Review
                    </button>
                  )}
                </div>

                {/* Interactive 3-Stat Overview Grid */}
                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) => (prev === 'blocked' ? 'all' : 'blocked'))
                    }
                    aria-pressed={statusFilter === 'blocked'}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl bg-[#F4DCE1] text-center transition-all cursor-pointer min-h-[68px] border ${
                      statusFilter === 'blocked'
                        ? 'border-[#7E414E] ring-2 ring-[#E2B4BD]'
                        : 'border-[#E6C3CA] hover:border-[#E2B4BD]'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-[#66333D] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">block</span>
                      Blocked
                    </span>
                    <span
                      id="metric-blocked-count"
                      className="font-display text-2xl font-bold text-[#7E414E] mt-0.5"
                    >
                      {metrics.blocked}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) => (prev === 'allowed' ? 'all' : 'allowed'))
                    }
                    aria-pressed={statusFilter === 'allowed'}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl bg-[#F7D6D0] text-center transition-all cursor-pointer min-h-[68px] border ${
                      statusFilter === 'allowed'
                        ? 'border-[#4A4A4A] ring-2 ring-[#4A4A4A]/20'
                        : 'border-[#E6C3CA] hover:border-[#DFAFA9]'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-[#4A4A4A] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">
                        check_circle
                      </span>
                      Approved
                    </span>
                    <span
                      id="metric-allowed-count"
                      className="font-display text-2xl font-bold text-[#4A4A4A] mt-0.5"
                    >
                      {metrics.allowed}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) => (prev === 'pending' ? 'all' : 'pending'))
                    }
                    aria-pressed={statusFilter === 'pending'}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl bg-[#FBEAE6] text-center transition-all cursor-pointer min-h-[68px] border ${
                      statusFilter === 'pending'
                        ? 'border-[#7E414E] ring-2 ring-[#E2B4BD]'
                        : 'border-[#EED3CE] hover:border-[#E2B4BD]'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-[#7E414E] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">
                        pending_actions
                      </span>
                      Waiting
                    </span>
                    <span
                      id="metric-pending-count"
                      className="font-display text-2xl font-bold text-[#7E414E] mt-0.5"
                    >
                      {metrics.pending}
                    </span>
                  </button>
                </div>

                {/* Save Report Action */}
                <button
                  id="export-btn"
                  type="button"
                  onClick={handleExportCsv}
                  className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-2xl clay-subtle hover:brightness-[0.98] text-[#4A4A4A] text-xs font-semibold active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {exporting ? 'hourglass_empty' : 'download'}
                  </span>
                  <span>
                    {exporting ? 'Saving...' : 'Export CSV'}
                  </span>
                </button>
              </section>

              {/* SECTION 2: ACTIVITY CATEGORIES */}
              <section
                aria-labelledby="activity-categories-heading"
                className="clay-card rounded-3xl p-4"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2
                    id="activity-categories-heading"
                    className="font-display text-base font-bold text-on-surface"
                  >
                    Categories
                  </h2>
                  {categoryFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="text-xs font-semibold text-[#7E414E] hover:underline cursor-pointer min-h-[44px] px-2 flex items-center"
                    >
                      Show All
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {categoryStats.map((cat) => {
                    const selected = categoryFilter === cat.id;
                    const statusHint =
                      cat.pendingCount > 0
                        ? `${cat.pendingCount} waiting`
                        : cat.blockedCount > 0
                        ? `${cat.blockedCount} blocked`
                        : cat.total > 0
                        ? 'Safe'
                        : 'None';

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setCategoryFilter((prev) =>
                            prev === cat.id ? 'all' : cat.id
                          )
                        }
                        className={`w-full min-h-[58px] px-3 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#F4DCE1] border-[#E2B4BD] ring-1 ring-[#E2B4BD]'
                            : 'clay-subtle hover:brightness-[0.98]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: cat.bgTint, color: cat.iconColor }}
                          >
                            <span className="material-symbols-outlined text-[19px]">
                              {cat.icon}
                            </span>
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold truncate leading-tight ${
                                selected ? 'text-[#4A4A4A]' : 'text-on-surface'
                              }`}
                            >
                              {cat.label}
                            </p>
                            <p
                              className={`text-xs truncate mt-0.5 ${
                                cat.pendingCount > 0
                                  ? 'text-[#7E414E] font-semibold'
                                  : cat.blockedCount > 0
                                  ? 'text-[#66333D] font-semibold'
                                  : 'text-on-surface-variant'
                              }`}
                            >
                              {statusHint}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-sm font-bold text-on-surface tabular-nums">
                            {cat.total}
                          </span>
                          <span
                            className={`material-symbols-outlined text-[18px] ${
                              selected ? 'text-[#7E414E]' : 'text-on-surface-variant'
                            }`}
                          >
                            {selected ? 'check_circle' : 'chevron_right'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: 3. ACTIVITY DETAILS */}
            <section
              aria-labelledby="activity-details-heading"
              className="lg:col-span-7 flex flex-col gap-3"
            >
              <div className="clay-card rounded-3xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2
                      id="activity-details-heading"
                      className="font-display text-base font-bold text-on-surface"
                    >
                      Activity Details
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                      {activeCategoryDef ? activeCategoryDef.label : 'All Categories'} ·{' '}
                      {filteredActivities.length}{' '}
                      {filteredActivities.length === 1 ? 'item' : 'items'}
                    </p>
                  </div>

                  {hasActiveSubFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs font-semibold text-[#7E414E] hover:underline cursor-pointer min-h-[44px] px-2 flex items-center"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>

                {/* Clean Status Filter Tabs */}
                <div
                  id="status-filter"
                  className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#FBEAE6] border border-[#EED3CE]"
                >
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'blocked', label: 'Blocked' },
                      { key: 'allowed', label: 'Approved' },
                      { key: 'pending', label: 'Waiting' },
                    ] as const
                  ).map((st) => {
                    const active = statusFilter === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        data-status={st.key}
                        onClick={() => setStatusFilter(st.key)}
                        className={`status-btn py-2 px-2 min-h-[38px] rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FFFAFA] text-[#4A4A4A] shadow-xs border border-[#EED3CE] font-bold'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Activity Timeline / Details Feed */}
              {filteredActivities.length > 0 ? (
                <div id="timeline-feed" className="flex flex-col gap-3">
                  {filteredActivities.map((item) => {
                    const isBlocked = item.status === 'blocked';
                    const isPending = item.status === 'pending';
                    const catDef = getCategoryDef(classifyActivityCategory(item));
                    const statusBadgeCls = isBlocked
                      ? 'bg-[#F4DCE1] text-[#66333D] border-[#E2B4BD]'
                      : isPending
                      ? 'bg-[#FBEAE6] text-[#7E414E] border-[#E6C3CA]'
                      : 'bg-[#F7D6D0] text-[#4A4A4A] border-[#E6C3CA]';
                    const statusLabel = isBlocked
                      ? 'Blocked'
                      : isPending
                      ? 'Waiting'
                      : 'Approved';

                    return (
                      <div
                        key={item.id}
                        data-child={item.childId}
                        data-status={item.status}
                        onClick={() => setSelectedActivity(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedActivity(item);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`View activity details for ${item.title}`}
                        className={`timeline-item w-full text-left clay-card p-3.5 sm:p-4 rounded-[22px] transition-all cursor-pointer hover:brightness-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A4A4A] ${
                          item.isLiveNew ? 'ring-2 ring-[#E2B4BD]' : ''
                        }`}
                      >
                        <div className="flex gap-3 items-start">
                          {/* Node Icon */}
                          <div
                            className={`relative flex items-center justify-center w-10 h-10 rounded-xl shrink-0 mt-0.5 ${
                              isBlocked
                                ? 'bg-[#F4DCE1] text-[#66333D]'
                                : isPending
                                ? 'bg-[#FBEAE6] text-[#7E414E]'
                                : 'bg-[#F7D6D0] text-[#4A4A4A]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              {item.icon}
                            </span>
                            <span
                              className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[#FFF5F5] ring-2 ring-[#FFFAFA] ${
                                isBlocked
                                  ? 'bg-[#7E414E]'
                                  : isPending
                                  ? 'bg-[#66333D]'
                                  : 'bg-[#4A4A4A]'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[10px]">
                                {isBlocked ? 'block' : isPending ? 'schedule' : 'check'}
                              </span>
                            </span>
                          </div>

                          {/* Event Summary */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <span className="font-display text-sm sm:text-base font-bold text-on-surface block truncate">
                                  {item.title}
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs">
                                  <span className="text-[#7E414E] font-semibold">
                                    {item.childName}
                                  </span>
                                  <span aria-hidden="true" className="text-[#C98F9B]">
                                    ·
                                  </span>
                                  <span className="text-on-surface-variant">
                                    {catDef.shortLabel}
                                  </span>
                                  <span aria-hidden="true" className="text-[#C98F9B]">
                                    ·
                                  </span>
                                  <span className="text-on-surface-variant tabular-nums">
                                    {item.isLiveNew ? 'Just Now' : item.timestamp}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${statusBadgeCls}`}
                                >
                                  <span className="material-symbols-outlined text-[12px]">
                                    {isBlocked ? 'block' : isPending ? 'schedule' : 'check_circle'}
                                  </span>
                                  <span>{statusLabel}</span>
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Delete activity record: ${item.title}`}
                                  title="Delete activity record"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!ensureParentAuthorized()) return;
                                    setPendingDeleteEntry(item);
                                  }}
                                  className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-[#66333D] hover:bg-[#F4DCE1] transition-colors cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[17px]">
                                    delete
                                  </span>
                                </button>
                              </div>
                            </div>

                            {/* Pending Approval Quick Action */}
                            {isPending && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="mt-2.5 p-3 rounded-2xl bg-[#F4DCE1] border border-[#E2B4BD] flex flex-col gap-2"
                              >
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-[#66333D]">
                                    Needs Approval
                                  </span>
                                  <span className="text-[#7E414E] text-[11px] font-medium">
                                    {item.actionType === 'pending-playlist'
                                      ? 'Expires in 2h'
                                      : item.metaRight || 'Waiting'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    id={item.id === 'act-3' ? 'btn-review-allow' : undefined}
                                    type="button"
                                    onClick={() => {
                                      if (!ensureParentAuthorized()) return;
                                      setConfirmPendingAction({
                                        id: item.id,
                                        decision: 'allowed',
                                        title: item.title,
                                        childName: item.childName,
                                        isPlaylist: item.actionType === 'pending-playlist',
                                      });
                                    }}
                                    className="flex-1 py-2 px-3 min-h-[42px] rounded-xl clay-charcoal text-[#FFF5F5] text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">
                                      check_circle
                                    </span>
                                    {item.actionType === 'pending-playlist'
                                      ? 'Allow Playlist'
                                      : 'Allow'}
                                  </button>
                                  <button
                                    id={item.id === 'act-3' ? 'btn-decline' : undefined}
                                    type="button"
                                    onClick={() => {
                                      if (!ensureParentAuthorized()) return;
                                      setConfirmPendingAction({
                                        id: item.id,
                                        decision: 'blocked',
                                        title: item.title,
                                        childName: item.childName,
                                        isPlaylist: item.actionType === 'pending-playlist',
                                      });
                                    }}
                                    className="px-4 py-2 min-h-[42px] rounded-xl bg-[#FFFAFA] border border-[#E6C3CA] text-[#4A4A4A] text-xs font-semibold hover:bg-[#F7D6D0] hover:text-[#66333D] active:scale-95 transition-transform cursor-pointer"
                                  >
                                    Keep Blocked
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : activities.length === 0 ? (
                <div id="timeline-empty" className="mt-2">
                  <EmptyState
                    icon="history"
                    title="No Activity Recorded Yet"
                    description="Websites, apps, and approval requests will appear here once your child uses their device, or you can add a sample event to preview."
                    primaryActionLabel="Add Sample Event"
                    onPrimaryAction={handleSimulateLiveEvent}
                  />
                </div>
              ) : (
                <div id="timeline-empty" className="mt-2">
                  <EmptyState
                    icon="manage_search"
                    title="Nothing Matches These Filters"
                    description="There are no activity items for this child, category, or status right now. Tap below to show everything again."
                    primaryActionLabel="Show All Activity"
                    onPrimaryAction={handleResetFilters}
                  />
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Activity Details Modal / Bottom Sheet */}
      {selectedActivity && selectedActivityCategory && selectedActivityExplanation && (
        <div
          id="activity-details-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedActivity(null);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#4A4A4A]/45 backdrop-blur-xs"
        >
          <div className="w-full sm:max-w-md bg-[#FFF5F5] clay-card rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 max-h-[88vh] overflow-y-auto">
            {/* Sheet Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#EED3CE] pb-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedActivity.status === 'blocked'
                      ? 'bg-[#F4DCE1] text-[#66333D]'
                      : selectedActivity.status === 'pending'
                      ? 'bg-[#FBEAE6] text-[#7E414E]'
                      : 'bg-[#F7D6D0] text-[#4A4A4A]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[22px]">
                    {selectedActivity.icon}
                  </span>
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-on-surface truncate">
                    {selectedActivity.title}
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {selectedActivityCategory.label} · {dateRange} at{' '}
                    <span className="tabular-nums">{selectedActivity.timestamp}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close activity details"
                onClick={() => setSelectedActivity(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[#FBEAE6] hover:bg-[#F7D6D0] text-[#4A4A4A] cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Status Explanation Banner */}
            <div
              className={`p-3.5 rounded-2xl border flex flex-col gap-1.5 ${
                selectedActivity.status === 'blocked'
                  ? 'bg-[#F4DCE1] border-[#E2B4BD]'
                  : selectedActivity.status === 'pending'
                  ? 'bg-[#FBEAE6] border-[#E6C3CA]'
                  : 'bg-[#F7D6D0] border-[#E6C3CA]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    selectedActivity.status === 'blocked'
                      ? 'text-[#66333D]'
                      : selectedActivity.status === 'pending'
                      ? 'text-[#7E414E]'
                      : 'text-[#4A4A4A]'
                  }`}
                >
                  {selectedActivity.status === 'blocked'
                    ? 'block'
                    : selectedActivity.status === 'pending'
                    ? 'pending_actions'
                    : 'check_circle'}
                </span>
                <span className="text-xs font-bold text-on-surface">
                  {selectedActivityExplanation.headline}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {selectedActivityExplanation.explanation}
              </p>
            </div>

            {/* Key Facts List */}
            <div className="rounded-2xl bg-[#FBEAE6] border border-[#EED3CE] divide-y divide-[#EED3CE] text-xs">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-on-surface-variant">Child</span>
                <div className="flex items-center gap-2 font-semibold text-on-surface">
                  {selectedActivityChildProfile && (
                    <SafeImage
                      src={
                        selectedActivityChildProfile.photoUri ||
                        selectedActivityChildProfile.avatar
                      }
                      alt={selectedActivity.childName}
                      className="w-5 h-5 rounded-full object-cover"
                      fallbackInitials={selectedActivityChildProfile.initials}
                    />
                  )}
                  <span>
                    {selectedActivityChildProfile
                      ? `${selectedActivityChildProfile.name} (Age ${selectedActivityChildProfile.age})`
                      : selectedActivity.childName}
                  </span>
                </div>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-on-surface-variant">Category</span>
                <span className="font-semibold text-on-surface">
                  {selectedActivityCategory.label}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-on-surface-variant">Safety Check</span>
                <span className="font-semibold text-[#7E414E]">
                  {selectedActivityExplanation.ruleLabel}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-on-surface-variant">Time</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  {dateRange} · {selectedActivity.timestamp}
                </span>
              </div>
            </div>

            {/* Contextual Parent Actions */}
            <div className="flex flex-col gap-2">
              {selectedActivity.status === 'pending' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!ensureParentAuthorized()) return;
                      setConfirmPendingAction({
                        id: selectedActivity.id,
                        decision: 'allowed',
                        title: selectedActivity.title,
                        childName: selectedActivity.childName,
                        isPlaylist: selectedActivity.actionType === 'pending-playlist',
                      });
                    }}
                    className="flex-1 py-2.5 px-3 min-h-[46px] rounded-2xl clay-charcoal text-[#FFF5F5] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">check_circle</span>
                    <span>
                      {selectedActivity.actionType === 'pending-playlist'
                        ? 'Allow Playlist'
                        : 'Allow Access'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!ensureParentAuthorized()) return;
                      setConfirmPendingAction({
                        id: selectedActivity.id,
                        decision: 'blocked',
                        title: selectedActivity.title,
                        childName: selectedActivity.childName,
                        isPlaylist: selectedActivity.actionType === 'pending-playlist',
                      });
                    }}
                    className="flex-1 py-2.5 px-3 min-h-[46px] rounded-2xl clay-subtle text-[#4A4A4A] text-xs font-semibold hover:bg-[#F4DCE1] hover:text-[#66333D] cursor-pointer"
                  >
                    Keep Blocked
                  </button>
                </div>
              )}

              {selectedActivity.status === 'blocked' &&
                selectedActivity.actionType === 'rule' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedActivity(null);
                      navigate('content-warning', 'push');
                    }}
                    className="w-full py-2.5 min-h-[46px] rounded-2xl clay-subtle text-[#4A4A4A] text-xs font-semibold flex items-center justify-center gap-1.5 hover:brightness-[0.98] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">policy</span>
                    <span>Why Was This Blocked?</span>
                  </button>
                )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingDeleteEntry(selectedActivity);
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-2xl bg-[#F4DCE1] border border-[#E2B4BD] text-[#66333D] text-xs font-semibold hover:brightness-95 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px]">delete</span>
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedActivity(null)}
                  className="flex-1 py-2.5 min-h-[44px] rounded-2xl clay-charcoal text-[#FFF5F5] text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
        confirmLabel={confirmPendingAction?.decision === 'allowed' ? 'Allow' : 'Keep Blocked'}
        cancelLabel="Cancel"
        destructive={confirmPendingAction?.decision === 'blocked'}
        onConfirm={handleConfirmPendingDecision}
        onCancel={() => setConfirmPendingAction(null)}
      />

      {/* Unified Bottom Sticky Navigation Bar */}
      <NavigationBar activeTab="activity" elementType="anchor" />
    </div>
  );
};
