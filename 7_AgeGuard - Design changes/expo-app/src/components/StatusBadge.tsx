import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme';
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
  { bg: string; border: string; bottomBorder: string; text: string; defaultIcon: string }
> = {
  active: {
    bg: COLORS.peachClay,
    border: '#FFF8F7',
    bottomBorder: '#DFAFA9',
    text: COLORS.softCharcoal,
    defaultIcon: 'verified_user',
  },
  success: {
    bg: COLORS.peachClay,
    border: '#FFF8F7',
    bottomBorder: '#DFAFA9',
    text: COLORS.softCharcoal,
    defaultIcon: 'check_circle',
  },
  warning: {
    bg: COLORS.lavenderSoft,
    border: '#FFFFFF',
    bottomBorder: COLORS.dustyRose,
    text: COLORS.terracottaDeep,
    defaultIcon: 'warning',
  },
  attention: {
    bg: COLORS.dustyRose,
    border: '#F7E2E6',
    bottomBorder: '#C28F99',
    text: COLORS.softCharcoal,
    defaultIcon: 'notification_important',
  },
  blocked: {
    bg: '#EED0D6',
    border: '#FFF5F5',
    bottomBorder: '#C98F9B',
    text: '#66333D',
    defaultIcon: 'block',
  },
  pending: {
    bg: COLORS.lavenderSoft,
    border: '#FFFFFF',
    bottomBorder: COLORS.dustyRose,
    text: COLORS.softCharcoal,
    defaultIcon: 'hourglass_top',
  },
  disabled: {
    bg: COLORS.surfaceSubtle,
    border: '#FFFFFF',
    bottomBorder: COLORS.border,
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
          borderBottomColor: palette.bottomBorder,
        },
        style,
      ]}
    >
      <MaterialIcon
        name={icon || palette.defaultIcon}
        size={compact ? 12 : 14}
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
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderBottomWidth: 2,
    alignSelf: 'flex-start',
    ...SHADOWS.xs,
  },
  pillCompact: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    gap: 4,
  },
  text: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    lineHeight: 15,
  },
  textCompact: {
    fontSize: 10.5,
    lineHeight: 14,
  },
});
