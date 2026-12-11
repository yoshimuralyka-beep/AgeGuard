import React, { useMemo, useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NavigationBar } from '../components/NavigationBar';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { ActivityLogEntry } from '../types';

type FilterChild = string;
type FilterStatus = 'all' | 'blocked' | 'allowed' | 'pending';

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
    resolvePlaylistActivity,
    ensureParentAuthorized,
    showToast,
  } = useApp();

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

  const dateOptions = ['Today', 'Yesterday', 'Past 7 Days', 'Past 30 Days'];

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
    const mayaFirst = childProfiles.Maya?.name.split(' ')[0] || 'Maya';
    const leoFirst = childProfiles.Leo?.name.split(' ')[0] || 'Leo';
    const sampleEvents: Array<Omit<ActivityLogEntry, 'id' | 'timestamp' | 'isLiveNew'>> = [
      {
        title: 'YouTube Science Channel',
        category: 'School & Learning',
        childId: 'Maya',
        childName: mayaFirst,
        status: 'allowed',
        icon: 'science',
        badgeText: 'Allowed · Safe for Kids',
        metaRight: 'Just checked',
      },
      {
        title: 'Unsafe Ad Tracking Website',
        category: 'Safe Web Filter',
        childId: 'Leo',
        childName: leoFirst,
        status: 'blocked',
        icon: 'gpp_maybe',
        alertTitle: 'Blocked automatically by Safe Web Filter',
        alertDescription: 'An unsafe tracking website tried to load and was stopped automatically.',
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
        (a) => `"${a.timestamp}","${a.childName}","${a.title}","${a.category}","${a.status}"`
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

    showToast(
      'Activity record deleted.',
      'delete',
      'default',
      {
        label: 'UNDO',
        onUndo: () => {
          restoreActivityEntry(removed.entry, removed.index);
          showToast('Activity record restored.', 'restore', 'success');
        },
      }
    );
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
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      {/* Unified Top Sticky Header */}
      <AppHeader title="AgeGuard" subtitle="Family Activity" />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-surface pb-20 lg:pb-10 scroll-smooth">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-5 pb-6">
          {/* Title & Live Updates Toggle */}
          <div className="flex flex-col mb-4">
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
                className={`flex items-center gap-1.5 font-semibold cursor-pointer px-2.5 py-1.5 -ml-2 rounded-lg transition-colors ${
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
                    ? 'Live Updates On (updates automatically)'
                    : 'Live Updates Paused'}
                </span>
              </button>

              <button
                id="simulate-live-event-btn"
                type="button"
                onClick={handleSimulateLiveEvent}
                className="text-xs font-semibold text-secondary hover:text-on-surface flex items-center gap-1 cursor-pointer px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">add_circle</span>
                <span>Add Sample Event</span>
              </button>
            </div>

            <h1 className="font-display text-2xl md:text-3xl font-bold text-on-surface mt-1 tracking-tight">
              Activity History
            </h1>
            <p className="text-xs md:text-sm text-on-surface-variant">
              See what websites and apps your children used, what was blocked, and what needs your
              approval. (Showing sample family activity)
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

          {/* Responsive Split Layout on Desktop */}
          <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
            {/* Interactive Filters & Summary Sidebar */}
            <div className="lg:col-span-4 lg:sticky lg:top-5 flex flex-col gap-3 mb-6 lg:mb-0">
              {/* Child Switcher Carousel */}
              <div
                id="child-filter"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
              >
                <button
                  type="button"
                  data-filter="all"
                  onClick={() => setChildFilter('all')}
                  className={`child-btn flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-full transition-all active:scale-95 shrink-0 cursor-pointer text-xs font-semibold ${
                    childFilter === 'all'
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'bg-surface-container-high text-on-surface hover:bg-secondary-container/50'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">groups</span>
                  <span>All Children</span>
                  <span className="tabular-nums opacity-80">({activities.length})</span>
                </button>

                {childList.map((child) => (
                  <button
                    key={child.id}
                    type="button"
                    data-filter={child.id}
                    onClick={() => setChildFilter(child.id)}
                    className={`child-btn flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-full transition-all active:scale-95 shrink-0 cursor-pointer text-xs font-semibold ${
                      childFilter === child.id
                        ? 'bg-primary-container text-on-primary shadow-sm'
                        : 'bg-surface-container-high text-on-surface hover:bg-secondary-container/50'
                    }`}
                  >
                    <SafeImage
                      src={child.avatar}
                      alt={child.name}
                      className="w-5 h-5 rounded-full object-cover"
                      fallbackInitials={child.initials}
                    />
                    <span>
                      {child.name.split(' ')[0]} ({child.age})
                    </span>
                  </button>
                ))}
              </div>

              {/* Plain-Language Summary Cards (Icon + Label + Number) */}
              <div className="grid grid-cols-3 gap-2 p-2.5 bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-container/70 tabular-nums">
                <div className="flex flex-col items-center justify-center py-2 px-2 rounded-xl bg-red-50/70 text-center">
                  <span className="text-[11px] font-bold text-red-900 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">block</span>
                    Blocked
                  </span>
                  <span id="metric-blocked-count" className="font-display text-lg font-bold text-error mt-0.5">
                    {metrics.blocked}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center py-2 px-2 rounded-xl bg-emerald-50/70 text-center">
                  <span className="text-[11px] font-bold text-emerald-900 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">check_circle</span>
                    Allowed
                  </span>
                  <span
                    id="metric-allowed-count"
                    className="font-display text-lg font-bold text-emerald-800 mt-0.5"
                  >
                    {metrics.allowed}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center py-2 px-2 rounded-xl bg-amber-50/70 text-center">
                  <span className="text-[11px] font-bold text-amber-900 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">pending_actions</span>
                    Waiting
                  </span>
                  <span
                    id="metric-pending-count"
                    className="font-display text-lg font-bold text-amber-800 mt-0.5"
                  >
                    {metrics.pending}
                  </span>
                </div>
              </div>

              {/* Date Picker & Status Filters */}
              <div className="flex flex-wrap items-center justify-between gap-2 relative">
                <div id="date-dropdown-container" className="relative shrink-0">
                  <button
                    id="date-picker-trigger"
                    type="button"
                    aria-expanded={dateMenuOpen}
                    aria-haspopup="true"
                    onClick={() => setDateMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2 px-3 py-2 min-h-[40px] bg-surface-container rounded-xl text-on-surface hover:bg-surface-variant transition-colors shrink-0 shadow-sm text-xs font-semibold cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                      calendar_today
                    </span>
                    <span id="date-label">{dateRange}</span>
                    <span
                      id="date-chevron"
                      className={`material-symbols-outlined text-[16px] text-on-surface-variant transition-transform ${
                        dateMenuOpen ? 'rotate-180' : ''
                      }`}
                    >
                      expand_more
                    </span>
                  </button>

                  {dateMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setDateMenuOpen(false)}
                        aria-hidden="true"
                      />
                      <div
                        id="date-dropdown-menu"
                        className="absolute left-0 mt-1.5 w-48 bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container-highest/60 py-1.5 z-30"
                      >
                        {dateOptions.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setDateRange(opt);
                              setDateMenuOpen(false);
                              showToast(`Showing activity for: ${opt}`, 'filter_list');
                            }}
                            className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-surface-container-high transition-colors cursor-pointer ${
                              dateRange === opt
                                ? 'text-primary-container font-semibold'
                                : 'text-on-surface'
                            }`}
                          >
                            <span>{opt}</span>
                            {dateRange === opt && (
                              <span className="material-symbols-outlined text-[18px] text-on-tertiary-container">
                                check
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div
                  id="status-filter"
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                >
                  {(
                    [
                      { key: 'all', label: 'All', activeCls: 'bg-secondary text-on-secondary' },
                      {
                        key: 'blocked',
                        label: 'Blocked',
                        activeCls: 'bg-error-container text-on-error-container',
                      },
                      {
                        key: 'allowed',
                        label: 'Allowed',
                        activeCls: 'bg-primary-container text-on-primary',
                      },
                      {
                        key: 'pending',
                        label: 'Waiting',
                        activeCls: 'bg-amber-200 text-amber-950',
                      },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      data-status={st.key}
                      onClick={() => setStatusFilter(st.key)}
                      className={`status-btn px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                        statusFilter === st.key
                          ? `${st.activeCls} shadow-sm`
                          : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Desktop Inline Export Button */}
              <button
                type="button"
                onClick={handleExportCsv}
                className="hidden lg:flex w-full items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-xl bg-primary-container text-on-primary text-xs font-semibold shadow-sm hover:bg-inverse-surface active:scale-[0.99] transition-all cursor-pointer mt-1"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {exporting ? 'hourglass_empty' : 'download'}
                </span>
                <span>{exporting ? 'Saving Report...' : 'Save Activity Report (CSV)'}</span>
              </button>
            </div>

            {/* Timeline Spine & Events */}
            <div className="lg:col-span-8">
              {filteredActivities.length > 0 ? (
                <div id="timeline-feed" className="relative flex flex-col gap-3.5">
                  <div className="absolute left-[26px] top-6 bottom-6 w-0.5 bg-surface-container-highest pointer-events-none" />

                  {filteredActivities.map((item) => {
                    const isBlocked = item.status === 'blocked';
                    const isPending = item.status === 'pending';

                    return (
                      <div
                        key={item.id}
                        data-child={item.childId}
                        data-status={item.status}
                        className={`timeline-item relative flex gap-3.5 bg-surface-container-lowest p-4 rounded-2xl shadow-sm border transition-colors ${
                          item.isLiveNew
                            ? 'border-on-tertiary-container/40'
                            : 'border-surface-container/70'
                        }`}
                      >
                        {/* Node Icon */}
                        <div
                          className={`relative z-10 flex items-center justify-center w-10 h-10 rounded-full shrink-0 mt-0.5 shadow-sm ${
                            isBlocked
                              ? 'bg-error-container text-error'
                              : isPending
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-white ${
                              isBlocked
                                ? 'bg-error'
                                : isPending
                                ? 'bg-amber-600'
                                : 'bg-emerald-700'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[11px]">
                              {isBlocked ? 'block' : isPending ? 'schedule' : 'check'}
                            </span>
                          </span>
                        </div>

                        {/* Event Body */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-display text-base font-bold text-on-surface block truncate">
                                {item.title}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs">
                                <span className="text-on-surface-variant">{item.category}</span>
                                <span aria-hidden="true" className="text-outline-variant">·</span>
                                <span className="text-secondary font-semibold">{item.childName}</span>
                                {item.isLiveNew && (
                                  <>
                                    <span aria-hidden="true" className="text-outline-variant">·</span>
                                    <span className="text-on-tertiary-container font-semibold">
                                      Just Now
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-xs text-on-surface-variant tabular-nums">
                                {item.timestamp}
                              </span>
                              <button
                                type="button"
                                aria-label={`Delete activity record: ${item.title}`}
                                title="Delete activity record"
                                onClick={() => {
                                  if (!ensureParentAuthorized()) return;
                                  setPendingDeleteEntry(item);
                                }}
                                className="w-8 h-8 -mr-1.5 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-red-50 transition-colors cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[17px]">delete</span>
                              </button>
                            </div>
                          </div>

                          {/* Pending Playlist Action Area */}
                          {item.actionType === 'pending-playlist' && item.status === 'pending' && (
                            <div className="mt-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col gap-2.5">
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-1.5 text-amber-900 font-bold">
                                  <span className="material-symbols-outlined text-[16px]">
                                    pending_actions
                                  </span>
                                  <span>Waiting for your approval</span>
                                </div>
                                <span className="text-amber-800 text-[11px] font-medium">
                                  Expires in 2h
                                </span>
                              </div>
                              <p className="text-xs text-on-surface leading-relaxed">
                                {item.childName} asked to watch &quot;Origami Safari Tutorials&quot;.
                                Do you want to allow this video playlist?
                              </p>

                              <div className="flex items-center gap-2 pt-0.5">
                                <button
                                  id="btn-review-allow"
                                  type="button"
                                  onClick={() => {
                                    if (!ensureParentAuthorized()) return;
                                    setConfirmPlaylistAction({
                                      decision: 'allowed',
                                      title: item.title,
                                      childName: item.childName,
                                    });
                                  }}
                                  className="flex-1 py-2.5 px-3 min-h-[42px] rounded-xl bg-primary-container text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[16px]">
                                    check_circle
                                  </span>
                                  Allow Playlist
                                </button>
                                <button
                                  id="btn-decline"
                                  type="button"
                                  onClick={() => {
                                    if (!ensureParentAuthorized()) return;
                                    setConfirmPlaylistAction({
                                      decision: 'blocked',
                                      title: item.title,
                                      childName: item.childName,
                                    });
                                  }}
                                  className="px-4 py-2.5 min-h-[42px] rounded-xl bg-white border border-amber-200 text-on-surface text-xs font-semibold hover:bg-red-50 hover:text-error active:scale-95 transition-transform cursor-pointer"
                                >
                                  Keep Blocked
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Blocked Alert Callout */}
                          {isBlocked && item.alertTitle && (
                            <div className="mt-3 p-3 rounded-xl bg-red-50/80 border border-red-100 flex items-start gap-2">
                              <span className="material-symbols-outlined text-error text-[18px] shrink-0 mt-0.5">
                                {item.actionType === 'diagnostics' ? 'shield_lock' : 'gpp_maybe'}
                              </span>
                              <div className="flex flex-col">
                                <span className="text-xs text-error font-bold">
                                  {item.alertTitle}
                                </span>
                                <span className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                                  {item.alertDescription}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Bottom Row */}
                          {isBlocked ? (
                            <div className="mt-3 flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-xs text-error font-bold">
                                <span className="material-symbols-outlined text-[14px]">block</span>
                                Blocked · Your child cannot open this
                              </span>
                              {item.actionType === 'rule' ? (
                                <button
                                  type="button"
                                  onClick={() => navigate('content-warning', 'push')}
                                  className="rule-trigger text-secondary text-xs font-semibold hover:underline cursor-pointer min-h-[36px] px-2 flex items-center shrink-0"
                                >
                                  Why was this blocked?
                                </button>
                              ) : item.actionType === 'diagnostics' ? (
                                <button
                                  type="button"
                                  onClick={() => setDiagModalOpen(true)}
                                  className="diag-trigger text-secondary text-xs font-semibold hover:underline cursor-pointer min-h-[36px] px-2 flex items-center shrink-0"
                                >
                                  See Details
                                </button>
                              ) : (
                                <span className="text-xs text-on-surface-variant shrink-0">
                                  {item.metaRight || 'Blocked'}
                                </span>
                              )}
                            </div>
                          ) : (
                            item.status === 'allowed' && (
                              <div className="mt-3 flex items-center justify-between text-xs">
                                <span className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
                                  <span className="material-symbols-outlined text-[15px]">
                                    check_circle
                                  </span>
                                  {item.badgeText || 'Allowed · Safe'}
                                </span>
                                <span className="text-on-surface-variant tabular-nums">
                                  {item.metaRight || 'Active'}
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  id="timeline-empty"
                  className="flex flex-col items-center justify-center p-8 text-center bg-surface-container-lowest rounded-2xl shadow-sm mt-4 border border-surface-container/60"
                >
                  <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant mb-3">
                    <span className="material-symbols-outlined text-[32px]">manage_search</span>
                  </div>
                  <span className="font-display text-lg font-bold text-on-surface">
                    Nothing Matches These Filters
                  </span>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-xs leading-relaxed">
                    There are no activity items for this child or status right now. Tap below to
                    show everything again.
                  </p>
                  <button
                    id="reset-filters"
                    type="button"
                    onClick={() => {
                      setChildFilter('all');
                      setStatusFilter('all');
                    }}
                    className="mt-4 px-5 py-2.5 min-h-[42px] rounded-xl bg-primary-container text-xs font-semibold text-on-primary hover:bg-inverse-surface transition-colors cursor-pointer"
                  >
                    Show All Activity
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Mobile / Tablet Floating Export CSV Button */}
      <div className="lg:hidden fixed bottom-20 right-4 z-40">
        <button
          id="export-btn"
          type="button"
          onClick={handleExportCsv}
          className="flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-full bg-primary-container text-on-primary shadow-xl hover:bg-inverse-surface active:scale-95 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">
            {exporting ? 'hourglass_empty' : 'download'}
          </span>
          <span className="text-xs font-semibold tracking-tight pr-0.5">
            {exporting ? 'Saving...' : 'Save Report'}
          </span>
        </button>
      </div>

      {/* Plain-Language Safety Check Details Modal */}
      {diagModalOpen && (
        <div
          id="diag-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDiagModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-primary-container/60 backdrop-blur-sm"
        >
          <div className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl shadow-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">shield</span>
                <h3 className="font-display text-base font-bold text-on-surface">
                  Why This Was Stopped
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close details"
                onClick={() => setDiagModalOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-3 text-xs sm:text-sm text-on-surface">
              <div className="p-3.5 rounded-xl bg-surface-container-low flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Device Safety</span>
                  <span className="font-semibold text-emerald-800">Safe &amp; Protected</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">What Happened</span>
                  <span className="font-semibold text-on-surface">Blocked Before Opening</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Action Needed</span>
                  <span className="font-semibold text-secondary">None — Handled for You</span>
                </div>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                AgeGuard stopped this file or unsafe website before it could open on your child&apos;s
                device. No harm was done and no settings were changed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDiagModalOpen(false)}
              className="w-full py-2.5 min-h-[44px] rounded-xl bg-primary-container text-on-primary text-xs font-semibold shadow-sm active:scale-95 transition-transform cursor-pointer"
            >
              Got It
            </button>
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
        confirmLabel={confirmPlaylistAction?.decision === 'allowed' ? 'Allow' : 'Keep Blocked'}
        cancelLabel="Cancel"
        destructive={confirmPlaylistAction?.decision === 'blocked'}
        onConfirm={handleConfirmPlaylistDecision}
        onCancel={() => setConfirmPlaylistAction(null)}
      />

      {/* Unified Bottom Sticky Navigation Bar */}
      <NavigationBar activeTab="activity" elementType="anchor" />
    </div>
  );
};
