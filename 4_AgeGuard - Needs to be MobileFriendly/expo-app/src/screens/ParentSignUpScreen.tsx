import React, { ComponentRef, useRef, useState } from 'react';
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
  BUTTON_STYLES,
  CARD_STYLES,
  COLORS,
  FONTS,
  INPUT_STYLES,
  RADII,
  SPACING,
} from '../theme';

export const ParentSignUpScreen: React.FC = () => {
  const { navigate, registerUser, authLoading, showToast } = useApp();
  const insets = useSafeAreaInsets();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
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
    password?: boolean;
    confirmPassword?: boolean;
  }>({});

  const emailRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput> | null>(null);

  const handleSubmit = () => {
    setFormError(null);
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const missing: typeof fieldErrors = {};

    if (!cleanName) missing.fullName = true;
    if (!cleanEmail) missing.email = true;
    if (!password.trim()) missing.password = true;
    if (!confirmPassword.trim()) missing.confirmPassword = true;

    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setFormError('Please complete all required fields before continuing.');
      return;
    }

    if (cleanName.length < 2) {
      setFieldErrors({ fullName: true });
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFieldErrors({ email: true });
      setFormError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setFieldErrors({ password: true });
      setFormError('Please choose a password with at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setFieldErrors({ password: true, confirmPassword: true });
      setFormError('Your passwords do not match. Please enter the same password twice.');
      return;
    }

    if (!parentConfirmed) {
      setFieldErrors({});
      setFormError('Please confirm that you are a parent or legal guardian.');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      const res = registerUser({
        name: cleanName,
        email: cleanEmail,
        password,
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
      navigate('dashboard', 'push');
    }, 350);
  };

  const busy = submitting || authLoading;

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
                onSubmitEditing={() => passwordRef.current?.focus()}
                style={INPUT_STYLES.text}
              />
            </View>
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
                onSubmitEditing={handleSubmit}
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
            onPress={handleSubmit}
            style={[styles.submitBtn, busy && { opacity: 0.7 }]}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <MaterialIcon name="person_add" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.submitBtnText}>
              {busy ? 'Creating Account...' : 'Create Parent Account'}
            </Text>
          </TouchableOpacity>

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
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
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
  submitBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: '#FFFFFF',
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
});
