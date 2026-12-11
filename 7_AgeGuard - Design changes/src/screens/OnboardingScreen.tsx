import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../assets';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

const ONBOARDING_STEPS = [
  {
    id: 'protect',
    eyebrow: 'STEP 1 OF 3',
    title: 'Protect Your Children',
    description:
      'Set age-appropriate guardrails in plain language. AgeGuard keeps mature apps and unsafe sites out of reach.',
    highlightIcon: 'shield',
    highlightText: 'Automatic age-based safety rules',
    image: ASSETS.onboardingProtect,
  },
  {
    id: 'informed',
    eyebrow: 'STEP 2 OF 3',
    title: 'Stay Informed',
    description:
      'See clear updates on what your children open and get notified right away when they ask for permission.',
    highlightIcon: 'notifications_active',
    highlightText: 'Clear alerts and real-time family activity',
    image: ASSETS.onboardingInformed,
  },
  {
    id: 'control',
    eyebrow: 'STEP 3 OF 3',
    title: 'Stay in Control',
    description:
      'Approve requests with one tap, check if a game or site is suitable, and pause access anytime from Home.',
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
    <div className="flex flex-col h-full bg-[#FFF5F5] text-[#4A4A4A] overflow-y-auto">
      <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-between px-5 py-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <AgeGuardLogo variant="primary" layout="horizontal" size={34} />
          <button
            type="button"
            onClick={() => completeOnboarding('login')}
            className="min-h-[44px] px-4 rounded-full clay-peach text-sm font-semibold text-[#4A4A4A] hover:brightness-[1.02] cursor-pointer"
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
            <div className="w-full aspect-4/3 rounded-3xl p-2 clay-peach overflow-hidden">
              <SafeImage
                src={current.image}
                alt={current.title}
                className="w-full h-full object-cover rounded-2xl"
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
                  className={`h-2.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === stepIndex ? 'w-7 bg-[#4A4A4A]' : 'w-2.5 bg-[#E2B4BD]'
                  }`}
                />
              ))}
            </div>

            <span className="inline-flex items-center px-3 py-1 rounded-full clay-rose text-[11px] font-bold tracking-widest text-[#4A4A4A] uppercase mt-5">
              {current.eyebrow}
            </span>
            <h1 className="font-display text-2xl sm:text-[26px] font-bold text-[#4A4A4A] mt-2.5 leading-tight">
              {current.title}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#665E60] mt-2.5 leading-relaxed">
              {current.description}
            </p>

            <div className="mt-5 w-full flex items-center gap-3 px-4 py-3 rounded-2xl clay-peach text-left">
              <div className="w-9 h-9 rounded-xl bg-[#FFF5F5] flex items-center justify-center text-[#4A4A4A] shrink-0">
                <span className="material-symbols-outlined text-[19px]">
                  {current.highlightIcon}
                </span>
              </div>
              <span className="text-sm font-semibold text-[#4A4A4A]">
                {current.highlightText}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Footer Controls */}
        <div className="space-y-3 pb-safe">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                isFirst
                  ? clearDeviceRole()
                  : setStepIndex((prev) => Math.max(0, prev - 1))
              }
              aria-label={isFirst ? 'Switch device selection' : 'Previous step'}
              className="min-h-[50px] px-4 rounded-2xl clay-peach text-[#4A4A4A] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>{isFirst ? 'Switch Device' : 'Back'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                isLast ? completeOnboarding('signup') : setStepIndex((prev) => prev + 1)
              }
              className="flex-1 min-h-[50px] px-5 rounded-2xl clay-charcoal text-[#FFF5F5] text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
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
            className="w-full min-h-[44px] py-2 text-center text-sm text-[#665E60] hover:text-[#4A4A4A] cursor-pointer"
          >
            Already have a parent account?{' '}
            <span className="font-bold text-[#4A4A4A]">Sign In</span>
          </button>
        </div>
      </div>
    </div>
  );
};
