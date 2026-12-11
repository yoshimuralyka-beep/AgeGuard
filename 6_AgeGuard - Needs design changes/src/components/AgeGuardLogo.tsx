import React from 'react';

export type AgeGuardLogoVariant = 'primary' | 'light' | 'icon' | 'splash';
export type AgeGuardLogoTone = 'primary' | 'light';

interface AgeGuardLogoProps {
  variant?: AgeGuardLogoVariant;
  tone?: AgeGuardLogoTone;
  size?: number;
  layout?: 'horizontal' | 'stacked';
  showTagline?: boolean;
  tagline?: string;
  framed?: boolean;
  className?: string;
}

const OUTER_SHIELD_PATH =
  'M 50 8.4 C 51.0 8.4 52.0 8.6 52.9 9.0 L 82.8 20.6 C 85.7 21.7 87.5 24.4 87.5 27.5 L 87.5 45.2 C 87.5 67.2 73.6 83.2 52.4 91.4 C 50.9 92.0 49.1 92.0 47.6 91.4 C 26.4 83.2 12.5 67.2 12.5 45.2 L 12.5 27.5 C 12.5 24.4 14.3 21.7 17.2 20.6 L 47.1 9.0 C 48.0 8.6 49.0 8.4 50 8.4 Z';
const GAP_SHIELD_PATH =
  'M 50 17.0 C 50.7 17.0 51.4 17.1 52.1 17.4 L 76.2 26.8 C 77.9 27.5 79.0 29.1 79.0 30.9 L 79.0 45.4 C 79.0 63.3 67.8 76.5 50.9 83.2 C 50.3 83.4 49.7 83.4 49.1 83.2 C 32.2 76.5 21.0 63.3 21.0 45.4 L 21.0 30.9 C 21.0 29.1 22.1 27.5 23.8 26.8 L 47.9 17.4 C 48.6 17.1 49.3 17.0 50 17.0 Z';
const INNER_SHIELD_PATH =
  'M 50 21.2 C 50.5 21.2 51.0 21.3 51.5 21.5 L 72.7 29.7 C 74.1 30.3 75.0 31.6 75.0 33.1 L 75.0 45.6 C 75.0 61.3 65.2 73.0 50.6 78.9 C 50.2 79.1 49.8 79.1 49.4 78.9 C 34.8 73.0 25.0 61.3 25.0 45.6 L 25.0 33.1 C 25.0 31.6 25.9 30.3 27.3 29.7 L 48.5 21.5 C 49.0 21.3 49.5 21.2 50 21.2 Z';
const LEFT_HIGHLIGHT_PATH =
  'M 50 21.2 L 48.5 21.5 L 27.3 29.7 C 25.9 30.3 25.0 31.6 25.0 33.1 L 25.0 45.6 C 25.0 58.0 31.2 68.0 41.2 74.6 L 43.3 71.5 C 34.3 65.4 28.8 56.5 28.8 45.6 L 28.8 34.4 C 28.8 33.4 29.4 32.5 30.4 32.1 L 50 24.5 Z';
const CHECKMARK_PATH =
  'M 35.7 44.4 L 40.5 39.6 L 46.9 46.0 L 59.5 33.4 L 64.3 38.2 L 46.9 55.6 Z';
const HEART_PATH =
  'M 50 64.8 C 51.6 60.8 56.2 60.2 58.8 62.6 C 61.5 65.1 61.2 69.5 58.2 72.6 L 50 79.4 L 41.8 72.6 C 38.8 69.5 38.5 65.1 41.2 62.6 C 43.8 60.2 48.4 60.8 50 64.8 Z';

const PALETTE = {
  deepPlum: '#382A45',
  warmIvory: '#F8F5F0',
  softLavender: '#B8A6D9',
  terracotta: '#D9826B',
  charcoal: '#302D33',
} as const;

export const AgeGuardSymbol: React.FC<{
  tone?: AgeGuardLogoTone;
  size?: number;
  framed?: boolean;
  className?: string;
}> = ({ tone = 'primary', size = 48, framed = false, className = '' }) => {
  const isLight = tone === 'light';
  const shieldFill = isLight ? PALETTE.warmIvory : PALETTE.deepPlum;
  const gapFill = isLight ? PALETTE.deepPlum : PALETTE.warmIvory;
  const checkFill = isLight ? PALETTE.deepPlum : PALETTE.warmIvory;
  const highlightFill = PALETTE.softLavender;
  const heartFill = PALETTE.terracotta;

  const svg = (
    <svg
      width={framed ? Math.round(size * 0.74) : size}
      height={framed ? Math.round(size * 0.74) : size}
      viewBox="0 0 100 100"
      fill="none"
      role="img"
      aria-label="AgeGuard shield logo"
      className={framed ? 'shrink-0' : `shrink-0 ${className}`.trim()}
    >
      {/* Outer shield rim with transparent/surface channel cutout */}
      <path
        fill={shieldFill}
        fillRule="evenodd"
        clipRule="evenodd"
        d={`${OUTER_SHIELD_PATH} ${GAP_SHIELD_PATH}`}
      />
      {/* Inner shield body */}
      <path fill={shieldFill} d={INNER_SHIELD_PATH} />
      {/* Left inner highlight bevel */}
      <path fill={highlightFill} d={LEFT_HIGHLIGHT_PATH} />
      {/* High-contrast checkmark */}
      <path fill={checkFill} d={CHECKMARK_PATH} />
      {/* Heart cutout channel + Terracotta heart */}
      <path
        fill="none"
        stroke={gapFill}
        strokeWidth="6.2"
        strokeLinejoin="round"
        d={HEART_PATH}
      />
      <path fill={heartFill} d={HEART_PATH} />
    </svg>
  );

  if (!framed) {
    return svg;
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-2xl shrink-0 ${
        isLight
          ? 'bg-[#2C2038] border border-[#B8A6D9]/45 shadow-lg'
          : 'bg-[#F8F5F0] border border-[#E4DDD2] shadow-xs'
      } ${className}`.trim()}
    >
      {svg}
    </div>
  );
};

export const AgeGuardLogo: React.FC<AgeGuardLogoProps> = ({
  variant = 'primary',
  tone,
  size,
  layout,
  showTagline,
  tagline = 'Family Safety & Parental Guidance',
  framed,
  className = '',
}) => {
  const effectiveTone: AgeGuardLogoTone =
    tone ?? (variant === 'light' || variant === 'splash' ? 'light' : 'primary');

  if (variant === 'icon') {
    return (
      <AgeGuardSymbol
        tone={effectiveTone}
        size={size ?? 36}
        framed={framed ?? false}
        className={className}
      />
    );
  }

  if (variant === 'splash') {
    const iconSize = size ?? 108;
    return (
      <div className={`flex flex-col items-center text-center select-none ${className}`.trim()}>
        <div
          style={{ width: iconSize, height: iconSize }}
          className="relative flex items-center justify-center rounded-[28px] bg-[#2D2039] border border-[#B8A6D9]/45 shadow-[0_18px_40px_rgba(16,10,22,0.4)] mb-5"
        >
          <AgeGuardSymbol tone="light" size={Math.round(iconSize * 0.76)} />
        </div>
        <div className="font-display text-[32px] sm:text-[36px] font-extrabold tracking-tight text-[#F8F5F0] leading-none">
          AgeGuard
        </div>
        <p className="text-sm sm:text-[15px] font-medium text-[#E5DCF2] mt-2.5 tracking-wide">
          {tagline}
        </p>
      </div>
    );
  }

  const resolvedLayout = layout ?? 'horizontal';
  const iconSize = size ?? (resolvedLayout === 'stacked' ? 68 : 40);
  const wordmarkColor = effectiveTone === 'light' ? 'text-[#F8F5F0]' : 'text-[#302D33]';
  const taglineColor = effectiveTone === 'light' ? 'text-[#B8A6D9]' : 'text-[#5E4B80]';

  if (resolvedLayout === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center text-center ${className}`.trim()}>
        <AgeGuardSymbol
          tone={effectiveTone}
          size={iconSize}
          framed={framed ?? true}
          className="mb-3"
        />
        <span
          className={`font-display text-2xl font-extrabold tracking-tight leading-tight ${wordmarkColor}`}
        >
          AgeGuard
        </span>
        {showTagline && (
          <span className={`text-xs font-medium mt-1 ${taglineColor}`}>{tagline}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`.trim()}>
      <AgeGuardSymbol tone={effectiveTone} size={iconSize} framed={framed ?? false} />
      <div className="flex flex-col min-w-0">
        <span
          className={`font-display text-xl font-extrabold tracking-tight leading-none ${wordmarkColor}`}
        >
          AgeGuard
        </span>
        {showTagline && (
          <span className={`text-[11px] font-semibold mt-0.5 leading-tight ${taglineColor}`}>
            {tagline}
          </span>
        )}
      </div>
    </div>
  );
};
