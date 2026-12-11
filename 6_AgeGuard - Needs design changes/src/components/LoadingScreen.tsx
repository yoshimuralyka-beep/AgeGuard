import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AgeGuardLogo } from './AgeGuardLogo';

export const LoadingScreen: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-label="Loading AgeGuard"
      className="flex items-center justify-center w-full h-dvh bg-[#F8F5F0] relative overflow-hidden select-none"
    >
      <div className="relative flex items-center justify-center">
        {/* Soft Lavender halo glow */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0.4, scale: 1 } : { opacity: 0, scale: 0.88 }}
          animate={
            prefersReducedMotion
              ? { opacity: 0.4, scale: 1 }
              : {
                  opacity: [0.28, 0.52, 0.28],
                  scale: [0.96, 1.12, 0.96],
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  duration: 2.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          className="absolute w-44 h-44 rounded-full bg-[#B8A6D9]/45 blur-2xl pointer-events-none"
        />

        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1, scale: 1 }
              : { opacity: 1, scale: [1, 1.035, 1] }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
                  scale: {
                    duration: 2.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                }
          }
          className="relative flex items-center justify-center rounded-[28px] p-0.5 shadow-[0_14px_34px_rgba(56,42,69,0.12)] ring-4 ring-[#B8A6D9]/25"
        >
          <AgeGuardLogo variant="icon" tone="primary" framed size={108} className="rounded-[26px]!" />
        </motion.div>
      </div>
    </div>
  );
};
