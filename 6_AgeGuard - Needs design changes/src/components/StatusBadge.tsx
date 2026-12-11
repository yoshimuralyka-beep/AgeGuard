import React from 'react';

export type SemanticStatusKind =
  | 'active'
  | 'success'
  | 'warning'
  | 'attention'
  | 'blocked'
  | 'pending'
  | 'disabled';

interface StatusBadgeProps {
  status: SemanticStatusKind;
  label: string;
  icon?: string;
  compact?: boolean;
  className?: string;
}

const STATUS_STYLE_MAP: Record<
  SemanticStatusKind,
  { wrap: string; defaultIcon: string }
> = {
  active: {
    wrap: 'bg-[#F0F4EC] border-[#CFD9C5] text-[#485E3B]',
    defaultIcon: 'verified_user',
  },
  success: {
    wrap: 'bg-[#F0F4EC] border-[#CFD9C5] text-[#485E3B]',
    defaultIcon: 'check_circle',
  },
  warning: {
    wrap: 'bg-[#FBF1EE] border-[#ECC5BA] text-[#964732]',
    defaultIcon: 'warning',
  },
  attention: {
    wrap: 'bg-[#FBF1EE] border-[#ECC5BA] text-[#964732]',
    defaultIcon: 'notification_important',
  },
  blocked: {
    wrap: 'bg-[#FCEEED] border-[#EBC2C0] text-[#8C302B]',
    defaultIcon: 'block',
  },
  pending: {
    wrap: 'bg-[#F1ECF8] border-[#D5C8EB] text-[#5E4B80]',
    defaultIcon: 'hourglass_top',
  },
  disabled: {
    wrap: 'bg-[#E9E2D8] border-[#E4DDD2] text-[#787180]',
    defaultIcon: 'remove',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  icon,
  compact = false,
  className = '',
}) => {
  const palette = STATUS_STYLE_MAP[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border font-bold whitespace-nowrap ${
        compact ? 'gap-1 px-2 py-0.5 text-[10.5px]' : 'gap-1.5 px-2.5 py-1 text-[11.5px]'
      } ${palette.wrap} ${className}`}
    >
      <span
        className={`material-symbols-outlined ${compact ? 'text-[13px]' : 'text-[14px]'}`}
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        {icon || palette.defaultIcon}
      </span>
      <span>{label}</span>
    </span>
  );
};
