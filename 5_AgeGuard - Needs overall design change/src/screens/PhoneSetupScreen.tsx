import React from 'react';
import { ASSETS } from '../assets';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

export const PhoneSetupScreen: React.FC = () => {
  const { selectDeviceRole } = useApp();

  return (
    <div className="flex flex-col h-full bg-background text-on-surface overflow-y-auto">
      <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-center px-5 sm:px-6 py-8 pb-safe gap-6">
        {/* Brand Row */}
        <div className="flex items-center justify-center gap-2.5">
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest shadow-xs">
            <SafeImage
              src={ASSETS.logo}
              alt="AgeGuard"
              className="w-full h-full object-cover"
              fallbackInitials="AG"
            />
          </div>
          <span className="font-display text-xl font-bold text-primary">AgeGuard</span>
        </div>

        {/* Heading */}
        <div className="text-center space-y-2">
          <span className="text-xs font-bold tracking-widest text-on-tertiary-container uppercase block">
            Device Setup
          </span>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-on-surface leading-tight">
            Whose phone is this?
          </h1>
          <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed max-w-sm mx-auto">
            Choose how this phone will be used so we can open the right setup experience.
          </p>
        </div>

        {/* Option Cards */}
        <div className="flex flex-col gap-4">
          <button
            type="button"
            id="select-parent-role"
            onClick={() => selectDeviceRole('parent')}
            className="w-full text-left bg-surface-container-lowest hover:bg-surface-container-low/60 active:scale-[0.99] rounded-2xl p-5 border-2 border-[#DCE7F3] hover:border-primary shadow-xs transition-all cursor-pointer flex flex-col gap-3.5"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF0F6] text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">
                  admin_panel_settings
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg sm:text-xl font-bold text-on-surface">
                  Parent
                </h2>
                <p className="text-sm font-semibold text-primary mt-0.5">
                  I&apos;d like to monitor from this device.
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-primary shrink-0">
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </div>
            </div>
            <div className="pt-3 border-t border-outline-variant flex items-start gap-2 text-xs sm:text-[13px] text-on-surface-variant leading-relaxed">
              <span className="material-symbols-outlined text-[17px] text-on-tertiary-container shrink-0 mt-0.5">
                check_circle
              </span>
              <span>
                Create a parent account, add child profiles, and manage family safety rules.
              </span>
            </div>
          </button>

          <button
            type="button"
            id="select-child-role"
            onClick={() => selectDeviceRole('child')}
            className="w-full text-left bg-surface-container-lowest hover:bg-[#EEF8F6]/50 active:scale-[0.99] rounded-2xl p-5 border-2 border-[#B0DFD7] hover:border-on-tertiary-container shadow-xs transition-all cursor-pointer flex flex-col gap-3.5"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-[#EEF8F6] text-on-tertiary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">phonelink_lock</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg sm:text-xl font-bold text-on-surface">
                  Child
                </h2>
                <p className="text-sm font-semibold text-on-tertiary-container mt-0.5">
                  I&apos;d like to supervise this device.
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-tertiary-container shrink-0">
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </div>
            </div>
            <div className="pt-3 border-t border-outline-variant flex items-start gap-2 text-xs sm:text-[13px] text-on-surface-variant leading-relaxed">
              <span className="material-symbols-outlined text-[17px] text-primary shrink-0 mt-0.5">
                qr_code_scanner
              </span>
              <span>
                Pair this phone with your parent&apos;s AgeGuard account using a pairing QR code.
              </span>
            </div>
          </button>
        </div>

        {/* Reassurance Note */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs sm:text-[13px] text-on-surface-variant leading-relaxed">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">
            info
          </span>
          <span>
            Selected the wrong option? You can always go back and switch before pairing or signing
            in. Child devices cannot access parent settings.
          </span>
        </div>
      </div>
    </div>
  );
};
