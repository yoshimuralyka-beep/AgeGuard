import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AgeGuardLogo } from './AgeGuardLogo';

export const BrandSplashScreen: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-dvh bg-[#FFF4F8] text-[#2E1622] px-6 select-none overflow-hidden">
      <div className="absolute w-64 h-64 rounded-full bg-[#FFB3D1]/30 blur-3xl pointer-events-none" />
      <div className="absolute translate-x-14 -translate-y-12 w-40 h-40 rounded-full bg-[#D8CDFF]/45 blur-3xl pointer-events-none" />
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
        }
        className="relative"
      >
        <AgeGuardLogo
          variant="splash"
          size={116}
          tagline="Family Safety & Parental Guidance"
        />
      </motion.div>
    </div>
  );
};
