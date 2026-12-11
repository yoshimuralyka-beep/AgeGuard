import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, MODAL_STYLES, RADII } from '../theme';
import { MaterialIcon } from './MaterialIcon';

interface ParentVerificationModalProps {
  isOpen: boolean;
  actionLabel?: string;
  onVerified: () => void;
  onCancel: () => void;
}

export const ParentVerificationModal: React.FC<ParentVerificationModalProps> = ({
  isOpen,
  actionLabel,
  onVerified,
  onCancel,
}) => {
  const {
    guardianPreferences,
    hasCustomPin,
    verifyPin,
    updateGuardianPin,
    showToast,
  } = useApp();
  const insets = useSafeAreaInsets();

  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricHint, setBiometricHint] = useState<string | null>(null);
  const [verifyingBiometric, setVerifyingBiometric] = useState(false);

  const authInFlightRef = useRef(false);
  const completedRef = useRef(false);

  const runBiometricPrompt = useCallback(async () => {
    if (authInFlightRef.current || completedRef.current) return;
    authInFlightRef.current = true;
    setVerifyingBiometric(true);
    setErrorMsg(null);
    try {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      const available = Platform.OS !== 'web' && hasHw && enrolled;
      setBiometricAvailable(available);

      if (!available) {
        setBiometricHint('Biometrics unavailable on this device. Use your PIN.');
        return;
      }

      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: "Verify it's you to change this setting.",
        cancelLabel: 'Use PIN',
        disableDeviceFallback: true,
      });

      if (completedRef.current) return;
      if (res.success) {
        completedRef.current = true;
        onVerified();
      } else {
        setBiometricHint('Face ID was cancelled. Enter your PIN or try again.');
      }
    } catch {
      setBiometricHint('Biometric check failed. Enter your PIN instead.');
    } finally {
      authInFlightRef.current = false;
      setVerifyingBiometric(false);
    }
  }, [onVerified]);

  useEffect(() => {
    if (!isOpen) {
      setPinInput('');
      setConfirmPinInput('');
      setErrorMsg(null);
      setBiometricHint(null);
      authInFlightRef.current = false;
      completedRef.current = false;
      return;
    }

    let active = true;
    completedRef.current = false;

    (async () => {
      try {
        const hasHw = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        const available = Platform.OS !== 'web' && hasHw && enrolled;
        if (!active) return;
        setBiometricAvailable(available);
        if (available && guardianPreferences.biometricLaunch) {
          runBiometricPrompt();
        }
      } catch {
        if (active) setBiometricAvailable(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isOpen, guardianPreferences.biometricLaunch, runBiometricPrompt]);

  const handleVerifyPin = () => {
    if (completedRef.current || verifyingBiometric) return;
    const clean = pinInput.replace(/\D/g, '');

    if (!hasCustomPin) {
      const cleanConfirm = confirmPinInput.replace(/\D/g, '');
      if (clean.length !== 4) {
        setErrorMsg('Enter a 4-digit PIN (numbers only).');
        return;
      }
      if (clean !== cleanConfirm) {
        setErrorMsg('PINs do not match. Please try again.');
        return;
      }
      completedRef.current = true;
      updateGuardianPin(clean);
      showToast('Parent PIN saved.', 'pin', 'success');
      onVerified();
      return;
    }

    if (clean.length !== 4) {
      setErrorMsg('Enter your 4-digit parent PIN.');
      return;
    }

    if (!verifyPin(clean)) {
      setErrorMsg('Incorrect PIN. Please try again.');
      setPinInput('');
      return;
    }

    completedRef.current = true;
    onVerified();
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onCancel}>
          <Pressable
            style={[
              styles.card,
              { marginBottom: Math.max(insets.bottom, 12) },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.headerRow}>
              <View style={styles.iconCircle}>
                <MaterialIcon
                  name="shield_lock"
                  size={22}
                  color={COLORS.softCharcoal}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.title}>Parent Verification</Text>
                <Text style={styles.subtitle}>
                  {actionLabel
                    ? `Verify it's you to ${actionLabel.toLowerCase()}.`
                    : "Verify it's you to change this setting."}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onCancel}
                accessibilityLabel="Cancel verification"
                style={styles.closeBtn}
              >
                <MaterialIcon name="close" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {biometricAvailable && guardianPreferences.biometricLaunch && (
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={verifyingBiometric}
                onPress={runBiometricPrompt}
                style={styles.bioBtn}
              >
                <MaterialIcon name="face" size={18} color={COLORS.softCharcoal} />
                <Text style={styles.bioBtnText}>
                  {verifyingBiometric ? 'Checking Face ID...' : 'Try Face ID'}
                </Text>
              </TouchableOpacity>
            )}

            {biometricHint ? (
              <Text style={styles.hintText}>{biometricHint}</Text>
            ) : null}

            <View style={styles.pinSection}>
              <Text style={styles.pinLabel}>
                {hasCustomPin
                  ? 'Enter 4-Digit Parent PIN'
                  : 'Create 4-Digit Parent PIN'}
              </Text>
              <TextInput
                value={pinInput}
                onChangeText={(txt) => {
                  setPinInput(txt.replace(/\D/g, '').slice(0, 4));
                  if (errorMsg) setErrorMsg(null);
                }}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                placeholder="••••"
                placeholderTextColor={COLORS.textMuted}
                style={styles.pinInput}
              />

              {!hasCustomPin && (
                <>
                  <Text style={styles.pinLabel}>Confirm 4-Digit PIN</Text>
                  <TextInput
                    value={confirmPinInput}
                    onChangeText={(txt) => {
                      setConfirmPinInput(txt.replace(/\D/g, '').slice(0, 4));
                      if (errorMsg) setErrorMsg(null);
                    }}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    placeholder="••••"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.pinInput}
                  />
                </>
              )}
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <MaterialIcon name="error_outline" size={16} color={COLORS.error} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={styles.btnRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onCancel}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleVerifyPin}
                style={styles.verifyBtn}
              >
                <Text style={styles.verifyBtnText}>
                  {hasCustomPin ? 'Verify PIN' : 'Save & Verify'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...MODAL_STYLES.backdrop,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    ...MODAL_STYLES.card,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.peachClay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioBtn: {
    minHeight: 44,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bioBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  hintText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  pinSection: {
    gap: 8,
  },
  pinLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  pinInput: {
    minHeight: 46,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    paddingHorizontal: 14,
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    letterSpacing: 8,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.errorBg,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.error,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  verifyBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.softCharcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.blushWhite,
  },
});
