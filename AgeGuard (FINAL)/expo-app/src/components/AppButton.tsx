import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native';
import { BUTTON_STYLES, COLORS, FONTS } from '../theme';
import { AnimatedPressable } from './AnimatedPressable';
import { MaterialIcon } from './MaterialIcon';

export type AppButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'danger'
  | 'ghost';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  icon?: string;
  iconRight?: string;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

/**
 * Tactile primary, secondary, outline, destructive, and ghost action button.
 */
export const AppButton: React.FC<AppButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  compact = false,
  accessibilityLabel,
  style,
  textStyle,
}) => {
  const isLightText = variant === 'primary' || variant === 'danger';
  const contentColor = isLightText ? COLORS.blushWhite : COLORS.softCharcoal;

  return (
    <AnimatedPressable
      onPress={onPress}
      loading={loading}
      disabled={disabled}
      spinnerColor={contentColor}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[
        BUTTON_STYLES[variant],
        compact && styles.compact,
        style,
      ]}
    >
      {icon ? <MaterialIcon name={icon} size={18} color={contentColor} /> : null}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          { color: contentColor },
          compact && styles.compactLabel,
          textStyle,
        ]}
      >
        {label}
      </Text>
      {iconRight ? (
        <MaterialIcon name={iconRight} size={18} color={contentColor} />
      ) : null}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  compact: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  compactLabel: {
    fontSize: 13.5,
    lineHeight: 18,
  },
});
