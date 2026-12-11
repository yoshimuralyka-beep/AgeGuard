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
import { COLORS, FONTS, SHADOWS } from '../theme';
import { MaterialIcon } from './MaterialIcon';

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast, triggerToastUndo } = useApp();
  const insets = useSafeAreaInsets();

  const slideAnim = useRef(new Animated.Value(-16)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!toast) return;

    const durationMs = toast.durationMs ?? (toast.undoAction ? 6500 : 3200);
    const fadeOutDelay = Math.max(300, durationMs - 260);

    slideAnim.setValue(-14);
    opacityAnim.setValue(0);
    progressAnim.setValue(1);

    const anim = Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.delay(fadeOutDelay - 220 > 0 ? fadeOutDelay - 220 : 100),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    ]);

    anim.start();
    return () => {
      anim.stop();
    };
  }, [toast, opacityAnim, progressAnim, slideAnim]);

  if (!toast) return null;

  const isDanger = toast.variant === 'danger';
  const isSuccess = toast.variant === 'success';

  const containerBg = isDanger
    ? 'rgba(140, 48, 43, 0.96)'
    : isSuccess
    ? 'rgba(72, 94, 59, 0.96)'
    : 'rgba(56, 42, 69, 0.96)';

  const containerBorder = isDanger
    ? 'rgba(235, 194, 192, 0.45)'
    : isSuccess
    ? 'rgba(207, 217, 197, 0.48)'
    : 'rgba(184, 166, 217, 0.42)';

  const iconBg = isDanger
    ? 'rgba(252, 238, 237, 0.18)'
    : isSuccess
    ? 'rgba(240, 244, 236, 0.2)'
    : 'rgba(184, 166, 217, 0.24)';

  const iconColor = isDanger
    ? '#FCEEED'
    : isSuccess
    ? '#F0F4EC'
    : '#E5DCF2';

  const barColor = isDanger
    ? 'rgba(235, 194, 192, 0.85)'
    : isSuccess
    ? 'rgba(168, 185, 154, 0.9)'
    : 'rgba(184, 166, 217, 0.85)';

  const widthInterpolate = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: insets.top + 70 }]}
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
          <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
            <MaterialIcon
              name={toast.icon || 'check_circle'}
              size={17}
              filled
              color={iconColor}
            />
          </View>
          <Text style={styles.messageText}>{toast.message}</Text>
        </View>

        <View style={styles.rightRow}>
          {Boolean(toast.undoAction) && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={triggerToastUndo}
              style={styles.undoBtn}
            >
              <Text style={styles.undoText}>
                {toast.undoAction?.label || 'UNDO'}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={dismissToast}
            accessibilityLabel="Dismiss notification"
            style={styles.closeBtn}
          >
            <MaterialIcon name="close" size={16} color="rgba(248,245,240,0.8)" />
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[
            styles.progressBar,
            {
              backgroundColor: barColor,
              width: widthInterpolate,
            },
          ]}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 80,
  },
  banner: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    overflow: 'hidden',
    ...SHADOWS.xl,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  messageText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#F8F5F0',
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  undoBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    minHeight: 32,
    borderRadius: 8,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undoText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    letterSpacing: 0.6,
    color: COLORS.primaryDark,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2.5,
  },
});
