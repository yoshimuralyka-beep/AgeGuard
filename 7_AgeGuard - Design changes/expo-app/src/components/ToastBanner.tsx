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
    ? '#7E414E'
    : isSuccess
    ? '#4A4A4A'
    : '#4A4A4A';

  const containerBorder = isDanger
    ? '#E2B4BD'
    : isSuccess
    ? '#F7D6D0'
    : '#E2B4BD';

  const iconBg = isDanger
    ? 'rgba(255, 245, 245, 0.2)'
    : isSuccess
    ? 'rgba(247, 214, 208, 0.24)'
    : 'rgba(226, 180, 189, 0.26)';

  const iconColor = '#FFF5F5';

  const barColor = isDanger
    ? '#F7D6D0'
    : isSuccess
    ? '#F7D6D0'
    : '#E2B4BD';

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
            <MaterialIcon name="close" size={16} color="rgba(255,245,245,0.85)" />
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
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 80,
  },
  banner: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderBottomWidth: 3,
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
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  messageText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    lineHeight: 18,
    color: '#FFF5F5',
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  undoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 34,
    borderRadius: 12,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undoText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    letterSpacing: 0.6,
    color: COLORS.softCharcoal,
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
