import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { COLORS, FONTS, RADII } from '../theme';
import { MaterialIcon } from './MaterialIcon';

export type SemanticStatusKind =
  | 'active'
  | 'success'
  | 'warning'
  | 'attention'
  | 'blocked'
  | 'pending'
  | 'disabled';

interface StatusBadgeProps {
  status: SemanticStatusKind;
  label: string;
  icon?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const STATUS_MAP: Record<
  SemanticStatusKind,
  { bg: string; border: string; text: string; defaultIcon: string }
> = {
  active: {
    bg: COLORS.peachClay,
    border: COLORS.roseBorder,
    text: COLORS.softCharcoal,
    defaultIcon: 'verified_user',
  },
  success: {
    bg: COLORS.peachClay,
    border: COLORS.roseBorder,
    text: COLORS.softCharcoal,
    defaultIcon: 'check_circle',
  },
  warning: {
    bg: COLORS.surfaceSubtle,
    border: COLORS.dustyRose,
    text: COLORS.roseDeep,
    defaultIcon: 'warning',
  },
  attention: {
    bg: COLORS.peachClay,
    border: COLORS.dustyRose,
    text: COLORS.softCharcoal,
    defaultIcon: 'notification_important',
  },
  blocked: {
    bg: COLORS.errorBg,
    border: COLORS.dustyRose,
    text: COLORS.error,
    defaultIcon: 'block',
  },
  pending: {
    bg: COLORS.surfaceSubtle,
    border: COLORS.dustyRose,
    text: COLORS.softCharcoal,
    defaultIcon: 'hourglass_top',
  },
  disabled: {
    bg: COLORS.surfaceSubtle,
    border: COLORS.hairline,
    text: COLORS.textSecondary,
    defaultIcon: 'remove',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  icon,
  compact = false,
  style,
}) => {
  const palette = STATUS_MAP[status];
  return (
    <View
      style={[
        styles.pill,
        compact && styles.pillCompact,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <MaterialIcon
        name={icon || palette.defaultIcon}
        size={compact ? 12 : 13}
        color={palette.text}
        filled
      />
      <Text
        numberOfLines={1}
        style={[styles.text, compact && styles.textCompact, { color: palette.text }]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pillCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  text: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    lineHeight: 15,
  },
  textCompact: {
    fontSize: 10.5,
    lineHeight: 14,
  },
});
