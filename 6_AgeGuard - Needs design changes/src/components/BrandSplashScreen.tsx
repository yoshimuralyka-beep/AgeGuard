import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AgeGuardLogo } from './AgeGuardLogo';

export const BrandSplashScreen: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex flex-col items-center justify-center w-full h-dvh bg-[#382A45] text-[#F8F5F0] px-6 select-none">
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
        }
      >
        <AgeGuardLogo
          variant="splash"
          size={112}
          tagline="Family Safety & Parental Guidance"
        />
      </motion.div>
    </div>
  );
};
