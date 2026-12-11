import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../theme';
import { AgeGuardLogo } from './AgeGuardLogo';

export const BrandSplashScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [reduceMotion, setReduceMotion] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!active) return;
        setReduceMotion(enabled);
        if (enabled) {
          fadeAnim.setValue(1);
          scaleAnim.setValue(1);
        } else {
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 240,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
              toValue: 1,
              duration: 260,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]).start();
        }
      })
      .catch(() => {
        fadeAnim.setValue(1);
        scaleAnim.setValue(1);
      });

    return () => {
      active = false;
    };
  }, [fadeAnim, scaleAnim]);

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={styles.softHalo} />
      <Animated.View
        style={[
          reduceMotion
            ? undefined
            : {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
        ]}
      >
        <AgeGuardLogo
          variant="splash"
          size={116}
          tagline="Family Safety & Parental Guidance"
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.blushWhite,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  softHalo: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(226, 180, 189, 0.24)',
  },
});
