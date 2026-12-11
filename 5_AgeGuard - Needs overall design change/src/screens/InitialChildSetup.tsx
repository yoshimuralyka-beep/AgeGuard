import React, { useMemo, useRef, useState } from 'react';
import { ASSETS } from '../assets';
import { AppHeader } from '../components/AppHeader';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { getRecommendedTierForAge } from '../services/qrPairing';
import { ChildGender } from '../types';
import { compressImageFileToDataUrl } from '../utils/profilePhoto';

const GENDER_OPTIONS: ChildGender[] = [
  'Girl',
  'Boy',
  'Non-binary',
  'Prefer not to say',
];

const TIER_EXPLANATIONS: Record<string, string> = {
  'Junior Guard (6–9 yrs)':
    'Blocks social media, open chats, and mature apps automatically while keeping kid-friendly learning sites open.',
  'Pre-Teen Guard (10–11 yrs)':
    'Blocks social platforms and mature games by default and asks for your approval on new apps.',
  'Teen Guard (12–14 yrs)':
    'Blocks 16+ apps, adult websites, and unmoderated chat while giving balanced daily screen limits.',
  'Youth Guard (15–17 yrs)':
    'Protects against explicit adult websites and harmful apps while supporting growing independence.',
};

export const InitialChildSetup: React.FC = () => {
  const {
    addChildProfile,
    setInitialChildSetupPending,
    navigate,
    showToast,
  } = useApp();

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [ageInput, setAgeInput] = useState('10');
  const [gender, setGender] = useState<ChildGender>('Prefer not to say');
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [missingFields, setMissingFields] = useState<{
    name?: boolean;
    age?: boolean;
  }>({});

  const parsedAge = useMemo(() => {
    const n = Number(ageInput.trim());
    if (!Number.isFinite(n) || Number.isNaN(n)) return 10;
    return Math.min(18, Math.max(3, Math.round(n)));
  }, [ageInput]);

  const recommendedTier = useMemo(
    () => getRecommendedTierForAge(parsedAge),
    [parsedAge]
  );

  const defaultAvatar = parsedAge <= 9 ? ASSETS.mayaAvatar : ASSETS.leoAvatar;

  const previewInitials = useMemo(() => {
    const clean = name.trim();
    if (!clean) return 'AG';
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }, [name]);

  const handleAdjustAge = (delta: number) => {
    const current = parseInt(ageInput.trim(), 10);
    const base = Number.isNaN(current) ? 10 : current;
    const next = Math.min(18, Math.max(3, base + delta));
    setAgeInput(String(next));
    if (formError) setFormError(null);
    if (missingFields.age) setMissingFields((p) => ({ ...p, age: false }));
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    const res = await compressImageFileToDataUrl(file);
    setPhotoBusy(false);
    if (!res.ok || !res.uri) {
      setPhotoError(
        res.error || 'Could not process that photo. Please try a JPG or PNG image.'
      );
      return;
    }
    setPhotoUri(res.uri);
    showToast('Profile photo added.', 'photo_camera', 'success');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    const rawAge = ageInput.trim();
    const numericAge = Number(rawAge);

    const missing: { name?: boolean; age?: boolean } = {};
    if (!cleanName) missing.name = true;
    if (!rawAge || Number.isNaN(numericAge)) missing.age = true;

    if (Object.keys(missing).length > 0) {
      setMissingFields(missing);
      setFormError("Please enter your child's name and age to continue.");
      return;
    }

    if (cleanName.length < 2) {
      setMissingFields({ name: true });
      setFormError("Please enter at least 2 characters for your child's name.");
      return;
    }

    if (!Number.isInteger(numericAge) || numericAge < 3 || numericAge > 18) {
      setMissingFields({ age: true });
      setFormError('Please enter an age between 3 and 18 years.');
      return;
    }

    const res = addChildProfile({
      name: cleanName,
      age: numericAge,
      grade: `Age ${numericAge}`,
      device: 'Child device (pending pairing)',
      tier: recommendedTier,
      gender,
      photoUri,
    });

    if (!res.ok || !res.profile) {
      setFormError(res.error || 'Could not save child profile. Please try again.');
      return;
    }

    showToast(
      `${cleanName.split(' ')[0]}'s profile is ready! Next, connect their device.`,
      'check_circle',
      'success'
    );
    navigate('initial-child-pairing', 'push');
  };

  const handleSkipForNow = () => {
    setInitialChildSetupPending(false);
    showToast('You can add a child profile anytime from Children.', 'info', 'default');
    navigate('dashboard', 'push');
  };

  return (
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      <AppHeader
        title="Add Your First Child"
        subtitle="Step 1 of 2 · Child Profile"
        showNotifications={false}
        showProfileButton={false}
      />

      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background">
        <div className="w-full max-w-md mx-auto px-5 sm:px-6 py-6 sm:py-8 space-y-5">
          {/* Guided 2-Step Progress */}
          <div className="space-y-2" aria-label="Setup progress: Step 1 of 2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-primary">1. Child Profile</span>
              <span className="text-on-surface-variant">2. Connect Device</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-1.5 rounded-full bg-primary" />
              <div className="h-1.5 rounded-full bg-[#E5EAF0]" />
            </div>
          </div>

          {/* Clear Intro Heading */}
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-on-surface tracking-tight">
              Let&apos;s create your child&apos;s profile
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Just a few quick details so AgeGuard can automatically set safe, age-appropriate rules.
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-surface-container-lowest rounded-2xl p-5 sm:p-6 shadow-xs border border-outline-variant">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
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

              {/* 1. Profile Photo Picker (Optional) */}
              <div className="flex flex-col items-center text-center gap-3 pb-4 border-b border-outline-variant/80">
                <div className="relative">
                  <div className="w-24 h-24 rounded-full overflow-hidden bg-surface-container-low border-2 border-[#DCE4EE] shadow-xs">
                    <SafeImage
                      src={photoUri || defaultAvatar}
                      alt={name.trim() || 'Child profile preview'}
                      className="w-full h-full object-cover"
                      fallbackInitials={previewInitials}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={photoUri ? 'Change profile photo' : 'Upload profile photo'}
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-primary text-white border-2 border-white shadow-sm flex items-center justify-center hover:bg-inverse-surface active:scale-95 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      photo_camera
                    </span>
                  </button>
                </div>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => photoInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl bg-[#EAF0F6] hover:bg-[#DCE7F3] border border-[#C6D8EB] text-primary text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      {photoUri ? 'edit' : 'add_a_photo'}
                    </span>
                    <span>
                      {photoBusy
                        ? 'Processing...'
                        : photoUri
                        ? 'Change Photo'
                        : 'Upload Photo'}
                    </span>
                  </button>

                  {photoUri && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUri(undefined);
                        setPhotoError(null);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-error-container hover:bg-error-container/80 border border-error/25 text-error text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <p className="text-xs text-on-surface-variant">
                  Profile photo is optional. A default avatar is used if you skip.
                </p>

                {photoError && (
                  <p className="text-xs font-semibold text-error">{photoError}</p>
                )}
              </div>

              {/* 2. Child's Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-on-surface" htmlFor="init-child-name">
                  Child&apos;s Name <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[20px] pointer-events-none">
                    child_care
                  </span>
                  <input
                    id="init-child-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (formError) setFormError(null);
                      if (missingFields.name) setMissingFields((p) => ({ ...p, name: false }));
                    }}
                    placeholder="e.g. Maya or Leo"
                    className={`w-full min-h-[50px] pl-11 pr-4 py-2.5 rounded-xl text-base border-[1.5px] focus:outline-none ${
                      missingFields.name
                        ? 'bg-error-container border-error'
                        : 'bg-surface-container-low border-outline-variant focus:border-primary'
                    }`}
                  />
                </div>
              </div>

              {/* 3. Child's Age + Recommended Safety Preview */}
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-on-surface" htmlFor="init-child-age">
                  Age <span className="text-error">*</span>
                </label>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Decrease age"
                    onClick={() => handleAdjustAge(-1)}
                    className="w-12 h-12 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[22px]">remove</span>
                  </button>
                  <div className="flex-1 relative">
                    <input
                      id="init-child-age"
                      type="number"
                      min={3}
                      max={18}
                      inputMode="numeric"
                      value={ageInput}
                      onChange={(e) => {
                        setAgeInput(e.target.value);
                        if (formError) setFormError(null);
                        if (missingFields.age) setMissingFields((p) => ({ ...p, age: false }));
                      }}
                      className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl text-center text-base font-bold border-[1.5px] focus:outline-none ${
                        missingFields.age
                          ? 'bg-error-container border-error'
                          : 'bg-surface-container-low border-outline-variant focus:border-primary'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Increase age"
                    onClick={() => handleAdjustAge(1)}
                    className="w-12 h-12 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[22px]">add</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[#EEF8F6] border border-[#B0DFD7] flex items-start gap-2.5 mt-1">
                  <span className="material-symbols-outlined text-[19px] text-on-tertiary-container shrink-0 mt-0.5">
                    verified_user
                  </span>
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold text-on-tertiary-container">
                      Recommended Protection: {recommendedTier}
                    </p>
                    <p className="text-on-surface-variant mt-0.5">
                      {TIER_EXPLANATIONS[recommendedTier]}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4. Gender (Optional) */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-on-surface">Gender</span>
                  <span className="text-xs text-on-surface-variant">Optional — tap to skip</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {GENDER_OPTIONS.map((opt) => {
                    const active = gender === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setGender(opt)}
                        className={`min-h-[46px] px-3 py-2 rounded-xl border-[1.5px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EAF0F6] border-primary text-primary'
                            : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-outline'
                        }`}
                      >
                        {active && (
                          <span className="material-symbols-outlined text-[16px] text-primary">
                            check
                          </span>
                        )}
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA */}
              <div className="pt-1 space-y-2.5">
                <button
                  type="submit"
                  className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-primary hover:bg-inverse-surface text-white font-semibold text-base shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Save Profile &amp; Continue</span>
                  <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                </button>

                <button
                  type="button"
                  onClick={handleSkipForNow}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl text-on-surface-variant hover:text-primary hover:bg-surface-container-low text-sm font-semibold transition-colors cursor-pointer"
                >
                  Skip Setup &amp; Go to Dashboard
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
