import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { COLORS, MOTION } from '../theme';

interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  loading?: boolean;
  spinnerColor?: string;
  children: React.ReactNode;
}

export const AnimatedPressable: React.FC<AnimatedPressableProps> = ({
  style,
  scaleTo = 0.97,
  loading = false,
  spinnerColor = COLORS.onPrimary,
  disabled,
  onPressIn,
  onPressOut,
  children,
  ...rest
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const isDisabled = Boolean(disabled || loading);

  const handlePressIn = (e: GestureResponderEvent) => {
    if (!isDisabled) {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: scaleTo,
          duration: MOTION.fast / 2,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.9,
          duration: MOTION.fast / 2,
          useNativeDriver: true,
        }),
      ]).start();
    }
    onPressIn?.(e);
  };

  const handlePressOut = (e: GestureResponderEvent) => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: MOTION.fast,
        useNativeDriver: true,
      }),
    ]).start();
    onPressOut?.(e);
  };

  return (
    <Pressable
      disabled={isDisabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      {...rest}
    >
      <Animated.View
        style={[
          style,
          isDisabled && { opacity: 0.56 },
          {
            opacity: isDisabled ? 0.56 : opacityAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {loading ? <ActivityIndicator size="small" color={spinnerColor} /> : children}
      </Animated.View>
    </Pressable>
  );
};
