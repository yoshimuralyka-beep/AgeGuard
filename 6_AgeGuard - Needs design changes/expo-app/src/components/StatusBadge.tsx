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
    bg: COLORS.sageSoft,
    border: COLORS.sageBorder,
    text: COLORS.sageDeep,
    defaultIcon: 'verified_user',
  },
  success: {
    bg: COLORS.sageSoft,
    border: COLORS.sageBorder,
    text: COLORS.sageDeep,
    defaultIcon: 'check_circle',
  },
  warning: {
    bg: COLORS.warningBg,
    border: COLORS.warningBorder,
    text: COLORS.warningDeep,
    defaultIcon: 'warning',
  },
  attention: {
    bg: COLORS.terracottaSoft,
    border: COLORS.terracottaBorder,
    text: COLORS.terracottaDeep,
    defaultIcon: 'notification_important',
  },
  blocked: {
    bg: COLORS.errorBg,
    border: COLORS.errorBorder,
    text: COLORS.errorDeep,
    defaultIcon: 'block',
  },
  pending: {
    bg: COLORS.lavenderSoft,
    border: COLORS.lavenderBorder,
    text: COLORS.lavenderDeep,
    defaultIcon: 'hourglass_top',
  },
  disabled: {
    bg: COLORS.surfaceContainer,
    border: COLORS.outlineVariant,
    text: COLORS.textMuted,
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pillCompact: {
    paddingHorizontal: 8,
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
