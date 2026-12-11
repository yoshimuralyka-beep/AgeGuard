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
        bgClass: 'bg-[#B8184B] border-t border-[#E85383] border-b-[3px] border-b-[#7E0D32]',
        badgeText: 'LOCKED BY PARENT',
        badgeColor: 'text-[#FFF4F8]',
        icon: 'lock',
        title: `${childFirst}’s screen is paused right now`,
        desc: `${parentFirst} turned on Instant Lock from Parent Mode. Switch to Parent Mode to unlock anytime.`,
      }
    : netPaused
    ? {
        bgClass: 'bg-[#B8184B] border-t border-[#E85383] border-b-[3px] border-b-[#7E0D32]',
        badgeText: 'INTERNET PAUSED',
        badgeColor: 'text-[#FFF4F8]',
        icon: 'wifi_off',
        title: 'Family internet is paused right now',
        desc: `${parentFirst} paused internet across family devices. You can still ask for approval below.`,
      }
    : bedtimeActive
    ? {
        bgClass: 'bg-[#471A31] border-t border-[#8F4267] border-b-[3px] border-b-[#2B0C1C]',
        badgeText: 'BEDTIME MODE',
        badgeColor: 'text-[#FFE0EC]',
        icon: 'nights_stay',
        title: 'Bedtime Mode is turned on',
        desc: 'Social and entertainment apps are resting right now. Approved homework sites stay open.',
      }
    : {
        bgClass: 'clay-charcoal',
        badgeText: 'PROTECTED & ACTIVE',
        badgeColor: 'text-[#FFE0EC]',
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
    <div className="flex flex-col h-full bg-[#FFF4F8] text-[#2E1622]">
      {/* Compact Child Mode Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#FFF4F8]/95 backdrop-blur-sm pt-safe border-b border-[#F7BFD4] shrink-0">
        <div className="max-w-md mx-auto h-14 px-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              stopWebCamera();
              clearDeviceRole();
            }}
            className="clay-peach inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-[#2E1622] min-h-[38px] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Switch Role</span>
          </button>
          <div className="clay-rose inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wider text-[#2E1622] uppercase">
            <span className="material-symbols-outlined text-[14px]">phonelink_lock</span>
            <span>Child Mode</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-5 py-6 pb-safe">
        <div className="max-w-md w-full mx-auto flex flex-col gap-4">
          {childDevicePairing ? (
            <>
              {/* 1. Live Synced Protection Hero */}
              <div
                className={`rounded-3xl p-5 text-[#FFF4F8] shadow-md space-y-3 ${statusTheme.bgClass}`}
              >
                <div className="flex items-center gap-3">
                  {pairedChild ? (
                    <SafeImage
                      src={pairedChild.photoUri || pairedChild.avatar}
                      alt={pairedChild.name}
                      className="w-13 h-13 rounded-2xl object-cover ring-2 ring-[#FFF4F8]/35 shrink-0"
                      fallbackInitials={pairedChild.initials}
                    />
                  ) : (
                    <div className="w-13 h-13 rounded-2xl bg-[#FFF4F8]/15 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[26px]">child_care</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF4F8]/15 text-[10.5px] font-bold tracking-wider mb-1 ${statusTheme.badgeColor}`}
                    >
                      <span className="material-symbols-outlined text-[13px]">
                        {statusTheme.icon}
                      </span>
                      <span>{statusTheme.badgeText}</span>
                    </div>
                    <h1 className="font-display text-lg font-bold text-[#FFF4F8] truncate">
                      {pairedChild?.name || childDevicePairing.childName}
                    </h1>
                    <p className="text-xs text-[#FFF4F8]/80 truncate">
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
                  <p className="text-xs sm:text-sm text-[#FFF4F8]/85 mt-1 leading-relaxed">
                    {statusTheme.desc}
                  </p>
                </div>
              </div>

              {/* 2. Pending Requests Status Card */}
              {childPendingRequests.length > 0 && (
                <div className="clay-peach p-4 rounded-3xl flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FFFFFF] text-[#2E1622] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">hourglass_top</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-[#2E1622]">
                      {childPendingRequests.length}{' '}
                      {childPendingRequests.length === 1
                        ? 'request waiting for'
                        : 'requests waiting for'}{' '}
                      {parentFirst}
                    </p>
                    <p className="text-xs text-[#755364] mt-0.5 leading-relaxed">
                      Latest: &quot;{childPendingRequests[0].title}&quot; · Switch to Parent Mode to
                      approve or block it.
                    </p>
                  </div>
                </div>
              )}

              {/* 3. Interactive App & Website Access Tester */}
              <div className="clay-card rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[19px]">travel_explore</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#2E1622]">
                      Try Opening an App or Site
                    </h3>
                    <p className="text-xs text-[#755364]">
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
                    className="clay-input flex-1 h-11 px-3 rounded-2xl text-xs sm:text-sm text-[#2E1622] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#FFB3D1]"
                  />
                  <button
                    type="button"
                    onClick={() => evaluateChildAccess(appQuery)}
                    className="clay-charcoal h-11 px-4 rounded-2xl text-[#FFF4F8] text-xs font-semibold cursor-pointer shrink-0"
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
                      className="clay-subtle px-3 py-1.5 rounded-full text-xs font-semibold text-[#2E1622] hover:bg-[#FFE0EC] transition-colors shrink-0 cursor-pointer"
                    >
                      {name}
                    </button>
                  ))}
                </div>

                {accessResult && (
                  <div
                    className={`p-4 rounded-2xl space-y-2 ${
                      accessResult.allowed
                        ? 'clay-peach'
                        : 'bg-[#FFE6F0] border border-[#FFB3D1]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                          accessResult.allowed ? 'text-[#2E1622]' : 'text-[#A61244]'
                        }`}
                      >
                        {accessResult.allowed ? 'check_circle' : 'block'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#755364]">
                          {accessResult.badge}
                        </span>
                        <p className="text-sm font-bold text-[#2E1622]">
                          {accessResult.headline}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#755364] leading-relaxed">
                      {accessResult.reason}
                    </p>

                    {!accessResult.allowed && accessResult.canRequestApproval && (
                      <button
                        type="button"
                        disabled={isResultAlreadyRequested}
                        onClick={handleRequestParentApproval}
                        className={`w-full min-h-[46px] px-4 py-2 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                          isResultAlreadyRequested
                            ? 'clay-peach text-[#2E1622] cursor-default'
                            : 'clay-charcoal text-[#FFF4F8] hover:bg-[#B8184B] cursor-pointer'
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
              <div className="clay-card rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[19px]">schedule</span>
                  </div>
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#2E1622]">
                      Your Screen Time &amp; Rules
                    </h3>
                    <p className="text-xs text-[#755364]">
                      Managed by {parentFirst} · Updates live locally
                    </p>
                  </div>
                </div>

                <div className="clay-subtle p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#755364]">Used today</span>
                    <span className="font-bold text-[#2E1622]">
                      {pairedChild?.screenTimeUsedLabel || '0m'} of{' '}
                      {pairedChild?.screenTimeLimitLabel || '2h daily limit'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#FFE0EC] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D82676]"
                      style={{ width: `${pairedChild?.screenTimePct ?? 25}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#755364]">
                    Social: {childLimits.social}m · Games: {childLimits.games}m · Web:{' '}
                    {childLimits.web}m
                  </p>
                  {extraMins > 0 && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFE0EC] border border-[#F7A1C4] text-[11px] font-bold text-[#2E1622]">
                      <span className="material-symbols-outlined text-[14px]">add_alarm</span>
                      <span>
                        +{extraMins} mins extra time granted by {parentFirst}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Social Media', on: childGuardrails.social, icon: 'forum' },
                    { label: 'Online Games', on: childGuardrails.games, icon: 'sports_esports' },
                    { label: 'Safe Web Filter', on: childGuardrails.web, icon: 'language' },
                    { label: 'AI Chatbots', on: childGuardrails.ai, icon: 'smart_toy' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="clay-subtle p-3 rounded-2xl space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`material-symbols-outlined text-[16px] ${
                            item.on ? 'text-[#2E1622]' : 'text-[#8F6A7D]'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            item.on ? 'text-[#C21E64]' : 'text-[#8F6A7D]'
                          }`}
                        >
                          {item.on ? 'Protected' : 'Off'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#2E1622]">{item.label}</p>
                    </div>
                  ))}
                </div>

                {childSavedRules.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-xs font-bold text-[#755364]">
                      Parent Custom Rules ({childSavedRules.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {childSavedRules.slice(0, 5).map((r) => (
                        <span
                          key={r.id}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            r.rule === 'allowed'
                              ? 'bg-[#FFE0EC] border-[#F7A1C4] text-[#2E1622]'
                              : 'bg-[#FFE6F0] border-[#FFB3D1] text-[#A61244]'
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
              <div className="clay-card rounded-3xl p-4 space-y-3">
                <button
                  type="button"
                  onClick={() => setPairingInfoOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#2E1622]">
                    <span className="material-symbols-outlined text-[18px] text-[#2E1622]">
                      science
                    </span>
                    <span>Pairing Details &amp; Local Simulation Mode</span>
                  </span>
                  <span className="material-symbols-outlined text-[20px] text-[#755364]">
                    {pairingInfoOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {pairingInfoOpen && (
                  <div className="space-y-2.5 pt-1 text-xs">
                    <div className="divide-y divide-[#F7BFD4]">
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-[#755364]">Child Profile</span>
                        <span className="font-bold text-[#2E1622]">
                          {childDevicePairing.childName}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-[#755364]">Parent Account</span>
                        <span className="font-bold text-[#2E1622]">
                          {childDevicePairing.parentName}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-[#755364]">Pairing Code</span>
                        <span className="font-bold text-[#C21E64]">
                          {childDevicePairing.shortCode}
                        </span>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-[#755364]">Paired At</span>
                        <span className="font-bold text-[#2E1622]">
                          {new Date(childDevicePairing.pairedAt).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="clay-peach p-3 rounded-2xl flex items-start gap-2 text-xs text-[#755364] leading-relaxed">
                      <span className="material-symbols-outlined text-[17px] text-[#2E1622] shrink-0 mt-0.5">
                        info
                      </span>
                      <p>
                        <strong className="text-[#2E1622]">Local Simulation Mode:</strong> Rules,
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
                className="clay-card w-full min-h-[48px] px-4 py-2.5 rounded-2xl hover:bg-[#FFF0F6] text-[#2E1622] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
                <span>Switch Role (Parent / Child)</span>
              </button>

              <button
                type="button"
                onClick={handleRequestDisconnect}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] border-b-[3px] border-b-[#E278A3] text-[#A61244] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors hover:bg-[#FFD8E6]"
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
                <h1 className="font-display text-2xl font-bold text-[#2E1622] leading-tight">
                  Connect to Your Parent&apos;s Account
                </h1>
                <p className="text-sm text-[#755364] leading-relaxed max-w-xs">
                  This phone is in Child Mode. Scan your parent&apos;s QR code to connect this
                  device to your family profile.
                </p>
              </div>

              <div className="clay-card rounded-3xl p-5 space-y-4">
                <h2 className="font-display text-base font-bold text-[#2E1622]">
                  How pairing works
                </h2>
                <div className="space-y-3 text-sm text-[#755364]">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FFE0EC] text-[#2E1622] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <p className="leading-relaxed">
                      On your parent&apos;s phone, open{' '}
                      <strong className="text-[#2E1622] font-semibold">Child Settings</strong> and
                      select <strong className="text-[#2E1622] font-semibold">Generate Pairing QR</strong>.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FFE0EC] text-[#2E1622] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <p className="leading-relaxed">
                      Tap <strong className="text-[#2E1622] font-semibold">Scan Parent QR Code</strong>{' '}
                      below and allow camera access.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FFE0EC] text-[#2E1622] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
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
                  className="p-4 rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] flex items-start gap-3 text-xs sm:text-sm"
                >
                  <span className="material-symbols-outlined text-[21px] text-[#A61244] shrink-0 mt-0.5">
                    videocam_off
                  </span>
                  <div className="space-y-2 flex-1">
                    <p className="font-bold text-[#2E1622]">Camera Access Unavailable</p>
                    <p className="text-[#755364] leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={handleOpenScanner}
                      className="clay-charcoal inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[#FFF4F8] text-xs font-semibold cursor-pointer"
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
                  className={`p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm ${
                    validationResult.status === 'expired'
                      ? 'bg-[#FFE0EC] border-[#F29EC0]'
                      : 'bg-[#FFE6F0] border-[#FFB3D1]'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[21px] shrink-0 mt-0.5 ${
                      validationResult.status === 'expired' ? 'text-[#C21E64]' : 'text-[#A61244]'
                    }`}
                  >
                    {validationResult.status === 'expired'
                      ? 'schedule'
                      : validationResult.status === 'already-used'
                      ? 'block'
                      : 'error'}
                  </span>
                  <div className="space-y-2 flex-1">
                    <p className="font-bold text-[#2E1622]">{validationResult.title}</p>
                    <p className="text-[#755364] leading-relaxed">{validationResult.message}</p>
                    <button
                      type="button"
                      onClick={handleOpenScanner}
                      className="clay-charcoal inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[#FFF4F8] text-xs font-semibold cursor-pointer"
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
                className="clay-charcoal w-full min-h-[52px] px-5 py-3 rounded-2xl hover:bg-[#B8184B] text-[#FFF4F8] text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
                <span>Scan Parent QR Code</span>
              </button>

              {/* Single-Browser Manual Code / Simulation Fallback */}
              <div className="clay-card rounded-3xl p-4 space-y-3">
                <button
                  type="button"
                  onClick={() => setTestPanelOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#2E1622]">
                    <span className="material-symbols-outlined text-[18px] text-[#2E1622]">
                      keyboard
                    </span>
                    <span>Enter Code Manually / Single-Device Test</span>
                  </span>
                  <span className="material-symbols-outlined text-[20px] text-[#755364]">
                    {testPanelOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {testPanelOpen && (
                  <div className="space-y-2.5 pt-1">
                    <p className="text-xs text-[#755364] leading-relaxed">
                      Testing in one browser? Paste the pairing link or short code (
                      <strong className="text-[#2E1622]">AG-XXXX</strong>) generated in Parent
                      Mode.
                    </p>

                    {latestActiveToken && (
                      <button
                        type="button"
                        onClick={() => runTokenVerification(latestActiveToken.qrValue)}
                        className="clay-peach w-full py-2.5 px-3 rounded-2xl text-[#2E1622] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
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
                        className="clay-input flex-1 h-11 px-3 rounded-2xl text-xs sm:text-sm text-[#2E1622] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#FFB3D1]"
                      />
                      <button
                        type="button"
                        onClick={() => runTokenVerification(manualInput)}
                        className="clay-charcoal h-11 px-4 rounded-2xl text-[#FFF4F8] text-xs font-semibold cursor-pointer shrink-0"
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
                        className="clay-subtle py-2 rounded-xl text-[11.5px] font-semibold text-[#755364] cursor-pointer"
                      >
                        Test Invalid QR
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runTokenVerification(createSampleTestQrPayload('expired'))
                        }
                        className="clay-subtle py-2 rounded-xl text-[11.5px] font-semibold text-[#755364] cursor-pointer"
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
                className="clay-card w-full min-h-[48px] px-4 py-2.5 rounded-2xl hover:bg-[#FFF0F6] text-[#2E1622] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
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
          className="fixed inset-0 z-50 bg-[#2E1622]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="clay-card bg-[#FFF4F8] w-full max-w-sm rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFE0EC] text-[#2E1622] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">lock_person</span>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#2E1622]">
                  Parent PIN Required
                </h3>
                <p className="text-xs text-[#755364]">
                  Settings protection is turned on by {parentFirst}.
                </p>
              </div>
            </div>

            <p className="text-xs text-[#755364] leading-relaxed">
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
              className="clay-input w-full h-12 rounded-2xl text-center font-display text-lg font-bold tracking-[0.5em] text-[#2E1622] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#FFB3D1]"
            />

            {pinError && (
              <p className="text-xs font-semibold text-[#A61244]">{pinError}</p>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="clay-subtle flex-1 min-h-[44px] rounded-2xl text-xs font-semibold text-[#2E1622] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerifyPinForDisconnect}
                className="clay-charcoal flex-1 min-h-[44px] rounded-2xl text-[#FFF4F8] text-xs font-semibold cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-[#471A31]/95 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between text-[#FFF4F8]">
            <h2 className="font-display text-lg font-bold">Scan Parent QR Code</h2>
            <button
              type="button"
              onClick={() => {
                stopWebCamera();
                setScannerOpen(false);
              }}
              className="w-9 h-9 rounded-full bg-[#FFF4F8]/15 flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="relative w-64 h-64 rounded-2xl overflow-hidden border-2 border-[#FFB3D1] bg-black">
              <video
                ref={videoRef}
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs sm:text-sm text-[#FFE0EC] text-center max-w-xs">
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
            className="w-full max-w-sm mx-auto min-h-[48px] rounded-2xl bg-[#FFF4F8]/15 border border-[#FFF4F8]/25 text-[#FFF4F8] text-sm font-semibold cursor-pointer"
          >
            Enter Code Manually Instead
          </button>
        </div>
      )}
    </div>
  );
};
