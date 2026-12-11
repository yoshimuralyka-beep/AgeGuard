import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { createSampleTestQrPayload } from '../services/qrPairing';
import { PairingValidationResult } from '../types';

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

interface SimulatedAccessCheck {
  query: string;
  allowed: boolean;
  badge: string;
  headline: string;
  reason: string;
  canRequestApproval: boolean;
}

const QUICK_TEST_APPS = [
  'Khan Academy',
  'Minecraft',
  'YouTube Kids',
  'Discord',
  'TikTok',
];

const EDUCATIONAL_KEYWORDS = [
  'khan',
  'pbs',
  'duolingo',
  'national geographic',
  'scratch',
];

const SOCIAL_KEYWORDS = [
  'discord',
  'tiktok',
  'snapchat',
  'instagram',
  'reddit',
  'social-stream',
  'omegle',
];
const GAME_KEYWORDS = ['minecraft', 'roblox', 'fortnite', 'gta', 'call of duty'];

export const ChildDeviceSetupScreen: React.FC = () => {
  const {
    clearDeviceRole,
    childDevicePairing,
    activePairingTokens,
    verifyAndPairChildDevice,
    unpairChildDevice,
    childProfiles,
    guardrails,
    timeLimits,
    overrideMinutes,
    lockedChildren,
    savedContentRules,
    activities,
    netPaused,
    bedtimeActive,
    tamperLockArmed,
    guardianAccount,
    verifyPin,
    checkContentSafety,
    pushActivity,
    setNotificationsRead,
    showToast,
  } = useApp();

  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [validationResult, setValidationResult] = useState<PairingValidationResult | null>(
    null
  );
  const [testPanelOpen, setTestPanelOpen] = useState(false);
  const [pairingInfoOpen, setPairingInfoOpen] = useState(false);

  // Stage 3 Interactive Child Mode states
  const [appQuery, setAppQuery] = useState('');
  const [accessResult, setAccessResult] = useState<SimulatedAccessCheck | null>(null);
  const [requestedTitles, setRequestedTitles] = useState<Record<string, boolean>>({});
  const [disconnectConfirmOpen, setDisconnectConfirmOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<number | null>(null);

  const latestActiveToken = useMemo(() => {
    const now = Date.now();
    const list = Object.values(activePairingTokens).filter(
      (item) => item.payload.expiresAt > now
    );
    list.sort((a, b) => b.payload.issuedAt - a.payload.issuedAt);
    return list[0] || null;
  }, [activePairingTokens]);

  const pairedChildId = childDevicePairing?.childId || '';
  const pairedChild = pairedChildId ? childProfiles[pairedChildId] : undefined;
  const childFirst = (
    pairedChild?.name ||
    childDevicePairing?.childName ||
    'Child'
  ).split(' ')[0];
  const parentFirst = (
    childDevicePairing?.parentName ||
    guardianAccount.name ||
    'Parent'
  ).split(' ')[0];

  const isDeviceLocked = pairedChildId ? Boolean(lockedChildren[pairedChildId]) : false;
  const childGuardrails =
    (pairedChildId && guardrails[pairedChildId]) || {
      social: true,
      games: true,
      web: true,
      ai: true,
    };
  const childLimits =
    (pairedChildId && timeLimits[pairedChildId]) || {
      social: 30,
      games: 60,
      web: 60,
    };
  const extraMins = (pairedChildId && overrideMinutes[pairedChildId]) || 0;

  const childSavedRules = useMemo(
    () => savedContentRules.filter((r) => r.childId === pairedChildId),
    [savedContentRules, pairedChildId]
  );

  const childPendingRequests = useMemo(
    () =>
      activities.filter(
        (a) => a.childId === pairedChildId && a.status === 'pending'
      ),
    [activities, pairedChildId]
  );

  const stopWebCamera = () => {
    if (scanIntervalRef.current !== null) {
      window.clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopWebCamera();
    };
  }, []);

  const runTokenVerification = (raw: string) => {
    const res = verifyAndPairChildDevice(raw);
    setValidationResult(res);
    if (res.ok) {
      setManualInput('');
      setCameraError(null);
      setAccessResult(null);
      showToast(
        `Connected to ${res.payload?.childName || 'child'}’s profile (Local Simulation).`,
        'check_circle',
        'success'
      );
    } else {
      showToast(res.title, 'error', 'danger');
    }
  };

  const handleOpenScanner = async () => {
    setValidationResult(null);
    setCameraError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera scanning is not available in this browser view. Use the manual pairing code box below to test pairing locally.'
      );
      setTestPanelOpen(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScannerOpen(true);

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;

        if (DetectorCtor) {
          const detector = new DetectorCtor({ formats: ['qr_code'] });
          scanIntervalRef.current = window.setInterval(async () => {
            if (!videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const codes = await detector.detect(videoRef.current);
              const hit = codes.find((c) => Boolean(c.rawValue));
              if (hit?.rawValue) {
                stopWebCamera();
                setScannerOpen(false);
                runTokenVerification(hit.rawValue);
              }
            } catch {
              // Ignore transient frame read issues
            }
          }, 350);
        }
      }, 80);
    } catch {
      stopWebCamera();
      setScannerOpen(false);
      setCameraError(
        'Camera access was denied or unavailable. Retry camera permission or enter your parent’s pairing code below.'
      );
      setTestPanelOpen(true);
    }
  };

  const evaluateChildAccess = (rawTarget: string) => {
    const trimmed = rawTarget.trim();
    if (!trimmed) {
      showToast('Type an app or website name first.', 'info');
      return;
    }

    setAppQuery(trimmed);
    const q = trimmed.toLowerCase();

    if (isDeviceLocked) {
      setAccessResult({
        query: trimmed,
        allowed: false,
        badge: 'Device Locked',
        headline: `${childFirst}’s screen is locked right now`,
        reason: `${parentFirst} turned on Instant Lock from Parent Mode. Only parent-unlocked screens can open apps right now.`,
        canRequestApproval: true,
      });
      return;
    }

    if (netPaused) {
      setAccessResult({
        query: trimmed,
        allowed: false,
        badge: 'Internet Paused',
        headline: 'Family internet is paused',
        reason: `${parentFirst} paused internet access across family devices for dinner, study, or family time.`,
        canRequestApproval: true,
      });
      return;
    }

    const savedRule = childSavedRules.find(
      (r) =>
        r.name.trim().toLowerCase() === q ||
        q.includes(r.name.trim().toLowerCase()) ||
        r.name.trim().toLowerCase().includes(q)
    );
    if (savedRule) {
      if (savedRule.rule === 'allowed') {
        setAccessResult({
          query: trimmed,
          allowed: true,
          badge: 'Saved Allow Rule',
          headline: `Allowed for ${childFirst}`,
          reason: `${parentFirst} added "${savedRule.name}" to ${childFirst}’s Always Allowed list.`,
          canRequestApproval: false,
        });
      } else {
        setAccessResult({
          query: trimmed,
          allowed: false,
          badge: 'Blocked by Parent Rule',
          headline: `${trimmed} is blocked for ${childFirst}`,
          reason: `${parentFirst} added "${savedRule.name}" to ${childFirst}’s Blocked list.`,
          canRequestApproval: true,
        });
      }
      return;
    }

    const approvedInActivity = activities.find(
      (a) =>
        a.childId === pairedChildId &&
        a.status === 'allowed' &&
        (a.title.toLowerCase() === q || a.title.toLowerCase().includes(q))
    );
    if (approvedInActivity) {
      setAccessResult({
        query: trimmed,
        allowed: true,
        badge: 'Approved by Parent',
        headline: `${trimmed} is approved`,
        reason: `${parentFirst} approved access to this content in Family Activity.`,
        canRequestApproval: false,
      });
      return;
    }

    const isEducational = EDUCATIONAL_KEYWORDS.some((kw) => q.includes(kw));
    if (bedtimeActive && !isEducational) {
      setAccessResult({
        query: trimmed,
        allowed: false,
        badge: 'Bedtime Mode On',
        headline: `${trimmed} is paused during Bedtime`,
        reason: `${parentFirst} turned on Bedtime Mode. Only approved learning sites work until morning.`,
        canRequestApproval: true,
      });
      return;
    }

    const isSocial = SOCIAL_KEYWORDS.some((kw) => q.includes(kw));
    const isGame = GAME_KEYWORDS.some((kw) => q.includes(kw));
    if (isSocial && childGuardrails.social) {
      const safety = checkContentSafety(trimmed, pairedChildId);
      if (safety.verdict === 'restricted') {
        setAccessResult({
          query: trimmed,
          allowed: false,
          badge: safety.ageGuidance,
          headline: safety.headline,
          reason: safety.reason,
          canRequestApproval: true,
        });
        return;
      }
    }

    if (isGame && !childGuardrails.games && (pairedChild?.age || 12) < 10) {
      setAccessResult({
        query: trimmed,
        allowed: false,
        badge: 'Game Filter Active',
        headline: `Needs ${parentFirst}’s permission`,
        reason: `${childFirst}’s game guardrails require parent approval before opening new online games.`,
        canRequestApproval: true,
      });
      return;
    }

    const safety = checkContentSafety(trimmed, pairedChildId);
    if (safety.verdict === 'allowed' || safety.verdict === 'caution') {
      setAccessResult({
        query: trimmed,
        allowed: true,
        badge: safety.ageGuidance,
        headline: safety.headline,
        reason: safety.reason,
        canRequestApproval: false,
      });
      return;
    }

    setAccessResult({
      query: trimmed,
      allowed: false,
      badge: safety.ageGuidance,
      headline: safety.headline,
      reason: safety.reason,
      canRequestApproval: true,
    });
  };

  const handleRequestParentApproval = () => {
    if (!accessResult || !pairedChildId) return;
    const key = accessResult.query.toLowerCase();
    const alreadyPending =
      requestedTitles[key] ||
      childPendingRequests.some((r) => r.title.toLowerCase() === key);
    if (alreadyPending) {
      showToast(`${parentFirst} already has this request waiting.`, 'schedule');
      return;
    }

    pushActivity({
      title: accessResult.query,
      category: 'Child Access Request',
      childId: pairedChildId,
      childName: childFirst,
      status: 'pending',
      icon: 'shield',
      metaRight: 'Asked from Child Mode',
    });
    setNotificationsRead(false);
    setRequestedTitles((prev) => ({ ...prev, [key]: true }));
    showToast(
      `Sent request for "${accessResult.query}" to ${parentFirst}!`,
      'mark_email_read',
      'success'
    );
  };

  const handleRequestDisconnect = () => {
    if (tamperLockArmed) {
      setPinInput('');
      setPinError(null);
      setPinModalOpen(true);
      return;
    }
    setDisconnectConfirmOpen(true);
  };

  const handleVerifyPinForDisconnect = () => {
    if (pinInput.trim().length < 4) {
      setPinError('Please enter your 4-digit Parent PIN.');
      return;
    }
    if (!verifyPin(pinInput.trim())) {
      setPinError('That PIN did not match. Please try again.');
      return;
    }
    setPinModalOpen(false);
    setPinInput('');
    setPinError(null);
    setDisconnectConfirmOpen(true);
  };

  const executeDisconnect = () => {
    setDisconnectConfirmOpen(false);
    unpairChildDevice();
    setValidationResult(null);
    setAccessResult(null);
    showToast('Disconnected this phone from local simulated pairing.', 'link_off');
  };

  const statusTheme = isDeviceLocked
    ? {
        bgClass: 'bg-[#8C302B]',
        badgeText: 'LOCKED BY PARENT',
        badgeColor: 'text-[#FCEEED]',
        icon: 'lock',
        title: `${childFirst}’s screen is paused right now`,
        desc: `${parentFirst} turned on Instant Lock from Parent Mode. Switch to Parent Mode to unlock anytime.`,
      }
    : netPaused
    ? {
        bgClass: 'bg-[#8C302B]',
        badgeText: 'INTERNET PAUSED',
        badgeColor: 'text-[#FCEEED]',
        icon: 'wifi_off',
        title: 'Family internet is paused right now',
        desc: `${parentFirst} paused internet across family devices. You can still ask for approval below.`,
      }
    : bedtimeActive
    ? {
        bgClass: 'bg-[#281D33]',
        badgeText: 'BEDTIME MODE',
        badgeColor: 'text-[#B8A6D9]',
        icon: 'nights_stay',
        title: 'Bedtime Mode is turned on',
        desc: 'Social and entertainment apps are resting right now. Approved homework sites stay open.',
      }
    : {
        bgClass: 'bg-[#382A45]',
        badgeText: 'PROTECTED & ACTIVE',
        badgeColor: 'text-[#CFD9C5]',
        icon: 'verified_user',
        title: `${childFirst}’s device is protected`,
        desc: `Connected locally under ${childDevicePairing?.parentName || 'Parent'}’s AgeGuard family rules.`,
      };

  const activeResultKey = accessResult?.query.toLowerCase() || '';
  const isResultAlreadyRequested = Boolean(
    activeResultKey &&
      (requestedTitles[activeResultKey] ||
        childPendingRequests.some((r) => r.title.toLowerCase() === activeResultKey))
  );

  return (
    <div className="flex flex-col h-full bg-background text-on-surface">
      {/* Compact Child Mode Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#382A45] pt-safe border-b border-white/12 shrink-0">
        <div className="max-w-md mx-auto h-14 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              stopWebCamera();
              clearDeviceRole();
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F8F5F0] hover:text-[#E5DCF2] min-h-[40px] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            <span>Switch Role</span>
          </button>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 text-[11px] font-bold tracking-wider text-[#B8A6D9] uppercase">
            <span className="material-symbols-outlined text-[14px]">phonelink_lock</span>
            <span>Child Mode</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 sm:px-5 py-6 pb-safe">
        <div className="max-w-md w-full mx-auto flex flex-col gap-4">
          {childDevicePairing ? (
            <>
              {/* 1. Live Synced Protection Hero */}
              <div
                className={`rounded-2xl p-5 text-[#F8F5F0] shadow-md space-y-3 ${statusTheme.bgClass}`}
              >
                <div className="flex items-center gap-3">
                  {pairedChild ? (
                    <SafeImage
                      src={pairedChild.photoUri || pairedChild.avatar}
                      alt={pairedChild.name}
                      className="w-13 h-13 rounded-2xl object-cover ring-2 ring-white/30 shrink-0"
                      fallbackInitials={pairedChild.initials}
                    />
                  ) : (
                    <div className="w-13 h-13 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[26px]">child_care</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10.5px] font-bold tracking-wider mb-1 ${statusTheme.badgeColor}`}
                    >
                      <span className="material-symbols-outlined text-[13px]">
                        {statusTheme.icon}
                      </span>
                      <span>{statusTheme.badgeText}</span>
                    </div>
                    <h1 className="font-display text-lg font-bold text-[#F8F5F0] truncate">
                      {pairedChild?.name || childDevicePairing.childName}
                    </h1>
                    <p className="text-xs text-[#F8F5F0]/80 truncate">
                      {pairedChild
                        ? `Age ${pairedChild.age} · ${pairedChild.tier}`
                        : `Code ${childDevicePairing.shortCode}`}
                    </p>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold leading-snug">
                    {statusTheme.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F8F5F0]/85 mt-1 leading-relaxed">
                    {statusTheme.desc}
                  </p>
                </div>
              </div>

              {/* 2. Pending Requests Status Card */}
              {childPendingRequests.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#F1ECF8] border border-[#D5C8EB] flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E5DCF2] text-[#5E4B80] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">hourglass_top</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-[#382A45]">
                      {childPendingRequests.length}{' '}
                      {childPendingRequests.length === 1
                        ? 'request waiting for'
                        : 'requests waiting for'}{' '}
                      {parentFirst}
                    </p>
                    <p className="text-xs text-[#5E4B80] mt-0.5 leading-relaxed">
                      Latest: &quot;{childPendingRequests[0].title}&quot; · Switch to Parent Mode to
                      approve or block it.
                    </p>
                  </div>
                </div>
              )}

              {/* 3. Interactive App & Website Access Tester */}
              <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-outline-variant shadow-xs space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F1ECF8] text-[#5E4B80] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[19px]">travel_explore</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-on-surface">
                      Try Opening an App or Site
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Test {parentFirst}&apos;s live rules or ask permission if blocked.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={appQuery}
                    onChange={(e) => setAppQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') evaluateChildAccess(appQuery);
                    }}
                    placeholder="e.g. Khan Academy, Discord, Minecraft"
                    className="flex-1 h-11 px-3 rounded-xl bg-surface-container-low border border-outline-variant text-xs sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => evaluateChildAccess(appQuery)}
                    className="h-11 px-4 rounded-xl bg-primary text-[#F8F5F0] text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Check
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {QUICK_TEST_APPS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => evaluateChildAccess(name)}
                      className="px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container transition-colors shrink-0 cursor-pointer"
                    >
                      {name}
                    </button>
                  ))}
                </div>

                {accessResult && (
                  <div
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      accessResult.allowed
                        ? 'bg-[#F0F4EC] border-[#CFD9C5]'
                        : 'bg-[#FCEEED] border-[#EBC2C0]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                          accessResult.allowed ? 'text-[#485E3B]' : 'text-[#C4514B]'
                        }`}
                      >
                        {accessResult.allowed ? 'check_circle' : 'block'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10.5px] font-bold uppercase tracking-wider text-on-surface-variant">
                          {accessResult.badge}
                        </span>
                        <p className="text-sm font-bold text-on-surface">
                          {accessResult.headline}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {accessResult.reason}
                    </p>

                    {!accessResult.allowed && accessResult.canRequestApproval && (
                      <button
                        type="button"
                        disabled={isResultAlreadyRequested}
                        onClick={handleRequestParentApproval}
                        className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                          isResultAlreadyRequested
                            ? 'bg-[#E2EBD9] border border-[#CFD9C5] text-[#485E3B] cursor-default'
                            : 'bg-primary text-[#F8F5F0] hover:bg-inverse-surface cursor-pointer'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {isResultAlreadyRequested ? 'mark_email_read' : 'send_to_mobile'}
                        </span>
                        <span>
                          {isResultAlreadyRequested
                            ? `Request Sent to ${parentFirst}`
                            : `Ask ${parentFirst} for Approval`}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 4. Screen Time & Active Safety Rules */}
              <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-outline-variant shadow-xs space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EFEBF5] text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[19px]">schedule</span>
                  </div>
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-on-surface">
                      Your Screen Time &amp; Rules
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Managed by {parentFirst} · Updates live locally
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-low space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface-variant">Used today</span>
                    <span className="font-bold text-on-surface">
                      {pairedChild?.screenTimeUsedLabel || '0m'} of{' '}
                      {pairedChild?.screenTimeLimitLabel || '2h daily limit'}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5E4B80]"
                      style={{ width: `${pairedChild?.screenTimePct ?? 25}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Social: {childLimits.social}m · Games: {childLimits.games}m · Web:{' '}
                    {childLimits.web}m
                  </p>
                  {extraMins > 0 && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E2EBD9] text-[11px] font-bold text-[#485E3B]">
                      <span className="material-symbols-outlined text-[14px]">add_alarm</span>
                      <span>
                        +{extraMins} mins extra time granted by {parentFirst}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Social Media', on: childGuardrails.social, icon: 'forum' },
                    { label: 'Online Games', on: childGuardrails.games, icon: 'sports_esports' },
                    { label: 'Safe Web Filter', on: childGuardrails.web, icon: 'language' },
                    { label: 'AI Chatbots', on: childGuardrails.ai, icon: 'smart_toy' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`material-symbols-outlined text-[16px] ${
                            item.on ? 'text-[#485E3B]' : 'text-on-surface-variant'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            item.on ? 'text-[#485E3B]' : 'text-on-surface-variant'
                          }`}
                        >
                          {item.on ? 'Protected' : 'Off'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-on-surface">{item.label}</p>
                    </div>
                  ))}
                </div>

                {childSavedRules.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-xs font-bold text-on-surface-variant">
                      Parent Custom Rules ({childSavedRules.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {childSavedRules.slice(0, 5).map((r) => (
                        <span
                          key={r.id}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                            r.rule === 'allowed'
                              ? 'bg-[#F0F4EC] border-[#CFD9C5] text-[#485E3B]'
                              : 'bg-[#FCEEED] border-[#EBC2C0] text-[#8C302B]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[12px]">
                            {r.rule === 'allowed' ? 'check' : 'block'}
                          </span>
                          <span>{r.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Collapsible Pairing & Local Simulation Details */}
              <div className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant space-y-3">
                <button
                  type="button"
                  onClick={() => setPairingInfoOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      science
                    </span>
                    <span>Pairing Details &amp; Local Simulation Mode</span>
                  </span>
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
                    {pairingInfoOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {pairingInfoOpen && (
                  <div className="space-y-2.5 pt-1 text-xs">
                    <div className="divide-y divide-outline-variant">
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-on-surface-variant">Child Profile</span>
                        <span className="font-bold text-on-surface">
                          {childDevicePairing.childName}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-on-surface-variant">Parent Account</span>
                        <span className="font-bold text-on-surface">
                          {childDevicePairing.parentName}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-on-surface-variant">Pairing Code</span>
                        <span className="font-bold text-primary">
                          {childDevicePairing.shortCode}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-on-surface-variant">Paired At</span>
                        <span className="font-bold text-on-surface">
                          {new Date(childDevicePairing.pairedAt).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F1ECF8] border border-[#D5C8EB] flex items-start gap-2 text-xs text-on-surface-variant leading-relaxed">
                      <span className="material-symbols-outlined text-[17px] text-primary shrink-0 mt-0.5">
                        info
                      </span>
                      <p>
                        <strong className="text-primary">Local Simulation Mode:</strong> Rules,
                        locks, and approval requests share local browser storage. Remote sync across
                        two separate physical devices will require a backend service later.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={clearDeviceRole}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-primary text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
                <span>Switch Role (Parent / Child)</span>
              </button>

              <button
                type="button"
                onClick={handleRequestDisconnect}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#FCEEED] border border-[#EBC2C0] text-[#8C302B] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors hover:bg-[#F7D9D7]"
              >
                <span className="material-symbols-outlined text-[18px]">link_off</span>
                <span>
                  {tamperLockArmed
                    ? 'Disconnect This Phone (Parent PIN)'
                    : 'Disconnect This Phone'}
                </span>
              </button>
            </>
          ) : (
            <>
              <div className="flex flex-col items-center text-center gap-2">
                <AgeGuardLogo variant="icon" tone="primary" framed size={72} className="mb-1" />
                <h1 className="font-display text-2xl font-bold text-on-surface leading-tight">
                  Connect to Your Parent&apos;s Account
                </h1>
                <p className="text-sm text-on-surface-variant leading-relaxed max-w-xs">
                  This phone is in Child Mode. Scan your parent&apos;s QR code to connect this
                  device to your family profile.
                </p>
              </div>

              <div className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant shadow-xs space-y-4">
                <h2 className="font-display text-base font-bold text-on-surface">
                  How pairing works
                </h2>
                <div className="space-y-3 text-sm text-on-surface-variant">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#EFEBF5] text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <p className="leading-relaxed">
                      On your parent&apos;s phone, open{' '}
                      <strong className="text-on-surface font-semibold">Child Settings</strong> and
                      select <strong className="text-on-surface font-semibold">Generate Pairing QR</strong>.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#EFEBF5] text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <p className="leading-relaxed">
                      Tap <strong className="text-on-surface font-semibold">Scan Parent QR Code</strong>{' '}
                      below and allow camera access.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#EFEBF5] text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <p className="leading-relaxed">
                      Point your camera at the QR code to connect in local simulation mode.
                    </p>
                  </div>
                </div>
              </div>

              {cameraError && (
                <div
                  role="alert"
                  className="p-4 rounded-xl bg-[#FCEEED] border border-[#EBC2C0] flex items-start gap-3 text-xs sm:text-sm"
                >
                  <span className="material-symbols-outlined text-[21px] text-[#C4514B] shrink-0 mt-0.5">
                    videocam_off
                  </span>
                  <div className="space-y-2 flex-1">
                    <p className="font-bold text-on-surface">Camera Access Unavailable</p>
                    <p className="text-on-surface-variant leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={handleOpenScanner}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-[#F8F5F0] text-xs font-semibold cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]">refresh</span>
                      <span>Retry Camera Permission</span>
                    </button>
                  </div>
                </div>
              )}

              {validationResult && !validationResult.ok && (
                <div
                  role="alert"
                  className={`p-4 rounded-xl border flex items-start gap-3 text-xs sm:text-sm ${
                    validationResult.status === 'expired'
                      ? 'bg-[#FBF1EE] border-[#ECC5BA]'
                      : 'bg-[#FCEEED] border-[#EBC2C0]'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[21px] shrink-0 mt-0.5 ${
                      validationResult.status === 'expired' ? 'text-[#964732]' : 'text-[#C4514B]'
                    }`}
                  >
                    {validationResult.status === 'expired'
                      ? 'schedule'
                      : validationResult.status === 'already-used'
                      ? 'block'
                      : 'error'}
                  </span>
                  <div className="space-y-2 flex-1">
                    <p className="font-bold text-on-surface">{validationResult.title}</p>
                    <p className="text-on-surface-variant leading-relaxed">{validationResult.message}</p>
                    <button
                      type="button"
                      onClick={handleOpenScanner}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-[#F8F5F0] text-xs font-semibold cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]">qr_code_scanner</span>
                      <span>Scan Again</span>
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleOpenScanner}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-primary hover:bg-inverse-surface text-[#F8F5F0] text-sm font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
                <span>Scan Parent QR Code</span>
              </button>

              {/* Single-Browser Manual Code / Simulation Fallback */}
              <div className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant space-y-3">
                <button
                  type="button"
                  onClick={() => setTestPanelOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      keyboard
                    </span>
                    <span>Enter Code Manually / Single-Device Test</span>
                  </span>
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
                    {testPanelOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {testPanelOpen && (
                  <div className="space-y-2.5 pt-1">
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      Testing in one browser? Paste the pairing link or short code (
                      <strong className="text-on-surface">AG-XXXX</strong>) generated in Parent
                      Mode.
                    </p>

                    {latestActiveToken && (
                      <button
                        type="button"
                        onClick={() => runTokenVerification(latestActiveToken.qrValue)}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#F0F4EC] border border-[#CFD9C5] text-[#485E3B] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">bolt</span>
                        <span>
                          Use Latest Parent QR ({latestActiveToken.payload.shortCode} ·{' '}
                          {latestActiveToken.payload.childName.split(' ')[0]})
                        </span>
                      </button>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={manualInput}
                        onChange={(e) => setManualInput(e.target.value)}
                        placeholder="AG-XXXX or ageguard://pair?..."
                        className="flex-1 h-11 px-3 rounded-xl bg-surface-container-low border border-outline-variant text-xs sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => runTokenVerification(manualInput)}
                        className="h-11 px-4 rounded-xl bg-primary text-[#F8F5F0] text-xs font-semibold cursor-pointer shrink-0"
                      >
                        Verify
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runTokenVerification(createSampleTestQrPayload('invalid'))
                        }
                        className="py-2 rounded-lg bg-surface-container-low border border-outline-variant text-[11.5px] font-semibold text-on-surface-variant cursor-pointer"
                      >
                        Test Invalid QR
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runTokenVerification(createSampleTestQrPayload('expired'))
                        }
                        className="py-2 rounded-lg bg-surface-container-low border border-outline-variant text-[11.5px] font-semibold text-on-surface-variant cursor-pointer"
                      >
                        Test Expired QR
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={clearDeviceRole}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-primary text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
                <span>Not a child device? Go back</span>
              </button>
            </>
          )}
        </div>
      </main>

      {/* Parent PIN Verification Modal */}
      {pinModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPinModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#382A45]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-surface-container-lowest rounded-2xl p-5 shadow-2xl border border-outline-variant space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFEBF5] text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">lock_person</span>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-on-surface">
                  Parent PIN Required
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Settings protection is turned on by {parentFirst}.
                </p>
              </div>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              Enter the 4-digit Parent Backup PIN to disconnect this child device.
              {guardianAccount.isDemoAccount ? ' (Demo PIN: 2580)' : ''}
            </p>

            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinError(null);
              }}
              placeholder="••••"
              className="w-full h-12 rounded-xl border border-outline-variant bg-surface-container-low text-center font-display text-lg font-bold tracking-[0.5em] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />

            {pinError && (
              <p className="text-xs font-semibold text-error">{pinError}</p>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-outline-variant text-xs font-semibold text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerifyPinForDisconnect}
                className="flex-1 min-h-[44px] rounded-xl bg-primary text-[#F8F5F0] text-xs font-semibold cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disconnect Confirmation Dialog */}
      <ConfirmDialog
        isOpen={disconnectConfirmOpen}
        title="Disconnect this phone?"
        message={`Are you sure you want to disconnect ${childFirst}'s device from ${parentFirst}'s AgeGuard profile?`}
        consequenceNote="This device will return to the Child QR setup screen until scanned again by a parent."
        confirmLabel="Disconnect"
        cancelLabel="Cancel"
        destructive
        onConfirm={executeDisconnect}
        onCancel={() => setDisconnectConfirmOpen(false)}
      />

      {/* Camera Scanner Modal */}
      {scannerOpen && (
        <div className="fixed inset-0 z-50 bg-[#281D33]/95 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between text-[#F8F5F0]">
            <h2 className="font-display text-lg font-bold">Scan Parent QR Code</h2>
            <button
              type="button"
              onClick={() => {
                stopWebCamera();
                setScannerOpen(false);
              }}
              className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="relative w-64 h-64 rounded-2xl overflow-hidden border-2 border-[#B8A6D9] bg-black">
              <video
                ref={videoRef}
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs sm:text-sm text-[#E5DCF2] text-center max-w-xs">
              Point your camera at your parent&apos;s QR code. If your browser does not support
              automatic QR detection, paste the code manually below.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              stopWebCamera();
              setScannerOpen(false);
              setTestPanelOpen(true);
            }}
            className="w-full max-w-sm mx-auto min-h-[48px] rounded-xl bg-white/15 border border-white/25 text-[#F8F5F0] text-sm font-semibold cursor-pointer"
          >
            Enter Code Manually Instead
          </button>
        </div>
      )}
    </div>
  );
};
