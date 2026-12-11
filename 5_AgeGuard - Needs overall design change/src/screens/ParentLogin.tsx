import React, { useRef, useState } from 'react';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { BiometricUnlock } from '../components/BiometricUnlock';
import { NavigationBar } from '../components/NavigationBar';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

export const ParentLogin: React.FC = () => {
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
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleCompleteReset = (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      <AppHeader
        title="Parent Sign-In"
        subtitle="Account Access"
        showNotifications={isAuthenticated}
        backButton={
          isAuthenticated
            ? {
                id: 'backBtn',
                ariaLabel: 'Go Back',
                onClick: () => navigate('dashboard', 'push_back'),
              }
            : undefined
        }
      />

      <main className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col w-full bg-background">
        <div className="flex flex-col w-full px-4 sm:px-6 py-6 sm:py-10 max-w-md mx-auto my-auto">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative flex items-center justify-center mb-4">
              <div className="w-18 h-18 rounded-2xl bg-surface-container-lowest shadow-sm overflow-hidden border border-outline-variant">
                <SafeImage
                  src={ASSETS.logo}
                  alt="AgeGuard Shield"
                  className="w-full h-full object-cover"
                  fallbackInitials="AG"
                />
              </div>
            </div>
            <h1 className="font-display text-2xl font-bold text-on-surface tracking-tight">
              Parent Sign-In
            </h1>
            <p className="text-sm text-on-surface-variant mt-1 max-w-xs leading-relaxed">
              Sign in to manage your children&apos;s safety settings, screen time, and approvals.
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF8F6] border border-[#B0DFD7] text-xs font-semibold text-on-tertiary-container">
              <span className="material-symbols-outlined text-[15px]">verified_user</span>
              <span>Protected Parent Access</span>
            </div>
          </div>

          {sessionExpiredReason && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#FDF5E7] border border-[#F0D5A6] text-xs text-on-surface font-medium flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-[#C58A35] shrink-0">
                info
              </span>
              <span>{sessionExpiredReason}</span>
            </div>
          )}

          <div className="bg-surface-container-lowest rounded-2xl p-5 md:p-6 shadow-xs border border-outline-variant">
            <form id="loginForm" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-error-container border border-error/30 text-xs text-on-error-container font-medium flex items-start gap-2.5"
                >
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                    error
                  </span>
                  <div className="space-y-1 flex-1">
                    <p className="font-bold">Could not sign you in</p>
                    <p className="text-on-surface">{authError}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-on-surface" htmlFor="email">
                  Email Address or Username <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[20px] pointer-events-none">
                    mail
                  </span>
                  <input
                    id="email"
                    type="text"
                    aria-invalid={Boolean(fieldErrors.identifier)}
                    value={usernameOrEmail}
                    onChange={(e) => {
                      setUsernameOrEmail(e.target.value);
                      if (authError) setAuthError(null);
                      if (fieldErrors.identifier) {
                        setFieldErrors((prev) => ({ ...prev, identifier: false }));
                      }
                    }}
                    placeholder="e.g. sarah.jenkins@example.com"
                    className={`w-full h-12 pl-11 pr-4 rounded-xl text-on-surface text-sm focus:outline-none transition-all placeholder:text-outline border-[1.5px] ${
                      fieldErrors.identifier
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:bg-surface-container-lowest focus:border-primary'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-on-surface" htmlFor="password">
                    Password <span className="text-error">*</span>
                  </label>
                  <button
                    id="forgotPasscodeBtn"
                    type="button"
                    onClick={() => {
                      setRecoveryEmail(guardianAccount.email);
                      setForgotStep('request');
                      setForgotError(null);
                      setForgotMissing({});
                      setForgotModalOpen(true);
                    }}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[20px] pointer-events-none">
                    lock
                  </span>
                  <input
                    ref={passwordInputRef}
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    aria-invalid={Boolean(fieldErrors.password)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (authError) setAuthError(null);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: false }));
                      }
                    }}
                    placeholder="Enter your password"
                    className={`w-full h-12 pl-11 pr-12 rounded-xl text-on-surface text-sm focus:outline-none transition-all placeholder:text-outline tracking-wider border-[1.5px] ${
                      fieldErrors.password
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:bg-surface-container-lowest focus:border-primary'
                    }`}
                  />
                  <button
                    id="togglePasswordBtn"
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1.5 w-10 h-10 flex items-center justify-center text-on-surface-variant hover:text-primary rounded-full transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  id="trustCheckboxWrapper"
                  type="button"
                  role="checkbox"
                  aria-checked={rememberDevice}
                  onClick={() => setRememberDevice((prev) => !prev)}
                  className="flex items-center gap-2.5 cursor-pointer select-none min-h-[38px]"
                >
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center transition-all ${
                      rememberDevice
                        ? 'bg-primary text-on-primary'
                        : 'border border-outline bg-surface-container-low text-transparent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px] font-bold">check</span>
                  </span>
                  <span className="text-xs sm:text-sm text-on-surface-variant">
                    Keep me signed in on this device
                  </span>
                </button>
                <span className="text-xs text-on-tertiary-container font-semibold">
                  30 Days
                </span>
              </div>

              <button
                id="submitBtn"
                type="submit"
                disabled={busy}
                className="mt-1 w-full h-12 rounded-xl bg-primary hover:bg-inverse-surface text-on-primary text-sm font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer disabled:opacity-65"
              >
                {busy ? (
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : (
                  <span className="material-symbols-outlined text-[18px]">verified_user</span>
                )}
                <span>{busy ? 'Signing In...' : 'Sign In to Family Home'}</span>
              </button>
            </form>

            <div className="relative flex py-5 items-center">
              <div className="flex-grow h-px bg-outline-variant" />
              <span className="shrink mx-3 text-[11px] font-bold text-outline uppercase tracking-wider">
                Or sign in faster
              </span>
              <div className="flex-grow h-px bg-outline-variant" />
            </div>

            <button
              id="biometricBtn"
              type="button"
              onClick={triggerBiometricScan}
              className="group w-full p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant active:scale-[0.99] transition-all flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#EEF8F6] flex items-center justify-center text-on-tertiary-container">
                  <span
                    className="material-symbols-outlined text-[24px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    face
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-on-surface">
                    Sign In with Face ID
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Quick and safe sign-in without typing
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-outline group-hover:translate-x-0.5 transition-transform text-[20px]">
                chevron_right
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('signup', 'push')}
              className="w-full mt-4 pt-2 text-center text-sm text-on-surface-variant hover:text-primary cursor-pointer"
            >
              New to AgeGuard?{' '}
              <span className="font-bold text-primary">Create Parent Account</span>
            </button>

            {!isAuthenticated && (
              <button
                type="button"
                onClick={clearDeviceRole}
                className="w-full mt-3 pt-3 border-t border-outline-variant text-center text-xs sm:text-[13px] font-semibold text-primary hover:underline inline-flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                <span>Setting up a child phone? Switch device type</span>
              </button>
            )}
          </div>

          <div className="mt-7 flex flex-col items-center text-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 text-on-surface-variant text-xs font-semibold">
              <span className="material-symbols-outlined text-[15px] text-on-tertiary-container">
                lock
              </span>
              <span>Private &amp; Protected</span>
            </div>
            <p className="text-xs text-on-surface-variant max-w-xs leading-relaxed">
              Your family&apos;s settings stay private. Passwords and PINs are never saved in plain
              text on this device.
            </p>
          </div>
        </div>
      </main>

      <BiometricUnlock
        isOpen={bioModalOpen}
        onClose={() => setBioModalOpen(false)}
        onFallbackToPasscode={() => passwordInputRef.current?.focus()}
      />

      {forgotModalOpen && (
        <div
          id="forgotModal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setForgotModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#23466D]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-surface-container-lowest rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-outline-variant flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-2xl">
                  lock_reset
                </span>
                <h3 className="font-display text-base font-bold text-on-surface">
                  Reset Your Password
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close recovery popup"
                onClick={() => setForgotModalOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container-low text-outline hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {forgotError && (
              <div
                role="alert"
                className="mb-3 p-3 rounded-xl bg-error-container border border-error/30 text-xs text-on-error-container font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
                <span>{forgotError}</span>
              </div>
            )}

            {forgotStep === 'request' ? (
              <>
                <p className="text-xs text-on-surface-variant mb-4 leading-relaxed">
                  <strong>Step 1 of 2:</strong> Enter your email or username below and we will
                  prepare a 6-digit code to reset your password.
                </p>
                <div className="flex flex-col gap-1.5 mb-4">
                  <label
                    className="text-xs font-semibold text-on-surface"
                    htmlFor="recoveryEmail"
                  >
                    Parent Email or Username <span className="text-error">*</span>
                  </label>
                  <input
                    id="recoveryEmail"
                    type="text"
                    aria-invalid={Boolean(forgotMissing.email)}
                    value={recoveryEmail}
                    onChange={(e) => {
                      setRecoveryEmail(e.target.value);
                      if (forgotError) setForgotError(null);
                      if (forgotMissing.email) {
                        setForgotMissing((prev) => ({ ...prev, email: false }));
                      }
                    }}
                    className={`w-full h-11 px-3 rounded-xl text-on-surface text-sm focus:outline-none transition-colors border-[1.5px] ${
                      forgotMissing.email
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRequestResetCode}
                  disabled={sendingRecovery}
                  className="w-full h-11 rounded-xl bg-primary hover:bg-inverse-surface text-on-primary text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">outgoing_mail</span>
                  <span>{sendingRecovery ? 'Sending Code...' : 'Send Reset Code'}</span>
                </button>
              </>
            ) : (
              <form onSubmit={handleCompleteReset} noValidate className="space-y-3">
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  <strong>Step 2 of 2:</strong> Enter the 6-digit code for{' '}
                  <strong>{recoveryEmail}</strong> and choose a new password.
                </p>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    6-Digit Code <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    aria-invalid={Boolean(forgotMissing.code)}
                    value={verificationCode}
                    onChange={(e) => {
                      setVerificationCode(e.target.value);
                      if (forgotError) setForgotError(null);
                      if (forgotMissing.code) {
                        setForgotMissing((prev) => ({ ...prev, code: false }));
                      }
                    }}
                    className={`w-full h-11 px-3 rounded-xl text-on-surface text-sm font-mono focus:outline-none transition-colors border-[1.5px] ${
                      forgotMissing.code
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface block mb-1">
                    New Password (at least 6 characters) <span className="text-error">*</span>
                  </label>
                  <input
                    type="password"
                    aria-invalid={Boolean(forgotMissing.newPass)}
                    value={newPasscode}
                    onChange={(e) => {
                      setNewPasscode(e.target.value);
                      if (forgotError) setForgotError(null);
                      if (forgotMissing.newPass) {
                        setForgotMissing((prev) => ({ ...prev, newPass: false }));
                      }
                    }}
                    placeholder="Type your new password"
                    className={`w-full h-11 px-3 rounded-xl text-on-surface text-sm focus:outline-none transition-colors border-[1.5px] ${
                      forgotMissing.newPass
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-primary hover:bg-inverse-surface text-on-primary text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">check_circle</span>
                  <span>Save New Password</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {isAuthenticated && <NavigationBar elementType="button" />}
    </div>
  );
};
