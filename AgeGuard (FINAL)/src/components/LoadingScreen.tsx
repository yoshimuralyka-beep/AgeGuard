import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AgeGuardLogo } from './AgeGuardLogo';

export const LoadingScreen: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-label="Loading AgeGuard"
      className="flex items-center justify-center w-full h-dvh bg-[#FFF4F8] relative overflow-hidden select-none"
    >
      <div className="relative flex items-center justify-center">
        {/* Dusty Rose soft clay halo glow */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0.4, scale: 1 } : { opacity: 0, scale: 0.88 }}
          animate={
            prefersReducedMotion
              ? { opacity: 0.4, scale: 1 }
              : {
                  opacity: [0.32, 0.56, 0.32],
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
          className="absolute w-48 h-48 rounded-full bg-[#FFB3D1]/55 blur-2xl pointer-events-none"
        />
        <div className="absolute -top-6 -right-8 w-28 h-28 rounded-full bg-[#D8CDFF]/55 blur-2xl pointer-events-none" />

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
          className="relative flex items-center justify-center rounded-[34px] p-1.5 bg-[#FFB3D1]/35 shadow-[0_18px_38px_rgba(216,38,118,0.2)]"
        >
          <AgeGuardLogo variant="icon" tone="primary" framed size={108} className="rounded-[28px]!" />
        </motion.div>
      </div>
    </div>
  );
};
