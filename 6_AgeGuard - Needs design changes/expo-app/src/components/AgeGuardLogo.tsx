import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme';

export type AgeGuardLogoVariant = 'primary' | 'light' | 'icon' | 'splash';
export type AgeGuardLogoTone = 'primary' | 'light';

interface AgeGuardLogoProps {
  variant?: AgeGuardLogoVariant;
  tone?: AgeGuardLogoTone;
  size?: number;
  layout?: 'horizontal' | 'stacked';
  showTagline?: boolean;
  tagline?: string;
  framed?: boolean;
  style?: StyleProp<ViewStyle>;
}

const OUTER_SHIELD_PATH =
  'M 50 8.4 C 51.0 8.4 52.0 8.6 52.9 9.0 L 82.8 20.6 C 85.7 21.7 87.5 24.4 87.5 27.5 L 87.5 45.2 C 87.5 67.2 73.6 83.2 52.4 91.4 C 50.9 92.0 49.1 92.0 47.6 91.4 C 26.4 83.2 12.5 67.2 12.5 45.2 L 12.5 27.5 C 12.5 24.4 14.3 21.7 17.2 20.6 L 47.1 9.0 C 48.0 8.6 49.0 8.4 50 8.4 Z';
const GAP_SHIELD_PATH =
  'M 50 17.0 C 50.7 17.0 51.4 17.1 52.1 17.4 L 76.2 26.8 C 77.9 27.5 79.0 29.1 79.0 30.9 L 79.0 45.4 C 79.0 63.3 67.8 76.5 50.9 83.2 C 50.3 83.4 49.7 83.4 49.1 83.2 C 32.2 76.5 21.0 63.3 21.0 45.4 L 21.0 30.9 C 21.0 29.1 22.1 27.5 23.8 26.8 L 47.9 17.4 C 48.6 17.1 49.3 17.0 50 17.0 Z';
const INNER_SHIELD_PATH =
  'M 50 21.2 C 50.5 21.2 51.0 21.3 51.5 21.5 L 72.7 29.7 C 74.1 30.3 75.0 31.6 75.0 33.1 L 75.0 45.6 C 75.0 61.3 65.2 73.0 50.6 78.9 C 50.2 79.1 49.8 79.1 49.4 78.9 C 34.8 73.0 25.0 61.3 25.0 45.6 L 25.0 33.1 C 25.0 31.6 25.9 30.3 27.3 29.7 L 48.5 21.5 C 49.0 21.3 49.5 21.2 50 21.2 Z';
const LEFT_HIGHLIGHT_PATH =
  'M 50 21.2 L 48.5 21.5 L 27.3 29.7 C 25.9 30.3 25.0 31.6 25.0 33.1 L 25.0 45.6 C 25.0 58.0 31.2 68.0 41.2 74.6 L 43.3 71.5 C 34.3 65.4 28.8 56.5 28.8 45.6 L 28.8 34.4 C 28.8 33.4 29.4 32.5 30.4 32.1 L 50 24.5 Z';
const CHECKMARK_PATH =
  'M 35.7 44.4 L 40.5 39.6 L 46.9 46.0 L 59.5 33.4 L 64.3 38.2 L 46.9 55.6 Z';
const HEART_PATH =
  'M 50 64.8 C 51.6 60.8 56.2 60.2 58.8 62.6 C 61.5 65.1 61.2 69.5 58.2 72.6 L 50 79.4 L 41.8 72.6 C 38.8 69.5 38.5 65.1 41.2 62.6 C 43.8 60.2 48.4 60.8 50 64.8 Z';

const LOGO_COLORS = {
  deepPlum: '#382A45',
  warmIvory: '#F8F5F0',
  softLavender: '#B8A6D9',
  terracotta: '#D9826B',
  charcoal: '#302D33',
} as const;

export const AgeGuardSymbol: React.FC<{
  tone?: AgeGuardLogoTone;
  size?: number;
  framed?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ tone = 'primary', size = 48, framed = false, style }) => {
  const isLight = tone === 'light';
  const shieldFill = isLight ? LOGO_COLORS.warmIvory : LOGO_COLORS.deepPlum;
  const gapFill = isLight ? LOGO_COLORS.deepPlum : LOGO_COLORS.warmIvory;
  const checkFill = isLight ? LOGO_COLORS.deepPlum : LOGO_COLORS.warmIvory;

  const iconPx = framed ? Math.round(size * 0.74) : size;

  const mark = (
    <Svg
      width={iconPx}
      height={iconPx}
      viewBox="0 0 100 100"
      accessibilityRole="image"
      accessibilityLabel="AgeGuard logo"
    >
      <Path
        fill={shieldFill}
        fillRule="evenodd"
        clipRule="evenodd"
        d={`${OUTER_SHIELD_PATH} ${GAP_SHIELD_PATH}`}
      />
      <Path fill={shieldFill} d={INNER_SHIELD_PATH} />
      <Path fill={LOGO_COLORS.softLavender} d={LEFT_HIGHLIGHT_PATH} />
      <Path fill={checkFill} d={CHECKMARK_PATH} />
      <Path
        fill="none"
        stroke={gapFill}
        strokeWidth={6.2}
        strokeLinejoin="round"
        d={HEART_PATH}
      />
      <Path fill={LOGO_COLORS.terracotta} d={HEART_PATH} />
    </Svg>
  );

  if (!framed) {
    return style ? <View style={style}>{mark}</View> : mark;
  }

  return (
    <View
      style={[
        styles.framedBase,
        {
          width: size,
          height: size,
          borderRadius: Math.max(12, Math.round(size * 0.24)),
        },
        isLight ? styles.framedDark : styles.framedLight,
        style,
      ]}
    >
      {mark}
    </View>
  );
};

export const AgeGuardLogo: React.FC<AgeGuardLogoProps> = ({
  variant = 'primary',
  tone,
  size,
  layout,
  showTagline,
  tagline = 'Family Safety & Parental Guidance',
  framed,
  style,
}) => {
  const effectiveTone: AgeGuardLogoTone =
    tone ?? (variant === 'light' || variant === 'splash' ? 'light' : 'primary');

  if (variant === 'icon') {
    return (
      <AgeGuardSymbol
        tone={effectiveTone}
        size={size ?? 36}
        framed={framed ?? false}
        style={style}
      />
    );
  }

  if (variant === 'splash') {
    const iconSize = size ?? 108;
    return (
      <View style={[styles.splashWrap, style]}>
        <View
          style={[
            styles.splashFrame,
            {
              width: iconSize,
              height: iconSize,
              borderRadius: Math.round(iconSize * 0.26),
            },
          ]}
        >
          <AgeGuardSymbol tone="light" size={Math.round(iconSize * 0.76)} />
        </View>
        <Text style={styles.splashWordmark}>AgeGuard</Text>
        <Text style={styles.splashTagline}>{tagline}</Text>
      </View>
    );
  }

  const resolvedLayout = layout ?? 'horizontal';
  const iconSize = size ?? (resolvedLayout === 'stacked' ? 68 : 38);
  const isLight = effectiveTone === 'light';

  if (resolvedLayout === 'stacked') {
    return (
      <View style={[styles.stackedWrap, style]}>
        <AgeGuardSymbol
          tone={effectiveTone}
          size={iconSize}
          framed={framed ?? true}
          style={{ marginBottom: 12 }}
        />
        <Text style={[styles.stackedWordmark, isLight && styles.wordmarkLight]}>AgeGuard</Text>
        {showTagline && (
          <Text style={[styles.stackedTagline, isLight && styles.taglineLight]}>{tagline}</Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.horizontalWrap, style]}>
      <AgeGuardSymbol tone={effectiveTone} size={iconSize} framed={framed ?? false} />
      <View>
        <Text style={[styles.horizontalWordmark, isLight && styles.wordmarkLight]}>AgeGuard</Text>
        {showTagline && (
          <Text style={[styles.horizontalTagline, isLight && styles.taglineLight]}>{tagline}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  framedBase: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  framedLight: {
    backgroundColor: LOGO_COLORS.warmIvory,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.xs,
  },
  framedDark: {
    backgroundColor: '#2C2038',
    borderWidth: 1.5,
    borderColor: 'rgba(184, 166, 217, 0.45)',
    ...SHADOWS.lg,
  },
  splashWrap: {
    alignItems: 'center',
  },
  splashFrame: {
    backgroundColor: '#2D2039',
    borderWidth: 1.5,
    borderColor: 'rgba(184, 166, 217, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    ...SHADOWS.lg,
  },
  splashWordmark: {
    fontFamily: FONTS.displayBold,
    fontSize: 32,
    color: LOGO_COLORS.warmIvory,
    letterSpacing: -0.5,
  },
  splashTagline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 15,
    color: COLORS.onPrimaryContainer,
    marginTop: 8,
    textAlign: 'center',
  },
  stackedWrap: {
    alignItems: 'center',
  },
  stackedWordmark: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    color: LOGO_COLORS.charcoal,
    letterSpacing: -0.4,
  },
  stackedTagline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.secondaryDeep,
    marginTop: 3,
    textAlign: 'center',
  },
  horizontalWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  horizontalWordmark: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: LOGO_COLORS.charcoal,
    letterSpacing: -0.3,
  },
  horizontalTagline: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    color: COLORS.secondaryDeep,
    marginTop: 1,
  },
  wordmarkLight: {
    color: LOGO_COLORS.warmIvory,
  },
  taglineLight: {
    color: LOGO_COLORS.softLavender,
  },
});
