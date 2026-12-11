import React from 'react';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}) => {
  return (
    <div
      className={`bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-xs flex flex-col items-center text-center px-5 ${
        compact ? 'py-6' : 'py-8'
      }`}
    >
      <div className="w-14 h-14 rounded-full bg-[#EFEBF5] text-primary flex items-center justify-center mb-3">
        <span className="material-symbols-outlined text-[28px]">{icon}</span>
      </div>
      <h3 className="font-display text-base sm:text-lg font-bold text-on-surface leading-snug">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 max-w-sm leading-relaxed">
        {description}
      </p>

      {(primaryActionLabel || secondaryActionLabel) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 w-full">
          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-primary hover:bg-inverse-surface text-[#F8F5F0] text-sm font-semibold shadow-sm active:scale-[0.99] transition-all cursor-pointer"
            >
              {primaryActionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface text-sm font-semibold transition-all cursor-pointer"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
