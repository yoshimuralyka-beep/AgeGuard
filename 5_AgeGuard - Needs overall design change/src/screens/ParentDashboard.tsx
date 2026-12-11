import React, { useMemo, useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContentCheckerCard } from '../components/ContentCheckerCard';
import { EmptyState } from '../components/EmptyState';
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
    window.setTimeout(() => {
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
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      {/* Unified Top Sticky Header */}
      <AppHeader
        title="AgeGuard"
        subtitle="Family Safety"
        profileButtonId="profileHeaderBtn"
      />

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden pb-10 bg-background scroll-smooth">
        <div className="max-w-5xl mx-auto w-full px-5 sm:px-6 lg:px-8 pt-5 space-y-6">
          {/* 1. Greeting & Clear Protection Status */}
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
                  ? 'Internet is paused on child devices right now.'
                  : childList.length === 0
                  ? 'Your parent account is ready. Add a child to begin.'
                  : 'All family safety protections are turned on and working.'}
              </p>
            </div>
            <button
              id="systemStatusBadgeBtn"
              type="button"
              onClick={() =>
                showToast(
                  childList.length > 0
                    ? `Protection is active for ${childList.length} ${childNoun}.`
                    : 'Protection rules are ready for your first child profile.',
                  'verified_user',
                  'success'
                )
              }
              title="Protection status"
              className="flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-full bg-[#EAF5F1] border border-[#B8DFD1] text-[#36866B] text-xs font-semibold hover:brightness-95 active:scale-95 transition-all cursor-pointer shrink-0"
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

          {/* Hero Protection Card */}
          <div
            className={`relative overflow-hidden rounded-2xl p-5 md:p-6 shadow-md transition-colors ${
              netPaused ? 'bg-[#491515] text-white' : 'bg-primary text-white'
            }`}
          >
            <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#70B7AA]/15 blur-2xl pointer-events-none" />
            <div className="flex items-start justify-between relative z-10 gap-4">
              <div className="space-y-1.5 max-w-[82%]">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#70B7AA]">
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
                    ? childList.length > 0
                      ? `Internet is turned off for all ${childList.length} ${childNoun}`
                      : 'Family internet is paused right now'
                    : childList.length === 0
                    ? 'Ready to protect your family'
                    : `All ${childList.length} ${
                        childList.length === 1 ? 'child is' : 'children are'
                      } protected today`}
                </h2>
                <p className="text-xs md:text-sm text-[#D6E3F0] leading-relaxed">
                  {netPaused
                    ? 'Your children cannot browse websites or open online games until you turn internet back on below.'
                    : childList.length === 0
                    ? 'Add your first child profile below to set age limits, safe web filters, and daily screen time.'
                    : anyDeviceLocked
                    ? 'Age filters are active, and a child device is currently locked by you.'
                    : 'Your children’s age limits, safe web search, and app blockers are turned on.'}
                </p>
              </div>
              <div className="relative flex items-center justify-center w-14 h-14 rounded-xl bg-white/10 text-[#70B7AA] shrink-0">
                <span
                  className="material-symbols-outlined text-[34px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {netPaused ? 'pause_circle' : 'verified_user'}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[#D6E3F0] text-xs font-medium">
              <button
                id="syncTelemetryBtn"
                type="button"
                onClick={handleSync}
                className="flex items-center gap-1.5 hover:text-[#70B7AA] active:scale-95 transition-all cursor-pointer min-h-[44px]"
              >
                <span
                  id="syncTelemetryIcon"
                  className={`material-symbols-outlined text-[16px] text-[#70B7AA] ${
                    syncing ? 'animate-spin' : ''
                  }`}
                >
                  sync
                </span>
                <span id="syncTelemetryLabel">{lastSyncedLabel}</span>
              </button>
              <span className="text-[11px] text-white/75 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">info</span>
                {guardianAccount.isDemoAccount && childList.length > 0
                  ? 'Sample family data · Local preview'
                  : 'Saved on this device'}
              </span>
            </div>
          </div>

          {/* Quick Shortcuts Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate('profiles', 'push')}
              className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-3 sm:p-4 text-left shadow-xs hover:shadow-sm transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#EAF0F6] text-primary flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[20px]">group</span>
              </div>
              <span className="block font-display text-sm font-bold text-on-surface">
                Children
              </span>
              <span className="block text-[11px] text-on-surface-variant">
                {childList.length} {childList.length === 1 ? 'profile' : 'profiles'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('activity', 'push')}
              className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-3 sm:p-4 text-left shadow-xs hover:shadow-sm transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#EEF8F6] text-[#1F6E61] flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[20px]">timeline</span>
              </div>
              <span className="block font-display text-sm font-bold text-on-surface">
                Activity
              </span>
              <span className="block text-[11px] text-on-surface-variant">
                {activities.length} {activities.length === 1 ? 'event' : 'events'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('settings', 'push')}
              className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-3 sm:p-4 text-left shadow-xs hover:shadow-sm transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-surface-container-low text-primary flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[20px]">tune</span>
              </div>
              <span className="block font-display text-sm font-bold text-on-surface">
                Settings
              </span>
              <span className="block text-[11px] text-on-surface-variant">
                Safety &amp; PIN
              </span>
            </button>
          </div>

          {/* 2. Permission Request Card (when a child exists) */}
          {Boolean(mayaProfile) &&
            (mayaRequestStatus === 'pending' ? (
              <div
                id="urgentAlertCard"
                className="rounded-2xl p-4 sm:p-5 bg-[#FDF5E7] border border-[#F0D5A6] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    id="alertIconBox"
                    className="w-11 h-11 rounded-xl bg-[#FAE8C8] text-[#C58A35] flex items-center justify-center shrink-0"
                  >
                    <span id="alertIcon" className="material-symbols-outlined text-[22px]">
                      pending_actions
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#FAE8C8] text-[#5C3C10] text-[11px] font-bold mb-1">
                      <span className="material-symbols-outlined text-[13px]">schedule</span>
                      <span>Waiting for Your Approval</span>
                    </div>
                    <p id="alertTitle" className="text-sm font-bold text-on-surface">
                      {mayaProfile.name.split(' ')[0]} asked to watch a YouTube Kids channel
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
                  className="shrink-0 px-5 py-2.5 min-h-[44px] rounded-xl bg-primary text-white hover:bg-inverse-surface font-semibold text-xs sm:text-sm active:scale-95 transition-all shadow-sm cursor-pointer whitespace-nowrap"
                >
                  Review Request
                </button>
              </div>
            ) : (
              <div
                id="urgentAlertCard"
                className="rounded-2xl p-4 bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-3 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF5F1] text-[#36866B] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                  </div>
                  <div className="min-w-0">
                    <p id="alertTitle" className="text-xs sm:text-sm font-bold text-on-surface">
                      No requests waiting right now
                    </p>
                    <p id="alertDesc" className="text-xs text-on-surface-variant truncate">
                      {mayaRequestStatus === 'approved_30m'
                        ? `${mayaProfile.name.split(' ')[0]} has 30 mins for "Cosmic Crafting"`
                        : mayaRequestStatus === 'whitelisted'
                        ? `"Cosmic Crafting" is allowed for ${mayaProfile.name.split(' ')[0]}`
                        : `You declined "Cosmic Crafting" for ${mayaProfile.name.split(' ')[0]}`}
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
                  className="shrink-0 px-3.5 py-2 min-h-[40px] rounded-xl bg-surface-container-low border border-outline-variant text-on-surface hover:bg-surface-container font-semibold text-xs cursor-pointer"
                >
                  Change Decision
                </button>
              </div>
            ))}

          {/* Dynamic Pending Activity / Child Mode Requests */}
          {pendingChildActivities.length > 0 && (
            <div className="rounded-2xl p-4 sm:p-5 bg-[#FDF5E7] border border-[#F0D5A6] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#FAE8C8] text-[#C58A35] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">mark_email_unread</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#FAE8C8] text-[#5C3C10] text-[11px] font-bold mb-1">
                    <span className="material-symbols-outlined text-[13px]">schedule</span>
                    <span>
                      {pendingChildActivities.length}{' '}
                      {pendingChildActivities.length === 1
                        ? 'Child Request Waiting'
                        : 'Child Requests Waiting'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-on-surface">
                    {pendingChildActivities[0].childName} asked for &quot;
                    {pendingChildActivities[0].title}&quot;
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {pendingChildActivities.length > 1
                      ? `Plus ${pendingChildActivities.length - 1} more pending request${
                          pendingChildActivities.length - 1 === 1 ? '' : 's'
                        } in Activity History.`
                      : `${pendingChildActivities[0].category} · Review and allow or block anytime.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('activity', 'push')}
                className="shrink-0 px-5 py-2.5 min-h-[44px] rounded-xl bg-primary text-white hover:bg-inverse-surface font-semibold text-xs sm:text-sm active:scale-95 transition-all shadow-sm cursor-pointer whitespace-nowrap"
              >
                Review in Activity
              </button>
            </div>
          )}

          {/* 3. Your Children Section */}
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
              {childList.length > 0 && (
                <button
                  id="manageProfilesBtn"
                  type="button"
                  onClick={() => {
                    setSelectedChild(childList[0]?.id || '');
                    navigate('profiles', 'push');
                  }}
                  className="text-xs font-semibold text-[#1F6E61] hover:text-on-surface active:scale-95 transition-all flex items-center gap-1 min-h-[40px] px-3 rounded-xl bg-surface-container-low border border-outline-variant hover:bg-surface-container cursor-pointer group"
                >
                  <span>Manage All Children</span>
                  <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform">
                    chevron_right
                  </span>
                </button>
              )}
            </div>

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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      className="profile-card rounded-2xl bg-surface-container-lowest p-4 space-y-4 shadow-sm cursor-pointer hover:shadow-md active:scale-[0.99] transition-all border border-outline-variant"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-surface-container-low shrink-0">
                            <SafeImage
                              src={child.photoUri || child.avatar}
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
                            <span className="text-xs text-[#1F6E61] font-semibold block truncate">
                              {child.tier}
                            </span>
                            {(pairedDevice || extraMins > 0) && (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                {pairedDevice && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAF0F6] text-primary text-[11px] font-bold">
                                    <span className="material-symbols-outlined text-[13px]">
                                      qr_code_2
                                    </span>
                                    Paired ({pairedDevice.shortCode})
                                  </span>
                                )}
                                {extraMins > 0 && (
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#EEF8F6] border border-[#C6E8E2] text-[#1F6E61] text-[11px] font-bold tabular-nums">
                                    +{extraMins}m extra
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                            isLocked
                              ? 'bg-[#FCEEEE] text-[#C65B5B] border border-[#EDC1C1]'
                              : 'bg-[#EAF5F1] text-[#36866B] border border-[#B8DFD1]'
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
                        <div className="w-full h-2.5 rounded-full bg-surface-container-low overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              child.id === 'Maya' ? 'bg-[#70B7AA]' : 'bg-primary'
                            }`}
                            style={{ width: `${child.screenTimePct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs text-on-surface-variant">
                        {hasPending ? (
                          <span
                            id={child.id === 'Maya' ? 'mayaPendingText' : undefined}
                            className="flex items-center gap-1 text-[#C58A35] font-semibold"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              pending_actions
                            </span>
                            {childPendingCount}{' '}
                            {childPendingCount === 1 ? 'request' : 'requests'} waiting ·{' '}
                            {child.linkedAccounts.length} accounts
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[#1F6E61] font-medium tabular-nums">
                            <span className="material-symbols-outlined text-[16px]">shield</span>
                            {child.linkedAccounts.length} connected{' '}
                            {child.linkedAccounts.length === 1 ? 'account' : 'accounts'}
                          </span>
                        )}
                        <span className="text-[#1F6E61] font-semibold flex items-center gap-0.5 shrink-0">
                          Manage
                          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Content Suitability & Saved Rules Checker */}
          <ContentCheckerCard />

          {/* Quick Safety Controls & Live Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Quick Safety Controls */}
            <section className="lg:col-span-5 space-y-3">
              <div>
                <h3 className="font-display text-lg font-bold text-on-surface">
                  Quick Safety Controls
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Applies across protected family profiles.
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
                  className="text-left cursor-pointer select-none rounded-2xl bg-surface-container-lowest p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 shadow-sm min-h-[104px] lg:min-h-[72px] active:scale-[0.99] transition-all border border-outline-variant hover:border-primary/40"
                >
                  <div className="flex items-center justify-between lg:justify-start lg:gap-3 w-full">
                    <span
                      id="tamperLockIcon"
                      className={`material-symbols-outlined text-[24px] transition-colors ${
                        tamperLockArmed ? 'text-[#1F6E61]' : 'text-on-surface-variant'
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
                        tamperLockArmed ? 'bg-[#1F6E61]' : 'bg-outline-variant'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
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
                        tamperLockArmed ? 'text-[#1F6E61]' : 'text-on-surface-variant'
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
                  className="text-left cursor-pointer select-none rounded-2xl bg-surface-container-lowest p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 shadow-sm min-h-[104px] lg:min-h-[72px] active:scale-[0.99] transition-all border border-outline-variant hover:border-primary/40"
                >
                  <div className="flex items-center justify-between lg:justify-start lg:gap-3 w-full">
                    <span
                      id="bedtimeLockIcon"
                      className={`material-symbols-outlined text-[24px] transition-colors ${
                        bedtimeActive ? 'text-primary' : 'text-on-surface-variant'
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
                        bedtimeActive ? 'bg-primary' : 'bg-outline-variant'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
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
                        bedtimeActive ? 'text-primary' : 'text-on-surface-variant'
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
                    netPaused ? 'bg-[#C65B5B] text-white' : 'bg-primary text-white'
                  }`}
                >
                  <div className="flex items-center justify-between lg:justify-start lg:gap-3 w-full">
                    <span
                      id="pauseInternetIcon"
                      className={`material-symbols-outlined text-[24px] ${
                        netPaused ? 'text-white' : 'text-[#70B7AA]'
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
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold lg:ml-auto shrink-0 ${
                        netPaused ? 'bg-white text-[#C65B5B]' : 'bg-white/15 text-white'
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
                        netPaused ? 'text-white/95' : 'text-[#D6E3F0]'
                      }`}
                    >
                      {netPaused ? 'Tap to Restore' : 'Tap to Pause'}
                    </span>
                  </div>
                </button>
              </div>
            </section>

            {/* Real Family Safety Summary & Recent Activity */}
            <section className="lg:col-span-7 rounded-2xl bg-surface-container-lowest p-4 md:p-5 space-y-4 shadow-sm border border-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-on-surface">
                    Family Safety Summary
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Live counts from your current activity log
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('activity', 'push')}
                  className="px-3 py-1.5 min-h-[38px] rounded-xl bg-[#EAF0F6] text-primary hover:brightness-95 text-xs font-semibold active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  Open Log
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 tabular-nums">
                <button
                  type="button"
                  onClick={() => navigate('activity', 'push')}
                  className="text-left p-3 rounded-xl bg-[#FCEEEE] border border-[#EDC1C1] hover:brightness-97 transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#C65B5B] flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">block</span>
                    Blocked
                  </span>
                  <div className="mt-1">
                    <span className="font-display text-xl font-bold text-on-surface">
                      {summaryCounts.blocked}
                    </span>
                    <span className="block text-[11px] text-[#8E3333] font-medium">
                      items stopped
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('activity', 'push')}
                  className="text-left p-3 rounded-xl bg-[#EAF5F1] border border-[#B8DFD1] hover:brightness-97 transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#36866B] flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span>
                    Allowed
                  </span>
                  <div className="mt-1">
                    <span className="font-display text-xl font-bold text-on-surface">
                      {summaryCounts.allowed}
                    </span>
                    <span className="block text-[11px] text-[#2A6B55] font-medium">
                      safe checks
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('activity', 'push')}
                  className="text-left p-3 rounded-xl bg-[#FDF5E7] border border-[#F0D5A6] hover:brightness-97 transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#C58A35] flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">schedule</span>
                    Waiting
                  </span>
                  <div className="mt-1">
                    <span className="font-display text-xl font-bold text-on-surface">
                      {summaryCounts.pending}
                    </span>
                    <span className="block text-[11px] text-[#7C5218] font-medium">
                      need review
                    </span>
                  </div>
                </button>
              </div>

              <div className="pt-3 border-t border-outline-variant space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-on-surface">
                    Recent Activity
                  </h4>
                  {activities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => navigate('activity', 'push')}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      See all
                    </button>
                  )}
                </div>

                {recentActivities.length === 0 ? (
                  <EmptyState
                    icon="history"
                    title="No recent activity yet"
                    description="Safety checks, website blocks, and parent decisions will appear here."
                    compact
                  />
                ) : (
                  <div className="space-y-2">
                    {recentActivities.map((item) => {
                      const isBlocked = item.status === 'blocked';
                      const isPending = item.status === 'pending';
                      const badgeCls = isBlocked
                        ? 'bg-[#FCEEEE] text-[#C65B5B]'
                        : isPending
                        ? 'bg-[#FDF5E7] text-[#C58A35]'
                        : 'bg-[#EAF5F1] text-[#36866B]';
                      const statusLabel = isBlocked
                        ? 'Blocked'
                        : isPending
                        ? 'Pending Approval'
                        : 'Approved';

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigate('activity', 'push')}
                          className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl bg-surface-container-low border border-outline-variant hover:border-primary/40 transition-all cursor-pointer"
                        >
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${badgeCls}`}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {item.icon}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-on-surface truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-on-surface-variant truncate">
                              {item.childName} · {item.timestamp}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-md text-[10.5px] font-bold shrink-0 ${badgeCls}`}
                          >
                            {statusLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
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
          className="fixed inset-0 bg-[#23466D]/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            id="reviewModalContent"
            className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl border-t sm:border border-outline-variant"
          >
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FDF5E7] flex items-center justify-center text-[#C58A35]">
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
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="bg-surface-container-low rounded-xl p-4 space-y-2">
              <div className="flex justify-between items-start gap-2">
                <span className="text-xs font-bold text-on-surface">YouTube Kids Channel</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#FAE8C8] text-[#5C3C10]">
                  {mayaRequestStatus === 'pending' ? 'Waiting for you' : 'Already decided'}
                </span>
              </div>
              <p className="text-sm font-semibold text-on-surface">
                &quot;Cosmic Crafting&quot; · Ep. 14 DIY Nebula Lanterns
              </p>
              <div className="flex items-center gap-1.5 text-[#36866B] text-xs pt-1 font-medium">
                <span className="material-symbols-outlined text-[16px]">verified</span>
                <span>Kids science &amp; craft channel · Suitable for ages 6+</span>
              </div>
            </div>

            {confirmRequestChoice ? (
              <div className="p-4 rounded-xl bg-[#FDF5E7] border border-[#F0D5A6] space-y-3 pb-safe">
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
                    className="flex-1 py-2.5 min-h-[44px] rounded-xl bg-white border border-outline-variant text-xs font-semibold text-on-surface cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRequestDecision(confirmRequestChoice)}
                    className={`flex-1 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-white cursor-pointer ${
                      confirmRequestChoice === 'denied'
                        ? 'bg-[#C65B5B] hover:brightness-95'
                        : 'bg-primary hover:bg-inverse-surface'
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
                  className="w-full py-3 min-h-[46px] rounded-xl bg-primary text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all hover:bg-inverse-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">timer</span>
                  Allow for 30 Minutes Only
                </button>
                <button
                  id="allowChannelBtn"
                  type="button"
                  onClick={() => setConfirmRequestChoice('whitelisted')}
                  className="w-full py-3 min-h-[46px] rounded-xl bg-[#1F6E61] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all hover:opacity-95 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  Always Allow This Channel
                </button>
                <button
                  id="denyRequestBtn"
                  type="button"
                  onClick={() => setConfirmRequestChoice('denied')}
                  className="w-full py-3 min-h-[46px] rounded-xl bg-[#FCEEEE] border border-[#EDC1C1] text-[#C65B5B] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all hover:brightness-97 cursor-pointer"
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
