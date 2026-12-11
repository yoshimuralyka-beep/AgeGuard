import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeMatrixProps {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
  quietZoneModules?: number;
}

export const QrCodeMatrix: React.FC<QrCodeMatrixProps> = ({
  value,
  size = 200,
  color = '#281D33',
  backgroundColor = '#FFFFFF',
  quietZoneModules = 2,
}) => {
  const { pathData, totalModules } = useMemo(() => {
    const qr = QRCode.create(value || 'ageguard', { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const total = count + quietZoneModules * 2;
    const segments: string[] = [];

    for (let r = 0; r < count; r += 1) {
      let runStart = -1;
      for (let c = 0; c <= count; c += 1) {
        const isDark = c < count ? Boolean(qr.modules.get(r, c)) : false;
        if (isDark && runStart === -1) {
          runStart = c;
        } else if (!isDark && runStart !== -1) {
          const runLen = c - runStart;
          const x = runStart + quietZoneModules;
          const y = r + quietZoneModules;
          segments.push(`M${x} ${y}h${runLen}v1h-${runLen}z`);
          runStart = -1;
        }
      }
    }

    return {
      pathData: segments.join(''),
      totalModules: total,
    };
  }, [value, quietZoneModules]);

  return (
    <div
      aria-label="Parent pairing QR code"
      className="inline-flex items-center justify-center rounded-xl overflow-hidden"
      style={{ width: size, height: size, backgroundColor }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${totalModules} ${totalModules}`}
        role="img"
        aria-label="AgeGuard Pairing QR Code"
      >
        <rect x={0} y={0} width={totalModules} height={totalModules} fill={backgroundColor} />
        <path d={pathData} fill={color} />
      </svg>
    </div>
  );
};
