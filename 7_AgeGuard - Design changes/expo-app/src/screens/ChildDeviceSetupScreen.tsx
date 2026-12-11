import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getChildAvatarSource } from '../assets';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MaterialIcon } from '../components/MaterialIcon';
import { useApp } from '../context/AppContext';
import { createSampleTestQrPayload } from '../services/qrPairing';
import {
  BUTTON_STYLES,
  CARD_STYLES,
  COLORS,
  FONTS,
  MODAL_STYLES,
  RADII,
  SHADOWS,
  SPACING,
} from '../theme';
import { PairingValidationResult } from '../types';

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

const SOCIAL_KEYWORDS = ['discord', 'tiktok', 'snapchat', 'instagram', 'reddit', 'social-stream', 'omegle'];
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

  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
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

  const scanLockRef = useRef(false);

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

  const handleOpenScanner = async () => {
    setValidationResult(null);
    setPermissionDenied(false);

    if (permission?.granted) {
      scanLockRef.current = false;
      setScannerOpen(true);
      return;
    }

    const res = await requestPermission();
    if (!res.granted) {
      setPermissionDenied(true);
      showToast(
        'Camera permission is needed to scan your parent’s QR code.',
        'videocam_off',
        'danger'
      );
      return;
    }

    scanLockRef.current = false;
    setScannerOpen(true);
  };

  const runTokenVerification = (raw: string) => {
    const res = verifyAndPairChildDevice(raw);
    setValidationResult(res);
    if (res.ok) {
      setManualInput('');
      setPermissionDenied(false);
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

  const handleBarcodeScanned = (event: BarcodeScanningResult) => {
    if (scanLockRef.current) return;
    scanLockRef.current = true;
    setScannerOpen(false);
    runTokenVerification(event.data || '');
  };

  const handleManualVerify = () => {
    runTokenVerification(manualInput);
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

    // Check explicit saved rules for this child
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

    // Check if Parent previously approved this request in Activity History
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

    // Check category guardrails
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

  // Status banner computation for paired mode
  const statusTheme = isDeviceLocked
    ? {
        bg: '#66333D',
        badgeBg: 'rgba(255, 245, 245, 0.18)',
        badgeColor: '#FFF5F5',
        badgeText: 'LOCKED BY PARENT',
        icon: 'lock',
        title: `${childFirst}’s screen is paused right now`,
        desc: `${parentFirst} turned on Instant Lock from Parent Mode. Switch to Parent Mode to unlock anytime.`,
      }
    : netPaused
    ? {
        bg: '#66333D',
        badgeBg: 'rgba(255, 245, 245, 0.18)',
        badgeColor: '#FFF5F5',
        badgeText: 'INTERNET PAUSED',
        icon: 'wifi_off',
        title: 'Family internet is paused right now',
        desc: `${parentFirst} paused internet across family devices. You can still ask for approval below.`,
      }
    : bedtimeActive
    ? {
        bg: '#363636',
        badgeBg: 'rgba(247, 214, 208, 0.24)',
        badgeColor: '#F7D6D0',
        badgeText: 'BEDTIME MODE',
        icon: 'nights_stay',
        title: 'Bedtime Mode is turned on',
        desc: 'Social and entertainment apps are resting right now. Approved homework sites stay open.',
      }
    : {
        bg: COLORS.softCharcoal,
        badgeBg: 'rgba(247, 214, 208, 0.24)',
        badgeColor: '#F7D6D0',
        badgeText: 'PROTECTED & ACTIVE',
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
    <View style={styles.root}>
      {/* Compact Child Setup Top Bar */}
      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, 12) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={clearDeviceRole}
          accessibilityLabel="Go back and change device selection"
          style={styles.backBtn}
        >
          <MaterialIcon name="arrow_back" size={18} color={COLORS.softCharcoal} />
          <Text style={styles.backBtnText}>Switch Role</Text>
        </TouchableOpacity>
        <View style={styles.modeTag}>
          <MaterialIcon name="phonelink_lock" size={14} color={COLORS.softCharcoal} />
          <Text style={styles.modeTagText}>CHILD MODE</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {childDevicePairing ? (
          <>
            {/* 1. Live Synced Child Protection Hero Card */}
            <View style={[styles.protectionHero, { backgroundColor: statusTheme.bg }]}>
              <View style={styles.heroTopRow}>
                <View style={styles.heroAvatarRow}>
                  {pairedChild ? (
                    <Image
                      source={
                        pairedChild.photoUri
                          ? { uri: pairedChild.photoUri }
                          : getChildAvatarSource(pairedChild.avatar, pairedChild.age)
                      }
                      style={styles.pairedChildAvatar}
                    />
                  ) : (
                    <View style={styles.pairedFallbackAvatar}>
                      <MaterialIcon name="child_care" size={24} color={COLORS.blushWhite} />
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View
                      style={[
                        styles.heroStatusChip,
                        { backgroundColor: statusTheme.badgeBg },
                      ]}
                    >
                      <MaterialIcon
                        name={statusTheme.icon}
                        size={13}
                        color={statusTheme.badgeColor}
                      />
                      <Text
                        style={[
                          styles.heroStatusChipText,
                          { color: statusTheme.badgeColor },
                        ]}
                      >
                        {statusTheme.badgeText}
                      </Text>
                    </View>
                    <Text numberOfLines={1} style={styles.heroChildName}>
                      {pairedChild?.name || childDevicePairing.childName}
                    </Text>
                    <Text numberOfLines={1} style={styles.heroTierText}>
                      {pairedChild
                        ? `Age ${pairedChild.age} · ${pairedChild.tier}`
                        : `Code ${childDevicePairing.shortCode}`}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.heroHeading}>{statusTheme.title}</Text>
              <Text style={styles.heroDesc}>{statusTheme.desc}</Text>
            </View>

            {/* 2. Pending Requests Live Status (if child asked for anything) */}
            {childPendingRequests.length > 0 && (
              <View style={styles.pendingStatusCard}>
                <View style={styles.pendingStatusIcon}>
                  <MaterialIcon name="hourglass_top" size={20} color={COLORS.softCharcoal} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pendingStatusTitle}>
                    {childPendingRequests.length}{' '}
                    {childPendingRequests.length === 1
                      ? 'request waiting for'
                      : 'requests waiting for'}{' '}
                    {parentFirst}
                  </Text>
                  <Text style={styles.pendingStatusSub}>
                    Latest: &quot;{childPendingRequests[0].title}&quot; · Switch to Parent Mode to
                    approve or block it.
                  </Text>
                </View>
              </View>
            )}

            {/* 3. Interactive App & Website Access Check (Local Simulation) */}
            <View style={styles.stepsCard}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionIconCircle}>
                  <MaterialIcon name="travel_explore" size={19} color={COLORS.softCharcoal} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardHeading}>Try Opening an App or Site</Text>
                  <Text style={styles.cardSub}>
                    Test {parentFirst}&apos;s live rules or ask permission if blocked.
                  </Text>
                </View>
              </View>

              <View style={styles.manualInputRow}>
                <TextInput
                  value={appQuery}
                  onChangeText={setAppQuery}
                  placeholder="e.g. Khan Academy, Discord, Minecraft"
                  placeholderTextColor={COLORS.outline}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={() => evaluateChildAccess(appQuery)}
                  style={styles.manualInput}
                />
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => evaluateChildAccess(appQuery)}
                  style={styles.verifyBtn}
                >
                  <Text style={styles.verifyBtnText}>Check</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickChipsRow}
              >
                {QUICK_TEST_APPS.map((name) => (
                  <TouchableOpacity
                    key={name}
                    activeOpacity={0.8}
                    onPress={() => evaluateChildAccess(name)}
                    style={styles.quickTestChip}
                  >
                    <Text style={styles.quickTestChipText}>{name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {accessResult && (
                <View
                  style={[
                    styles.accessResultCard,
                    accessResult.allowed
                      ? styles.accessResultAllowed
                      : styles.accessResultBlocked,
                  ]}
                >
                  <View style={styles.accessResultTop}>
                    <MaterialIcon
                      name={accessResult.allowed ? 'check_circle' : 'block'}
                      size={20}
                      color={accessResult.allowed ? COLORS.sageDeep : COLORS.error}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.accessResultBadge}>{accessResult.badge}</Text>
                      <Text style={styles.accessResultTitle}>{accessResult.headline}</Text>
                    </View>
                  </View>
                  <Text style={styles.accessResultDesc}>{accessResult.reason}</Text>

                  {!accessResult.allowed && accessResult.canRequestApproval && (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      disabled={isResultAlreadyRequested}
                      onPress={handleRequestParentApproval}
                      style={[
                        styles.askApprovalBtn,
                        isResultAlreadyRequested && styles.askApprovalBtnSent,
                      ]}
                    >
                      <MaterialIcon
                        name={isResultAlreadyRequested ? 'mark_email_read' : 'send_to_mobile'}
                        size={17}
                        color={isResultAlreadyRequested ? COLORS.sageDeep : COLORS.onPrimary}
                      />
                      <Text
                        style={[
                          styles.askApprovalBtnText,
                          isResultAlreadyRequested && { color: COLORS.sageDeep },
                        ]}
                      >
                        {isResultAlreadyRequested
                          ? `Request Sent to ${parentFirst}`
                          : `Ask ${parentFirst} for Approval`}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>

            {/* 4. Active Screen Time & Parent Safety Rules */}
            <View style={styles.stepsCard}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionIconCircle}>
                  <MaterialIcon name="schedule" size={19} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardHeading}>Your Screen Time &amp; Rules</Text>
                  <Text style={styles.cardSub}>
                    Managed by {parentFirst} · Updates live locally
                  </Text>
                </View>
              </View>

              <View style={styles.screenTimeSummaryBox}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Used today</Text>
                  <Text style={styles.detailValue}>
                    {pairedChild?.screenTimeUsedLabel || '0m'} of{' '}
                    {pairedChild?.screenTimeLimitLabel || '2h daily limit'}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${pairedChild?.screenTimePct ?? 25}%` },
                    ]}
                  />
                </View>
                <Text style={styles.limitBreakdownText}>
                  Social: {childLimits.social}m · Games: {childLimits.games}m · Web:{' '}
                  {childLimits.web}m
                </Text>
                {extraMins > 0 && (
                  <View style={styles.extraTimePill}>
                    <MaterialIcon name="add_alarm" size={15} color={COLORS.sageDeep} />
                    <Text style={styles.extraTimeText}>
                      +{extraMins} mins extra time granted by {parentFirst}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.guardrailsGrid}>
                {[
                  { label: 'Social Media', on: childGuardrails.social, icon: 'forum' },
                  { label: 'Online Games', on: childGuardrails.games, icon: 'sports_esports' },
                  { label: 'Safe Web Filter', on: childGuardrails.web, icon: 'language' },
                  { label: 'AI Chatbots', on: childGuardrails.ai, icon: 'smart_toy' },
                ].map((item) => (
                  <View key={item.label} style={styles.guardrailTile}>
                    <View style={styles.guardrailTop}>
                      <MaterialIcon
                        name={item.icon}
                        size={16}
                        color={item.on ? COLORS.sageDeep : COLORS.textSecondary}
                      />
                      <Text
                        style={[
                          styles.guardrailStatus,
                          { color: item.on ? COLORS.sageDeep : COLORS.textSecondary },
                        ]}
                      >
                        {item.on ? 'Protected' : 'Off'}
                      </Text>
                    </View>
                    <Text style={styles.guardrailLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>

              {childSavedRules.length > 0 && (
                <View style={styles.savedRulesSection}>
                  <Text style={styles.savedRulesTitle}>
                    Parent Custom Rules ({childSavedRules.length})
                  </Text>
                  <View style={styles.savedRulesChips}>
                    {childSavedRules.slice(0, 5).map((r) => (
                      <View
                        key={r.id}
                        style={[
                          styles.savedRuleChip,
                          r.rule === 'allowed'
                            ? styles.savedRuleChipAllow
                            : styles.savedRuleChipBlock,
                        ]}
                      >
                        <MaterialIcon
                          name={r.rule === 'allowed' ? 'check' : 'block'}
                          size={12}
                          color={r.rule === 'allowed' ? COLORS.sageDeep : COLORS.errorDeep}
                        />
                        <Text
                          style={[
                            styles.savedRuleChipText,
                            {
                              color:
                                r.rule === 'allowed' ? COLORS.sageDeep : COLORS.errorDeep,
                            },
                          ]}
                        >
                          {r.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* 5. Collapsible Pairing & Local Simulation Details */}
            <View style={styles.fallbackCard}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setPairingInfoOpen((prev) => !prev)}
                style={styles.fallbackHeader}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <MaterialIcon name="science" size={18} color={COLORS.primary} />
                  <Text style={styles.fallbackHeading}>
                    Pairing Details &amp; Local Simulation Mode
                  </Text>
                </View>
                <MaterialIcon
                  name={pairingInfoOpen ? 'expand_less' : 'expand_more'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              {pairingInfoOpen && (
                <View style={{ gap: 10, marginTop: 12 }}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Child Profile</Text>
                    <Text style={styles.detailValue}>{childDevicePairing.childName}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Parent Account</Text>
                    <Text style={styles.detailValue}>{childDevicePairing.parentName}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Pairing Code</Text>
                    <Text style={[styles.detailValue, { color: COLORS.primary }]}>
                      {childDevicePairing.shortCode}
                    </Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Paired At</Text>
                    <Text style={styles.detailValue}>
                      {new Date(childDevicePairing.pairedAt).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <View style={styles.simInfoBanner}>
                    <MaterialIcon name="info" size={17} color={COLORS.primary} />
                    <Text style={styles.simInfoText}>
                      <Text style={styles.bold}>Local Simulation Mode: </Text>
                      Rules, locks, and approval requests share local AsyncStorage state on
                      this device. Enforcing controls across separate physical phones or
                      OS-level apps requires a backend server and native Dev Build later.
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={clearDeviceRole}
              style={styles.switchBtn}
            >
              <MaterialIcon name="swap_horiz" size={18} color={COLORS.primary} />
              <Text style={styles.switchBtnText}>Switch Role (Parent / Child)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleRequestDisconnect}
              style={styles.disconnectBtn}
            >
              <MaterialIcon name="link_off" size={18} color={COLORS.errorDeep} />
              <Text style={styles.disconnectBtnText}>
                {tamperLockArmed
                  ? 'Disconnect This Phone (Parent PIN)'
                  : 'Disconnect This Phone'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* Hero */}
            <View style={styles.heroWrap}>
              <AgeGuardLogo
                variant="icon"
                tone="primary"
                framed
                size={74}
                style={{ marginBottom: 6 }}
              />
              <Text style={styles.title}>Connect to Your Parent&apos;s Account</Text>
              <Text style={styles.subtitle}>
                This phone is in Child Mode. Scan your parent&apos;s QR code to connect this
                device to your family profile.
              </Text>
            </View>

            {/* Simple 3-step instructions */}
            <View style={styles.stepsCard}>
              <Text style={styles.cardHeading}>How pairing works</Text>

              <View style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>1</Text>
                </View>
                <Text style={styles.stepText}>
                  On your parent&apos;s phone, open <Text style={styles.bold}>Child Settings</Text>{' '}
                  and tap <Text style={styles.bold}>Generate Pairing QR</Text>.
                </Text>
              </View>

              <View style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>2</Text>
                </View>
                <Text style={styles.stepText}>
                  Tap <Text style={styles.bold}>Scan Parent QR Code</Text> below and allow camera
                  access.
                </Text>
              </View>

              <View style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>3</Text>
                </View>
                <Text style={styles.stepText}>
                  Point the camera at the QR code to connect in local simulation mode.
                </Text>
              </View>
            </View>

            {/* Camera Permission Denied Recovery */}
            {permissionDenied && (
              <View style={styles.errorCard}>
                <MaterialIcon name="videocam_off" size={22} color={COLORS.error} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.errorTitle}>Camera Access Needed</Text>
                  <Text style={styles.errorBody}>
                    {permission?.canAskAgain === false
                      ? 'Camera permission is disabled in your phone Settings. Please enable Camera access for Expo Go, or enter your parent’s pairing code below.'
                      : 'Please allow camera access so AgeGuard can scan your parent’s QR code, or enter the pairing code below.'}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleOpenScanner}
                    style={styles.inlineRetryBtn}
                  >
                    <MaterialIcon name="refresh" size={16} color={COLORS.onPrimary} />
                    <Text style={styles.inlineRetryText}>Retry Camera Permission</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Explicit Validation Error Cards (Invalid / Expired / Already Used) */}
            {validationResult && !validationResult.ok && (
              <View
                style={[
                  styles.errorCard,
                  validationResult.status === 'expired' && styles.expiredCard,
                ]}
              >
                <MaterialIcon
                  name={
                    validationResult.status === 'expired'
                      ? 'schedule'
                      : validationResult.status === 'already-used'
                      ? 'block'
                      : 'error'
                  }
                  size={22}
                  color={validationResult.status === 'expired' ? COLORS.terracottaDeep : COLORS.error}
                />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.errorTitle}>{validationResult.title}</Text>
                  <Text style={styles.errorBody}>{validationResult.message}</Text>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleOpenScanner}
                    style={styles.inlineRetryBtn}
                  >
                    <MaterialIcon name="qr_code_scanner" size={16} color={COLORS.onPrimary} />
                    <Text style={styles.inlineRetryText}>Scan Again</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Primary Scan Action */}
            <TouchableOpacity
              activeOpacity={0.86}
              onPress={handleOpenScanner}
              style={styles.scanBtn}
            >
              <MaterialIcon name="qr_code_scanner" size={20} color={COLORS.onPrimary} />
              <Text style={styles.scanBtnText}>Scan Parent QR Code</Text>
            </TouchableOpacity>

            {/* Fallback Manual Code / Single-Device Prototype Testing */}
            <View style={styles.fallbackCard}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setTestPanelOpen((prev) => !prev)}
                style={styles.fallbackHeader}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <MaterialIcon name="keyboard" size={18} color={COLORS.primary} />
                  <Text style={styles.fallbackHeading}>
                    Enter Code Manually / Single-Device Test
                  </Text>
                </View>
                <MaterialIcon
                  name={testPanelOpen ? 'expand_less' : 'expand_more'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              {testPanelOpen && (
                <View style={{ gap: 10, marginTop: 10 }}>
                  <Text style={styles.fallbackDesc}>
                    Testing on a single phone or simulator? Paste a pairing link or short code (e.g.{' '}
                    <Text style={styles.bold}>AG-XXXX</Text>) generated in Parent Mode.
                  </Text>

                  {latestActiveToken && (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => runTokenVerification(latestActiveToken.qrValue)}
                      style={styles.quickLocalBtn}
                    >
                      <MaterialIcon name="bolt" size={17} color={COLORS.sageDeep} />
                      <Text style={styles.quickLocalBtnText}>
                        Use Latest Parent QR ({latestActiveToken.payload.shortCode} ·{' '}
                        {latestActiveToken.payload.childName.split(' ')[0]})
                      </Text>
                    </TouchableOpacity>
                  )}

                  <View style={styles.manualInputRow}>
                    <TextInput
                      value={manualInput}
                      onChangeText={setManualInput}
                      placeholder="AG-XXXX or ageguard://pair?..."
                      placeholderTextColor={COLORS.outline}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      style={styles.manualInput}
                    />
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={handleManualVerify}
                      style={styles.verifyBtn}
                    >
                      <Text style={styles.verifyBtnText}>Verify</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.simTestRow}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() =>
                        runTokenVerification(createSampleTestQrPayload('invalid'))
                      }
                      style={styles.simTestBtn}
                    >
                      <Text style={styles.simTestBtnText}>Test Invalid QR</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() =>
                        runTokenVerification(createSampleTestQrPayload('expired'))
                      }
                      style={styles.simTestBtn}
                    >
                      <Text style={styles.simTestBtnText}>Test Expired QR</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Secondary Switch Role Action */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={clearDeviceRole}
              style={styles.switchBtn}
            >
              <MaterialIcon name="swap_horiz" size={18} color={COLORS.primary} />
              <Text style={styles.switchBtnText}>Not a child device? Go back</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Parent PIN Verification Modal (when Protect Settings is active) */}
      <Modal
        visible={pinModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPinModalOpen(false)}
      >
        <Pressable
          style={MODAL_STYLES.backdrop}
          onPress={() => setPinModalOpen(false)}
        >
          <Pressable
            style={MODAL_STYLES.card}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.pinIconCircle}>
                <MaterialIcon name="lock_person" size={20} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardHeading}>Parent PIN Required</Text>
                <Text style={styles.cardSub}>
                  Settings protection is turned on by {parentFirst}.
                </Text>
              </View>
            </View>

            <Text style={styles.pinPromptDesc}>
              Enter the 4-digit Parent Backup PIN to disconnect this child phone.
              {guardianAccount.isDemoAccount ? ' (Demo PIN: 2580)' : ''}
            </Text>

            <TextInput
              value={pinInput}
              onChangeText={(txt) => {
                setPinInput(txt.replace(/\D/g, '').slice(0, 4));
                setPinError(null);
              }}
              placeholder="••••"
              placeholderTextColor={COLORS.outline}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              style={styles.pinField}
            />

            {pinError && <Text style={styles.pinErrorText}>{pinError}</Text>}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setPinModalOpen(false)}
                style={[styles.switchBtn, { flex: 1 }]}
              >
                <Text style={styles.switchBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleVerifyPinForDisconnect}
                style={[styles.verifyBtn, { flex: 1, height: 48 }]}
              >
                <Text style={styles.verifyBtnText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Disconnect Confirmation Dialog */}
      <ConfirmDialog
        isOpen={disconnectConfirmOpen}
        title="Disconnect this phone?"
        message={`Are you sure you want to disconnect ${childFirst}'s device from ${parentFirst}'s AgeGuard profile?`}
        consequenceNote="This phone will return to the Child QR setup screen until scanned again by a parent."
        confirmLabel="Disconnect"
        cancelLabel="Cancel"
        destructive
        onConfirm={executeDisconnect}
        onCancel={() => setDisconnectConfirmOpen(false)}
      />

      {/* Fullscreen Camera QR Scanner Modal */}
      <Modal
        visible={scannerOpen}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setScannerOpen(false)}
      >
        <View style={styles.scannerRoot}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcodeScanned}
          />

          <View
            style={[
              styles.scannerOverlay,
              {
                paddingTop: Math.max(insets.top + 12, 24),
                paddingBottom: Math.max(insets.bottom + 20, 28),
              },
            ]}
          >
            <View style={styles.scannerHeader}>
              <Text style={styles.scannerHeaderTitle}>Scan Parent QR Code</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setScannerOpen(false)}
                style={styles.scannerCloseBtn}
              >
                <MaterialIcon name="close" size={20} color={COLORS.onPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.viewfinderWrap}>
              <View style={styles.viewfinderFrame}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
              <Text style={styles.scannerHint}>
                Point your camera at the AgeGuard QR code on your parent&apos;s phone
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setScannerOpen(false)}
              style={styles.scannerCancelBtn}
            >
              <Text style={styles.scannerCancelText}>Cancel Scanning</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.blushWhite,
  },
  topBar: {
    backgroundColor: COLORS.blushWhite,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#FFF8F7',
    borderBottomColor: '#DFAFA9',
  },
  backBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  modeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.dustyRose,
    borderTopWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#F7E2E6',
    borderBottomColor: '#C28F99',
  },
  modeTagText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    letterSpacing: 0.7,
    color: COLORS.softCharcoal,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    gap: SPACING.md + 2,
  },
  protectionHero: {
    borderRadius: RADII.xl,
    padding: 20,
    gap: 10,
    borderTopWidth: 1.5,
    borderBottomWidth: 3.5,
    borderTopColor: 'rgba(255, 245, 245, 0.22)',
    borderBottomColor: 'rgba(30, 20, 24, 0.35)',
    ...SHADOWS.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  pairedChildAvatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 245, 245, 0.45)',
  },
  pairedFallbackAvatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 245, 245, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    marginBottom: 4,
  },
  heroStatusChipText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
  heroChildName: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.blushWhite,
  },
  heroTierText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: 'rgba(255, 245, 245, 0.84)',
  },
  heroHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    lineHeight: 23,
    color: COLORS.blushWhite,
    marginTop: 2,
  },
  heroDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(255, 245, 245, 0.88)',
  },
  pendingStatusCard: {
    ...CARD_STYLES.peach,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: RADII.lg,
    padding: 16,
  },
  pendingStatusIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pendingStatusTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  pendingStatusSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  quickChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  quickTestChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceSubtle,
    borderTopWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#FFFFFF',
    borderBottomColor: COLORS.clayBottomRim,
  },
  quickTestChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  accessResultCard: {
    borderRadius: RADII.md,
    padding: 16,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 2.5,
    gap: 8,
  },
  accessResultAllowed: {
    backgroundColor: COLORS.peachClay,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
  },
  accessResultBlocked: {
    backgroundColor: COLORS.errorBg,
    borderTopColor: '#FFF8F8',
    borderLeftColor: '#FFF8F8',
    borderRightColor: COLORS.dustyRose,
    borderBottomColor: '#C28F99',
  },
  accessResultTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  accessResultBadge: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  accessResultTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
    marginTop: 1,
  },
  accessResultDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  askApprovalBtn: {
    ...BUTTON_STYLES.primary,
    minHeight: 46,
    marginTop: 2,
  },
  askApprovalBtnSent: {
    backgroundColor: COLORS.peachClay,
    borderTopColor: '#FFF8F7',
    borderBottomColor: '#DFAFA9',
  },
  askApprovalBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.blushWhite,
  },
  screenTimeSummaryBox: {
    ...CARD_STYLES.subtle,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: 8,
  },
  progressTrack: {
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.peachClay,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: COLORS.softCharcoal,
  },
  limitBreakdownText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  extraTimePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: COLORS.clayBottomRim,
    alignSelf: 'flex-start',
  },
  extraTimeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.softCharcoal,
  },
  guardrailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  guardrailTile: {
    width: '48.5%',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    padding: 11,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: COLORS.border,
    borderBottomColor: COLORS.clayBottomRim,
    gap: 4,
  },
  guardrailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guardrailStatus: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
  },
  guardrailLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  savedRulesSection: {
    gap: 6,
    paddingTop: 2,
  },
  savedRulesTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  savedRulesChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  savedRuleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  savedRuleChipAllow: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.clayBottomRim,
  },
  savedRuleChipBlock: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.dustyRose,
  },
  savedRuleChipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
  },
  heroWrap: {
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: 6,
    ...SHADOWS.sm,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 23,
    lineHeight: 29,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 330,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  detailDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  simInfoBanner: {
    ...CARD_STYLES.peach,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  simInfoText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17.5,
    color: COLORS.textSecondary,
  },
  disconnectBtn: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFF8F8',
    borderLeftColor: '#FFF8F8',
    borderRightColor: COLORS.dustyRose,
    borderBottomColor: '#C28F99',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disconnectBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.errorDeep,
  },
  stepsCard: {
    ...CARD_STYLES.base,
    gap: 12,
  },
  cardHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.softCharcoal,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  stepNumText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  stepText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  bold: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.softCharcoal,
  },
  scanBtn: {
    ...BUTTON_STYLES.primary,
    minHeight: 52,
  },
  scanBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.blushWhite,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.errorBg,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 2.5,
    borderTopColor: '#FFF8F8',
    borderLeftColor: '#FFF8F8',
    borderRightColor: COLORS.dustyRose,
    borderBottomColor: '#C28F99',
    borderRadius: RADII.md,
    padding: 16,
  },
  expiredCard: {
    backgroundColor: COLORS.peachClay,
    borderTopColor: '#FFF8F7',
    borderLeftColor: '#FFF8F7',
    borderRightColor: '#ECC2BA',
    borderBottomColor: '#DFAFA9',
  },
  errorTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  errorBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  inlineRetryBtn: {
    alignSelf: 'flex-start',
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.softCharcoal,
  },
  inlineRetryText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.blushWhite,
  },
  fallbackCard: {
    ...CARD_STYLES.base,
  },
  fallbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fallbackHeading: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  fallbackDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  quickLocalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1.5,
    borderBottomWidth: 2.5,
    borderTopColor: '#FFF8F7',
    borderBottomColor: '#DFAFA9',
  },
  quickLocalBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  manualInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  manualInput: {
    flex: 1,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  verifyBtn: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: RADII.md,
    backgroundColor: COLORS.softCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.blushWhite,
  },
  simTestRow: {
    flexDirection: 'row',
    gap: 8,
  },
  simTestBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  simTestBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  switchBtn: {
    ...BUTTON_STYLES.outline,
  },
  switchBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  pinIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinPromptDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  pinField: {
    height: 50,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: 14,
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    letterSpacing: 6,
    textAlign: 'center',
    color: COLORS.softCharcoal,
    marginTop: 10,
    marginBottom: 8,
  },
  pinErrorText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.errorDeep,
    marginBottom: 6,
  },
  scannerRoot: {
    flex: 1,
    backgroundColor: '#363636',
  },
  scannerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(54, 54, 54, 0.52)',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  scannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scannerHeaderTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    color: COLORS.blushWhite,
  },
  scannerCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 245, 245, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewfinderWrap: {
    alignItems: 'center',
    gap: 18,
  },
  viewfinderFrame: {
    width: 240,
    height: 240,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 245, 245, 0.4)',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: COLORS.peachClay,
    borderWidth: 4,
  },
  cornerTL: {
    top: -2,
    left: -2,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 14,
  },
  cornerTR: {
    top: -2,
    right: -2,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 14,
  },
  cornerBL: {
    bottom: -2,
    left: -2,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 14,
  },
  cornerBR: {
    bottom: -2,
    right: -2,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 14,
  },
  scannerHint: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.blushWhite,
    textAlign: 'center',
    maxWidth: 280,
  },
  scannerCancelBtn: {
    minHeight: 48,
    borderRadius: RADII.md,
    backgroundColor: 'rgba(255, 245, 245, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 245, 245, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerCancelText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.blushWhite,
  },
});
