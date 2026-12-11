import React, { ComponentRef, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { BiometricUnlock } from '../components/BiometricUnlock';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';

export const ParentLoginScreen: React.FC = () => {
  const {
    navigate,
    guardianAccount,
    authenticateUser,
    resetGuardianPassword,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();

  const [usernameOrEmail, setUsernameOrEmail] = useState(guardianAccount.email);
  const [password, setPassword] = useState(guardianAccount.password);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(guardianAccount.rememberDevice);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: boolean;
    password?: boolean;
  }>({});

  const [bioModalOpen, setBioModalOpen] = useState(false);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);

  // Forgot Password 2-Step Modal State
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [recoveryEmail, setRecoveryEmail] = useState(guardianAccount.email);
  const [verificationCode, setVerificationCode] = useState('482910');
  const [newPasscode, setNewPasscode] = useState('');
  const [sendingRecovery, setSendingRecovery] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotMissing, setForgotMissing] = useState<{
    email?: boolean;
    code?: boolean;
    newPass?: boolean;
  }>({});

  const handleSubmit = () => {
    setAuthError(null);

    const cleanId = usernameOrEmail.trim();
    const cleanPass = password.trim();
    const missing: { identifier?: boolean; password?: boolean } = {};
    if (!cleanId) missing.identifier = true;
    if (!cleanPass) missing.password = true;

    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setAuthError('Please complete all required fields before continuing.');
      return;
    }

    if (cleanId.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId)) {
      setFieldErrors({ identifier: true });
      setAuthError('Please enter a valid email address.');
      return;
    }

    const result = authenticateUser(usernameOrEmail, password, rememberDevice);
    if (!result.ok) {
      setFieldErrors({
        identifier: result.error?.includes('email') || result.error?.includes('account'),
        password: result.error?.includes('password'),
      });
      setAuthError(
        result.error || 'Something went wrong. Your changes were not saved. Please try again.'
      );
      return;
    }

    setFieldErrors({});
    showToast(
      `Welcome back, ${guardianAccount.name.split(' ')[0]}! Your parent account is verified.`,
      'verified_user',
      'success'
    );
    navigate('dashboard', 'push');
  };

  const triggerBiometricScan = () => {
    setAuthError(null);
    setFieldErrors({});
    setBioModalOpen(true);
  };

  const handleRequestResetCode = () => {
    const clean = recoveryEmail.trim();
    if (!clean) {
      setForgotMissing({ email: true });
      setForgotError('Please complete all required fields before continuing.');
      return;
    }
    if (clean.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setForgotMissing({ email: true });
      setForgotError('Please enter a valid email address.');
      return;
    }
    setForgotMissing({});
    setForgotError(null);
    setSendingRecovery(true);
    setTimeout(() => {
      setSendingRecovery(false);
      setForgotStep('reset');
      showToast(`Sent a sample 6-digit code to ${clean}`, 'outgoing_mail');
    }, 550);
  };

  const handleCompleteReset = () => {
    const cleanCode = verificationCode.trim();
    const cleanNew = newPasscode.trim();
    const missing: { code?: boolean; newPass?: boolean } = {};
    if (!cleanCode) missing.code = true;
    if (!cleanNew) missing.newPass = true;

    if (Object.keys(missing).length > 0) {
      setForgotMissing(missing);
      setForgotError('Please complete all required fields before continuing.');
      return;
    }
    if (cleanCode.length < 4) {
      setForgotMissing({ code: true });
      setForgotError('Please enter the 6-digit code shown or sent to your email.');
      return;
    }
    if (cleanNew.length < 6) {
      setForgotMissing({ newPass: true });
      setForgotError('Please choose a new password with at least 6 letters or numbers.');
      return;
    }

    setForgotMissing({});
    setForgotError(null);
    resetGuardianPassword(cleanNew);
    setPassword(cleanNew);
    setForgotModalOpen(false);
    setForgotStep('request');
    setNewPasscode('');
    setAuthError(null);
    setFieldErrors({});
    showToast(
      'Your new password is saved. You can sign in now.',
      'lock_reset',
      'success'
    );
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="Parent Sign-In"
        subtitle="Account Access"
        backButton={{
          ariaLabel: 'Go Back',
          onClick: () => navigate('dashboard', 'push_back'),
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header Branding */}
          <View style={styles.brandHeader}>
            <View style={styles.logoCard}>
              <Image source={ASSETS.logo} style={styles.logoImg} />
            </View>
            <Text style={styles.heading}>Parent Sign-In</Text>
            <Text style={styles.subheading}>
              Sign in to manage your children&apos;s safety settings, screen time, and approvals.
            </Text>
            <View style={styles.protectedPill}>
              <MaterialIcon name="verified_user" size={15} color={COLORS.emerald800} />
              <Text style={styles.protectedPillText}>Protected Parent Access</Text>
            </View>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {Boolean(authError) && (
              <View style={styles.errorAlert}>
                <MaterialIcon name="error" size={18} color={COLORS.error} style={{ marginTop: 1 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.errorTitle}>Could not sign you in</Text>
                  <Text style={styles.errorBody}>{authError}</Text>
                </View>
              </View>
            )}

            {/* Email / Username */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>
                Email Address or Username <Text style={{ color: COLORS.red600 }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  fieldErrors.identifier ? styles.inputWrapError : styles.inputWrapNormal,
                ]}
              >
                <MaterialIcon name="mail" size={19} color={COLORS.outline} />
                <TextInput
                  value={usernameOrEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  onChangeText={(txt) => {
                    setUsernameOrEmail(txt);
                    if (authError) setAuthError(null);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: false }));
                    }
                  }}
                  placeholder="e.g. sarah.jenkins@example.com"
                  placeholderTextColor={COLORS.outline}
                  style={styles.textInput}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldBlock}>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>
                  Password <Text style={{ color: COLORS.red600 }}>*</Text>
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    setRecoveryEmail(guardianAccount.email);
                    setForgotStep('request');
                    setForgotError(null);
                    setForgotMissing({});
                    setForgotModalOpen(true);
                  }}
                >
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.inputWrap,
                  fieldErrors.password ? styles.inputWrapError : styles.inputWrapNormal,
                ]}
              >
                <MaterialIcon name="lock" size={19} color={COLORS.outline} />
                <TextInput
                  ref={passwordInputRef}
                  value={password}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onChangeText={(txt) => {
                    setPassword(txt);
                    if (authError) setAuthError(null);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: false }));
                    }
                  }}
                  placeholder="Enter your password"
                  placeholderTextColor={COLORS.outline}
                  style={styles.textInput}
                />
                <TouchableOpacity
                  activeOpacity={0.7}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeBtn}
                >
                  <MaterialIcon
                    name={showPassword ? 'visibility_off' : 'visibility'}
                    size={20}
                    color={COLORS.outline}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Keep Me Signed In */}
            <View style={styles.rememberRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setRememberDevice((prev) => !prev)}
                style={styles.rememberLeft}
              >
                <View
                  style={[
                    styles.checkbox,
                    rememberDevice ? styles.checkboxChecked : styles.checkboxUnchecked,
                  ]}
                >
                  {rememberDevice && (
                    <MaterialIcon name="check" size={14} color="#ffffff" />
                  )}
                </View>
                <Text style={styles.rememberText}>Keep me signed in on this device</Text>
              </TouchableOpacity>
              <Text style={styles.daysText}>30 Days</Text>
            </View>

            {/* Primary CTA */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSubmit}
              style={styles.submitBtn}
            >
              <MaterialIcon name="verified_user" size={18} color="#ffffff" />
              <Text style={styles.submitBtnText}>Sign In to Family Home</Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR SIGN IN FASTER</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Biometric Trigger */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={triggerBiometricScan}
              style={styles.bioTriggerBtn}
            >
              <View style={styles.bioLeft}>
                <View style={styles.bioIconCircle}>
                  <MaterialIcon
                    name="face"
                    size={24}
                    color={COLORS.onTertiaryContainer}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bioTitle}>Sign In with Face ID</Text>
                  <Text style={styles.bioSub}>
                    Quick and safe sign-in without typing
                  </Text>
                </View>
              </View>
              <MaterialIcon name="chevron_right" size={20} color={COLORS.outline} />
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <View style={styles.footerRow}>
              <MaterialIcon name="lock" size={14} color={COLORS.onTertiaryContainer} />
              <Text style={styles.footerTitle}>Private &amp; Protected</Text>
            </View>
            <Text style={styles.footerNote}>
              Your family&apos;s settings and details stay private. Demo sign-in details are already
              filled in for easy preview.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Biometric Unlock Overlay */}
      <BiometricUnlock
        isOpen={bioModalOpen}
        onClose={() => setBioModalOpen(false)}
        onFallbackToPasscode={() => passwordInputRef.current?.focus()}
      />

      {/* Forgot Password Modal */}
      <Modal
        visible={forgotModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setForgotModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setForgotModalOpen(false)}
          >
            <Pressable
              style={[
                styles.modalCard,
                { marginBottom: Math.max(insets.bottom, 16) },
              ]}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <View style={styles.modalTitleRow}>
                  <MaterialIcon name="lock_reset" size={24} color={COLORS.secondary} />
                  <Text style={styles.modalTitle}>Reset Your Password</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setForgotModalOpen(false)}
                  style={styles.modalCloseBtn}
                >
                  <MaterialIcon name="close" size={20} color={COLORS.outline} />
                </TouchableOpacity>
              </View>

              {Boolean(forgotError) && (
                <View style={styles.forgotErrorAlert}>
                  <MaterialIcon name="error" size={16} color={COLORS.error} />
                  <Text style={styles.forgotErrorText}>{forgotError}</Text>
                </View>
              )}

              {forgotStep === 'request' ? (
                <View style={{ gap: 14 }}>
                  <Text style={styles.forgotInstruction}>
                    <Text style={{ fontFamily: FONTS.sansBold }}>Step 1 of 2: </Text>
                    Enter your email or username below and we will prepare a 6-digit code to reset
                    your password.
                  </Text>
                  <View style={styles.fieldBlock}>
                    <Text style={styles.forgotLabel}>
                      Parent Email or Username <Text style={{ color: COLORS.red600 }}>*</Text>
                    </Text>
                    <TextInput
                      value={recoveryEmail}
                      autoCapitalize="none"
                      onChangeText={(txt) => {
                        setRecoveryEmail(txt);
                        if (forgotError) setForgotError(null);
                        if (forgotMissing.email) {
                          setForgotMissing((prev) => ({ ...prev, email: false }));
                        }
                      }}
                      style={[
                        styles.modalInput,
                        forgotMissing.email && styles.modalInputError,
                      ]}
                    />
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={sendingRecovery}
                    onPress={handleRequestResetCode}
                    style={styles.modalPrimaryBtn}
                  >
                    <MaterialIcon name="outgoing_mail" size={18} color="#ffffff" />
                    <Text style={styles.modalPrimaryBtnText}>
                      {sendingRecovery ? 'Sending Code...' : 'Send Reset Code'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ gap: 12 }}>
                  <Text style={styles.forgotInstruction}>
                    <Text style={{ fontFamily: FONTS.sansBold }}>Step 2 of 2: </Text>
                    Enter the 6-digit code for{' '}
                    <Text style={{ fontFamily: FONTS.sansBold }}>{recoveryEmail}</Text> and choose a
                    new password.
                  </Text>
                  <View style={styles.fieldBlock}>
                    <Text style={styles.forgotLabel}>
                      6-Digit Code <Text style={{ color: COLORS.red600 }}>*</Text>
                    </Text>
                    <TextInput
                      value={verificationCode}
                      keyboardType="number-pad"
                      onChangeText={(txt) => {
                        setVerificationCode(txt);
                        if (forgotError) setForgotError(null);
                        if (forgotMissing.code) {
                          setForgotMissing((prev) => ({ ...prev, code: false }));
                        }
                      }}
                      style={[
                        styles.modalInput,
                        forgotMissing.code && styles.modalInputError,
                      ]}
                    />
                  </View>
                  <View style={styles.fieldBlock}>
                    <Text style={styles.forgotLabel}>
                      New Password (at least 6 characters){' '}
                      <Text style={{ color: COLORS.red600 }}>*</Text>
                    </Text>
                    <TextInput
                      value={newPasscode}
                      secureTextEntry
                      onChangeText={(txt) => {
                        setNewPasscode(txt);
                        if (forgotError) setForgotError(null);
                        if (forgotMissing.newPass) {
                          setForgotMissing((prev) => ({ ...prev, newPass: false }));
                        }
                      }}
                      placeholder="Type your new password"
                      placeholderTextColor={COLORS.outline}
                      style={[
                        styles.modalInput,
                        forgotMissing.newPass && styles.modalInputError,
                      ]}
                    />
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleCompleteReset}
                    style={styles.modalPrimaryBtn}
                  >
                    <MaterialIcon name="check_circle" size={18} color="#ffffff" />
                    <Text style={styles.modalPrimaryBtnText}>Save New Password</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <NavigationBar />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    gap: 20,
  },
  brandHeader: {
    alignItems: 'center',
  },
  logoCard: {
    width: 78,
    height: 78,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    marginBottom: 14,
    ...SHADOWS.md,
  },
  logoImg: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  heading: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    color: COLORS.onSurface,
  },
  subheading: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: 310,
    marginTop: 4,
  },
  protectedPill: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: COLORS.emerald50,
    borderWidth: 1,
    borderColor: COLORS.emerald200,
  },
  protectedPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.emerald800,
  },
  formCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    gap: 15,
    ...SHADOWS.sm,
  },
  errorAlert: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 218, 214, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.25)',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  errorTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.error,
  },
  errorBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurface,
    marginTop: 2,
    lineHeight: 17,
  },
  fieldBlock: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
  },
  forgotLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondary,
  },
  inputWrap: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputWrapNormal: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputWrapError: {
    backgroundColor: COLORS.red50,
    borderWidth: 2,
    borderColor: COLORS.red500,
  },
  textInput: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    color: COLORS.onSurface,
    paddingVertical: 8,
  },
  eyeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rememberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primaryContainer,
  },
  checkboxUnchecked: {
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  rememberText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.onSurfaceVariant,
    flex: 1,
  },
  daysText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    color: COLORS.onTertiaryContainer,
  },
  submitBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.md,
  },
  submitBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: '#ffffff',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.surfaceVariant,
  },
  dividerText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
    color: COLORS.outline,
    marginHorizontal: 10,
  },
  bioTriggerBtn: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceContainerLow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bioLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  bioIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.onSurface,
  },
  bioSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 1,
  },
  footer: {
    alignItems: 'center',
    gap: 4,
    paddingBottom: 10,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  footerNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.outline,
    textAlign: 'center',
    maxWidth: 310,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 370,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 22,
    padding: 20,
    gap: 12,
    ...SHADOWS.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onSurface,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotErrorAlert: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 218, 214, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.25)',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  forgotErrorText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.error,
  },
  forgotInstruction: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  forgotLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  modalInput: {
    height: 44,
    borderRadius: 11,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.onSurface,
  },
  modalInputError: {
    backgroundColor: COLORS.red50,
    borderWidth: 2,
    borderColor: COLORS.red500,
  },
  modalPrimaryBtn: {
    height: 44,
    borderRadius: 11,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  modalPrimaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: '#ffffff',
  },
});
