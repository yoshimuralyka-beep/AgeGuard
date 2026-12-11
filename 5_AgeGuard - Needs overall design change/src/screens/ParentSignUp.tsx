import React, { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { SafeImage } from '../components/SafeImage';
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

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const ParentSignUp: React.FC = () => {
  const { navigate, registerUser, clearDeviceRole, authLoading, showToast } = useApp();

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

  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const backendReady = isSmsBackendConfigured();

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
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
    const id = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(id);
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
    window.setTimeout(() => otpInputRef.current?.focus(), 100);
  };

  const handleSimulateExpireOtp = () => {
    const res = expireSimulatedPhoneOtpForTesting(phoneNumber);
    if (!res.ok) return;
    setOtpExpiresAt(res.expiresAt || Date.now() - 1000);
    setOtpSecondsLeft(0);
    setOtpError(
      'Simulated code expired for testing. Click Verify to check expired-code validation, or wait for Resend.'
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

  const submitRegistration = (allowUnverifiedAccount = false) => {
    const check = validateAccountFields();
    if (!check.ok) return;

    if (!allowUnverifiedAccount && !phoneVerified) {
      setFieldErrors((p) => ({ ...p, otp: otpSent }));
      setFormError(
        otpSent
          ? 'Please enter and verify the 6-digit code above, or click "Create Local Account (Phone Unverified)" below.'
          : 'Click "Send Code" to verify your phone with a simulated 6-digit OTP, or click "Create Local Account (Phone Unverified)" below.'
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitRegistration(false);
  };

  const busy = submitting || authLoading;
  const codeIsExpired = Boolean(otpSent && !phoneVerified && otpExpiresAt && otpSecondsLeft === 0);

  return (
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      <AppHeader
        title="Create Parent Account"
        subtitle="New Family Setup"
        showNotifications={false}
        backButton={{
          id: 'signupBackBtn',
          ariaLabel: 'Back to Sign In',
          onClick: () => navigate('login', 'push_back'),
        }}
      />

      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background">
        <div className="flex flex-col w-full px-4 sm:px-6 py-6 sm:py-10 max-w-md mx-auto">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-sm border border-outline-variant mb-3">
              <SafeImage
                src={ASSETS.logo}
                alt="AgeGuard"
                className="w-full h-full object-cover"
                fallbackInitials="AG"
              />
            </div>
            <h1 className="font-display text-2xl font-bold text-on-surface">
              Create Your Account
            </h1>
            <p className="text-sm text-on-surface-variant mt-1 max-w-xs leading-relaxed">
              Set up your private parent account to add child profiles and guide what they see online.
            </p>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl p-5 sm:p-6 shadow-xs border border-outline-variant">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-error-container border border-error/30 text-xs text-on-error-container flex items-start gap-2.5"
                >
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                    error
                  </span>
                  <div>
                    <p className="font-bold">Please check your details</p>
                    <p className="text-on-surface mt-0.5">{formError}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface" htmlFor="signup-name">
                  Full Name <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[19px] pointer-events-none">
                    person
                  </span>
                  <input
                    id="signup-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (formError) setFormError(null);
                      if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: false }));
                    }}
                    placeholder="e.g. Jordan Rivera"
                    className={`w-full min-h-[48px] pl-11 pr-4 py-2.5 rounded-xl text-sm border-[1.5px] focus:outline-none ${
                      fieldErrors.fullName
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface" htmlFor="signup-email">
                  Email Address <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[19px] pointer-events-none">
                    mail
                  </span>
                  <input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formError) setFormError(null);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: false }));
                    }}
                    placeholder="parent@example.com"
                    className={`w-full min-h-[48px] pl-11 pr-4 py-2.5 rounded-xl text-sm border-[1.5px] focus:outline-none ${
                      fieldErrors.email
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                </div>
              </div>

              {/* Mobile Phone Number & Simulated Local OTP Verification */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-on-surface" htmlFor="signup-phone">
                    Mobile Phone Number <span className="text-error">*</span>
                  </label>
                  {phoneVerified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EEF8F6] border border-[#B0DFD7] text-[11px] font-bold text-on-tertiary-container">
                      <span className="material-symbols-outlined text-[13px]">check_circle</span>
                      {backendReady ? 'Verified' : 'Verified (Simulated)'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex items-center flex-1 min-w-0">
                    <span className="material-symbols-outlined absolute left-3.5 text-outline text-[19px] pointer-events-none">
                      phone_iphone
                    </span>
                    <input
                      id="signup-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        if (phoneNumber) clearSimulatedPhoneOtp(phoneNumber);
                        setPhoneNumber(e.target.value);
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
                      className={`w-full min-h-[48px] pl-11 pr-3 py-2.5 rounded-xl text-sm border-[1.5px] focus:outline-none ${
                        fieldErrors.phone
                          ? 'bg-error-container border-error'
                          : 'bg-surface-container-low border-outline-variant focus:border-primary'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={sendingOtp || cooldown > 0 || phoneVerified}
                    onClick={handleSendOtp}
                    className="min-h-[48px] px-3.5 rounded-xl bg-[#EAF0F6] border border-[#C6D8EB] text-primary text-xs font-semibold shrink-0 disabled:opacity-55 cursor-pointer"
                  >
                    {sendingOtp
                      ? 'Sending...'
                      : phoneVerified
                      ? 'Verified'
                      : cooldown > 0
                      ? `Resend (${cooldown}s)`
                      : otpSent
                      ? 'Resend'
                      : 'Send Code'}
                  </button>
                </div>

                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Phone verification adds an extra check for your parent account.{' '}
                  {!backendReady
                    ? 'In this local prototype, codes are simulated on your device (no real SMS sent).'
                    : 'Enter the 6-digit SMS code sent to your phone.'}
                </p>

                {!backendReady && otpSent && !phoneVerified && demoOtpCode && (
                  <div
                    className={`p-3 rounded-xl border flex flex-col gap-2 mt-1 ${
                      codeIsExpired
                        ? 'bg-[#FDF5E7] border-[#F0D5A6]'
                        : 'bg-[#EAF0F6] border-[#C6D8EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary">
                        <span className="material-symbols-outlined text-[14px]">science</span>
                        Simulated Local OTP · No Real SMS
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          codeIsExpired ? 'text-error' : 'text-on-tertiary-container'
                        }`}
                      >
                        {codeIsExpired ? 'Expired' : `Valid ${formatCountdown(otpSecondsLeft)}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <p className="text-[11px] text-on-surface-variant">Test Verification Code</p>
                        <p className="font-display text-xl font-bold tracking-[0.2em] text-primary">
                          {demoOtpCode.slice(0, 3)} {demoOtpCode.slice(3)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOtpCode(demoOtpCode);
                            setOtpError(null);
                            setFieldErrors((p) => ({ ...p, otp: false }));
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-primary text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Use Code
                        </button>
                        {!codeIsExpired && (
                          <button
                            type="button"
                            onClick={handleSimulateExpireOtp}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-outline-variant text-on-surface-variant text-[11px] font-semibold cursor-pointer"
                          >
                            Test Expiry
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {otpError && (
                  <p className="text-xs font-semibold text-error flex items-start gap-1.5">
                    <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                      error_outline
                    </span>
                    <span>{otpError}</span>
                  </p>
                )}

                {otpNotice && !otpError && (
                  <p className="text-xs font-semibold text-on-tertiary-container flex items-start gap-1.5">
                    <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                      mark_email_read
                    </span>
                    <span>{otpNotice}</span>
                  </p>
                )}

                {otpSent && !phoneVerified && (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center flex-1">
                        <span className="material-symbols-outlined absolute left-3.5 text-outline text-[18px] pointer-events-none">
                          pin
                        </span>
                        <input
                          ref={otpInputRef}
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => {
                            setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                            if (otpError) setOtpError(null);
                            if (fieldErrors.otp) setFieldErrors((p) => ({ ...p, otp: false }));
                          }}
                          placeholder="Enter 6-digit code"
                          className={`w-full min-h-[48px] pl-10 pr-3 py-2.5 rounded-xl text-sm font-bold tracking-widest border-[1.5px] focus:outline-none ${
                            fieldErrors.otp
                              ? 'bg-error-container border-error'
                              : 'bg-surface-container-low border-outline-variant focus:border-primary'
                          }`}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={verifyingOtp}
                        onClick={handleVerifyOtp}
                        className="min-h-[48px] px-4 rounded-xl bg-on-tertiary-container text-white text-xs font-semibold shrink-0 disabled:opacity-60 cursor-pointer"
                      >
                        {verifyingOtp ? 'Checking...' : 'Verify'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-on-surface-variant">
                        {cooldown > 0
                          ? `You can resend a new simulated code in ${cooldown}s`
                          : 'Need a fresh code? Click Resend to generate a new 6-digit OTP.'}
                      </span>
                      <button
                        type="button"
                        disabled={sendingOtp || cooldown > 0}
                        onClick={handleSendOtp}
                        className="font-bold text-primary disabled:text-outline shrink-0 cursor-pointer"
                      >
                        {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface" htmlFor="signup-password">
                  Password <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[19px] pointer-events-none">
                    lock
                  </span>
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (formError) setFormError(null);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: false }));
                    }}
                    placeholder="At least 6 characters"
                    className={`w-full min-h-[48px] pl-11 pr-11 py-2.5 rounded-xl text-sm border-[1.5px] focus:outline-none ${
                      fieldErrors.password
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface" htmlFor="signup-confirm">
                  Confirm Password <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[19px] pointer-events-none">
                    lock_outline
                  </span>
                  <input
                    id="signup-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (formError) setFormError(null);
                      if (fieldErrors.confirmPassword) {
                        setFieldErrors((p) => ({ ...p, confirmPassword: false }));
                      }
                    }}
                    placeholder="Re-enter your password"
                    className={`w-full min-h-[48px] pl-11 pr-11 py-2.5 rounded-xl text-sm border-[1.5px] focus:outline-none ${
                      fieldErrors.confirmPassword
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showConfirm ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={parentConfirmed}
                  onChange={(e) => setParentConfirmed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#23466D] rounded"
                />
                <span className="text-xs text-on-surface-variant leading-relaxed">
                  I confirm I am a parent or legal guardian creating a family account.
                </span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className={`w-full min-h-[48px] py-3 px-4 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-55 cursor-pointer ${
                  phoneVerified
                    ? 'bg-primary hover:bg-inverse-surface'
                    : 'bg-[#466487] hover:bg-primary'
                }`}
              >
                {busy ? (
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : (
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                )}
                <span>
                  {busy
                    ? 'Creating Account...'
                    : phoneVerified
                    ? 'Create Verified Parent Account'
                    : 'Verify Phone to Create Account'}
                </span>
              </button>

              {!phoneVerified && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submitRegistration(true)}
                  className="w-full min-h-[48px] py-2.5 px-4 rounded-xl bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-primary text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">edit_note</span>
                  <span>Create Local Account (Phone Unverified)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigate('login', 'push_back')}
                className="w-full py-2 text-center text-sm text-on-surface-variant hover:text-primary cursor-pointer"
              >
                Already have an account?{' '}
                <span className="font-bold text-primary">Sign In</span>
              </button>

              <button
                type="button"
                onClick={clearDeviceRole}
                className="w-full pt-2.5 border-t border-outline-variant text-center text-xs sm:text-[13px] font-semibold text-primary hover:underline inline-flex items-center justify-center gap-1.5 min-h-[42px] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                <span>Switch Device Role (Parent / Child)</span>
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
