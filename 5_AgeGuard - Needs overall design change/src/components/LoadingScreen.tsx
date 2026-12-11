import React from 'react';
import { motion } from 'motion/react';
import { ASSETS } from '../assets';
import { SafeImage } from './SafeImage';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Preparing your family safety tools...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center w-full h-dvh bg-[#F7F9FC] text-[#293746] px-6 relative select-none">
      <div className="flex flex-col items-center max-w-xs w-full text-center">
        <div className="w-23 h-23 rounded-3xl overflow-hidden border border-[#E5EAF0] bg-white shadow-md mb-5">
          <SafeImage
            src={ASSETS.logo}
            alt="AgeGuard Shield"
            className="w-full h-full object-cover"
            fallbackInitials="AG"
          />
        </div>
        <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#23466D]">
          AgeGuard
        </h1>
        <p className="text-sm text-[#5B6978] mt-1.5 leading-relaxed">
          Checking saved settings and family access
        </p>

        {/* Subtle indeterminate preparation bar */}
        <div
          role="progressbar"
          aria-label="Preparing application"
          className="w-36 h-1 rounded-full bg-[#E5EAF0] overflow-hidden mt-6 relative"
        >
          <motion.div
            animate={{ x: ['-65%', '135%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-1/2 h-full rounded-full bg-[#1F6E61]"
          />
        </div>

        <div className="mt-4 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#5B6978]">
          <span className="w-3.5 h-3.5 rounded-full border-2 border-[#23466D] border-t-transparent animate-spin shrink-0" />
          <span>{message}</span>
        </div>
      </div>

      <p className="absolute bottom-8 text-xs text-[#788695]">
        Private, parent-first protection
      </p>
    </div>
  );
};
