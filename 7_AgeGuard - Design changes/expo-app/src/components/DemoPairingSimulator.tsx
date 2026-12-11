import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme';
import {
  ActivePairingToken,
  ChildProfile,
  SimulatedPairingRecord,
} from '../types';
import { MaterialIcon } from './MaterialIcon';
import { QrCodeMatrix } from './QrCodeMatrix';

type DemoPhase = 'scanning' | 'verifying' | 'success';

interface DemoPairingSimulatorProps {
  isOpen: boolean;
  child: ChildProfile | null;
  activeToken?: ActivePairingToken;
  onEnsureToken: () => ActivePairingToken | null;
  onCompleteDemoPairing: (token?: ActivePairingToken) => SimulatedPairingRecord | null;
  onUnpairDemoDevice: () => void;
  onClose: () => void;
}

const VERIFY_STEPS = [
  'QR code recognized',
  'Verifying pairing request',
  'Connecting child device',
];

function formatPairingDateTime(ts: number): string {
  const date = new Date(ts);
  const datePart = date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export const DemoPairingSimulator: React.FC<DemoPairingSimulatorProps> = ({
  isOpen,
  child,
  activeToken,
  onEnsureToken,
  onCompleteDemoPairing,
  onUnpairDemoDevice,
  onClose,
}) => {
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<DemoPhase>('scanning');
  const [verifyStage, setVerifyStage] = useState(0);
  const [demoToken, setDemoToken] = useState<ActivePairingToken | undefined>(activeToken);
  const [pairedResult, setPairedResult] = useState<SimulatedPairingRecord | null>(null);
  const [runCycle, setRunCycle] = useState(0);

  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const successScaleAnim = useRef(new Animated.Value(0.6)).current;
  const successOpacityAnim = useRef(new Animated.Value(0)).current;

  const ensureTokenRef = useRef(onEnsureToken);
  ensureTokenRef.current = onEnsureToken;
  const completeRef = useRef(onCompleteDemoPairing);
  completeRef.current = onCompleteDemoPairing;

  const beginDemoSequence = useCallback(
    (forceFreshToken = false) => {
      let resolved = activeToken;
      if (forceFreshToken || !resolved || resolved.payload.expiresAt <= Date.now()) {
        resolved = ensureTokenRef.current() || resolved;
      }
      setDemoToken(resolved);
      setPairedResult(null);
      setVerifyStage(0);
      setPhase('scanning');
      setRunCycle((c) => c + 1);
    },
    [activeToken]
  );

  useEffect(() => {
    if (!isOpen || !child) return;
    beginDemoSequence(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, child?.id]);

  // Orchestrate scan -> verify -> success timeline
  useEffect(() => {
    if (!isOpen || !child || runCycle === 0) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    // 1. Scanning animation for 2.1s, then enter Verification
    timers.push(
      setTimeout(() => {
        setPhase('verifying');
        setVerifyStage(1);
      }, 2100)
    );

    // 2. Verification steps
    timers.push(
      setTimeout(() => {
        setVerifyStage(2);
      }, 2950)
    );
    timers.push(
      setTimeout(() => {
        setVerifyStage(3);
      }, 3800)
    );

    // 3. Complete & persist Demo Pairing, show Success
    timers.push(
      setTimeout(() => {
        const record = completeRef.current(demoToken);
        setPairedResult(record);
        setPhase('success');
      }, 4550)
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [isOpen, child, runCycle, demoToken]);

  // Scanning laser loop
  useEffect(() => {
    if (!isOpen || phase !== 'scanning') {
      scanLineAnim.stopAnimation();
      return;
    }
    scanLineAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1250,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1250,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isOpen, phase, scanLineAnim]);

  // Verification pulse & progress bar
  useEffect(() => {
    if (!isOpen || phase !== 'verifying') {
      pulseAnim.stopAnimation();
      return;
    }
    progressAnim.setValue(0.12);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [isOpen, phase, progressAnim, pulseAnim]);

  // Success checkmark pop-in
  useEffect(() => {
    if (!isOpen || phase !== 'success') return;
    successScaleAnim.setValue(0.6);
    successOpacityAnim.setValue(0);
    Animated.parallel([
      Animated.spring(successScaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 75,
        useNativeDriver: true,
      }),
      Animated.timing(successOpacityAnim, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isOpen, phase, successOpacityAnim, successScaleAnim]);

  if (!isOpen || !child) return null;

  const firstName = child.name.split(' ')[0] || child.name;
  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 168],
  });
  const progressBarWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['12%', '100%'],
  });

  const stepIndex = phase === 'scanning' ? 1 : phase === 'verifying' ? 2 : 3;

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={phase === 'success' ? onClose : undefined}>
        <Pressable
          style={[
            styles.card,
            { paddingBottom: Math.max(insets.bottom + 14, 22) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Top Bar */}
          <View style={styles.topRow}>
            <View style={styles.demoPill}>
              <MaterialIcon name="science" size={14} color={COLORS.lavenderDeep} />
              <Text style={styles.demoPillText}>
                {phase === 'success' ? 'Demo Paired' : 'Simulated Child Device'}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onClose}
              accessibilityLabel="Close demo pairing simulator"
              style={styles.closeBtn}
            >
              <MaterialIcon name="close" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* 3-Step Visual Indicator */}
          <View style={styles.stepTrackRow}>
            {['Scan', 'Verify', 'Paired'].map((label, idx) => {
              const current = idx + 1;
              const isDone = stepIndex > current || (phase === 'success' && current === 3);
              const isActive = stepIndex === current && phase !== 'success';
              return (
                <View key={label} style={styles.stepChip}>
                  <View
                    style={[
                      styles.stepBar,
                      isDone
                        ? styles.stepBarDone
                        : isActive
                        ? styles.stepBarActive
                        : styles.stepBarIdle,
                    ]}
                  />
                  <Text
                    style={[
                      styles.stepLabel,
                      isDone
                        ? styles.stepLabelDone
                        : isActive
                        ? styles.stepLabelActive
                        : styles.stepLabelIdle,
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {phase === 'scanning' && (
              <View style={styles.phaseWrap}>
                <View style={styles.scannerHeader}>
                  <View style={styles.phoneBadge}>
                    <MaterialIcon name="smartphone" size={16} color={COLORS.primary} />
                    <Text style={styles.phoneBadgeText}>Child&apos;s Phone Camera</Text>
                  </View>
                  <Text style={styles.phaseTitle}>Scanning for pairing code...</Text>
                  <Text style={styles.phaseSub}>
                    Simulating {firstName}&apos;s phone reading your generated QR code
                  </Text>
                </View>

                {/* Animated Scanner Viewfinder */}
                <View style={styles.viewfinder}>
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />

                  <View style={styles.qrPreviewBox}>
                    {demoToken ? (
                      <QrCodeMatrix value={demoToken.qrValue} size={146} />
                    ) : (
                      <MaterialIcon name="qr_code_2" size={110} color={COLORS.primary} />
                    )}
                  </View>

                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.scanLaser,
                      { transform: [{ translateY: scanLineTranslateY }] },
                    ]}
                  />
                </View>

                <View style={styles.scanningStatusPill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.scanningStatusText}>
                    Reading token {demoToken?.payload.shortCode || 'AG-DEMO'}...
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={onClose}
                  style={styles.cancelLinkBtn}
                >
                  <Text style={styles.cancelLinkText}>Cancel Demo</Text>
                </TouchableOpacity>
              </View>
            )}

            {phase === 'verifying' && (
              <View style={styles.phaseWrap}>
                <Animated.View
                  style={[
                    styles.verifyEmblem,
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                >
                  <MaterialIcon name="verified_user" size={38} color={COLORS.primary} />
                </Animated.View>

                <Text style={styles.phaseTitle}>Verifying Pairing Request</Text>
                <Text style={styles.phaseSub}>
                  Connecting Child&apos;s Phone to {firstName}&apos;s profile
                </Text>

                <View style={styles.progressTrack}>
                  <Animated.View
                    style={[styles.progressFill, { width: progressBarWidth }]}
                  />
                </View>

                <View style={styles.verifyList}>
                  {VERIFY_STEPS.map((stepText, idx) => {
                    const stepNum = idx + 1;
                    const isCompleted = verifyStage > stepNum || (verifyStage === 3 && stepNum === 3);
                    const isCurrent = verifyStage === stepNum && !isCompleted;
                    return (
                      <View
                        key={stepText}
                        style={[
                          styles.verifyRow,
                          isCompleted && styles.verifyRowDone,
                          isCurrent && styles.verifyRowActive,
                        ]}
                      >
                        <MaterialIcon
                          name={
                            isCompleted
                              ? 'check_circle'
                              : isCurrent
                              ? 'sync'
                              : 'schedule'
                          }
                          size={19}
                          color={
                            isCompleted
                              ? COLORS.sageDeep
                              : isCurrent
                              ? COLORS.primary
                              : COLORS.textSecondary
                          }
                          filled={isCompleted}
                        />
                        <Text
                          style={[
                            styles.verifyRowText,
                            isCompleted && styles.verifyRowTextDone,
                            isCurrent && styles.verifyRowTextActive,
                          ]}
                        >
                          {stepText}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {phase === 'success' && (
              <View style={styles.phaseWrap}>
                <Animated.View
                  style={[
                    styles.successEmblem,
                    {
                      opacity: successOpacityAnim,
                      transform: [{ scale: successScaleAnim }],
                    },
                  ]}
                >
                  <MaterialIcon
                    name="check_circle"
                    size={46}
                    color={COLORS.sageDeep}
                    filled
                  />
                </Animated.View>

                <Text style={styles.successTitle}>Device Paired Successfully!</Text>

                <View style={styles.demoPairedBadge}>
                  <MaterialIcon name="science" size={14} color={COLORS.lavenderDeep} />
                  <Text style={styles.demoPairedBadgeText}>
                    Demo Paired · Simulated Pairing
                  </Text>
                </View>

                <Text style={styles.successCaption}>
                  Saved locally on this device so you can preview the complete pairing experience.
                </Text>

                {/* Simulated Paired Device Summary Card */}
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Device</Text>
                    <View style={styles.summaryDeviceVal}>
                      <MaterialIcon name="smartphone" size={15} color={COLORS.primary} />
                      <Text style={styles.summaryValue}>
                        {pairedResult?.deviceLabel || "Child's Phone"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Child Profile</Text>
                    <Text style={styles.summaryValue}>{child.name}</Text>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Pairing Date</Text>
                    <Text style={styles.summaryValue}>
                      {formatPairingDateTime(pairedResult?.pairedAt || Date.now())}
                    </Text>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Status</Text>
                    <View style={styles.statusChip}>
                      <Text style={styles.statusChipText}>
                        Demo Paired ({pairedResult?.shortCode || demoToken?.payload.shortCode})
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Success Actions */}
                <View style={styles.successActions}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={onClose}
                    style={styles.doneBtn}
                  >
                    <MaterialIcon name="check" size={18} color={COLORS.onPrimary} />
                    <Text style={styles.doneBtnText}>Done</Text>
                  </TouchableOpacity>

                  <View style={styles.secondaryActionRow}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => beginDemoSequence(true)}
                      style={styles.replayBtn}
                    >
                      <MaterialIcon name="refresh" size={16} color={COLORS.primary} />
                      <Text style={styles.replayBtnText}>Run Demo Again</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        onUnpairDemoDevice();
                        onClose();
                      }}
                      style={styles.unpairBtn}
                    >
                      <MaterialIcon name="link_off" size={16} color={COLORS.errorDeep} />
                      <Text style={styles.unpairBtnText}>Unpair</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 74, 74, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: COLORS.blushWhite,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 20,
    maxHeight: '90%',
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#EED3CE',
    borderBottomColor: '#E2B4BD',
    ...SHADOWS.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  demoPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTrackRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    marginBottom: 14,
  },
  stepChip: {
    flex: 1,
    gap: 5,
    alignItems: 'center',
  },
  stepBar: {
    width: '100%',
    height: 5,
    borderRadius: 3,
  },
  stepBarDone: {
    backgroundColor: COLORS.dustyRose,
  },
  stepBarActive: {
    backgroundColor: COLORS.softCharcoal,
  },
  stepBarIdle: {
    backgroundColor: COLORS.surfaceSubtle,
  },
  stepLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
  },
  stepLabelDone: {
    color: COLORS.softCharcoal,
  },
  stepLabelActive: {
    color: COLORS.softCharcoal,
  },
  stepLabelIdle: {
    color: COLORS.textSecondary,
  },
  body: {
    paddingTop: 4,
    paddingBottom: 6,
  },
  phaseWrap: {
    alignItems: 'center',
    gap: 14,
  },
  scannerHeader: {
    alignItems: 'center',
    gap: 6,
  },
  phoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  phoneBadgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  phaseTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  phaseSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  viewfinder: {
    width: 218,
    height: 200,
    borderRadius: 24,
    backgroundColor: COLORS.softCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.dustyRose,
    ...SHADOWS.md,
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: COLORS.peachClay,
    zIndex: 3,
  },
  cornerTL: {
    top: 10,
    left: 10,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: 10,
    right: 10,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 8,
  },
  qrPreviewBox: {
    padding: 9,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  scanLaser: {
    position: 'absolute',
    left: 14,
    right: 14,
    top: 0,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: COLORS.peachClay,
    shadowColor: COLORS.peachClay,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 4,
  },
  scanningStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.terracottaDeep,
  },
  scanningStatusText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  cancelLinkBtn: {
    minHeight: 46,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  verifyEmblem: {
    width: 82,
    height: 82,
    borderRadius: 28,
    backgroundColor: COLORS.peachClay,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    ...SHADOWS.sm,
  },
  progressTrack: {
    width: '100%',
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceSubtle,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.softCharcoal,
  },
  verifyList: {
    width: '100%',
    gap: 8,
    marginTop: 4,
  },
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  verifyRowActive: {
    backgroundColor: COLORS.lavenderSoft,
    borderColor: COLORS.dustyRose,
  },
  verifyRowDone: {
    backgroundColor: COLORS.peachClay,
    borderColor: '#FFFFFF',
  },
  verifyRowText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  verifyRowTextActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
  verifyRowTextDone: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
  successEmblem: {
    width: 84,
    height: 84,
    borderRadius: 30,
    backgroundColor: COLORS.peachClay,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    ...SHADOWS.sm,
  },
  successTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  demoPairedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.dustyRose,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  demoPairedBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  successCaption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  summaryCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderBottomWidth: 2.5,
    borderColor: '#FFFFFF',
    borderBottomColor: '#E9C6C0',
    padding: 16,
    gap: 10,
    ...SHADOWS.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  summaryDeviceVal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  summaryValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.surfaceSubtle,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  statusChipText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.softCharcoal,
  },
  successActions: {
    width: '100%',
    gap: 10,
    marginTop: 4,
  },
  doneBtn: {
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: COLORS.softCharcoal,
    borderTopWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#666666',
    borderBottomColor: '#2E2E2E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    ...SHADOWS.sm,
  },
  doneBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.blushWhite,
  },
  secondaryActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  replayBtn: {
    flex: 1.4,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1.5,
    borderBottomWidth: 2,
    borderTopColor: '#FFF8F7',
    borderBottomColor: '#DFAFA9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  replayBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  unpairBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: COLORS.lavenderSoft,
    borderTopWidth: 1.5,
    borderBottomWidth: 2,
    borderTopColor: '#FFFFFF',
    borderBottomColor: COLORS.dustyRose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  unpairBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.errorDeep,
  },
});
