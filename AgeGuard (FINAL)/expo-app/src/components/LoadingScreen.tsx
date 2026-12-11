import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { AgeGuardLogo } from './AgeGuardLogo';

export const LoadingScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [reduceMotion, setReduceMotion] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const glowScale = useRef(new Animated.Value(0.95)).current;
  const glowOpacity = useRef(new Animated.Value(0.32)).current;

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
      fadeAnim.setValue(1);
      scaleAnim.setValue(1);
      glowScale.setValue(1);
      glowOpacity.setValue(0.35);
      return;
    }

    const entrance = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1.035,
            duration: 1150,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowScale, {
            toValue: 1.16,
            duration: 1150,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.52,
            duration: 1150,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 1150,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowScale, {
            toValue: 0.96,
            duration: 1150,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.28,
            duration: 1150,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    entrance.start(({ finished }) => {
      if (finished) {
        breatheLoop.start();
      }
    });

    return () => {
      entrance.stop();
      breatheLoop.stop();
    };
  }, [fadeAnim, glowOpacity, glowScale, reduceMotion, scaleAnim]);

  return (
    <View
      accessible
      accessibilityLabel="Loading AgeGuard"
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={styles.logoStage}>
        <Animated.View
          style={[
            styles.lavenderHalo,
            {
              opacity: glowOpacity,
              transform: [{ scale: glowScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.logoRingWrap,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <AgeGuardLogo
            variant="icon"
            tone="primary"
            framed
            size={108}
            style={styles.logoCard}
          />
        </Animated.View>
      </View>

      <View style={styles.indicatorBlock}>
        <ActivityIndicator size="small" color={COLORS.roseDeep} />
        <Text style={styles.loadingLabel}>Loading AgeGuard…</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.blushWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoStage: {
    width: 184,
    height: 184,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lavenderHalo: {
    position: 'absolute',
    width: 164,
    height: 164,
    borderRadius: 82,
    backgroundColor: COLORS.peachClay,
  },
  logoRingWrap: {
    borderRadius: 34,
    padding: 5,
    backgroundColor: COLORS.roseSoft,
    borderWidth: 1,
    borderColor: COLORS.peachBorder,
    ...SHADOWS.lg,
  },
  logoCard: {
    borderRadius: 30,
  },
  indicatorBlock: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    letterSpacing: 0.2,
  },
});
