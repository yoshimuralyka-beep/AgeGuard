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
      ? `${metrics.pending} ${metrics.pending === 1 ? 'request needs' : 'requests need'} your decision`
      : metrics.blocked > 0
      ? `Protected — ${metrics.blocked} unsafe ${metrics.blocked === 1 ? 'item' : 'items'} stopped automatically`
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
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      {/* Unified Top Sticky Header */}
      <AppHeader title="AgeGuard" subtitle="Family Activity" />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-surface pb-24 lg:pb-12 scroll-smooth">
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
                className={`flex items-center gap-1.5 font-semibold cursor-pointer px-2.5 py-1.5 -ml-2 rounded-lg transition-colors min-h-[44px] ${
                  liveStreamActive
                    ? 'text-on-tertiary-container hover:bg-surface-container'
                    : 'text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    liveStreamActive
                      ? 'bg-on-tertiary-container animate-pulse'
                      : 'bg-outline-variant'
                  }`}
                />
                <span>
                  {liveStreamActive
                    ? 'Live Updates On'
                    : 'Live Updates Paused'}
                </span>
              </button>

              <button
                id="simulate-live-event-btn"
                type="button"
                onClick={handleSimulateLiveEvent}
                className="text-xs font-semibold text-[#1F6E61] hover:text-on-surface flex items-center gap-1.5 cursor-pointer px-3 py-1.5 min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">add_circle</span>
                <span>Add Sample Event</span>
              </button>
            </div>

            <h1 className="font-display text-2xl md:text-3xl font-bold text-on-surface mt-1.5 tracking-tight">
              Activity
            </h1>
            <p className="text-xs md:text-sm text-on-surface-variant mt-0.5 leading-relaxed">
              See a clear overview, browse by category, and tap any item to see full details.
            </p>
          </div>

          {exportError && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-error-container/50 border border-error/25 flex items-center justify-between gap-3 text-xs text-error font-semibold"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                <span>{exportError}</span>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-800 hover:bg-red-50 text-xs font-semibold shrink-0 cursor-pointer"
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
                className={`w-full min-h-[54px] px-3.5 py-2 rounded-2xl bg-surface-container-lowest border text-left flex items-center justify-between gap-3 shadow-xs transition-all cursor-pointer ${
                  childMenuOpen
                    ? 'border-primary ring-2 ring-primary/15'
                    : 'border-outline-variant hover:border-outline'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {activeChildProfile ? (
                    <SafeImage
                      src={activeChildProfile.photoUri || activeChildProfile.avatar}
                      alt={activeChildProfile.name}
                      className="w-8 h-8 rounded-xl object-cover shrink-0 border border-outline-variant/60"
                      fallbackInitials={activeChildProfile.initials}
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">groups</span>
                    </span>
                  )}
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-on-surface-variant leading-none">
                      Showing activity for
                    </span>
                    <span className="block text-sm font-bold text-on-surface truncate mt-0.5">
                      {activeChildProfile
                        ? `${activeChildProfile.name} (Age ${activeChildProfile.age})`
                        : `All Children (${childList.length})`}
                    </span>
                  </div>
                </div>
                <span
                  className={`material-symbols-outlined text-[20px] text-primary transition-transform ${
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
                  className="absolute left-0 right-0 mt-1.5 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-xl overflow-hidden divide-y divide-outline-variant/60 max-h-72 overflow-y-auto z-40"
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
                        ? 'bg-[#EEF8F6]'
                        : 'bg-surface-container-lowest hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">groups</span>
                      </span>
                      <div>
                        <p
                          className={`text-sm font-bold ${
                            childFilter === 'all' ? 'text-[#1F6E61]' : 'text-on-surface'
                          }`}
                        >
                          All Children
                        </p>
                        <p className="text-xs text-on-surface-variant tabular-nums">
                          {activities.length} total activities
                        </p>
                      </div>
                    </div>
                    {childFilter === 'all' && (
                      <span className="material-symbols-outlined text-[20px] text-[#1F6E61]">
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
                            ? 'bg-[#EEF8F6]'
                            : 'bg-surface-container-lowest hover:bg-surface-container-low'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeImage
                            src={child.photoUri || child.avatar}
                            alt={child.name}
                            className="w-8 h-8 rounded-xl object-cover shrink-0 border border-outline-variant/60"
                            fallbackInitials={child.initials}
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold truncate ${
                                selected ? 'text-[#1F6E61]' : 'text-on-surface'
                              }`}
                            >
                              {child.name}
                            </p>
                            <p className="text-xs text-on-surface-variant tabular-nums">
                              Age {child.age} · {childCount}{' '}
                              {childCount === 1 ? 'item' : 'items'}
                            </p>
                          </div>
                        </div>
                        {selected && (
                          <span className="material-symbols-outlined text-[20px] text-[#1F6E61]">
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
                className={`w-full min-h-[54px] px-3.5 py-2 rounded-2xl bg-surface-container-lowest border text-left flex items-center justify-between gap-3 shadow-xs transition-all cursor-pointer ${
                  dateMenuOpen
                    ? 'border-primary ring-2 ring-primary/15'
                    : 'border-outline-variant hover:border-outline'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-surface-container-low text-on-surface-variant flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]">
                      calendar_today
                    </span>
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-on-surface-variant leading-none">
                      Time period
                    </span>
                    <span id="date-label" className="block text-sm font-bold text-on-surface mt-0.5">
                      {dateRange}
                    </span>
                  </div>
                </div>
                <span
                  id="date-chevron"
                  className={`material-symbols-outlined text-[20px] text-on-surface-variant transition-transform ${
                    dateMenuOpen ? 'rotate-180' : ''
                  }`}
                >
                  expand_more
                </span>
              </button>

              {dateMenuOpen && (
                <div
                  id="date-dropdown-menu"
                  className="absolute left-0 right-0 mt-1.5 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant py-1.5 z-40 divide-y divide-outline-variant/40"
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
                      className={`w-full text-left px-4 py-3 min-h-[44px] flex items-center justify-between text-xs sm:text-sm hover:bg-surface-container-low transition-colors cursor-pointer ${
                        dateRange === opt
                          ? 'text-[#1F6E61] font-bold bg-[#EEF8F6]'
                          : 'text-on-surface'
                      }`}
                    >
                      <span>{opt}</span>
                      {dateRange === opt && (
                        <span className="material-symbols-outlined text-[18px] text-[#1F6E61]">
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
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm"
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
                  className={`rounded-xl p-3 mb-3 border flex items-center justify-between gap-2.5 ${
                    metrics.pending > 0
                      ? 'bg-[#FDF5E7] border-[#F0D5A6]'
                      : metrics.blocked > 0
                      ? 'bg-[#EEF8F6] border-[#B8DFD1]'
                      : 'bg-surface-container-low border-outline-variant/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[20px] shrink-0 ${
                        metrics.pending > 0
                          ? 'text-[#9E6B22]'
                          : metrics.blocked > 0
                          ? 'text-[#1F6E61]'
                          : 'text-primary'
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
                        metrics.pending > 0
                          ? 'text-[#5C3C10]'
                          : metrics.blocked > 0
                          ? 'text-[#1D4D3D]'
                          : 'text-on-surface'
                      }`}
                    >
                      {overviewHeadline}
                    </p>
                  </div>
                  {metrics.pending > 0 && statusFilter !== 'pending' && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter('pending')}
                      className="px-3 py-2 min-h-[44px] rounded-lg bg-white border border-[#F0D5A6] text-[#5C3C10] text-xs font-bold shrink-0 cursor-pointer hover:bg-amber-50"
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
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl bg-[#FCEEEE] text-center transition-all cursor-pointer min-h-[68px] border ${
                      statusFilter === 'blocked'
                        ? 'border-[#C65B5B] ring-2 ring-[#C65B5B]/20'
                        : 'border-transparent hover:border-[#EDC1C1]'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-[#8E3333] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">block</span>
                      Blocked
                    </span>
                    <span
                      id="metric-blocked-count"
                      className="font-display text-xl font-bold text-[#C65B5B] mt-0.5"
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
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl bg-[#EAF5F1] text-center transition-all cursor-pointer min-h-[68px] border ${
                      statusFilter === 'allowed'
                        ? 'border-[#36866B] ring-2 ring-[#36866B]/20'
                        : 'border-transparent hover:border-[#B8DFD1]'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-[#1D4D3D] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">
                        check_circle
                      </span>
                      Approved
                    </span>
                    <span
                      id="metric-allowed-count"
                      className="font-display text-xl font-bold text-[#36866B] mt-0.5"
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
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl bg-[#FDF5E7] text-center transition-all cursor-pointer min-h-[68px] border ${
                      statusFilter === 'pending'
                        ? 'border-[#C58A35] ring-2 ring-[#C58A35]/20'
                        : 'border-transparent hover:border-[#F0D5A6]'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-[#5C3C10] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">
                        pending_actions
                      </span>
                      Waiting
                    </span>
                    <span
                      id="metric-pending-count"
                      className="font-display text-xl font-bold text-[#C58A35] mt-0.5"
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
                  className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary text-xs font-semibold active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {exporting ? 'hourglass_empty' : 'download'}
                  </span>
                  <span>
                    {exporting ? 'Saving Report...' : 'Save Activity Report (CSV)'}
                  </span>
                </button>
              </section>

              {/* SECTION 2: ACTIVITY CATEGORIES */}
              <section
                aria-labelledby="activity-categories-heading"
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h2
                      id="activity-categories-heading"
                      className="font-display text-base font-bold text-on-surface"
                    >
                      Activity Categories
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Tap a category to filter the details list
                    </p>
                  </div>
                  {categoryFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="text-xs font-semibold text-[#1F6E61] hover:underline cursor-pointer min-h-[44px] px-2 flex items-center"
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
                        ? 'All safe'
                        : 'No activity';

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
                        className={`w-full min-h-[58px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#EEF8F6] border-[#1F6E61] ring-1 ring-[#1F6E61]/25'
                            : 'bg-surface-container-lowest border-outline-variant/80 hover:bg-surface-container-low'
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
                                selected ? 'text-[#1F6E61]' : 'text-on-surface'
                              }`}
                            >
                              {cat.label}
                            </p>
                            <p
                              className={`text-xs truncate mt-0.5 ${
                                cat.pendingCount > 0
                                  ? 'text-[#9E6B22] font-semibold'
                                  : cat.blockedCount > 0
                                  ? 'text-[#8E3333] font-semibold'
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
                          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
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
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 shadow-sm">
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
                      className="text-xs font-semibold text-[#1F6E61] hover:underline cursor-pointer min-h-[44px] px-2 flex items-center"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>

                {/* Clean Status Filter Tabs */}
                <div
                  id="status-filter"
                  className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-surface-container-low"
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
                        className={`status-btn py-2 px-2 min-h-[38px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-surface-container-lowest text-primary shadow-xs font-bold'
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
                        className={`timeline-item w-full text-left bg-surface-container-lowest p-4 rounded-2xl shadow-xs border transition-all cursor-pointer hover:border-outline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          item.isLiveNew
                            ? 'border-on-tertiary-container/50'
                            : 'border-outline-variant'
                        }`}
                      >
                        <div className="flex gap-3.5 items-start">
                          {/* Node Icon */}
                          <div
                            className={`relative flex items-center justify-center w-10 h-10 rounded-xl shrink-0 mt-0.5 ${
                              isBlocked
                                ? 'bg-error-container text-error'
                                : isPending
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              {item.icon}
                            </span>
                            <span
                              className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white ring-2 ring-white ${
                                isBlocked
                                  ? 'bg-error'
                                  : isPending
                                  ? 'bg-amber-600'
                                  : 'bg-emerald-700'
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
                              <div className="min-w-0">
                                <span className="font-display text-base font-bold text-on-surface block truncate">
                                  {item.title}
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs">
                                  <span className="text-on-surface-variant font-medium">
                                    {catDef.shortLabel}
                                  </span>
                                  <span aria-hidden="true" className="text-outline-variant">
                                    ·
                                  </span>
                                  <span className="text-secondary font-semibold">
                                    {item.childName}
                                  </span>
                                  {item.isLiveNew && (
                                    <>
                                      <span aria-hidden="true" className="text-outline-variant">
                                        ·
                                      </span>
                                      <span className="text-on-tertiary-container font-semibold">
                                        Just Now
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-xs text-on-surface-variant tabular-nums">
                                  {item.timestamp}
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
                                  className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-red-50 transition-colors cursor-pointer"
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
                                className="mt-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col gap-2.5"
                              >
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-amber-900">
                                    Waiting for your approval
                                  </span>
                                  <span className="text-amber-800 text-[11px] font-medium">
                                    {item.actionType === 'pending-playlist'
                                      ? 'Expires in 2h'
                                      : item.metaRight || 'Waiting'}
                                  </span>
                                </div>
                                <p className="text-xs text-on-surface leading-relaxed">
                                  {item.actionType === 'pending-playlist'
                                    ? `${item.childName} asked to watch "Origami Safari Tutorials".`
                                    : `${item.childName} asked for permission to open "${item.title}".`}
                                </p>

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
                                    className="flex-1 py-2.5 px-3 min-h-[42px] rounded-xl bg-primary-container text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform cursor-pointer"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">
                                      check_circle
                                    </span>
                                    {item.actionType === 'pending-playlist'
                                      ? 'Allow Playlist'
                                      : 'Allow Access'}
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
                                    className="px-4 py-2.5 min-h-[42px] rounded-xl bg-white border border-amber-200 text-on-surface text-xs font-semibold hover:bg-red-50 hover:text-error active:scale-95 transition-transform cursor-pointer"
                                  >
                                    Keep Blocked
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Blocked Preview Line */}
                            {isBlocked && (
                              <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/50">
                                <span className="text-xs text-error font-semibold truncate">
                                  {item.alertTitle || 'Stopped automatically by AgeGuard'}
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary shrink-0">
                                  <span>Details</span>
                                  <span className="material-symbols-outlined text-[16px]">
                                    chevron_right
                                  </span>
                                </span>
                              </div>
                            )}

                            {/* Allowed Preview Line */}
                            {item.status === 'allowed' && (
                              <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/50">
                                <span className="text-xs text-[#36866B] font-semibold truncate">
                                  {item.badgeText || 'Approved · Safe'}
                                  {item.metaRight ? ` · ${item.metaRight}` : ''}
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary shrink-0">
                                  <span>Details</span>
                                  <span className="material-symbols-outlined text-[16px]">
                                    chevron_right
                                  </span>
                                </span>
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-primary-container/60 backdrop-blur-sm"
        >
          <div className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl shadow-2xl p-5 flex flex-col gap-4 max-h-[88vh] overflow-y-auto">
            {/* Sheet Header */}
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/60 pb-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedActivity.status === 'blocked'
                      ? 'bg-error-container text-error'
                      : selectedActivity.status === 'pending'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-50 text-emerald-700'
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
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container text-on-surface-variant cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Status Explanation Banner */}
            <div
              className={`p-3.5 rounded-xl border flex flex-col gap-1.5 ${
                selectedActivity.status === 'blocked'
                  ? 'bg-[#FCEEEE] border-[#EDC1C1]'
                  : selectedActivity.status === 'pending'
                  ? 'bg-[#FDF5E7] border-[#F0D5A6]'
                  : 'bg-[#EAF5F1] border-[#B8DFD1]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    selectedActivity.status === 'blocked'
                      ? 'text-error'
                      : selectedActivity.status === 'pending'
                      ? 'text-[#9E6B22]'
                      : 'text-[#36866B]'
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
            <div className="rounded-xl bg-surface-container-low border border-outline-variant/60 divide-y divide-outline-variant/60 text-xs">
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
                <span className="font-semibold text-primary">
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
                    className="flex-1 py-2.5 px-3 min-h-[46px] rounded-xl bg-primary-container text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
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
                    className="flex-1 py-2.5 px-3 min-h-[46px] rounded-xl bg-white border border-outline-variant text-on-surface text-xs font-semibold hover:bg-red-50 hover:text-error cursor-pointer"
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
                    className="w-full py-2.5 min-h-[46px] rounded-xl bg-surface-container-low border border-outline-variant text-primary text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-container cursor-pointer"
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
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-red-200 text-error text-xs font-semibold hover:bg-red-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[17px]">delete</span>
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedActivity(null)}
                  className="flex-1 py-2.5 min-h-[44px] rounded-xl bg-primary-container text-on-primary text-xs font-semibold shadow-sm cursor-pointer"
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
