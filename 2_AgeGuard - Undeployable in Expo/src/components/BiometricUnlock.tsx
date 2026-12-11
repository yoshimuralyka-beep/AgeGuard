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
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-surface-container-lowest rounded-3xl p-6 w-full max-w-xs shadow-2xl border border-surface-container flex flex-col items-center text-center"
          >
            {/* Status Indicator Chip */}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase mb-5 transition-colors ${
                isVerified
                  ? 'bg-tertiary-fixed text-on-tertiary-container'
                  : 'bg-surface-container-high text-secondary'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isVerified
                    ? 'bg-on-tertiary-container'
                    : 'bg-secondary animate-pulse'
                }`}
              />
              <span>{copy.badge}</span>
            </div>

            {/* Animated Face ID Scanner Frame */}
            <div className="relative w-28 h-28 mb-5 flex items-center justify-center">
              {/* Pulsing Halo */}
              {!isVerified && (
                <motion.div
                  animate={{ scale: [1, 1.12, 1], opacity: [0.4, 0.12, 0.4] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-3xl border-2 border-secondary/40"
                />
              )}

              {/* Rotating Subtle Ring during verifying */}
              {phase === 'verifying' && (
                <div className="absolute -inset-1.5 rounded-3xl border-2 border-dashed border-on-tertiary-container/50 animate-spin" />
              )}

              {/* Scanner Box with Corner Reticles */}
              <div
                className={`relative w-24 h-24 rounded-2xl flex items-center justify-center overflow-hidden transition-colors duration-300 ${
                  isVerified
                    ? 'bg-tertiary-fixed text-on-tertiary-container ring-2 ring-on-tertiary-container/40'
                    : 'bg-surface-container-high text-secondary'
                }`}
              >
                {/* Corner Reticles */}
                <span className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-current/60 rounded-tl" />
                <span className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-current/60 rounded-tr" />
                <span className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-current/60 rounded-bl" />
                <span className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-current/60 rounded-br" />

                {/* Vertical Scan Sweep Line */}
                {(phase === 'scanning' || phase === 'initializing') && (
                  <motion.div
                    initial={{ y: -34 }}
                    animate={{ y: [-34, 34, -34] }}
                    transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-x-3 h-0.5 bg-gradient-to-r from-transparent via-on-tertiary-container to-transparent shadow-[0_0_8px_rgba(12,148,136,0.7)]"
                  />
                )}

                {/* Biometric Icon */}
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

            {/* Status Text */}
            <h3
              id="biometricUnlockTitle"
              className="font-display text-base font-bold text-on-surface"
            >
              {copy.title}
            </h3>
            <p className="text-xs text-on-surface-variant mt-1 mb-4 min-h-[32px] leading-relaxed">
              {copy.subtitle}
            </p>

            {/* Step Progress Bar */}
            <div className="w-full bg-surface-container-high rounded-full h-1.5 overflow-hidden mb-5">
              <motion.div
                className={`h-full transition-colors duration-300 ${
                  isVerified ? 'bg-on-tertiary-container' : 'bg-secondary'
                }`}
                initial={{ width: '10%' }}
                animate={{ width: `${copy.progress}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>

            {/* Action Buttons */}
            <div className="w-full flex flex-col gap-2">
              {onFallbackToPasscode && !isVerified && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackToPasscode();
                  }}
                  className="w-full py-2.5 min-h-[42px] rounded-xl bg-surface-container-low text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  Enter Password Instead
                </button>
              )}
              <button
                type="button"
                disabled={isVerified}
                onClick={onClose}
                className="w-full py-2.5 min-h-[42px] rounded-xl border border-outline-variant text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer disabled:opacity-50"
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
