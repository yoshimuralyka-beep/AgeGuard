import React, { useState } from 'react';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

export const ParentSignUp: React.FC = () => {
  const { navigate, registerUser, authLoading, showToast } = useApp();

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
    window.setTimeout(() => {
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
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-primary hover:bg-inverse-surface text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-65 cursor-pointer"
              >
                {busy ? (
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : (
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                )}
                <span>{busy ? 'Creating Account...' : 'Create Parent Account'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('login', 'push_back')}
                className="w-full py-2 text-center text-sm text-on-surface-variant hover:text-primary cursor-pointer"
              >
                Already have an account?{' '}
                <span className="font-bold text-primary">Sign In</span>
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
