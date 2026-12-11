import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../assets';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

const ONBOARDING_STEPS = [
  {
    id: 'protect',
    eyebrow: 'STEP 1 OF 3',
    title: 'Protect Your Children',
    description:
      'Set age-appropriate guardrails in plain language. AgeGuard helps keep mature apps, unmoderated chats, and unsafe websites out of reach.',
    highlightIcon: 'shield',
    highlightText: 'Automatic age-based safety rules',
    image: ASSETS.onboardingProtect,
  },
  {
    id: 'informed',
    eyebrow: 'STEP 2 OF 3',
    title: 'Stay Informed',
    description:
      'See clear, jargon-free updates on what your children are opening and get notified right away when they ask for your permission.',
    highlightIcon: 'notifications_active',
    highlightText: 'Clear alerts and real-time family activity',
    image: ASSETS.onboardingInformed,
  },
  {
    id: 'control',
    eyebrow: 'STEP 3 OF 3',
    title: 'Stay in Control',
    description:
      'Approve requests with one tap, check if a game or site is suitable, and pause access anytime—all from one calm parent home screen.',
    highlightIcon: 'tune',
    highlightText: 'Simple, reversible parent controls',
    image: ASSETS.onboardingControl,
  },
] as const;

export const OnboardingScreen: React.FC = () => {
  const { completeOnboarding, clearDeviceRole } = useApp();
  const [stepIndex, setStepIndex] = useState(0);

  const current = ONBOARDING_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;

  return (
    <div className="flex flex-col h-full bg-background text-on-surface overflow-y-auto">
      <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-between px-5 py-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SafeImage
              src={ASSETS.logo}
              alt="AgeGuard"
              className="w-9 h-9 rounded-xl object-cover"
              fallbackInitials="AG"
            />
            <span className="font-display text-lg font-bold text-primary">AgeGuard</span>
          </div>
          <button
            type="button"
            onClick={() => completeOnboarding('login')}
            className="text-sm font-semibold text-on-surface-variant hover:text-primary px-3 py-2 cursor-pointer"
          >
            Skip
          </button>
        </div>

        {/* Center Illustration & Copy */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0.35, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0.35, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center my-6"
          >
            <div className="w-full aspect-4/3 rounded-3xl overflow-hidden bg-surface-container-lowest border border-outline-variant shadow-sm">
              <SafeImage
                src={current.image}
                alt={current.title}
                className="w-full h-full object-cover"
                fallbackInitials="AG"
              />
            </div>

            <div className="flex items-center justify-center gap-2 mt-5">
              {ONBOARDING_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to step ${idx + 1}: ${s.title}`}
                  onClick={() => setStepIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === stepIndex ? 'w-7 bg-primary' : 'w-2 bg-slate-300'
                  }`}
                />
              ))}
            </div>

            <span className="text-xs font-bold tracking-widest text-on-tertiary-container uppercase mt-5">
              {current.eyebrow}
            </span>
            <h1 className="font-display text-2xl sm:text-[26px] font-bold text-on-surface mt-2 leading-tight">
              {current.title}
            </h1>
            <p className="text-sm sm:text-[15px] text-on-surface-variant mt-2.5 leading-relaxed">
              {current.description}
            </p>

            <div className="mt-5 w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#EEF8F6] border border-[#B0DFD7] text-left">
              <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-on-tertiary-container shrink-0">
                <span className="material-symbols-outlined text-[19px]">
                  {current.highlightIcon}
                </span>
              </div>
              <span className="text-sm font-semibold text-on-surface">
                {current.highlightText}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Footer Controls */}
        <div className="space-y-3 pb-safe">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                isFirst
                  ? clearDeviceRole()
                  : setStepIndex((prev) => Math.max(0, prev - 1))
              }
              aria-label={isFirst ? 'Switch device selection' : 'Previous step'}
              className="min-h-[48px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-container-low cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>{isFirst ? 'Switch Device' : 'Back'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                isLast ? completeOnboarding('signup') : setStepIndex((prev) => prev + 1)
              }
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary hover:bg-inverse-surface text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
            >
              <span>{isLast ? 'Get Started' : 'Next'}</span>
              <span className="material-symbols-outlined text-[19px]">
                {isLast ? 'check' : 'arrow_forward'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => completeOnboarding('login')}
            className="w-full py-2 text-center text-sm text-on-surface-variant hover:text-primary cursor-pointer"
          >
            Already have a parent account?{' '}
            <span className="font-bold text-primary">Sign In</span>
          </button>
        </div>
      </div>
    </div>
  );
};
