import React, { ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { AppHeader } from '../components/AppHeader';
import { BiometricUnlock } from '../components/BiometricUnlock';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';
import { BUTTON_STYLES, CARD_STYLES, COLORS, FONTS, MODAL_STYLES, RADII, SHADOWS, SPACING } from '../theme';

export const ParentLoginScreen: React.FC = () => {
  const {
    navigate,
    isAuthenticated,
    sessionExpiredReason,
    guardianAccount,
    authenticateUser,
    resetGuardianPassword,
    authLoading,
    showToast,
    clearDeviceRole,
  } = useApp();

  const insets = useSafeAreaInsets();

  const [usernameOrEmail, setUsernameOrEmail] = useState(
    guardianAccount.isDemoAccount ? guardianAccount.email : ''
  );
  const [password, setPassword] = useState(
    guardianAccount.isDemoAccount ? 'guardian2025' : ''
  );
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(guardianAccount.rememberDevice);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: boolean;
    password?: boolean;
  }>({});

  const [bioModalOpen, setBioModalOpen] = useState(false);
  const [focusedField, setFocusedField] = useState<'identifier' | 'password' | null>(null);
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

    setSubmitting(true);
    const result = authenticateUser(usernameOrEmail, password, rememberDevice);
    setSubmitting(false);

    if (!result.ok) {
      setFieldErrors({
        identifier: result.error?.includes('email') || result.error?.includes('account'),
        password: result.error?.includes('password'),
      });
      setAuthError(
        result.error || 'Something went wrong. Please check your details and try again.'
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
    setSendingRecovery(false);
    setForgotStep('reset');
    showToast(`Sent a sample 6-digit code to ${clean}`, 'outgoing_mail');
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

  const busy = submitting || authLoading;

  return (
    <View style={styles.root}>
      <AppHeader
        title="Parent Sign-In"
        subtitle="Account Access"
        showNotifications={isAuthenticated}
        showProfileButton={isAuthenticated}
        backButton={
          isAuthenticated
            ? {
                ariaLabel: 'Go Back',
                onClick: () => navigate('dashboard', 'push_back'),
              }
            : undefined
        }
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header Branding */}
          <View style={styles.brandHeader}>
            <AgeGuardLogo
              variant="icon"
              tone="primary"
              framed
              size={72}
              style={{ marginBottom: 14 }}
            />
            <Text style={styles.heading}>Parent Sign-In</Text>
            <Text style={styles.subheading}>
              Sign in to manage your children&apos;s safety settings, screen time, and approvals.
            </Text>
            <View style={styles.protectedPill}>
              <MaterialIcon name="verified_user" size={15} color={COLORS.sageDeep} />
              <Text style={styles.protectedPillText}>Protected Parent Access</Text>
            </View>
          </View>

          {/* Session Expired Notice */}
          {Boolean(sessionExpiredReason) && (
            <View style={styles.sessionNotice}>
              <MaterialIcon name="info" size={18} color={COLORS.terracottaDeep} />
              <Text style={styles.sessionNoticeText}>{sessionExpiredReason}</Text>
            </View>
          )}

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
                Email Address or Username <Text style={{ color: COLORS.error }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  fieldErrors.identifier
                    ? styles.inputWrapError
                    : focusedField === 'identifier'
                    ? styles.inputWrapFocused
                    : styles.inputWrapNormal,
                ]}
              >
                <MaterialIcon
                  name="mail"
                  size={19}
                  color={focusedField === 'identifier' ? COLORS.primary : COLORS.textSecondary}
                />
                <TextInput
                  value={usernameOrEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  onFocus={() => setFocusedField('identifier')}
                  onBlur={() => setFocusedField((prev) => (prev === 'identifier' ? null : prev))}
                  onChangeText={(txt) => {
                    setUsernameOrEmail(txt);
                    if (authError) setAuthError(null);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: false }));
                    }
                  }}
                  placeholder="e.g. sarah.jenkins@example.com"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.textInput}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldBlock}>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>
                  Password <Text style={{ color: COLORS.error }}>*</Text>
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
                  fieldErrors.password
                    ? styles.inputWrapError
                    : focusedField === 'password'
                    ? styles.inputWrapFocused
                    : styles.inputWrapNormal,
                ]}
              >
                <MaterialIcon
                  name="lock"
                  size={19}
                  color={focusedField === 'password' ? COLORS.primary : COLORS.textSecondary}
                />
                <TextInput
                  ref={passwordInputRef}
                  value={password}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField((prev) => (prev === 'password' ? null : prev))}
                  onChangeText={(txt) => {
                    setPassword(txt);
                    if (authError) setAuthError(null);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: false }));
                    }
                  }}
                  placeholder="Enter your password"
                  placeholderTextColor={COLORS.textMuted}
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
                    color={COLORS.textSecondary}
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
                    <MaterialIcon name="check" size={14} color={COLORS.onPrimary} />
                  )}
                </View>
                <Text style={styles.rememberText}>Keep me signed in on this device</Text>
              </TouchableOpacity>
              <Text style={styles.daysText}>30 Days</Text>
            </View>

            {/* Primary CTA */}
            <AnimatedPressable
              disabled={busy}
              loading={busy}
              onPress={handleSubmit}
              style={styles.submitBtn}
            >
              <MaterialIcon name="verified_user" size={18} color={COLORS.onPrimary} />
              <Text style={styles.submitBtnText}>
                {busy ? 'Signing In...' : 'Sign In to Family Home'}
              </Text>
            </AnimatedPressable>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR SIGN IN FASTER</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Biometric Trigger */}
            <AnimatedPressable
              onPress={triggerBiometricScan}
              style={styles.bioTriggerBtn}
            >
              <View style={styles.bioLeft}>
                <View style={styles.bioIconCircle}>
                  <MaterialIcon
                    name="face"
                    size={24}
                    color={COLORS.lavenderDeep}
                    filled
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bioTitle}>Sign In with Face ID</Text>
                  <Text style={styles.bioSub}>
                    Quick and safe sign-in without typing
                  </Text>
                </View>
              </View>
              <MaterialIcon name="chevron_right" size={20} color={COLORS.textMuted} />
            </AnimatedPressable>

            {/* Create Account Link */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigate('signup', 'push')}
              style={styles.createAccountBtn}
            >
              <Text style={styles.createAccountText}>
                New to AgeGuard?{' '}
                <Text style={styles.createAccountStrong}>Create Parent Account</Text>
              </Text>
            </TouchableOpacity>

            {!isAuthenticated && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={clearDeviceRole}
                style={styles.switchRoleBtn}
              >
                <MaterialIcon name="swap_horiz" size={16} color={COLORS.primary} />
                <Text style={styles.switchRoleText}>
                  Setting up a child phone? Switch device type
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <View style={styles.footerRow}>
              <MaterialIcon name="lock" size={14} color={COLORS.sageDeep} />
              <Text style={styles.footerTitle}>Private &amp; Protected</Text>
            </View>
            <Text style={styles.footerNote}>
              Your family&apos;s settings stay private. Passwords and PINs are never saved in plain
              text on this device.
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
                  <MaterialIcon name="lock_reset" size={24} color={COLORS.primary} />
                  <Text style={styles.modalTitle}>Reset Your Password</Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setForgotModalOpen(false)}
                  style={styles.modalCloseBtn}
                >
                  <MaterialIcon name="close" size={20} color={COLORS.textMuted} />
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
                      Parent Email or Username <Text style={{ color: COLORS.error }}>*</Text>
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
                    <MaterialIcon name="outgoing_mail" size={18} color={COLORS.onPrimary} />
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
                      6-Digit Code <Text style={{ color: COLORS.error }}>*</Text>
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
                      <Text style={{ color: COLORS.error }}>*</Text>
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
                      placeholderTextColor={COLORS.textMuted}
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
                    <MaterialIcon name="check_circle" size={18} color={COLORS.onPrimary} />
                    <Text style={styles.modalPrimaryBtnText}>Save New Password</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {isAuthenticated && <NavigationBar />}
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
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xxl,
    gap: SPACING.xl,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  brandHeader: {
    alignItems: 'center',
  },
  logoCard: {
    width: 74,
    height: 74,
    borderRadius: RADII.xl,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    ...SHADOWS.sm,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  heading: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    color: COLORS.textPrimary,
  },
  subheading: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 310,
    marginTop: 5,
  },
  protectedPill: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.sageSoft,
    borderWidth: 1,
    borderColor: COLORS.sageBorder,
  },
  protectedPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.sageDeep,
  },
  sessionNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  sessionNoticeText: {
    flex: 1,
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  formCard: {
    ...CARD_STYLES.base,
    gap: 15,
  },
  errorAlert: {
    padding: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  errorTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.onErrorContainer,
  },
  errorBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    marginTop: 2,
    lineHeight: 18,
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
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  forgotLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  inputWrap: {
    minHeight: 48,
    borderRadius: RADII.md,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputWrapNormal: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  inputWrapFocused: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  inputWrapError: {
    backgroundColor: COLORS.errorBg,
    borderWidth: 1.5,
    borderColor: COLORS.error,
  },
  textInput: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    paddingVertical: 10,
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
    backgroundColor: COLORS.primary,
  },
  checkboxUnchecked: {
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
  },
  rememberText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  daysText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.sageDeep,
  },
  submitBtn: {
    ...BUTTON_STYLES.primary,
  },
  submitBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.onPrimary,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    letterSpacing: 0.7,
    color: COLORS.textMuted,
    marginHorizontal: 10,
  },
  bioTriggerBtn: {
    padding: 13,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
  },
  bioSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  createAccountBtn: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },
  createAccountText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  createAccountStrong: {
    fontFamily: FONTS.sansBold,
    color: COLORS.primary,
  },
  switchRoleBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  switchRoleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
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
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  footerNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 310,
  },
  modalBackdrop: {
    ...MODAL_STYLES.backdrop,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    fontSize: 16.5,
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  forgotErrorText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onErrorContainer,
  },
  forgotInstruction: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  forgotLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  modalInput: {
    minHeight: 46,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  modalInputError: {
    backgroundColor: COLORS.errorBg,
    borderWidth: 1.5,
    borderColor: COLORS.error,
  },
  modalPrimaryBtn: {
    ...BUTTON_STYLES.primary,
    marginTop: 4,
  },
  modalPrimaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.onPrimary,
  },
});
