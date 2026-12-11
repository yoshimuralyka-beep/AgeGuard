import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS } from '../assets';
import { COLORS, FONTS, RADII, SPACING } from '../theme';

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
      <Animated.View
        style={[
          styles.brandWrap,
          reduceMotion
            ? undefined
            : {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
        ]}
      >
        <View style={styles.logoFrame}>
          <Image source={ASSETS.logo} style={styles.logo} resizeMode="cover" />
        </View>
        <Text style={styles.wordmark}>AgeGuard</Text>
        <Text style={styles.tagline}>Family Safety &amp; Parental Guidance</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
  },
  brandWrap: {
    alignItems: 'center',
  },
  logoFrame: {
    width: 112,
    height: 112,
    borderRadius: RADII.xxl + 4,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(112, 183, 170, 0.55)',
    backgroundColor: COLORS.primaryDark,
    marginBottom: SPACING.xl,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  wordmark: {
    fontFamily: FONTS.displayBold,
    fontSize: 32,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  tagline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 15,
    color: COLORS.onPrimaryContainer,
    marginTop: 8,
    textAlign: 'center',
  },
});
