import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS } from '../assets';
import { MaterialIcon } from '../components/MaterialIcon';
import { useApp } from '../context/AppContext';
import {
  clearSimulatedPhoneOtp,
  expireSimulatedPhoneOtpForTesting,
  isSmsBackendConfigured,
  maskPhoneNumber,
  requestPhoneOtp,
  validatePhoneNumber,
  verifyPhoneOtp,
} from '../services/phoneVerification';
import {
  BUTTON_STYLES,
  CARD_STYLES,
  COLORS,
  FONTS,
  INPUT_STYLES,
  RADII,
  SPACING,
} from '../theme';

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const ParentSignUpScreen: React.FC = () => {
  const { navigate, registerUser, clearDeviceRole, authLoading, showToast } = useApp();
  const insets = useSafeAreaInsets();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [demoOtpCode, setDemoOtpCode] = useState<string | null>(null);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [parentConfirmed, setParentConfirmed] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: boolean;
    email?: boolean;
    phone?: boolean;
    otp?: boolean;
    password?: boolean;
    confirmPassword?: boolean;
  }>({});

  const emailRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const phoneRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const otpRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput> | null>(null);

  const backendReady = isSmsBackendConfigured();

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  useEffect(() => {
    if (!otpExpiresAt || phoneVerified) {
      setOtpSecondsLeft(0);
      return;
    }
    const updateRemaining = () => {
      const remaining = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000));
      setOtpSecondsLeft(remaining);
    };
    updateRemaining();
    const id = setInterval(updateRemaining, 1000);
    return () => clearInterval(id);
  }, [otpExpiresAt, phoneVerified]);

  const handleSendOtp = async () => {
    setOtpError(null);
    setOtpNotice(null);
    setFieldErrors((p) => ({ ...p, otp: false }));
    const check = validatePhoneNumber(phoneNumber);
    if (!check.valid) {
      setFieldErrors((p) => ({ ...p, phone: true }));
      setOtpError(check.error || 'Please enter a valid mobile phone number.');
      return;
    }

    setSendingOtp(true);
    const res = await requestPhoneOtp(phoneNumber);
    setSendingOtp(false);

    if (!res.ok) {
      if (typeof res.cooldownSeconds === 'number' && res.cooldownSeconds > 0) {
        setCooldown(res.cooldownSeconds);
      }
      setOtpError(res.error || 'Could not generate verification code.');
      return;
    }

    setOtpSent(true);
    setOtpCode('');
    setCooldown(res.cooldownSeconds || 60);
    setDemoOtpCode(res.demoCode || null);
    setOtpExpiresAt(res.expiresAt || null);
    setOtpNotice(
      res.mode === 'local-simulation'
        ? `Simulated 6-digit code generated for ${maskPhoneNumber(check.normalized)} (no real SMS sent).`
        : `Verification code sent to ${maskPhoneNumber(check.normalized)}.`
    );
    setTimeout(() => otpRef.current?.focus(), 120);
  };

  const handleSimulateExpireOtp = () => {
    const res = expireSimulatedPhoneOtpForTesting(phoneNumber);
    if (!res.ok) return;
    setOtpExpiresAt(res.expiresAt || Date.now() - 1000);
    setOtpSecondsLeft(0);
    setOtpError(
      'Simulated code expired for testing. Tap Verify to check expired-code validation, or wait for Resend.'
    );
  };

  const handleVerifyOtp = async () => {
    setOtpError(null);
    setOtpNotice(null);
    setVerifyingOtp(true);
    const res = await verifyPhoneOtp(phoneNumber, otpCode);
    setVerifyingOtp(false);

    if (!res.ok || !res.verified) {
      setFieldErrors((p) => ({ ...p, otp: true }));
      setOtpError(res.error || 'Could not verify code.');
      return;
    }

    setPhoneVerified(true);
    setDemoOtpCode(null);
    setOtpExpiresAt(null);
    setOtpCode('');
    setFieldErrors((p) => ({ ...p, otp: false, phone: false }));
    setOtpNotice(
      res.mode === 'local-simulation'
        ? 'Phone verified locally via simulated OTP (no real SMS was sent).'
        : 'Phone number verified.'
    );
    showToast(
      res.mode === 'local-simulation'
        ? 'Phone verified locally (simulated OTP).'
        : 'Phone number verified.',
      'verified',
      'success'
    );
  };

  const validateAccountFields = (): { ok: boolean; normalizedPhone?: string } => {
    setFormError(null);
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const phoneCheck = validatePhoneNumber(phoneNumber);
    const missing: typeof fieldErrors = {};

    if (!cleanName) missing.fullName = true;
    if (!cleanEmail) missing.email = true;
    if (!phoneNumber.trim()) missing.phone = true;
    if (!password.trim()) missing.password = true;
    if (!confirmPassword.trim()) missing.confirmPassword = true;

    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setFormError('Please complete all required fields before continuing.');
      return { ok: false };
    }

    if (cleanName.length < 2) {
      setFieldErrors({ fullName: true });
      setFormError('Please enter your full name (at least 2 characters).');
      return { ok: false };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFieldErrors({ email: true });
      setFormError('Please enter a valid email address.');
      return { ok: false };
    }

    if (!phoneCheck.valid) {
      setFieldErrors({ phone: true });
      setFormError(phoneCheck.error || 'Please enter a valid mobile phone number.');
      return { ok: false };
    }

    if (password.length < 6) {
      setFieldErrors({ password: true });
      setFormError('Please choose a password with at least 6 characters.');
      return { ok: false };
    }

    if (password !== confirmPassword) {
      setFieldErrors({ password: true, confirmPassword: true });
      setFormError('Your passwords do not match. Please enter the same password twice.');
      return { ok: false };
    }

    if (!parentConfirmed) {
      setFieldErrors({});
      setFormError('Please confirm that you are a parent or legal guardian.');
      return { ok: false };
    }

    return { ok: true, normalizedPhone: phoneCheck.normalized };
  };

  const handleSubmit = (allowUnverifiedAccount = false) => {
    const check = validateAccountFields();
    if (!check.ok) return;

    if (!allowUnverifiedAccount && !phoneVerified) {
      setFieldErrors((p) => ({ ...p, otp: otpSent }));
      setFormError(
        otpSent
          ? 'Please enter and verify the 6-digit code above, or tap "Create Local Account (Phone Unverified)" below.'
          : 'Tap "Send Code" to verify your phone with a simulated 6-digit OTP, or tap "Create Local Account (Phone Unverified)" below.'
      );
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    setSubmitting(true);
    const res = registerUser({
      name: cleanName,
      email: cleanEmail,
      password,
      phoneNumber: check.normalizedPhone,
      phoneVerified: !allowUnverifiedAccount && phoneVerified,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || 'Could not create your account. Please try again.');
      return;
    }

    showToast(
      `Welcome to AgeGuard, ${cleanName.split(' ')[0]}! Let's add your first child profile.`,
      'verified_user',
      'success'
    );
    navigate('initial-child-setup', 'push');
  };

  const busy = submitting || authLoading;
  const codeIsExpired = Boolean(otpSent && !phoneVerified && otpExpiresAt && otpSecondsLeft === 0);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, 10) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => navigate('login', 'push_back')}
          accessibilityLabel="Back to Sign In"
          style={styles.backBtn}
        >
          <MaterialIcon name="arrow_back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Create Parent Account</Text>
          <Text style={styles.headerSubtitle}>New Family Setup</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroWrap}>
          <View style={styles.logoCard}>
            <Image source={ASSETS.logo} style={styles.logoImg} />
          </View>
          <Text style={styles.pageTitle}>Create Your Account</Text>
          <Text style={styles.pageSub}>
            Set up your private parent account to add child profiles and guide what they see online.
          </Text>
        </View>

        <View style={styles.formCard}>
          {Boolean(formError) && (
            <View style={styles.errorBox}>
              <MaterialIcon name="error" size={18} color={COLORS.error} style={{ marginTop: 1 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.errorTitle}>Please check your details</Text>
                <Text style={styles.errorBody}>{formError}</Text>
              </View>
            </View>
          )}

          {/* Full Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Full Name <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View style={fieldErrors.fullName ? INPUT_STYLES.boxError : INPUT_STYLES.box}>
              <MaterialIcon name="person" size={19} color={COLORS.textMuted} />
              <TextInput
                value={fullName}
                onChangeText={(txt) => {
                  setFullName(txt);
                  if (formError) setFormError(null);
                  if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: false }));
                }}
                placeholder="e.g. Jordan Rivera"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                style={INPUT_STYLES.text}
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Email Address <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View style={fieldErrors.email ? INPUT_STYLES.boxError : INPUT_STYLES.box}>
              <MaterialIcon name="mail" size={19} color={COLORS.textMuted} />
              <TextInput
                ref={emailRef}
                value={email}
                onChangeText={(txt) => {
                  setEmail(txt);
                  if (formError) setFormError(null);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: false }));
                }}
                placeholder="parent@example.com"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
                onSubmitEditing={() => phoneRef.current?.focus()}
                style={INPUT_STYLES.text}
              />
            </View>
          </View>

          {/* Mobile Phone Number & Simulated Local OTP Verification */}
          <View style={styles.fieldGroup}>
            <View style={styles.labelBetween}>
              <Text style={styles.label}>
                Mobile Phone Number <Text style={{ color: COLORS.error }}>*</Text>
              </Text>
              {phoneVerified && (
                <View style={styles.verifiedTag}>
                  <MaterialIcon name="check_circle" size={13} color={COLORS.secondaryDeep} />
                  <Text style={styles.verifiedTagText}>
                    {backendReady ? 'Verified' : 'Verified (Simulated)'}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.phoneRow}>
              <View
                style={[
                  fieldErrors.phone ? INPUT_STYLES.boxError : INPUT_STYLES.box,
                  { flex: 1 },
                ]}
              >
                <MaterialIcon name="phone_iphone" size={19} color={COLORS.textMuted} />
                <TextInput
                  ref={phoneRef}
                  value={phoneNumber}
                  onChangeText={(txt) => {
                    if (phoneNumber) clearSimulatedPhoneOtp(phoneNumber);
                    setPhoneNumber(txt);
                    setPhoneVerified(false);
                    setOtpSent(false);
                    setOtpCode('');
                    setDemoOtpCode(null);
                    setOtpExpiresAt(null);
                    setOtpSecondsLeft(0);
                    setCooldown(0);
                    setOtpError(null);
                    setOtpNotice(null);
                    if (formError) setFormError(null);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: false }));
                  }}
                  placeholder="+1 555 234 5678"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  style={INPUT_STYLES.text}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={sendingOtp || cooldown > 0 || phoneVerified}
                onPress={handleSendOtp}
                style={[
                  styles.sendCodeBtn,
                  (sendingOtp || cooldown > 0 || phoneVerified) && { opacity: 0.65 },
                ]}
              >
                {sendingOtp ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Text style={styles.sendCodeText}>
                    {phoneVerified
                      ? 'Verified'
                      : cooldown > 0
                      ? `Resend (${cooldown}s)`
                      : otpSent
                      ? 'Resend'
                      : 'Send Code'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.helperText}>
              Phone verification adds an extra check for your parent account.{' '}
              {!backendReady
                ? 'In this local Expo Go build, codes are simulated on your device (no real SMS sent).'
                : 'Enter the 6-digit SMS code sent to your phone.'}
            </Text>

            {/* Simulated OTP Banner (shown once code is generated locally) */}
            {!backendReady && otpSent && !phoneVerified && demoOtpCode && (
              <View style={[styles.simOtpCard, codeIsExpired && styles.simOtpCardExpired]}>
                <View style={styles.simOtpHeader}>
                  <View style={styles.simOtpBadge}>
                    <MaterialIcon name="science" size={13} color={COLORS.primary} />
                    <Text style={styles.simOtpBadgeText}>Simulated Local OTP · No Real SMS</Text>
                  </View>
                  <Text style={[styles.simOtpTimer, codeIsExpired && { color: COLORS.error }]}>
                    {codeIsExpired ? 'Expired' : `Valid ${formatCountdown(otpSecondsLeft)}`}
                  </Text>
                </View>

                <View style={styles.simOtpCodeRow}>
                  <View>
                    <Text style={styles.simOtpLabel}>Test Verification Code</Text>
                    <Text style={styles.simOtpDigits}>
                      {demoOtpCode.slice(0, 3)} {demoOtpCode.slice(3)}
                    </Text>
                  </View>

                  <View style={styles.simOtpActions}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setOtpCode(demoOtpCode);
                        setOtpError(null);
                        setFieldErrors((p) => ({ ...p, otp: false }));
                      }}
                      style={styles.simOtpFillBtn}
                    >
                      <Text style={styles.simOtpFillText}>Use Code</Text>
                    </TouchableOpacity>
                    {!codeIsExpired && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleSimulateExpireOtp}
                        style={styles.simOtpExpireBtn}
                      >
                        <Text style={styles.simOtpExpireText}>Test Expiry</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            )}

            {Boolean(otpError) && (
              <View style={styles.otpErrorRow}>
                <MaterialIcon name="error_outline" size={16} color={COLORS.error} />
                <Text style={styles.otpErrorText}>{otpError}</Text>
              </View>
            )}

            {Boolean(otpNotice) && !otpError && (
              <View style={styles.otpSuccessRow}>
                <MaterialIcon name="mark_email_read" size={16} color={COLORS.secondaryDeep} />
                <Text style={styles.otpSuccessText}>{otpNotice}</Text>
              </View>
            )}

            {otpSent && !phoneVerified && (
              <View style={styles.otpEntryBlock}>
                <View style={styles.otpEntryRow}>
                  <View
                    style={[
                      fieldErrors.otp ? INPUT_STYLES.boxError : INPUT_STYLES.box,
                      { flex: 1 },
                    ]}
                  >
                    <MaterialIcon name="pin" size={18} color={COLORS.textMuted} />
                    <TextInput
                      ref={otpRef}
                      value={otpCode}
                      onChangeText={(txt) => {
                        setOtpCode(txt.replace(/\D/g, '').slice(0, 6));
                        if (otpError) setOtpError(null);
                        if (fieldErrors.otp) setFieldErrors((p) => ({ ...p, otp: false }));
                      }}
                      placeholder="Enter 6-digit code"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="number-pad"
                      maxLength={6}
                      returnKeyType="done"
                      onSubmitEditing={handleVerifyOtp}
                      style={[INPUT_STYLES.text, styles.otpInputText]}
                    />
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={verifyingOtp}
                    onPress={handleVerifyOtp}
                    style={styles.verifyCodeBtn}
                  >
                    {verifyingOtp ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.verifyCodeText}>Verify</Text>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.resendRow}>
                  <Text style={styles.resendHint}>
                    {cooldown > 0
                      ? `You can resend a new simulated code in ${cooldown}s`
                      : "Need a fresh code? Tap Resend to generate a new 6-digit OTP."}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={sendingOtp || cooldown > 0}
                    onPress={handleSendOtp}
                  >
                    <Text
                      style={[
                        styles.resendLink,
                        (sendingOtp || cooldown > 0) && styles.resendLinkDisabled,
                      ]}
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Password <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View style={fieldErrors.password ? INPUT_STYLES.boxError : INPUT_STYLES.box}>
              <MaterialIcon name="lock" size={19} color={COLORS.textMuted} />
              <TextInput
                ref={passwordRef}
                value={password}
                onChangeText={(txt) => {
                  setPassword(txt);
                  if (formError) setFormError(null);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: false }));
                }}
                placeholder="At least 6 characters"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry={!showPassword}
                returnKeyType="next"
                onSubmitEditing={() => confirmRef.current?.focus()}
                style={INPUT_STYLES.text}
              />
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowPassword((p) => !p)}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <MaterialIcon
                  name={showPassword ? 'visibility_off' : 'visibility'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Confirm Password <Text style={{ color: COLORS.error }}>*</Text>
            </Text>
            <View
              style={fieldErrors.confirmPassword ? INPUT_STYLES.boxError : INPUT_STYLES.box}
            >
              <MaterialIcon name="lock_outline" size={19} color={COLORS.textMuted} />
              <TextInput
                ref={confirmRef}
                value={confirmPassword}
                onChangeText={(txt) => {
                  setConfirmPassword(txt);
                  if (formError) setFormError(null);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((p) => ({ ...p, confirmPassword: false }));
                  }
                }}
                placeholder="Re-enter your password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry={!showConfirm}
                returnKeyType="done"
                onSubmitEditing={() => handleSubmit(!phoneVerified)}
                style={INPUT_STYLES.text}
              />
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowConfirm((p) => !p)}
                accessibilityLabel={showConfirm ? 'Hide password' : 'Show password'}
              >
                <MaterialIcon
                  name={showConfirm ? 'visibility_off' : 'visibility'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Parent Confirmation */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setParentConfirmed((p) => !p)}
            style={styles.confirmRow}
          >
            <View style={[styles.checkbox, parentConfirmed && styles.checkboxChecked]}>
              {parentConfirmed && <MaterialIcon name="check" size={15} color="#FFFFFF" />}
            </View>
            <Text style={styles.confirmLabel}>
              I confirm I am a parent or legal guardian creating a family account.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={busy}
            onPress={() => handleSubmit(false)}
            style={[
              styles.submitBtn,
              !phoneVerified && styles.submitBtnMuted,
              busy && { opacity: 0.65 },
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <MaterialIcon name="person_add" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.submitBtnText}>
              {busy
                ? 'Creating Account...'
                : phoneVerified
                ? 'Create Verified Parent Account'
                : 'Verify Phone to Create Account'}
            </Text>
          </TouchableOpacity>

          {!phoneVerified && (
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={busy}
              onPress={() => handleSubmit(true)}
              style={[styles.secondarySubmitBtn, busy && { opacity: 0.65 }]}
            >
              <MaterialIcon name="edit_note" size={18} color={COLORS.primary} />
              <Text style={styles.secondarySubmitText}>
                Create Local Account (Phone Unverified)
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigate('login', 'push_back')}
            style={styles.switchBtn}
          >
            <Text style={styles.switchText}>
              Already have an account?{' '}
              <Text style={styles.switchStrong}>Sign In</Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={clearDeviceRole}
            style={styles.switchRoleBtn}
          >
            <MaterialIcon name="swap_horiz" size={16} color={COLORS.primary} />
            <Text style={styles.switchRoleText}>Switch Device Role (Parent / Child)</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    color: COLORS.secondary,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  heroWrap: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logoCard: {
    width: 68,
    height: 68,
    borderRadius: RADII.lg,
    overflow: 'hidden',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 23,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  pageSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 320,
  },
  formCard: {
    ...CARD_STYLES.base,
    gap: SPACING.lg,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    borderRadius: RADII.md,
    padding: SPACING.md,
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
  fieldGroup: {
    gap: 6,
  },
  labelBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.teal50,
    borderWidth: 1,
    borderColor: COLORS.teal200,
  },
  verifiedTagText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.secondaryDeep,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sendCodeBtn: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 104,
  },
  sendCodeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  helperText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  simOtpCard: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryFixed,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: 8,
    marginTop: 4,
  },
  simOtpCardExpired: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  simOtpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  simOtpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  simOtpBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  simOtpTimer: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.secondaryDeep,
  },
  simOtpCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  simOtpLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  simOtpDigits: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    letterSpacing: 2.5,
    color: COLORS.primary,
    marginTop: 1,
  },
  simOtpActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  simOtpFillBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primary,
  },
  simOtpFillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  simOtpExpireBtn: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  simOtpExpireText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  otpErrorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 4,
  },
  otpErrorText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.error,
  },
  otpSuccessRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 4,
  },
  otpSuccessText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.secondaryDeep,
  },
  otpEntryBlock: {
    gap: 6,
    marginTop: 4,
  },
  otpEntryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  otpInputText: {
    letterSpacing: 2,
    fontFamily: FONTS.sansBold,
  },
  verifyCodeBtn: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: RADII.md,
    backgroundColor: COLORS.secondaryDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyCodeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  resendHint: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  resendLink: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  resendLinkDisabled: {
    color: COLORS.textMuted,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  confirmLabel: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  submitBtn: {
    ...BUTTON_STYLES.primary,
  },
  submitBtnMuted: {
    backgroundColor: '#466487',
  },
  submitBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  secondarySubmitBtn: {
    ...BUTTON_STYLES.outline,
  },
  secondarySubmitText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.primary,
  },
  switchBtn: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  switchStrong: {
    fontFamily: FONTS.sansBold,
    color: COLORS.primary,
  },
  switchRoleBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  switchRoleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
  },
});
