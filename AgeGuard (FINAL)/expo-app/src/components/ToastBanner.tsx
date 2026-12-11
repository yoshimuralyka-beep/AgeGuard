import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADII, SHADOWS } from '../theme';
import { MaterialIcon } from './MaterialIcon';

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast, triggerToastUndo } = useApp();
  const insets = useSafeAreaInsets();

  const slideAnim = useRef(new Animated.Value(-10)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;

    const durationMs = toast.durationMs ?? (toast.undoAction ? 3600 : 2200);
    const holdMs = Math.max(400, durationMs - 380);

    slideAnim.setValue(-10);
    opacityAnim.setValue(0);

    const anim = Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.delay(holdMs),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]),
    ]);

    anim.start();
    return () => {
      anim.stop();
    };
  }, [toast, opacityAnim, slideAnim]);

  if (!toast) return null;

  const isDanger = toast.variant === 'danger';
  const containerBg = isDanger ? COLORS.errorBg : COLORS.blushWhite;
  const containerBorder = isDanger ? COLORS.errorBorder : COLORS.roseBorder;
  const iconColor = isDanger ? COLORS.error : COLORS.softCharcoal;
  const textColor = isDanger ? COLORS.error : COLORS.softCharcoal;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: Math.max(insets.top + 8, 14) }]}
    >
      <Animated.View
        style={[
          styles.banner,
          {
            backgroundColor: containerBg,
            borderColor: containerBorder,
            opacity: opacityAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.leftRow}>
          <MaterialIcon
            name={toast.icon || 'check_circle'}
            size={17}
            filled
            color={iconColor}
          />
          <Text numberOfLines={2} style={[styles.messageText, { color: textColor }]}>
            {toast.message}
          </Text>
        </View>

        <View style={styles.rightRow}>
          {Boolean(toast.undoAction) && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={triggerToastUndo}
              style={styles.undoBtn}
            >
              <Text style={styles.undoText}>
                {toast.undoAction?.label || 'Undo'}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={dismissToast}
            accessibilityLabel="Dismiss notification"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.closeBtn}
          >
            <MaterialIcon name="close" size={15} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 80,
  },
  banner: {
    width: '100%',
    maxWidth: 400,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    ...SHADOWS.sm,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  messageText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  undoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    minHeight: 28,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undoText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.softCharcoal,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
