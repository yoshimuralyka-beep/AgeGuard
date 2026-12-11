import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';

type ScanPhase = 'initializing' | 'scanning' | 'verifying' | 'verified';

interface BiometricUnlockProps {
  isOpen: boolean;
  onClose: () => void;
  onFallbackToPasscode?: () => void;
}

const PHASE_COPY: Record<
  ScanPhase,
  {
    badge: string;
    title: string;
    subtitle: string;
    progress: number;
  }
> = {
  initializing: {
    badge: 'CHECKING DEVICE',
    title: 'Getting Face ID Ready',
    subtitle: 'Checking if Face ID is available on this device...',
    progress: 24,
  },
  scanning: {
    badge: 'FACE ID SCAN',
    title: 'Look at Your Screen',
    subtitle: 'Hold steady while we confirm it is you...',
    progress: 62,
  },
  verifying: {
    badge: 'VERIFYING IDENTITY',
    title: 'Confirming Parent Account',
    subtitle: 'Almost done — checking your saved parent pass...',
    progress: 88,
  },
  verified: {
    badge: 'ACCOUNT VERIFIED',
    title: 'Your Parent Account Is Verified',
    subtitle: 'Taking you back to your family home screen...',
    progress: 100,
  },
};

export const BiometricUnlock: React.FC<BiometricUnlockProps> = ({
  isOpen,
  onClose,
  onFallbackToPasscode,
}) => {
  const { guardianAccount, authenticateWithBiometrics, showToast, navigate } = useApp();
  const [phase, setPhase] = useState<ScanPhase>('initializing');

  useEffect(() => {
    if (!isOpen) {
      setPhase('initializing');
      return;
    }

    setPhase('initializing');

    const t1 = window.setTimeout(() => setPhase('scanning'), 380);
    const t2 = window.setTimeout(() => setPhase('verifying'), 1350);
    const t3 = window.setTimeout(() => setPhase('verified'), 1950);
    const t4 = window.setTimeout(() => {
      authenticateWithBiometrics();
      onClose();
      showToast(
        `Welcome back, ${guardianAccount.name.split(' ')[0]}! Your parent account is verified.`,
        'face',
        'success'
      );
      navigate('dashboard', 'push');
    }, 2600);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [isOpen, authenticateWithBiometrics, guardianAccount.name, navigate, onClose, showToast]);

  const copy = PHASE_COPY[phase];
  const isVerified = phase === 'verified';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id="biometricModal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="biometricUnlockTitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isVerified) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 bg-[#4A4A4A]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#FFF5F5] clay-card rounded-[28px] p-6 w-full max-w-xs flex flex-col items-center text-center"
          >
            {/* Status Indicator Chip */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold tracking-wider uppercase mb-5 bg-[#F7D6D0] text-[#4A4A4A]">
              <span
                className={`w-1.5 h-1.5 rounded-full bg-[#4A4A4A] ${
                  isVerified ? '' : 'animate-pulse'
                }`}
              />
              <span>{copy.badge}</span>
            </div>

            {/* Animated Face ID Scanner Frame */}
            <div className="relative w-28 h-28 mb-5 flex items-center justify-center">
              {!isVerified && (
                <motion.div
                  animate={{ scale: [1, 1.12, 1], opacity: [0.55, 0.18, 0.55] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-3xl border-2 border-[#E2B4BD]"
                />
              )}

              {phase === 'verifying' && (
                <div className="absolute -inset-1.5 rounded-3xl border-2 border-dashed border-[#4A4A4A]/50 animate-spin" />
              )}

              <div
                className={`relative w-24 h-24 rounded-3xl flex items-center justify-center overflow-hidden transition-colors duration-300 clay-peach ${
                  isVerified ? 'ring-2 ring-[#4A4A4A] text-[#4A4A4A]' : 'text-[#4A4A4A]'
                }`}
              >
                <span className="absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2 border-[#4A4A4A]/55 rounded-tl" />
                <span className="absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2 border-[#4A4A4A]/55 rounded-tr" />
                <span className="absolute bottom-2.5 left-2.5 w-3 h-3 border-b-2 border-l-2 border-[#4A4A4A]/55 rounded-bl" />
                <span className="absolute bottom-2.5 right-2.5 w-3 h-3 border-b-2 border-r-2 border-[#4A4A4A]/55 rounded-br" />

                {(phase === 'scanning' || phase === 'initializing') && (
                  <motion.div
                    initial={{ y: -34 }}
                    animate={{ y: [-34, 34, -34] }}
                    transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-x-3 h-0.5 bg-gradient-to-r from-transparent via-[#7E414E] to-transparent shadow-[0_0_8px_rgba(126,65,78,0.65)]"
                  />
                )}

                <motion.span
                  key={isVerified ? 'check' : 'face'}
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  className="material-symbols-outlined text-[42px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {isVerified ? 'check_circle' : 'face'}
                </motion.span>
              </div>
            </div>

            <h3
              id="biometricUnlockTitle"
              className="font-display text-[19px] font-bold text-[#4A4A4A]"
            >
              {copy.title}
            </h3>
            <p className="text-[13px] text-[#665E60] mt-1.5 mb-4 min-h-[34px] leading-relaxed">
              {copy.subtitle}
            </p>

            <div className="w-full bg-[#FBEAE6] rounded-full h-2 overflow-hidden mb-5">
              <motion.div
                className="h-full bg-[#4A4A4A] transition-colors duration-300"
                initial={{ width: '10%' }}
                animate={{ width: `${copy.progress}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>

            <div className="w-full flex flex-col gap-2.5">
              {onFallbackToPasscode && !isVerified && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackToPasscode();
                  }}
                  className="w-full py-2.5 min-h-[46px] rounded-2xl clay-peach text-sm font-semibold text-[#4A4A4A] hover:brightness-98 transition-all cursor-pointer"
                >
                  Enter Password Instead
                </button>
              )}
              <button
                type="button"
                disabled={isVerified}
                onClick={onClose}
                className="w-full py-2.5 min-h-[46px] rounded-2xl clay-subtle text-sm font-semibold text-[#665E60] hover:bg-[#F7D6D0] transition-all cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
