import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS } from '../assets';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../theme';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Preparing your family safety tools...',
}) => {
  const insets = useSafeAreaInsets();
  const [reduceMotion, setReduceMotion] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const barSweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      pulseAnim.setValue(1);
      barSweep.setValue(0.35);
      return;
    }

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const sweepLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(barSweep, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(barSweep, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );

    pulseLoop.start();
    sweepLoop.start();
    return () => {
      pulseLoop.stop();
      sweepLoop.stop();
    };
  }, [barSweep, pulseAnim, reduceMotion]);

  const translateX = barSweep.interpolate({
    inputRange: [0, 1],
    outputRange: [-70, 70],
  });

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 20),
          paddingBottom: Math.max(insets.bottom, 24),
        },
      ]}
    >
      <View style={styles.centerBlock}>
        <Animated.View
          style={[
            styles.logoFrame,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Image source={ASSETS.logo} style={styles.logo} resizeMode="cover" />
        </Animated.View>

        <Text style={styles.brand}>AgeGuard</Text>
        <Text style={styles.subtitle}>Checking saved settings and family access</Text>

        {/* Subtle indeterminate preparation bar */}
        <View style={styles.track} accessibilityRole="progressbar">
          <Animated.View
            style={[
              styles.trackFill,
              { transform: [{ translateX }] },
            ]}
          />
        </View>

        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.statusText}>{message}</Text>
        </View>
      </View>

      <Text style={styles.footerNote}>Private, parent-first protection</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
  },
  centerBlock: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
  },
  logoFrame: {
    width: 92,
    height: 92,
    borderRadius: RADII.xxl,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    marginBottom: SPACING.xl,
    ...SHADOWS.md,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brand: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    color: COLORS.primary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  track: {
    width: 140,
    height: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceContainer,
    overflow: 'hidden',
    marginTop: SPACING.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackFill: {
    width: 68,
    height: '100%',
    borderRadius: RADII.pill,
    backgroundColor: COLORS.secondaryDeep,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  statusText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  footerNote: {
    position: 'absolute',
    bottom: 32,
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
});
