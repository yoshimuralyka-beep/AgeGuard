import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ASSETS } from '../assets';
import { COLORS, FONTS, RADII, SPACING } from '../theme';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Preparing your family safety tools...',
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  return (
    <View style={styles.root}>
      <View style={styles.centerCard}>
        <Animated.View
          style={[
            styles.logoFrame,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Image source={ASSETS.logo} style={styles.logo} resizeMode="cover" />
        </Animated.View>

        <Text style={styles.brand}>AgeGuard</Text>
        <Text style={styles.tagline}>Family Safety &amp; Parental Guidance</Text>

        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={COLORS.secondary} />
          <Text style={styles.statusText}>{message}</Text>
        </View>
      </View>

      <Text style={styles.footerNote}>Calm, parent-first protection</Text>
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
  centerCard: {
    alignItems: 'center',
    maxWidth: 300,
  },
  logoFrame: {
    width: 96,
    height: 96,
    borderRadius: RADII.xxl,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(112, 183, 170, 0.45)',
    backgroundColor: COLORS.primaryDark,
    marginBottom: SPACING.xl,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brand: {
    fontFamily: FONTS.displayBold,
    fontSize: 28,
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.onPrimaryContainer,
    marginTop: 6,
    textAlign: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: SPACING.xxxl,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  statusText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: '#FFFFFF',
  },
  footerNote: {
    position: 'absolute',
    bottom: 36,
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: 'rgba(214, 227, 240, 0.78)',
  },
});
