import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS } from '../assets';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { MaterialIcon } from '../components/MaterialIcon';
import { useApp } from '../context/AppContext';
import { BUTTON_STYLES, CARD_STYLES, COLORS, FONTS, RADII, SHADOWS, SPACING } from '../theme';

const ONBOARDING_STEPS = [
  {
    id: 'protect',
    eyebrow: 'STEP 1 OF 3',
    title: 'Protect Your Children',
    description:
      'Set age-appropriate guardrails in plain language. AgeGuard keeps mature apps and unsafe sites out of reach.',
    highlightIcon: 'shield',
    highlightText: 'Automatic age-based safety rules',
    image: ASSETS.onboardingProtect,
  },
  {
    id: 'informed',
    eyebrow: 'STEP 2 OF 3',
    title: 'Stay Informed',
    description:
      'See clear updates on what your children open and get notified right away when they ask for permission.',
    highlightIcon: 'notifications_active',
    highlightText: 'Clear alerts and real-time family activity',
    image: ASSETS.onboardingInformed,
  },
  {
    id: 'control',
    eyebrow: 'STEP 3 OF 3',
    title: 'Stay in Control',
    description:
      'Approve requests with one tap, check if a game or site is suitable, and pause access anytime from Home.',
    highlightIcon: 'tune',
    highlightText: 'Simple, reversible parent controls',
    image: ASSETS.onboardingControl,
  },
] as const;

export const OnboardingScreen: React.FC = () => {
  const { completeOnboarding, clearDeviceRole } = useApp();
  const insets = useSafeAreaInsets();
  const [stepIndex, setStepIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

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
      slideAnim.setValue(0);
      return;
    }
    fadeAnim.setValue(0.35);
    slideAnim.setValue(12);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [stepIndex, reduceMotion, fadeAnim, slideAnim]);

  const current = ONBOARDING_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setStepIndex((prev) => prev + 1);
    } else {
      completeOnboarding('signup');
    }
  };

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      {/* Top Bar: Brand & Skip */}
      <View style={styles.topBar}>
        <AgeGuardLogo variant="primary" layout="horizontal" size={34} />
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => completeOnboarding('login')}
          style={styles.skipBtn}
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            width: '100%',
            alignItems: 'center',
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {/* Illustration Frame */}
          <View style={styles.illustrationCard}>
            <Image
              source={current.image}
              style={styles.illustrationImage}
              resizeMode="cover"
            />
          </View>

          {/* Progress Dots */}
          <View style={styles.dotsRow}>
            {ONBOARDING_STEPS.map((s, idx) => {
              const active = idx === stepIndex;
              return (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setStepIndex(idx)}
                  accessibilityLabel={`Go to step ${idx + 1}: ${s.title}`}
                  style={[styles.dot, active ? styles.dotActive : styles.dotIdle]}
                />
              );
            })}
          </View>

          {/* Copy */}
          <View style={styles.copyWrap}>
            <View style={styles.eyebrowPill}>
              <Text style={styles.eyebrow}>{current.eyebrow}</Text>
            </View>
            <Text style={styles.title}>{current.title}</Text>
            <Text style={styles.description}>{current.description}</Text>

            <View style={styles.highlightBadge}>
              <View style={styles.highlightIconWrap}>
                <MaterialIcon
                  name={current.highlightIcon}
                  size={18}
                  color={COLORS.softCharcoal}
                />
              </View>
              <Text style={styles.highlightText}>{current.highlightText}</Text>
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Bottom Controls */}
      <View style={styles.footer}>
        <View style={styles.navRow}>
          <AnimatedPressable
            onPress={() =>
              isFirst
                ? clearDeviceRole()
                : setStepIndex((prev) => Math.max(0, prev - 1))
            }
            style={styles.backBtn}
            accessibilityLabel={isFirst ? 'Switch device selection' : 'Previous step'}
          >
            <MaterialIcon name="arrow_back" size={18} color={COLORS.softCharcoal} />
            <Text style={styles.backBtnText}>
              {isFirst ? 'Switch Device' : 'Back'}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={handleNext}
            style={styles.nextBtn}
          >
            <Text style={styles.nextBtnText}>
              {isLast ? 'Get Started' : 'Next'}
            </Text>
            <MaterialIcon
              name={isLast ? 'check' : 'arrow_forward'}
              size={19}
              color={COLORS.blushWhite}
            />
          </AnimatedPressable>
        </View>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => completeOnboarding('login')}
          style={styles.signInLinkBtn}
        >
          <Text style={styles.signInLinkText}>
            Already have a parent account?{' '}
            <Text style={styles.signInLinkStrong}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
  },
  skipBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1.5,
    borderColor: COLORS.peachBorder,
    justifyContent: 'center',
    ...SHADOWS.xs,
  },
  skipText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    alignItems: 'center',
  },
  illustrationCard: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 4 / 3,
    borderRadius: RADII.xxl,
    padding: 8,
    backgroundColor: COLORS.peachClay,
    borderWidth: 2,
    borderColor: COLORS.blushWhite,
    ...SHADOWS.md,
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
    borderRadius: RADII.xl,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: SPACING.xl,
  },
  dot: {
    height: 9,
    borderRadius: RADII.pill,
  },
  dotActive: {
    width: 28,
    backgroundColor: COLORS.softCharcoal,
  },
  dotIdle: {
    width: 9,
    backgroundColor: COLORS.dustyRose,
  },
  copyWrap: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  eyebrowPill: {
    backgroundColor: COLORS.dustyRoseSoft,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 10,
  },
  eyebrow: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    letterSpacing: 1.1,
    color: COLORS.softCharcoal,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    lineHeight: 32,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  description: {
    fontFamily: FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
  highlightBadge: {
    ...CARD_STYLES.peach,
    marginTop: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADII.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  highlightIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.blushWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  footer: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    gap: 10,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    ...BUTTON_STYLES.outline,
    minWidth: 108,
  },
  backBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.softCharcoal,
  },
  nextBtn: {
    ...BUTTON_STYLES.primary,
    flex: 1,
  },
  nextBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.blushWhite,
  },
  signInLinkBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInLinkText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  signInLinkStrong: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
});
