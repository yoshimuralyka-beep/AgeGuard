import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { COLORS, FONTS, RADII, SPACING } from '../theme';
import { MaterialIcon } from './MaterialIcon';

interface SettingRowProps {
  icon: string;
  title: string;
  subtitle?: string;
  iconColor?: string;
  iconBg?: string;
  titleColor?: string;
  onPress?: () => void;
  onInfoPress?: () => void;
  infoAccessibilityLabel?: string;
  expandedHelpText?: string;
  rightSlot?: React.ReactNode;
  rightText?: string;
  showChevron?: boolean;
  showDivider?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Compact, scannable row used across Settings and Child Settings grouped cards.
 */
export const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  title,
  subtitle,
  iconColor = COLORS.softCharcoal,
  iconBg = COLORS.surfaceSubtle,
  titleColor = COLORS.softCharcoal,
  onPress,
  onInfoPress,
  infoAccessibilityLabel,
  expandedHelpText,
  rightSlot,
  rightText,
  showChevron = false,
  showDivider = false,
  accessibilityLabel,
  style,
}) => {
  const rowContent = (
    <View style={styles.rowInner}>
      <View style={styles.leftGroup}>
        <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
          <MaterialIcon name={icon} size={18} color={iconColor} />
        </View>
        <View style={styles.textCol}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: titleColor }]} numberOfLines={1}>
              {title}
            </Text>
            {onInfoPress ? (
              <TouchableOpacity
                onPress={onInfoPress}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={infoAccessibilityLabel || `More info about ${title}`}
                style={styles.infoBtn}
              >
                <MaterialIcon name="info_outline" size={15} color={COLORS.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
          {Boolean(subtitle) && (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.rightGroup}>
        {rightSlot}
        {Boolean(rightText) && <Text style={styles.rightText}>{rightText}</Text>}
        {showChevron ? (
          <MaterialIcon
            name="chevron_right"
            size={18}
            color={titleColor === COLORS.error ? COLORS.error : COLORS.textMuted}
          />
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={[styles.wrapper, showDivider && styles.divider, style]}>
      {onPress ? (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || title}
        >
          {rowContent}
        </TouchableOpacity>
      ) : (
        rowContent
      )}

      {Boolean(expandedHelpText) && (
        <View style={styles.helpBox}>
          <Text style={styles.helpText}>{expandedHelpText}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: 11,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 42,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 20,
    flexShrink: 1,
  },
  infoBtn: {
    padding: 2,
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  rightText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  helpBox: {
    marginTop: SPACING.sm,
    marginLeft: 48,
    padding: 10,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
  },
  helpText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
});
