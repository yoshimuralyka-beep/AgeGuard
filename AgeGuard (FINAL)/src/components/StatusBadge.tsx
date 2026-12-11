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
    wrap: 'bg-[#FFE0EC] border-[#FFF9FB] border-b-2 border-b-[#F29EC0] text-[#2E1622] clay-pill',
    defaultIcon: 'verified_user',
  },
  success: {
    wrap: 'bg-[#FFE0EC] border-[#FFF9FB] border-b-2 border-b-[#F29EC0] text-[#2E1622] clay-pill',
    defaultIcon: 'check_circle',
  },
  warning: {
    wrap: 'bg-[#FFE6F0] border-white border-b-2 border-b-[#FFB3D1] text-[#C21E64] clay-pill',
    defaultIcon: 'warning',
  },
  attention: {
    wrap: 'bg-[#FFB3D1] border-[#FFEBF3] border-b-2 border-b-[#E278A3] text-[#2E1622] clay-pill',
    defaultIcon: 'notification_important',
  },
  blocked: {
    wrap: 'bg-[#FFD8E6] border-[#FFF4F8] border-b-2 border-b-[#F472A8] text-[#A61244] clay-pill',
    defaultIcon: 'block',
  },
  pending: {
    wrap: 'bg-[#FFE6F0] border-white border-b-2 border-b-[#FFB3D1] text-[#2E1622] clay-pill',
    defaultIcon: 'hourglass_top',
  },
  disabled: {
    wrap: 'bg-[#FFF0F6] border-white border-b-2 border-b-[#F7BFD4] text-[#755364] clay-pill',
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
