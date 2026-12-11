import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { CARD_STYLES, COLORS, FONTS, SPACING, TYPOGRAPHY } from '../theme';
import { MaterialIcon } from './MaterialIcon';

interface SectionCardProps {
  title?: string;
  metaText?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  variant?: 'base' | 'peach' | 'subtle' | 'rose';
  grouped?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  cardStyle?: StyleProp<ViewStyle>;
}

/**
 * Consistent section wrapper with clear visual hierarchy and optional header action.
 */
export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  metaText,
  actionLabel,
  onActionPress,
  variant = 'base',
  grouped = false,
  children,
  style,
  cardStyle,
}) => {
  return (
    <View style={[styles.section, style]}>
      {(title || metaText || actionLabel) && (
        <View style={styles.headerRow}>
          {title ? <Text style={TYPOGRAPHY.sectionHeading}>{title}</Text> : <View />}
          {actionLabel && onActionPress ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onActionPress}
              style={styles.actionBtn}
            >
              <Text style={styles.actionText}>{actionLabel}</Text>
              <MaterialIcon name="chevron_right" size={16} color={COLORS.softCharcoal} />
            </TouchableOpacity>
          ) : metaText ? (
            <Text style={styles.metaText}>{metaText}</Text>
          ) : null}
        </View>
      )}
      <View
        style={[
          CARD_STYLES[variant],
          grouped && styles.groupedCard,
          cardStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: SPACING.sm + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 32,
  },
  actionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  metaText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: SPACING.md,
  },
});
