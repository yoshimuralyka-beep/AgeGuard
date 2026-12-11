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
      className={`clay-card rounded-3xl flex flex-col items-center text-center px-5 ${
        compact ? 'py-6' : 'py-8'
      }`}
    >
      <div className="w-14 h-14 rounded-2xl clay-peach text-[#2E1622] flex items-center justify-center mb-3.5">
        <span className="material-symbols-outlined text-[28px]">{icon}</span>
      </div>
      <h3 className="font-display text-[19px] font-bold text-[#2E1622] leading-snug">
        {title}
      </h3>
      <p className="text-[13px] text-[#755364] mt-1.5 max-w-sm leading-relaxed">
        {description}
      </p>

      {(primaryActionLabel || secondaryActionLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 w-full">
          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl clay-charcoal text-[#FFF4F8] text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer"
            >
              {primaryActionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl clay-peach text-[#2E1622] text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
