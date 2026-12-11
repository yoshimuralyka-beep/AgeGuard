import React, { useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContentCheckerCard } from '../components/ContentCheckerCard';
import { NavigationBar } from '../components/NavigationBar';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

type PendingControlConfirm =
  | { type: 'tamper'; nextArmed: boolean }
  | { type: 'bedtime'; nextActive: boolean }
  | { type: 'internet'; nextPaused: boolean }
  | null;

export const ParentDashboard: React.FC = () => {
  const {
    navigate,
    setSelectedChild,
    childProfiles,
    guardianAccount,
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
    pushActivity,
    removeActivityById,
    ensureParentAuthorized,
    showToast,
  } = useApp();

  const childList = Object.values(childProfiles);
  const mayaProfile = childProfiles.Maya || childList[0];

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [confirmRequestChoice, setConfirmRequestChoice] = useState<
    'approved_30m' | 'whitelisted' | 'denied' | null
  >(null);
  const [pendingControl, setPendingControl] = useState<PendingControlConfirm>(null);

  const [syncing, setSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState('Checked 2 mins ago');
  const [summaryFilterIdx, setSummaryFilterIdx] = useState(0);

  const summaryRanges = [
    { label: 'Today', blocked: '3', hours: '2.5 hrs', safetyLabel: 'All Safe' },
    { label: 'Past 7 Days', blocked: '19', hours: '16.4 hrs', safetyLabel: 'All Safe' },
    { label: 'Past 30 Days', blocked: '74', hours: '68.0 hrs', safetyLabel: 'All Safe' },
  ];
  const currentSummary = summaryRanges[summaryFilterIdx];

  const hourlyBars = [
    { label: '8 AM', pct: 20, detail: '8 AM: 12 mins on school apps' },
    { label: '9 AM', pct: 15, detail: '9 AM: 9 mins on school portal' },
    { label: '10 AM', pct: 10, detail: '10 AM: 6 mins light activity' },
    { label: '11 AM', pct: 25, detail: '11 AM: 15 mins reading & math' },
    { label: '12 PM', pct: 40, detail: '12 PM: 24 mins lunch video break' },
    { label: '2 PM', pct: 75, detail: '2 PM: 45 mins on Khan Academy' },
    { label: '4 PM', pct: 90, detail: '4 PM: 54 mins homework & games' },
    { label: '5 PM', pct: 60, detail: '5 PM: 36 mins supervised play' },
    { label: '6 PM', pct: 35, detail: '6 PM: 21 mins family reading' },
    { label: 'Now', pct: 15, detail: 'Right now: 9 mins active' },
  ];

  const handleSync = () => {
    setSyncing(true);
    setLastSyncedLabel('Checking devices...');
    window.setTimeout(() => {
      setSyncing(false);
      setLastSyncedLabel('Updated just now');
      showToast('All child devices are up to date and protected', 'cloud_done', 'success');
    }, 600);
  };

  const applyRequestDecision = (status: 'approved_30m' | 'whitelisted' | 'denied') => {
    if (!ensureParentAuthorized()) return;
    const prevStatus = mayaRequestStatus;
    const prevRead = notificationsRead;
    const mayaFirst = mayaProfile.name.split(' ')[0];

    setMayaRequestStatus(status);
    setNotificationsRead(true);
    setConfirmRequestChoice(null);
    setReviewModalOpen(false);

    const createdActivityId = pushActivity({
      title: 'YouTube Kids: Cosmic Crafting',
      category: 'Permission Decision',
      childId: mayaProfile.id,
      childName: mayaFirst,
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
        ? `Allowed "Cosmic Crafting" for ${mayaFirst} (30 mins).`
        : status === 'whitelisted'
        ? `"Cosmic Crafting" saved as allowed for ${mayaFirst}.`
        : `Request declined for ${mayaFirst}.`;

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
      const prev = tamperLockArmed;
      const next = pendingControl.nextArmed;
      setTamperLockArmed(next);
      setPendingControl(null);
      showToast(
        next
          ? 'Settings protection turned on.'
          : 'Settings protection turned off.',
        next ? 'lock_person' : 'lock_open_right',
        next ? 'success' : 'default',
        {
          label: 'UNDO',
          onUndo: () => {
            setTamperLockArmed(prev);
            showToast(
              `Settings protection restored to ${prev ? 'On' : 'Off'}.`,
              'undo',
              'success'
            );
          },
        }
      );
      return;
    }

    if (pendingControl.type === 'bedtime') {
      const prev = bedtimeActive;
      const next = pendingControl.nextActive;
      setBedtimeActive(next);
      setPendingControl(null);
      showToast(
        next
          ? 'Bedtime Mode turned on now.'
          : 'Bedtime Mode returned to 8:30 PM schedule.',
        'nights_stay',
        'success',
        {
          label: 'UNDO',
          onUndo: () => {
            setBedtimeActive(prev);
            showToast('Previous Bedtime Mode setting restored.', 'undo', 'success');
          },
        }
      );
      return;
    }

    if (pendingControl.type === 'internet') {
      const prev = netPaused;
      const next = pendingControl.nextPaused;
      setNetPaused(next);
      setPendingControl(null);
      showToast(
        next
          ? 'Family internet paused.'
          : 'Family internet turned back on.',
        next ? 'wifi_off' : 'wifi',
        next ? 'danger' : 'success',
        {
          label: 'UNDO',
          onUndo: () => {
            setNetPaused(prev);
            showToast(
              prev ? 'Internet pause restored.' : 'Internet connection restored.',
              'undo',
              'success'
            );
          },
        }
      );
    }
  };

  const guardianFirstName = guardianAccount.name.split(' ')[0];
  const anyDeviceLocked = Object.values(lockedChildren).some(Boolean);

  return (
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      {/* Unified Top Sticky Header */}
      <AppHeader
        title="AgeGuard"
        subtitle="Family Safety"
        profileButtonId="profileHeaderBtn"
      />

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden pb-10 bg-surface scroll-smooth">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
          {/* 1. Greeting & Clear Answer: "Is my child protected?" */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
                Hello, {guardianFirstName}
              </h1>
              <p
                id="systemStatusText"
                className="text-xs sm:text-sm text-on-surface-variant font-medium mt-0.5"
              >
                {netPaused
                  ? 'Internet is paused on all child devices right now.'
                  : 'All family safety protections are turned on and working.'}
              </p>
            </div>
            <button
              id="systemStatusBadgeBtn"
              type="button"
              onClick={() =>
                showToast(
                  `Protection is active for ${childList.length} ${
                    childList.length === 1 ? 'child' : 'children'
                  }.`,
                  'verified_user',
                  'success'
                )
              }
              title="Protection status"
              className="flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                verified_user
              </span>
              <span className="hidden sm:inline">Protected</span>
            </button>
          </div>

          {/* Question 1 Card: Is my child protected? */}
          <div
            className={`relative overflow-hidden rounded-2xl p-5 md:p-6 shadow-md transition-colors ${
              netPaused
                ? 'bg-red-950 text-white'
                : 'bg-primary-container text-on-primary'
            }`}
          >
            <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-on-tertiary-container/15 blur-2xl pointer-events-none" />
            <div className="flex items-start justify-between relative z-10 gap-4">
              <div className="space-y-1.5 max-w-[82%]">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-tertiary-fixed-dim">
                  <span
                    className="material-symbols-outlined text-[16px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {netPaused ? 'wifi_off' : 'shield'}
                  </span>
                  <span>
                    {netPaused ? 'Internet Paused by You' : 'Protection Turned On'}
                  </span>
                </div>
                <h2 className="font-display text-lg md:text-xl font-semibold text-white">
                  {netPaused
                    ? `Internet is turned off for all ${childList.length} children`
                    : `All ${childList.length} ${
                        childList.length === 1 ? 'child is' : 'children are'
                      } protected today`}
                </h2>
                <p className="text-xs md:text-sm text-on-primary-container leading-relaxed">
                  {netPaused
                    ? 'Your children cannot browse websites or open online games until you turn internet back on below.'
                    : anyDeviceLocked
                    ? 'Age filters are active, and one child device is currently locked by you.'
                    : 'Your children’s age limits, safe web search, and app blockers are turned on.'}
                </p>
              </div>
              <div className="relative flex items-center justify-center w-14 h-14 rounded-xl bg-white/10 text-tertiary-fixed-dim shrink-0">
                <span
                  className="material-symbols-outlined text-[34px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {netPaused ? 'pause_circle' : 'verified_user'}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-on-primary-container text-xs font-medium">
              <button
                id="syncTelemetryBtn"
                type="button"
                onClick={handleSync}
                className="flex items-center gap-1.5 hover:text-tertiary-fixed-dim active:scale-95 transition-all cursor-pointer min-h-[36px]"
              >
                <span
                  id="syncTelemetryIcon"
                  className={`material-symbols-outlined text-[16px] text-tertiary-fixed-dim ${
                    syncing ? 'animate-spin' : ''
                  }`}
                >
                  sync
                </span>
                <span id="syncTelemetryLabel">{lastSyncedLabel}</span>
              </button>
              <span className="text-[11px] text-white/75 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">info</span>
                Sample family data shown for preview
              </span>
            </div>
          </div>

          {/* 2. Clear Answer: "Are there any requests that need my attention?" */}
          {mayaRequestStatus === 'pending' ? (
            <div
              id="urgentAlertCard"
              className="rounded-2xl p-4 sm:p-5 bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  id="alertIconBox"
                  className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0"
                >
                  <span id="alertIcon" className="material-symbols-outlined text-[22px]">
                    pending_actions
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-200/70 text-amber-950 text-[11px] font-bold mb-1">
                    <span className="material-symbols-outlined text-[13px]">schedule</span>
                    <span>Waiting for Your Approval</span>
                  </div>
                  <p id="alertTitle" className="text-sm font-bold text-on-surface">
                    {mayaProfile?.name.split(' ')[0] || 'Maya'} asked to watch a YouTube Kids channel
                  </p>
                  <p id="alertDesc" className="text-xs text-on-surface-variant mt-0.5">
                    Channel: &quot;Cosmic Crafting&quot; (Science &amp; DIY crafts) · Asked 12 mins ago
                  </p>
                </div>
              </div>
              <button
                id="reviewRequestBtn"
                type="button"
                onClick={() => {
                  if (!ensureParentAuthorized()) return;
                  setConfirmRequestChoice(null);
                  setReviewModalOpen(true);
                }}
                className="shrink-0 px-5 py-2.5 min-h-[44px] rounded-xl bg-primary-container text-on-primary hover:bg-inverse-surface font-semibold text-xs sm:text-sm active:scale-95 transition-all shadow-sm cursor-pointer whitespace-nowrap"
              >
                Review Request
              </button>
            </div>
          ) : (
            <div
              id="urgentAlertCard"
              className="rounded-2xl p-4 bg-surface-container-lowest border border-surface-container/70 flex items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">check_circle</span>
                </div>
                <div className="min-w-0">
                  <p id="alertTitle" className="text-xs sm:text-sm font-bold text-on-surface">
                    No requests waiting right now
                  </p>
                  <p id="alertDesc" className="text-xs text-on-surface-variant truncate">
                    {mayaRequestStatus === 'approved_30m'
                      ? `${mayaProfile?.name.split(' ')[0] || 'Maya'} has 30 mins for "Cosmic Crafting"`
                      : mayaRequestStatus === 'whitelisted'
                      ? `"Cosmic Crafting" is allowed for ${mayaProfile?.name.split(' ')[0] || 'Maya'}`
                      : `You declined "Cosmic Crafting" for ${mayaProfile?.name.split(' ')[0] || 'Maya'}`}
                  </p>
                </div>
              </div>
              <button
                id="reviewRequestBtn"
                type="button"
                onClick={() => {
                  if (!ensureParentAuthorized()) return;
                  setConfirmRequestChoice(null);
                  setReviewModalOpen(true);
                }}
                className="shrink-0 px-3.5 py-2 min-h-[40px] rounded-xl bg-surface-container text-on-surface hover:bg-surface-container-high font-semibold text-xs cursor-pointer"
              >
                Change Decision
              </button>
            </div>
          )}

          {/* 3. Clear Answer: "How do I manage my child's settings?" */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-on-surface">
                  Your Children
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Tap a child to change their age limits, allowed apps, or screen time.
                </p>
              </div>
              <button
                id="manageProfilesBtn"
                type="button"
                onClick={() => {
                  setSelectedChild(childList[0]?.id || 'Leo');
                  navigate('profiles', 'push');
                }}
                className="text-xs font-semibold text-secondary hover:text-on-surface active:scale-95 transition-all flex items-center gap-1 min-h-[40px] px-3 rounded-xl bg-surface-container-low hover:bg-surface-container cursor-pointer group"
              >
                <span>Manage All Children</span>
                <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform">
                  chevron_right
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {childList.map((child) => {
                const firstName = child.name.split(' ')[0];
                const isLocked = Boolean(lockedChildren[child.id]);
                const hasPending =
                  child.id === 'Maya' && mayaRequestStatus === 'pending';

                return (
                  <div
                    key={child.id}
                    data-child={child.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedChild(child.id);
                      navigate('profiles', 'push');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedChild(child.id);
                        navigate('profiles', 'push');
                      }
                    }}
                    className="profile-card rounded-2xl bg-surface-container-lowest p-4 space-y-4 shadow-sm cursor-pointer hover:shadow-md active:scale-[0.99] transition-all border border-surface-container/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-surface-container shrink-0">
                          <SafeImage
                            src={child.avatar}
                            alt={child.name}
                            className="w-full h-full object-cover"
                            fallbackInitials={child.initials}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-base font-bold text-on-surface truncate">
                              {firstName}
                            </span>
                            <span className="text-xs text-on-surface-variant tabular-nums">
                              Age {child.age} · {child.grade}
                            </span>
                          </div>
                          <span className="text-xs text-secondary font-semibold block truncate">
                            {child.tier}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                          isLocked
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {isLocked ? 'lock' : 'check_circle'}
                        </span>
                        <span>{isLocked ? 'Locked' : 'Protected'}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs tabular-nums">
                        <span className="text-on-surface-variant">Screen time today</span>
                        <span className="text-on-surface font-semibold">
                          {child.screenTimeUsedLabel}{' '}
                          <span className="text-on-surface-variant font-normal">
                            of {child.screenTimeLimitLabel}
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            child.id === 'Maya' ? 'bg-secondary' : 'bg-on-tertiary-container'
                          }`}
                          style={{ width: `${child.screenTimePct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs text-on-surface-variant">
                      {hasPending ? (
                        <span
                          id="mayaPendingText"
                          className="flex items-center gap-1 text-amber-800 font-semibold"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            pending_actions
                          </span>
                          1 request waiting · {child.linkedAccounts.length} accounts
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-on-tertiary-container font-medium tabular-nums">
                          <span className="material-symbols-outlined text-[16px]">shield</span>
                          {child.linkedAccounts.length} connected{' '}
                          {child.linkedAccounts.length === 1 ? 'account' : 'accounts'}
                        </span>
                      )}
                      <span className="text-secondary font-semibold flex items-center gap-0.5 shrink-0">
                        Manage
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Content Suitability & Saved Rules Checker */}
          <ContentCheckerCard />

          {/* Quick Safety Controls & Today's Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Quick Safety Controls (All require parent confirmation + provide Undo) */}
            <section className="lg:col-span-5 space-y-3">
              <div>
                <h3 className="font-display text-lg font-bold text-on-surface">
                  Quick Safety Controls
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Applies to all devices in your home.
                </p>
              </div>
              <div className="grid grid-cols-1 min-[380px]:grid-cols-3 lg:grid-cols-1 gap-2.5">
                <button
                  id="tamperLockCard"
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingControl({ type: 'tamper', nextArmed: !tamperLockArmed });
                  }}
                  className="text-left cursor-pointer select-none rounded-2xl bg-surface-container-lowest p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 shadow-sm min-h-[104px] lg:min-h-[72px] active:scale-[0.99] transition-all border border-surface-container/70 hover:border-surface-container-highest"
                >
                  <div className="flex items-center justify-between lg:justify-start lg:gap-3 w-full">
                    <span
                      id="tamperLockIcon"
                      className={`material-symbols-outlined text-[24px] transition-colors ${
                        tamperLockArmed ? 'text-on-tertiary-container' : 'text-on-surface-variant'
                      }`}
                    >
                      lock_person
                    </span>
                    <div className="hidden lg:block">
                      <span className="block text-sm text-on-surface font-semibold leading-tight">
                        Protect Settings
                      </span>
                      <span className="block text-xs text-on-surface-variant mt-0.5">
                        Stops kids from changing or deleting AgeGuard
                      </span>
                    </div>
                    <div
                      id="tamperLockBtn"
                      className={`w-11 h-6 rounded-full flex items-center p-0.5 transition-colors lg:ml-auto shrink-0 ${
                        tamperLockArmed ? 'bg-on-tertiary-container' : 'bg-surface-container-highest'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-200 ${
                          tamperLockArmed ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </div>
                  <div className="lg:hidden">
                    <span className="block text-xs text-on-surface font-bold leading-tight">
                      Protect Settings
                    </span>
                    <span
                      id="tamperLockStatus"
                      className={`block text-[11px] mt-0.5 font-semibold ${
                        tamperLockArmed ? 'text-on-tertiary-container' : 'text-on-surface-variant'
                      }`}
                    >
                      {tamperLockArmed ? 'On · Protected' : 'Turned Off'}
                    </span>
                  </div>
                </button>

                <button
                  id="bedtimeLockCard"
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingControl({ type: 'bedtime', nextActive: !bedtimeActive });
                  }}
                  className="text-left cursor-pointer select-none rounded-2xl bg-surface-container-lowest p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 shadow-sm min-h-[104px] lg:min-h-[72px] active:scale-[0.99] transition-all border border-surface-container/70 hover:border-surface-container-highest"
                >
                  <div className="flex items-center justify-between lg:justify-start lg:gap-3 w-full">
                    <span
                      id="bedtimeLockIcon"
                      className={`material-symbols-outlined text-[24px] transition-colors ${
                        bedtimeActive ? 'text-on-tertiary-container' : 'text-secondary'
                      }`}
                    >
                      nights_stay
                    </span>
                    <div className="hidden lg:block">
                      <span className="block text-sm text-on-surface font-semibold leading-tight">
                        Bedtime Mode
                      </span>
                      <span className="block text-xs text-on-surface-variant mt-0.5">
                        {bedtimeActive
                          ? 'On right now — apps paused for sleep'
                          : 'Turns on automatically at 8:30 PM'}
                      </span>
                    </div>
                    <div
                      id="bedtimeLockBtn"
                      className={`w-11 h-6 rounded-full flex items-center p-0.5 transition-colors lg:ml-auto shrink-0 ${
                        bedtimeActive ? 'bg-primary-container' : 'bg-surface-container-highest'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full bg-surface-container-lowest shadow-sm transition-transform duration-200 ${
                          bedtimeActive ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </div>
                  <div className="lg:hidden">
                    <span className="block text-xs text-on-surface font-bold leading-tight">
                      Bedtime Mode
                    </span>
                    <span
                      id="bedtimeLockStatus"
                      className={`block text-[11px] mt-0.5 font-semibold ${
                        bedtimeActive ? 'text-on-tertiary-container' : 'text-on-surface-variant'
                      }`}
                    >
                      {bedtimeActive ? 'On Now' : 'At 8:30 PM'}
                    </span>
                  </div>
                </button>

                <button
                  id="pauseInternetBtn"
                  type="button"
                  onClick={() => {
                    if (!ensureParentAuthorized()) return;
                    setPendingControl({ type: 'internet', nextPaused: !netPaused });
                  }}
                  className={`rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 shadow-sm text-left active:scale-[0.99] transition-all min-h-[104px] lg:min-h-[72px] cursor-pointer ${
                    netPaused ? 'bg-error text-white' : 'bg-primary-container text-on-primary'
                  }`}
                >
                  <div className="flex items-center justify-between lg:justify-start lg:gap-3 w-full">
                    <span
                      id="pauseInternetIcon"
                      className={`material-symbols-outlined text-[24px] ${
                        netPaused ? 'text-white' : 'text-tertiary-fixed-dim'
                      }`}
                    >
                      {netPaused ? 'wifi' : 'wifi_off'}
                    </span>
                    <div className="hidden lg:block">
                      <span className="block text-sm font-semibold leading-tight">
                        {netPaused ? 'Resume Family Internet' : 'Pause All Internet'}
                      </span>
                      <span className="block text-xs text-white/80 mt-0.5">
                        {netPaused
                          ? 'Internet is off — tap to allow again'
                          : 'Stops Wi-Fi & data for dinner or homework'}
                      </span>
                    </div>
                    <span
                      id="pauseInternetDot"
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold lg:ml-auto shrink-0 ${
                        netPaused ? 'bg-white text-error' : 'bg-white/15 text-white'
                      }`}
                    >
                      {netPaused ? 'PAUSED' : 'ACTIVE'}
                    </span>
                  </div>
                  <div className="lg:hidden">
                    <span className="block text-xs font-bold leading-tight">
                      {netPaused ? 'Resume Internet' : 'Pause Internet'}
                    </span>
                    <span
                      id="pauseInternetStatus"
                      className={`block text-[11px] mt-0.5 ${
                        netPaused ? 'text-white/95' : 'text-on-primary-container'
                      }`}
                    >
                      {netPaused ? 'Tap to Restore' : 'Tap to Pause'}
                    </span>
                  </div>
                </button>
              </div>
            </section>

            {/* Today's Summary Widget */}
            <section className="lg:col-span-7 rounded-2xl bg-surface-container-lowest p-4 md:p-5 space-y-4 shadow-sm border border-surface-container/70">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-on-surface">
                    Family Safety Summary
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Easy overview of screen time and blocked items
                  </p>
                </div>
                <button
                  id="telemetryFilterBtn"
                  type="button"
                  onClick={() => {
                    const nextIdx = (summaryFilterIdx + 1) % summaryRanges.length;
                    setSummaryFilterIdx(nextIdx);
                    showToast(
                      `Showing summary for: ${summaryRanges[nextIdx].label}`,
                      'calendar_today'
                    );
                  }}
                  className="px-3 py-1.5 min-h-[38px] rounded-xl bg-surface-container text-secondary hover:text-on-surface text-xs font-semibold active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  {currentSummary.label}
                </button>
              </div>

              <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5 tabular-nums">
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      `${currentSummary.blocked} unsafe websites or apps were blocked automatically.`
                    )
                  }
                  className="text-left p-3 rounded-xl bg-red-50/70 border border-red-100 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-red-900 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">block</span>
                    Blocked
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="font-display text-xl font-bold text-on-surface">
                      {currentSummary.blocked}
                    </span>
                    <span className="text-xs text-red-800 font-medium">unsafe items</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    showToast(`Total family screen time: ${currentSummary.hours}`)
                  }
                  className="text-left p-3 rounded-xl bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">schedule</span>
                    Screen Time
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="font-display text-xl font-bold text-on-surface">
                      {currentSummary.hours}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      'All age rules and web filters are working normally.',
                      'check_circle',
                      'success'
                    )
                  }
                  className="text-left p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 hover:bg-emerald-50 transition-colors cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-emerald-900 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">verified</span>
                    Protection
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="font-display text-lg font-bold text-emerald-800">
                      {currentSummary.safetyLabel}
                    </span>
                  </div>
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs text-on-surface-variant">
                  <span>When devices were used today (tap any bar)</span>
                  <span className="tabular-nums font-medium">Busiest: 4:00 PM</span>
                </div>
                <div className="h-16 w-full flex items-end justify-between gap-1.5 pt-2">
                  {hourlyBars.map((bar) => (
                    <button
                      key={bar.label}
                      type="button"
                      title={bar.detail}
                      onClick={() => showToast(bar.detail, 'bar_chart')}
                      className={`flex-1 rounded-t transition-all cursor-pointer ${
                        bar.pct >= 90
                          ? 'bg-on-tertiary-container hover:brightness-110'
                          : bar.pct >= 60
                          ? 'bg-secondary hover:bg-on-tertiary-container'
                          : 'bg-surface-container hover:bg-secondary'
                      }`}
                      style={{ height: `${bar.pct}%` }}
                    />
                  ))}
                </div>
                <div className="flex justify-between text-[11px] text-on-surface-variant/80 pt-0.5 tabular-nums">
                  <span>8 AM</span>
                  <span>12 PM</span>
                  <span>4 PM</span>
                  <span>Now</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Review Request Modal Bottom Sheet with Confirmation Step */}
      {reviewModalOpen && mayaProfile && (
        <div
          id="reviewModalBackdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setConfirmRequestChoice(null);
              setReviewModalOpen(false);
            }
          }}
          className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            id="reviewModalContent"
            className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl border-t sm:border border-surface-container"
          >
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700">
                  <span className="material-symbols-outlined text-[22px]">smart_display</span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-on-surface">
                    Parent Permission Request
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    From {mayaProfile.name.split(' ')[0]} ({mayaProfile.device})
                  </p>
                </div>
              </div>
              <button
                id="closeModalBtn"
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setConfirmRequestChoice(null);
                  setReviewModalOpen(false);
                }}
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="bg-surface-container-low rounded-xl p-4 space-y-2">
              <div className="flex justify-between items-start gap-2">
                <span className="text-xs font-bold text-on-surface">YouTube Kids Channel</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                  {mayaRequestStatus === 'pending' ? 'Waiting for you' : 'Already decided'}
                </span>
              </div>
              <p className="text-sm font-semibold text-on-surface">
                &quot;Cosmic Crafting&quot; · Ep. 14 DIY Nebula Lanterns
              </p>
              <div className="flex items-center gap-1.5 text-emerald-800 text-xs pt-1 font-medium">
                <span className="material-symbols-outlined text-[16px]">verified</span>
                <span>Kids science &amp; craft channel · Suitable for ages 6+</span>
              </div>
            </div>

            {confirmRequestChoice ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 pb-safe">
                <p className="text-xs sm:text-sm font-bold text-on-surface">
                  Are you sure?
                </p>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {confirmRequestChoice === 'approved_30m'
                    ? `${mayaProfile.name.split(' ')[0]} will be able to watch "Cosmic Crafting" for 30 minutes, then it will lock again.`
                    : confirmRequestChoice === 'whitelisted'
                    ? `"Cosmic Crafting" will be added to ${mayaProfile.name.split(' ')[0]}'s always-allowed list.`
                    : `${mayaProfile.name.split(' ')[0]} will be told this channel is blocked for now.`}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRequestChoice(null)}
                    className="flex-1 py-2.5 min-h-[44px] rounded-xl bg-white border border-surface-container text-xs font-semibold text-on-surface cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRequestDecision(confirmRequestChoice)}
                    className={`flex-1 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-white cursor-pointer ${
                      confirmRequestChoice === 'denied'
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-primary-container hover:bg-inverse-surface'
                    }`}
                  >
                    {confirmRequestChoice === 'denied' ? 'Yes, Deny' : 'Yes, Confirm'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1 pb-safe">
                <button
                  id="approve30Btn"
                  type="button"
                  onClick={() => setConfirmRequestChoice('approved_30m')}
                  className="w-full py-3 min-h-[46px] rounded-xl bg-primary-container text-on-primary text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all hover:bg-inverse-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">timer</span>
                  Allow for 30 Minutes Only
                </button>
                <button
                  id="allowChannelBtn"
                  type="button"
                  onClick={() => setConfirmRequestChoice('whitelisted')}
                  className="w-full py-3 min-h-[46px] rounded-xl bg-on-tertiary-container text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all hover:opacity-95 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  Always Allow This Channel
                </button>
                <button
                  id="denyRequestBtn"
                  type="button"
                  onClick={() => setConfirmRequestChoice('denied')}
                  className="w-full py-3 min-h-[46px] rounded-xl bg-red-50 border border-red-200 text-error text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all hover:bg-red-100 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">block</span>
                  Say No (Keep Blocked)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Quick Parental Controls */}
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

      {/* Unified Bottom Sticky Navigation Bar */}
      <NavigationBar activeTab="dashboard" elementType="button" />
    </div>
  );
};
