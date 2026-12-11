import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BUTTON_STYLES, COLORS, FONTS } from '../theme';
import { AnimatedPressable } from './AnimatedPressable';
import { MaterialIcon } from './MaterialIcon';

interface FloatingActionButtonProps {
  label: string;
  icon?: string;
  onPress: () => void;
  accessibilityLabel?: string;
  hasBottomNav?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Floating action button anchored cleanly above the bottom navigation bar and safe area.
 */
export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  label,
  icon = 'add',
  onPress,
  accessibilityLabel,
  hasBottomNav = true,
  style,
}) => {
  const insets = useSafeAreaInsets();
  const bottomOffset = hasBottomNav
    ? Math.max(insets.bottom, 6) + 70
    : Math.max(insets.bottom, 16) + 12;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: bottomOffset }, style]}
    >
      <AnimatedPressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        style={BUTTON_STYLES.fab}
      >
        <MaterialIcon name={icon} size={20} color={COLORS.blushWhite} />
        <Text style={styles.label}>{label}</Text>
      </AnimatedPressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 18,
    zIndex: 35,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    lineHeight: 18,
    color: COLORS.blushWhite,
  },
});
