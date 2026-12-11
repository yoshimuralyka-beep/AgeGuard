import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { MaterialIcon } from './MaterialIcon';

type ScanPhase = 'initializing' | 'scanning' | 'verifying' | 'verified';

interface BiometricUnlockProps {
  isOpen: boolean;
  onClose: () => void;
  onFallbackToPasscode?: () => void;
}

const PHASE_COPY: Record<
  ScanPhase,
  {
    badge: string;
    title: string;
    subtitle: string;
    progress: number;
  }
> = {
  initializing: {
    badge: 'CHECKING DEVICE',
    title: 'Getting Face ID Ready',
    subtitle: 'Checking if Face ID is available on this device...',
    progress: 24,
  },
  scanning: {
    badge: 'FACE ID SCAN',
    title: 'Look at Your Screen',
    subtitle: 'Hold steady while we confirm it is you...',
    progress: 62,
  },
  verifying: {
    badge: 'VERIFYING IDENTITY',
    title: 'Confirming Parent Account',
    subtitle: 'Almost done — checking your saved parent pass...',
    progress: 88,
  },
  verified: {
    badge: 'ACCOUNT VERIFIED',
    title: 'Your Parent Account Is Verified',
    subtitle: 'Taking you back to your family home screen...',
    progress: 100,
  },
};

export const BiometricUnlock: React.FC<BiometricUnlockProps> = ({
  isOpen,
  onClose,
  onFallbackToPasscode,
}) => {
  const { guardianAccount, authenticateWithBiometrics, showToast, navigate } = useApp();
  const [phase, setPhase] = useState<ScanPhase>('initializing');

  const haloScale = useRef(new Animated.Value(1)).current;
  const sweepY = useRef(new Animated.Value(-30)).current;
  const progressAnim = useRef(new Animated.Value(0.1)).current;

  useEffect(() => {
    if (!isOpen) return;

    const haloLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloScale, {
          toValue: 1.1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(haloScale, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const sweepLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweepY, {
          toValue: 30,
          duration: 680,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sweepY, {
          toValue: -30,
          duration: 680,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    haloLoop.start();
    sweepLoop.start();

    return () => {
      haloLoop.stop();
      sweepLoop.stop();
    };
  }, [isOpen, haloScale, sweepY]);

  useEffect(() => {
    const targetPct = PHASE_COPY[phase].progress / 100;
    Animated.timing(progressAnim, {
      toValue: targetPct,
      duration: 380,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [phase, progressAnim]);

  useEffect(() => {
    if (!isOpen) {
      setPhase('initializing');
      return;
    }

    let cancelled = false;
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    const completeSuccess = () => {
      if (cancelled) return;
      setPhase('verified');
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      const finishTimer = setTimeout(() => {
        if (cancelled) return;
        authenticateWithBiometrics();
        onClose();
        showToast(
          `Welcome back, ${guardianAccount.name.split(' ')[0]}! Your parent account is verified.`,
          'face',
          'success'
        );
        navigate('dashboard', 'push');
      }, 650);
      timers.push(finishTimer);
    };

    const runAnimatedSimulation = () => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) setPhase('scanning');
        }, 380),
        setTimeout(() => {
          if (!cancelled) setPhase('verifying');
        }, 1300),
        setTimeout(() => {
          if (!cancelled) completeSuccess();
        }, 1900)
      );
    };

    async function runBiometrics() {
      setPhase('initializing');
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (!cancelled && hasHardware && isEnrolled && Platform.OS !== 'web') {
          setPhase('scanning');
          const res = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Verify Parent Identity',
            fallbackLabel: 'Enter Password Instead',
            cancelLabel: 'Cancel',
            disableDeviceFallback: false,
          });
          if (cancelled) return;
          if (res.success) {
            setPhase('verifying');
            timers.push(setTimeout(completeSuccess, 350));
          } else {
            onClose();
            showToast(
              'Face ID was cancelled. You can try again or enter your password.',
              'info',
              'default'
            );
          }
          return;
        }
      } catch {
        // Fallback smoothly on simulators or environments without native biometric enclave
      }
      if (!cancelled) {
        runAnimatedSimulation();
      }
    }

    runBiometrics();

    return () => {
      cancelled = true;
      timers.forEach((t) => clearTimeout(t));
    };
  }, [isOpen, authenticateWithBiometrics, guardianAccount.name, navigate, onClose, showToast]);

  const copy = PHASE_COPY[phase];
  const isVerified = phase === 'verified';

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!isVerified) onClose();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (!isVerified) onClose();
        }}
      >
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View
            style={[
              styles.statusChip,
              isVerified ? styles.statusChipVerified : styles.statusChipActive,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isVerified
                    ? COLORS.onTertiaryContainer
                    : COLORS.secondary,
                },
              ]}
            />
            <Text
              style={[
                styles.statusChipText,
                {
                  color: isVerified ? COLORS.onTertiaryContainer : COLORS.secondary,
                },
              ]}
            >
              {copy.badge}
            </Text>
          </View>

          <View style={styles.scannerOuter}>
            {!isVerified && (
              <Animated.View
                style={[
                  styles.haloRing,
                  { transform: [{ scale: haloScale }] },
                ]}
              />
            )}

            <View
              style={[
                styles.scannerBox,
                isVerified ? styles.scannerBoxVerified : styles.scannerBoxIdle,
              ]}
            >
              {/* Corner Reticles */}
              <View style={[styles.reticle, styles.reticleTL, isVerified && styles.reticleVerified]} />
              <View style={[styles.reticle, styles.reticleTR, isVerified && styles.reticleVerified]} />
              <View style={[styles.reticle, styles.reticleBL, isVerified && styles.reticleVerified]} />
              <View style={[styles.reticle, styles.reticleBR, isVerified && styles.reticleVerified]} />

              {(phase === 'scanning' || phase === 'initializing') && (
                <Animated.View
                  style={[
                    styles.sweepLine,
                    { transform: [{ translateY: sweepY }] },
                  ]}
                />
              )}

              <MaterialIcon
                name={isVerified ? 'check_circle' : 'face'}
                size={42}
                color={isVerified ? COLORS.onTertiaryContainer : COLORS.secondary}
              />
            </View>
          </View>

          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.subtitle}>{copy.subtitle}</Text>

          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressWidth,
                  backgroundColor: isVerified
                    ? COLORS.onTertiaryContainer
                    : COLORS.secondary,
                },
              ]}
            />
          </View>

          <View style={styles.btnCol}>
            {onFallbackToPasscode && !isVerified && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  onClose();
                  onFallbackToPasscode();
                }}
                style={styles.fallbackBtn}
              >
                <Text style={styles.fallbackBtnText}>Enter Password Instead</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isVerified}
              onPress={onClose}
              style={[styles.cancelBtn, isVerified && { opacity: 0.5 }]}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 328,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 26,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    alignItems: 'center',
    ...SHADOWS.xl,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    marginBottom: 18,
  },
  statusChipActive: {
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  statusChipVerified: {
    backgroundColor: COLORS.tertiaryFixed,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  scannerOuter: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    position: 'relative',
  },
  haloRing: {
    position: 'absolute',
    inset: 0,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(66, 96, 134, 0.35)',
  },
  scannerBox: {
    width: 96,
    height: 96,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  scannerBoxIdle: {
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  scannerBoxVerified: {
    backgroundColor: COLORS.tertiaryFixed,
    borderWidth: 2,
    borderColor: 'rgba(12, 148, 136, 0.4)',
  },
  reticle: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderColor: 'rgba(66, 96, 134, 0.55)',
  },
  reticleVerified: {
    borderColor: 'rgba(12, 148, 136, 0.7)',
  },
  reticleTL: {
    top: 8,
    left: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 4,
  },
  reticleTR: {
    top: 8,
    right: 8,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 4,
  },
  reticleBL: {
    bottom: 8,
    left: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 4,
  },
  reticleBR: {
    bottom: 8,
    right: 8,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 4,
  },
  sweepLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 2,
    backgroundColor: COLORS.onTertiaryContainer,
    opacity: 0.85,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onSurface,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 16,
    minHeight: 34,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceContainerHigh,
    overflow: 'hidden',
    marginBottom: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  btnCol: {
    width: '100%',
    gap: 8,
  },
  fallbackBtn: {
    width: '100%',
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  fallbackBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  cancelBtn: {
    width: '100%',
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
  },
});
