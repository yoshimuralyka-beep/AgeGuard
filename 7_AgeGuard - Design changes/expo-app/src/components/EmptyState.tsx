import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BUTTON_STYLES, CARD_STYLES, COLORS, FONTS, RADII, SPACING } from '../theme';
import { MaterialIcon } from './MaterialIcon';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}) => {
  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <View style={styles.iconCircle}>
        <MaterialIcon name={icon} size={compact ? 24 : 28} color={COLORS.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {(primaryActionLabel || secondaryActionLabel) && (
        <View style={styles.actionsWrap}>
          {primaryActionLabel && onPrimaryAction && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onPrimaryAction}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{primaryActionLabel}</Text>
            </TouchableOpacity>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onSecondaryAction}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>{secondaryActionLabel}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...CARD_STYLES.base,
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.xl,
  },
  containerCompact: {
    paddingVertical: SPACING.xl,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    color: COLORS.softCharcoal,
    textAlign: 'center',
    lineHeight: 24,
  },
  description: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
    maxWidth: 320,
  },
  actionsWrap: {
    marginTop: SPACING.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm + 2,
    width: '100%',
  },
  primaryBtn: {
    ...BUTTON_STYLES.primary,
    minWidth: 160,
  },
  primaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.onPrimary,
  },
  secondaryBtn: {
    ...BUTTON_STYLES.secondary,
    minWidth: 140,
  },
  secondaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
});
