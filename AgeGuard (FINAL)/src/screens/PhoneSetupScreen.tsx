import React from 'react';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { useApp } from '../context/AppContext';

export const PhoneSetupScreen: React.FC = () => {
  const { selectDeviceRole } = useApp();

  return (
    <div className="flex flex-col h-full bg-[#FFF4F8] text-[#2E1622] overflow-y-auto">
      <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-center px-5 sm:px-6 py-8 pb-safe gap-7">
        {/* Brand Row */}
        <div className="flex items-center justify-center">
          <AgeGuardLogo variant="primary" layout="horizontal" size={40} />
        </div>

        {/* Heading */}
        <div className="text-center space-y-2.5">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full clay-peach text-[11px] font-bold tracking-widest text-[#2E1622] uppercase">
            Device Setup
          </span>
          <h1 className="font-display text-[28px] sm:text-[30px] font-bold text-[#2E1622] leading-tight">
            Whose phone is this?
          </h1>
          <p className="text-sm sm:text-[15px] text-[#755364] leading-relaxed max-w-sm mx-auto">
            Choose a role to open the right setup experience.
          </p>
        </div>

        {/* Option Cards */}
        <div className="flex flex-col gap-4">
          <button
            type="button"
            id="select-parent-role"
            onClick={() => selectDeviceRole('parent')}
            className="w-full text-left clay-card hover:bg-[#FFFFFF] active:scale-[0.985] rounded-3xl p-5 transition-all duration-150 cursor-pointer flex flex-col gap-3.5"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl clay-peach text-[#2E1622] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">
                  admin_panel_settings
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold text-[#2E1622]">
                  Parent
                </h2>
                <p className="text-sm font-semibold text-[#C21E64] mt-0.5">
                  I&apos;d like to monitor from this device.
                </p>
              </div>
              <div className="w-11 h-11 rounded-full clay-charcoal flex items-center justify-center text-[#FFF4F8] shrink-0">
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </div>
            </div>
            <div className="pt-3 border-t border-[#FFD8E6] flex items-start gap-2 text-xs sm:text-[13.5px] text-[#755364] leading-relaxed">
              <span className="material-symbols-outlined text-[17px] text-[#2E1622] shrink-0 mt-0.5">
                check_circle
              </span>
              <span>
                Manage child profiles, screen time limits, and family safety rules.
              </span>
            </div>
          </button>

          <button
            type="button"
            id="select-child-role"
            onClick={() => selectDeviceRole('child')}
            className="w-full text-left clay-peach hover:brightness-[1.015] active:scale-[0.985] rounded-3xl p-5 transition-all duration-150 cursor-pointer flex flex-col gap-3.5"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl clay-rose text-[#2E1622] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">phonelink_lock</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold text-[#2E1622]">
                  Child
                </h2>
                <p className="text-sm font-semibold text-[#C21E64] mt-0.5">
                  I&apos;d like to supervise this device.
                </p>
              </div>
              <div className="w-11 h-11 rounded-full clay-rose flex items-center justify-center text-[#2E1622] shrink-0">
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </div>
            </div>
            <div className="pt-3 border-t border-[#FFB3D1]/60 flex items-start gap-2 text-xs sm:text-[13.5px] text-[#755364] leading-relaxed">
              <span className="material-symbols-outlined text-[17px] text-[#C21E64] shrink-0 mt-0.5">
                qr_code_scanner
              </span>
              <span>
                Pair with a parent&apos;s AgeGuard account using a QR code.
              </span>
            </div>
          </button>
        </div>

        {/* Reassurance Note */}
        <div className="flex items-start gap-2.5 p-4 rounded-2xl clay-subtle text-xs sm:text-[13px] text-[#755364] leading-relaxed">
          <span className="material-symbols-outlined text-[18px] text-[#C21E64] shrink-0 mt-0.5">
            info
          </span>
          <span>
            You can switch roles anytime before signing in or pairing.
          </span>
        </div>
      </div>
    </div>
  );
};
