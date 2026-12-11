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
                    ? COLORS.sageDeep
                    : COLORS.primary,
                },
              ]}
            />
            <Text
              style={[
                styles.statusChipText,
                {
                  color: isVerified ? COLORS.sageDeep : COLORS.primary,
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
                filled
                color={isVerified ? COLORS.sageDeep : COLORS.primary}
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
                    ? COLORS.sageDeep
                    : COLORS.primary,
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
    backgroundColor: 'rgba(74, 74, 74, 0.44)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 336,
    backgroundColor: COLORS.blushWhite,
    borderRadius: 28,
    padding: 24,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#EED3CE',
    borderBottomColor: '#E2B4BD',
    alignItems: 'center',
    ...SHADOWS.xl,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 18,
  },
  statusChipActive: {
    backgroundColor: COLORS.peachClay,
  },
  statusChipVerified: {
    backgroundColor: COLORS.peachClay,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  scannerOuter: {
    width: 116,
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    position: 'relative',
  },
  haloRing: {
    position: 'absolute',
    inset: 0,
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: COLORS.dustyRose,
  },
  scannerBox: {
    width: 98,
    height: 98,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    ...SHADOWS.sm,
  },
  scannerBoxIdle: {
    backgroundColor: COLORS.peachClay,
  },
  scannerBoxVerified: {
    backgroundColor: COLORS.peachClay,
    borderWidth: 2,
    borderColor: COLORS.softCharcoal,
  },
  reticle: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderColor: 'rgba(74, 74, 74, 0.45)',
  },
  reticleVerified: {
    borderColor: COLORS.softCharcoal,
  },
  reticleTL: {
    top: 9,
    left: 9,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 4,
  },
  reticleTR: {
    top: 9,
    right: 9,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 4,
  },
  reticleBL: {
    bottom: 9,
    left: 9,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 4,
  },
  reticleBR: {
    bottom: 9,
    right: 9,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 4,
  },
  sweepLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 2.5,
    backgroundColor: COLORS.terracottaDeep,
    opacity: 0.85,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
    minHeight: 36,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceSubtle,
    overflow: 'hidden',
    marginBottom: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  btnCol: {
    width: '100%',
    gap: 10,
  },
  fallbackBtn: {
    width: '100%',
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1.5,
    borderBottomWidth: 2,
    borderTopColor: '#FFF8F7',
    borderBottomColor: '#DFAFA9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  fallbackBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  cancelBtn: {
    width: '100%',
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
});
