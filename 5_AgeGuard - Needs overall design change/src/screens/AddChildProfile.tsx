import React, { useEffect, useMemo, useRef, useState } from 'react';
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
    'Keeps kid-friendly learning apps open while blocking social media, open chats, and mature content.',
  'Pre-Teen Guard (10–11 yrs)':
    'Blocks social platforms and mature games by default and notifies you when new apps are requested.',
  'Teen Guard (12–14 yrs)':
    'Blocks 16+ apps, adult websites, and unmoderated chat while giving balanced daily screen limits.',
  'Youth Guard (15–17 yrs)':
    'Blocks explicit adult websites and harmful apps while supporting healthy teen independence.',
};

export const AddChildProfile: React.FC = () => {
  const {
    addChildDraft,
    setAddChildDraft,
    resetAddChildDraft,
    addChildProfile,
    navigate,
    showToast,
  } = useApp();

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const ageInputRef = useRef<HTMLInputElement | null>(null);
  const sectionARef = useRef<HTMLElement | null>(null);
  const savingLockRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const numericAgeRaw = useMemo(() => {
    const trimmed = addChildDraft.ageInput.trim();
    if (!trimmed) return NaN;
    return Number(trimmed);
  }, [addChildDraft.ageInput]);

  const previewAge = useMemo(() => {
    if (!Number.isFinite(numericAgeRaw) || Number.isNaN(numericAgeRaw)) return 10;
    return Math.min(18, Math.max(3, Math.round(numericAgeRaw)));
  }, [numericAgeRaw]);

  const recommendedTier = useMemo(
    () => getRecommendedTierForAge(previewAge),
    [previewAge]
  );

  const defaultAvatar = previewAge <= 9 ? ASSETS.mayaAvatar : ASSETS.leoAvatar;

  const previewInitials = useMemo(() => {
    const clean = addChildDraft.name.trim();
    if (!clean) return 'CH';
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }, [addChildDraft.name]);

  const handleAdjustAge = (delta: number) => {
    const current = parseInt(addChildDraft.ageInput.trim(), 10);
    const base = Number.isNaN(current) ? 10 : current;
    const next = Math.min(18, Math.max(3, base + delta));
    setAddChildDraft((prev) => ({ ...prev, ageInput: String(next) }));
    setAgeError(null);
    setSubmitError(null);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    const res = await compressImageFileToDataUrl(file);
    setPhotoBusy(false);
    if (!res.ok || !res.uri) {
      setPhotoError(
        res.error || 'Could not load that photo. Please try a JPG or PNG image.'
      );
      return;
    }
    setAddChildDraft((prev) => ({ ...prev, photoUri: res.uri }));
    showToast('Profile photo added.', 'photo_camera', 'success');
  };

  const handleEditJump = () => {
    sectionARef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 220);
  };

  const validateFields = (): { valid: boolean; cleanName: string; parsedAge: number } => {
    const cleanName = addChildDraft.name.trim();
    const rawAge = addChildDraft.ageInput.trim();
    const parsedAge = Number(rawAge);

    let nextNameError: string | null = null;
    let nextAgeError: string | null = null;

    if (!cleanName) {
      nextNameError = "Please enter your child's name.";
    } else if (cleanName.length < 2) {
      nextNameError = "Please enter at least 2 letters for your child's name.";
    }

    if (!rawAge || Number.isNaN(parsedAge) || !Number.isInteger(parsedAge)) {
      nextAgeError = 'Please enter a whole number for age.';
    } else if (parsedAge < 3 || parsedAge > 18) {
      nextAgeError = 'Please enter an age between 3 and 18.';
    }

    setNameError(nextNameError);
    setAgeError(nextAgeError);
    setSubmitError(null);

    if (nextNameError) {
      sectionARef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => nameInputRef.current?.focus(), 200);
      return { valid: false, cleanName, parsedAge };
    }

    if (nextAgeError) {
      sectionARef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => ageInputRef.current?.focus(), 200);
      return { valid: false, cleanName, parsedAge };
    }

    return { valid: true, cleanName, parsedAge };
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (savingLockRef.current || isSaving) return;

    const { valid, cleanName, parsedAge } = validateFields();
    if (!valid) return;

    savingLockRef.current = true;
    setIsSaving(true);
    setSubmitError(null);

    const res = addChildProfile({
      name: cleanName,
      age: parsedAge,
      grade: `Age ${parsedAge}`,
      device: 'Child device (ready to pair)',
      tier: recommendedTier,
      gender:
        addChildDraft.gender === 'Prefer not to say'
          ? undefined
          : addChildDraft.gender,
      photoUri: addChildDraft.photoUri,
    });

    if (!res.ok || !res.profile) {
      savingLockRef.current = false;
      setIsSaving(false);
      const errMsg =
        res.error || 'Could not save child profile. Please try again.';
      if (errMsg.toLowerCase().includes('exists')) {
        setNameError(errMsg);
        sectionARef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(() => nameInputRef.current?.focus(), 150);
      } else {
        setSubmitError(errMsg);
      }
      return;
    }

    const firstName = res.profile.name.split(' ')[0] || res.profile.name;
    resetAddChildDraft();
    savingLockRef.current = false;
    setIsSaving(false);
    showToast(`${firstName}'s profile has been saved!`, 'check_circle', 'success');
    navigate('profiles', 'push_back');
  };

  const enteredName = addChildDraft.name.trim();
  const displayGender =
    addChildDraft.gender === 'Prefer not to say'
      ? 'Skipped (Optional)'
      : addChildDraft.gender;

  return (
    <div className="flex flex-col h-full bg-background text-on-surface relative">
      <AppHeader
        title="Add Child Profile"
        subtitle="Family Protection Setup"
        backButton={{
          id: 'add-child-back-btn',
          ariaLabel: 'Back to Children',
          onClick: () => navigate('profiles', 'push_back'),
        }}
        showNotifications={false}
        showProfileButton={false}
      />

      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background pb-10 scroll-smooth">
        <form
          onSubmit={handleSaveProfile}
          noValidate
          className="max-w-2xl mx-auto w-full px-5 sm:px-6 pt-5 space-y-6"
        >
          {/* Friendly Intro */}
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
              Set up a new child profile
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Enter a few quick details below. AgeGuard automatically chooses safe limits based on your child&apos;s age.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-error-container border border-error/30 text-xs text-on-error-container flex items-start gap-2.5"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                error
              </span>
              <div>
                <p className="font-bold">Could not save profile</p>
                <p className="text-on-surface mt-0.5">{submitError}</p>
              </div>
            </div>
          )}

          {/* Section A: Child's Profile */}
          <section
            ref={sectionARef}
            aria-labelledby="section-a-heading"
            className="bg-surface-container-lowest rounded-2xl p-4 sm:p-6 shadow-xs border border-outline-variant space-y-5"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant/70">
              <div>
                <h2
                  id="section-a-heading"
                  className="font-display text-base font-bold text-on-surface"
                >
                  A. Child&apos;s Profile
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Fields marked with * are required
                </p>
              </div>
            </div>

            {/* 1. Profile Photo Upload (Camera / Gallery) */}
            <div className="space-y-3 pb-4 border-b border-outline-variant/70">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-on-surface">
                  Profile Photo
                </span>
                <span className="text-xs text-on-surface-variant">Optional</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-surface-container-low border-2 border-[#DCE4EE] shrink-0">
                    <SafeImage
                      src={addChildDraft.photoUri || defaultAvatar}
                      alt={enteredName || 'Child photo preview'}
                      className="w-full h-full object-cover"
                      fallbackInitials={previewInitials}
                    />
                  </div>
                  <div className="text-xs text-on-surface-variant leading-relaxed sm:hidden">
                    {addChildDraft.photoUri
                      ? 'Photo selected. You can change or remove it below.'
                      : 'Take a photo or pick one from your gallery, or skip to use a default avatar.'}
                  </div>
                </div>

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />

                <div className="flex-1 space-y-2">
                  <p className="hidden sm:block text-xs text-on-surface-variant leading-relaxed">
                    {addChildDraft.photoUri
                      ? 'Photo selected. You can replace it anytime or remove it to use a default avatar.'
                      : 'Take a quick photo or choose one from your device gallery (optional).'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={photoBusy || isSaving}
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[#EAF0F6] hover:bg-[#DCE7F3] border border-[#C6D8EB] text-primary text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[17px]">
                        photo_camera
                      </span>
                      <span>{photoBusy ? 'Loading...' : 'Take Photo'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={photoBusy || isSaving}
                      onClick={() => galleryInputRef.current?.click()}
                      className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[17px]">
                        photo_library
                      </span>
                      <span>Choose from Gallery</span>
                    </button>

                    {addChildDraft.photoUri && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => {
                          setAddChildDraft((prev) => ({ ...prev, photoUri: undefined }));
                          setPhotoError(null);
                        }}
                        className="min-h-[44px] px-3 rounded-xl bg-error-container hover:bg-error-container/80 border border-error/25 text-error text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          delete
                        </span>
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {photoError && (
                <p role="alert" className="text-xs font-semibold text-error flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px]">error</span>
                  <span>{photoError}</span>
                </p>
              )}
            </div>

            {/* 2. Child's Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="add-child-name-input"
                className="text-sm font-semibold text-on-surface block"
              >
                Child&apos;s Name <span className="text-error">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="add-child-name-input"
                type="text"
                autoComplete="given-name"
                disabled={isSaving}
                value={addChildDraft.name}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'add-child-name-error' : undefined}
                onChange={(e) => {
                  const val = e.target.value;
                  setAddChildDraft((prev) => ({ ...prev, name: val }));
                  if (nameError) setNameError(null);
                  if (submitError) setSubmitError(null);
                }}
                placeholder="e.g. Noah Jenkins"
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl text-base border-[1.5px] focus:outline-none transition-colors ${
                  nameError
                    ? 'bg-error-container border-error text-on-surface'
                    : 'bg-surface-container-low border-outline-variant focus:border-primary'
                }`}
              />
              {nameError ? (
                <p
                  id="add-child-name-error"
                  role="alert"
                  className="text-xs font-semibold text-error flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[15px]">error</span>
                  <span>{nameError}</span>
                </p>
              ) : (
                <p className="text-xs text-on-surface-variant">
                  First name or full name shown on your family dashboard
                </p>
              )}
            </div>

            {/* 3. Child's Age */}
            <div className="space-y-2">
              <label
                htmlFor="add-child-age-input"
                className="text-sm font-semibold text-on-surface block"
              >
                Age (3–18 years) <span className="text-error">*</span>
              </label>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSaving}
                  aria-label="Decrease age"
                  onClick={() => handleAdjustAge(-1)}
                  className="w-12 h-12 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[22px]">remove</span>
                </button>

                <input
                  ref={ageInputRef}
                  id="add-child-age-input"
                  type="number"
                  min={3}
                  max={18}
                  inputMode="numeric"
                  disabled={isSaving}
                  value={addChildDraft.ageInput}
                  aria-invalid={Boolean(ageError)}
                  aria-describedby={ageError ? 'add-child-age-error' : undefined}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAddChildDraft((prev) => ({ ...prev, ageInput: val }));
                    if (ageError) setAgeError(null);
                    if (submitError) setSubmitError(null);
                  }}
                  className={`flex-1 min-h-[50px] px-4 py-2.5 rounded-xl text-center text-lg font-bold tabular-nums border-[1.5px] focus:outline-none transition-colors ${
                    ageError
                      ? 'bg-error-container border-error text-on-surface'
                      : 'bg-surface-container-low border-outline-variant focus:border-primary'
                  }`}
                />

                <button
                  type="button"
                  disabled={isSaving}
                  aria-label="Increase age"
                  onClick={() => handleAdjustAge(1)}
                  className="w-12 h-12 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[22px]">add</span>
                </button>
              </div>

              {ageError && (
                <p
                  id="add-child-age-error"
                  role="alert"
                  className="text-xs font-semibold text-error flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[15px]">error</span>
                  <span>{ageError}</span>
                </p>
              )}

              <div className="p-3.5 rounded-xl bg-[#EEF8F6] border border-[#B0DFD7] flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[19px] text-on-tertiary-container shrink-0 mt-0.5">
                  verified_user
                </span>
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-on-tertiary-container">
                    Automatic Safety Level: {recommendedTier}
                  </p>
                  <p className="text-on-surface-variant mt-0.5">
                    {TIER_EXPLANATIONS[recommendedTier]}
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Gender (Optional) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-on-surface">Gender</span>
                <span className="text-xs text-on-surface-variant">
                  Optional — tap to skip
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {GENDER_OPTIONS.map((opt) => {
                  const active = addChildDraft.gender === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isSaving}
                      onClick={() =>
                        setAddChildDraft((prev) => ({ ...prev, gender: opt }))
                      }
                      className={`min-h-[48px] px-3 py-2 rounded-xl border-[1.5px] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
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
          </section>

          {/* Section B: Review Information */}
          <section
            aria-labelledby="section-b-heading"
            className="bg-surface-container-lowest rounded-2xl p-4 sm:p-6 shadow-xs border border-outline-variant space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant/70">
              <div>
                <h2
                  id="section-b-heading"
                  className="font-display text-base font-bold text-on-surface"
                >
                  B. Review Information
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Check these details before saving
                </p>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleEditJump}
                className="min-h-[40px] px-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-xs font-semibold text-primary flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
                <span>Edit</span>
              </button>
            </div>

            <div className="divide-y divide-outline-variant/60">
              <div className="py-3 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-container-low border border-outline-variant shrink-0">
                  <SafeImage
                    src={addChildDraft.photoUri || defaultAvatar}
                    alt={enteredName || 'Review child avatar'}
                    className="w-full h-full object-cover"
                    fallbackInitials={previewInitials}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-xs text-on-surface-variant block">
                    Child&apos;s Name
                  </span>
                  <span
                    className={`text-sm sm:text-base font-bold block truncate ${
                      enteredName ? 'text-on-surface' : 'text-error'
                    }`}
                  >
                    {enteredName || 'Please enter a name above'}
                  </span>
                </div>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-xs sm:text-sm text-on-surface-variant">Age</span>
                <span className="text-sm font-bold text-on-surface tabular-nums">
                  {Number.isInteger(numericAgeRaw) &&
                  numericAgeRaw >= 3 &&
                  numericAgeRaw <= 18
                    ? `${numericAgeRaw} years old`
                    : 'Enter age (3–18)'}
                </span>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-xs sm:text-sm text-on-surface-variant">Gender</span>
                <span className="text-sm font-semibold text-on-surface">
                  {displayGender}
                </span>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-xs sm:text-sm text-on-surface-variant">
                  Protection Level
                </span>
                <span className="text-xs sm:text-sm font-semibold text-on-tertiary-container text-right">
                  {recommendedTier}
                </span>
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                id="save-child-profile-btn"
                type="submit"
                disabled={isSaving}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#1F6E61] hover:bg-[#18564C] disabled:opacity-70 text-white font-semibold text-base shadow-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Saving Child Profile...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">
                      check_circle
                    </span>
                    <span>Save Child Profile</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => navigate('profiles', 'push_back')}
                className="w-full min-h-[46px] px-4 py-2 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low text-sm font-semibold transition-colors cursor-pointer"
              >
                Back to Children
              </button>
            </div>
          </section>
        </form>
      </main>
    </div>
  );
};
