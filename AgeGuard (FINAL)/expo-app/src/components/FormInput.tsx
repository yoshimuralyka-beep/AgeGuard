import React, { ComponentRef, useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { COLORS, FONTS, INPUT_STYLES, SPACING } from '../theme';
import { MaterialIcon } from './MaterialIcon';

interface FormInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  required?: boolean;
  icon?: string;
  error?: string | null;
  hasError?: boolean;
  helperText?: string;
  rightSlot?: React.ReactNode;
  rightActionLabel?: string;
  onRightAction?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  inputRef?: React.Ref<ComponentRef<typeof TextInput>>;
}

/**
 * Labeled mobile form input with consistent focus, error, and accessibility states.
 */
export const FormInput: React.FC<FormInputProps> = ({
  label,
  required = false,
  icon,
  error,
  hasError = false,
  helperText,
  rightSlot,
  rightActionLabel,
  onRightAction,
  containerStyle,
  inputRef,
  onFocus,
  onBlur,
  ...textInputProps
}) => {
  const [focused, setFocused] = useState(false);
  const showErrorState = Boolean(error) || hasError;

  const boxStyle = showErrorState
    ? INPUT_STYLES.boxError
    : focused
    ? INPUT_STYLES.boxFocused
    : INPUT_STYLES.box;

  return (
    <View style={[styles.group, containerStyle]}>
      {(label || rightActionLabel) && (
        <View style={styles.labelRow}>
          {label ? (
            <Text style={styles.label}>
              {label}
              {required ? <Text style={styles.requiredMark}> *</Text> : null}
            </Text>
          ) : (
            <View />
          )}
          {rightActionLabel && onRightAction ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onRightAction}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.rightAction}>{rightActionLabel}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      <View style={boxStyle}>
        {icon ? (
          <MaterialIcon
            name={icon}
            size={19}
            color={
              showErrorState
                ? COLORS.error
                : focused
                ? COLORS.softCharcoal
                : COLORS.textSecondary
            }
          />
        ) : null}
        <TextInput
          ref={inputRef}
          placeholderTextColor={COLORS.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={INPUT_STYLES.text}
          {...textInputProps}
        />
        {rightSlot}
      </View>

      {error ? (
        <View style={styles.errorRow}>
          <MaterialIcon name="error" size={15} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  group: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.softCharcoal,
  },
  requiredMark: {
    color: COLORS.error,
  },
  rightAction: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.roseDeep,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.error,
  },
  helperText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
});
