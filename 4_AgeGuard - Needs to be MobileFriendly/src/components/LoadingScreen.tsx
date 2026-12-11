import React from 'react';
import { ASSETS } from '../assets';
import { SafeImage } from './SafeImage';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Preparing your family safety tools...',
}) => {
  return (
    <div className="flex flex-col items-center justify-center w-full h-dvh bg-[#23466D] text-white px-6 relative select-none">
      <div className="flex flex-col items-center max-w-xs text-center">
        <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-[#70B7AA]/50 bg-[#1A3554] shadow-xl mb-5 animate-pulse">
          <SafeImage
            src={ASSETS.logo}
            alt="AgeGuard Shield"
            className="w-full h-full object-cover"
            fallbackInitials="AG"
          />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white">
          AgeGuard
        </h1>
        <p className="text-sm font-medium text-[#D6E3F0] mt-1.5">
          Family Safety &amp; Parental Guidance
        </p>

        <div className="mt-8 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white/10 border border-white/15">
          <span className="w-4 h-4 rounded-full border-2 border-[#70B7AA] border-t-transparent animate-spin" />
          <span className="text-xs sm:text-sm font-medium text-white">{message}</span>
        </div>
      </div>

      <p className="absolute bottom-8 text-xs text-[#D6E3F0]/80">
        Calm, parent-first protection
      </p>
    </div>
  );
};
