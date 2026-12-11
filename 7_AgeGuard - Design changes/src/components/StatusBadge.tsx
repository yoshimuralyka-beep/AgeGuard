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
    wrap: 'bg-[#F7D6D0] border-[#FFF8F7] border-b-2 border-b-[#DFAFA9] text-[#4A4A4A] clay-pill',
    defaultIcon: 'verified_user',
  },
  success: {
    wrap: 'bg-[#F7D6D0] border-[#FFF8F7] border-b-2 border-b-[#DFAFA9] text-[#4A4A4A] clay-pill',
    defaultIcon: 'check_circle',
  },
  warning: {
    wrap: 'bg-[#F4DCE1] border-white border-b-2 border-b-[#E2B4BD] text-[#7E414E] clay-pill',
    defaultIcon: 'warning',
  },
  attention: {
    wrap: 'bg-[#E2B4BD] border-[#F7E2E6] border-b-2 border-b-[#C28F99] text-[#4A4A4A] clay-pill',
    defaultIcon: 'notification_important',
  },
  blocked: {
    wrap: 'bg-[#EED0D6] border-[#FFF5F5] border-b-2 border-b-[#C98F9B] text-[#66333D] clay-pill',
    defaultIcon: 'block',
  },
  pending: {
    wrap: 'bg-[#F4DCE1] border-white border-b-2 border-b-[#E2B4BD] text-[#4A4A4A] clay-pill',
    defaultIcon: 'hourglass_top',
  },
  disabled: {
    wrap: 'bg-[#FBEAE6] border-white border-b-2 border-b-[#EED3CE] text-[#665E60] clay-pill',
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
        compact ? 'gap-1 px-2.5 py-0.5 text-[10.5px]' : 'gap-1.5 px-3 py-1 text-[11.5px]'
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
