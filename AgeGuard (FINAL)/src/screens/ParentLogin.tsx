import React, { useRef, useState } from 'react';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { AppHeader } from '../components/AppHeader';
import { BiometricUnlock } from '../components/BiometricUnlock';
import { NavigationBar } from '../components/NavigationBar';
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
    <div className="flex flex-col h-full bg-[#FFF4F8] text-[#2E1622] relative">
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

      <main className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col w-full bg-[#FFF4F8]">
        <div className="flex flex-col w-full px-5 sm:px-6 py-6 sm:py-10 max-w-md mx-auto my-auto">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative flex items-center justify-center mb-4">
              <AgeGuardLogo variant="icon" tone="primary" framed size={74} />
            </div>
            <h1 className="font-display text-[26px] font-bold text-[#2E1622] tracking-tight">
              Parent Sign-In
            </h1>
            <p className="text-sm text-[#755364] mt-1 max-w-xs leading-relaxed">
              Sign in to manage safety rules, screen time, and requests.
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full clay-peach text-xs font-semibold text-[#2E1622]">
              <span className="material-symbols-outlined text-[15px]">verified_user</span>
              <span>Protected Parent Access</span>
            </div>
          </div>

          {sessionExpiredReason && (
            <div className="mb-4 p-3.5 rounded-2xl clay-peach text-xs text-[#2E1622] font-medium flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-[#C21E64] shrink-0">
                info
              </span>
              <span>{sessionExpiredReason}</span>
            </div>
          )}

          <div className="clay-card rounded-3xl p-5 md:p-6">
            <form id="loginForm" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-[#FFE6F0] border-[1.5px] border-[#FFB3D1] text-xs text-[#A61244] font-medium flex items-start gap-2.5"
                >
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                    error
                  </span>
                  <div className="space-y-1 flex-1">
                    <p className="font-bold">Could not sign you in</p>
                    <p className="text-[#2E1622]">{authError}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#2E1622]" htmlFor="email">
                  Email Address or Username <span className="text-[#A61244]">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-[#755364] text-[20px] pointer-events-none">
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
                    className={`w-full h-[50px] pl-11 pr-4 rounded-2xl text-[#2E1622] text-sm focus:outline-none transition-all placeholder:text-[#8F6A7D] ${
                      fieldErrors.identifier
                        ? 'bg-[#FFE6F0] border-[1.5px] border-[#A61244]'
                        : 'clay-input'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#2E1622]" htmlFor="password">
                    Password <span className="text-[#A61244]">*</span>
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
                    className="text-xs font-semibold text-[#C21E64] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-[#755364] text-[20px] pointer-events-none">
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
                    className={`w-full h-[50px] pl-11 pr-12 rounded-2xl text-[#2E1622] text-sm focus:outline-none transition-all placeholder:text-[#8F6A7D] tracking-wider ${
                      fieldErrors.password
                        ? 'bg-[#FFE6F0] border-[1.5px] border-[#A61244]'
                        : 'clay-input'
                    }`}
                  />
                  <button
                    id="togglePasswordBtn"
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1.5 w-10 h-10 flex items-center justify-center text-[#755364] hover:text-[#2E1622] rounded-full transition-colors cursor-pointer"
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
                  className="flex items-center gap-2.5 cursor-pointer select-none min-h-[44px]"
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center transition-all ${
                      rememberDevice
                        ? 'bg-[#D82676] text-[#FFF4F8]'
                        : 'border-[1.5px] border-[#FFB3D1] bg-[#FFF0F6] text-transparent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px] font-bold">check</span>
                  </span>
                  <span className="text-xs sm:text-sm text-[#755364]">
                    Keep me signed in on this device
                  </span>
                </button>
                <span className="text-xs text-[#C21E64] font-semibold">
                  30 Days
                </span>
              </div>

              <button
                id="submitBtn"
                type="submit"
                disabled={busy}
                className="mt-1 w-full h-[50px] rounded-2xl clay-charcoal text-[#FFF4F8] text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-65"
              >
                {busy ? (
                  <span className="w-4 h-4 rounded-full border-2 border-[#FFF4F8] border-t-transparent animate-spin" />
                ) : (
                  <span className="material-symbols-outlined text-[18px]">verified_user</span>
                )}
                <span>{busy ? 'Signing In...' : 'Sign In to Family Home'}</span>
              </button>
            </form>

            <div className="relative flex py-5 items-center">
              <div className="flex-grow h-px bg-[#FFD8E6]" />
              <span className="shrink mx-3 text-[11px] font-bold text-[#8F6A7D] uppercase tracking-wider">
                Or sign in faster
              </span>
              <div className="flex-grow h-px bg-[#FFD8E6]" />
            </div>

            <button
              id="biometricBtn"
              type="button"
              onClick={triggerBiometricScan}
              className="group w-full p-3.5 rounded-2xl clay-peach hover:brightness-[1.015] active:scale-[0.985] transition-all duration-150 flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#FFF4F8] flex items-center justify-center text-[#2E1622]">
                  <span
                    className="material-symbols-outlined text-[24px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    face
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-[#2E1622]">
                    Sign In with Face ID
                  </span>
                  <span className="text-xs text-[#755364]">
                    Quick and safe sign-in without typing
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-[#2E1622] group-hover:translate-x-0.5 transition-transform text-[20px]">
                chevron_right
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('signup', 'push')}
              className="w-full mt-4 min-h-[44px] text-center text-sm text-[#755364] hover:text-[#2E1622] cursor-pointer"
            >
              New to AgeGuard?{' '}
              <span className="font-bold text-[#2E1622]">Create Parent Account</span>
            </button>

            {!isAuthenticated && (
              <button
                type="button"
                onClick={clearDeviceRole}
                className="w-full mt-2 pt-3 border-t border-[#FFD8E6] text-center text-xs sm:text-[13px] font-semibold text-[#2E1622] hover:underline inline-flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                <span>Setting up a child phone? Switch device type</span>
              </button>
            )}
          </div>

          <div className="mt-7 flex flex-col items-center text-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 text-[#2E1622] text-xs font-semibold">
              <span className="material-symbols-outlined text-[15px]">lock</span>
              <span>Private &amp; Protected</span>
            </div>
            <p className="text-xs text-[#755364] max-w-xs leading-relaxed">
              Your family&apos;s settings stay private on this device.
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
          className="fixed inset-0 z-50 bg-[#2E1622]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="clay-card rounded-3xl p-6 w-full max-w-sm flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl clay-peach flex items-center justify-center text-[#2E1622]">
                  <span className="material-symbols-outlined text-xl">lock_reset</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#2E1622]">
                  Reset Your Password
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close recovery popup"
                onClick={() => setForgotModalOpen(false)}
                className="w-10 h-10 rounded-full clay-peach flex items-center justify-center text-[#2E1622] cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {forgotError && (
              <div
                role="alert"
                className="mb-3 p-3 rounded-xl bg-[#FFE6F0] border border-[#FFB3D1] text-xs text-[#A61244] font-semibold flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
                <span>{forgotError}</span>
              </div>
            )}

            {forgotStep === 'request' ? (
              <>
                <p className="text-xs text-[#755364] mb-4 leading-relaxed">
                  <strong>Step 1 of 2:</strong> Enter your email or username below to prepare a
                  6-digit code to reset your password.
                </p>
                <div className="flex flex-col gap-1.5 mb-4">
                  <label
                    className="text-xs font-semibold text-[#2E1622]"
                    htmlFor="recoveryEmail"
                  >
                    Parent Email or Username <span className="text-[#A61244]">*</span>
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
                    className={`w-full h-12 px-3.5 rounded-2xl text-[#2E1622] text-sm focus:outline-none transition-colors ${
                      forgotMissing.email
                        ? 'bg-[#FFE6F0] border-[1.5px] border-[#A61244]'
                        : 'clay-input'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRequestResetCode}
                  disabled={sendingRecovery}
                  className="w-full h-12 rounded-2xl clay-charcoal text-[#FFF4F8] text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">outgoing_mail</span>
                  <span>{sendingRecovery ? 'Sending Code...' : 'Send Reset Code'}</span>
                </button>
              </>
            ) : (
              <form onSubmit={handleCompleteReset} noValidate className="space-y-3">
                <p className="text-xs text-[#755364] leading-relaxed">
                  <strong>Step 2 of 2:</strong> Enter the 6-digit code for{' '}
                  <strong>{recoveryEmail}</strong> and choose a new password.
                </p>
                <div>
                  <label className="text-xs font-semibold text-[#2E1622] block mb-1">
                    6-Digit Code <span className="text-[#A61244]">*</span>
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
                    className={`w-full h-12 px-3.5 rounded-2xl text-[#2E1622] text-sm font-mono focus:outline-none transition-colors ${
                      forgotMissing.code
                        ? 'bg-[#FFE6F0] border-[1.5px] border-[#A61244]'
                        : 'clay-input'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#2E1622] block mb-1">
                    New Password (at least 6 characters) <span className="text-[#A61244]">*</span>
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
                    className={`w-full h-12 px-3.5 rounded-2xl text-[#2E1622] text-sm focus:outline-none transition-colors ${
                      forgotMissing.newPass
                        ? 'bg-[#FFE6F0] border-[1.5px] border-[#A61244]'
                        : 'clay-input'
                    }`}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-12 rounded-2xl clay-charcoal text-[#FFF4F8] text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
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
