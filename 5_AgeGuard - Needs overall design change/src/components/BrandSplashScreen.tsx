import React from 'react';
import { motion } from 'motion/react';
import { ASSETS } from '../assets';
import { SafeImage } from './SafeImage';

export const BrandSplashScreen: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center w-full h-dvh bg-[#23466D] text-white px-6 select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center"
      >
        <div className="w-28 h-28 rounded-[28px] overflow-hidden border-2 border-[#70B7AA]/55 bg-[#1A3554] shadow-2xl mb-5">
          <SafeImage
            src={ASSETS.logo}
            alt="AgeGuard Shield"
            className="w-full h-full object-cover"
            fallbackInitials="AG"
          />
        </div>
        <h1 className="font-display text-3xl sm:text-[34px] font-bold tracking-tight text-white">
          AgeGuard
        </h1>
        <p className="text-sm sm:text-base font-medium text-[#D6E3F0] mt-2">
          Family Safety &amp; Parental Guidance
        </p>
      </motion.div>
    </div>
  );
};
