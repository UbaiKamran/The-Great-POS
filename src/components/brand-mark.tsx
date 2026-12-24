import React from 'react';

export const BRAND_NAME =
  process.env.NEXT_PUBLIC_BRAND_NAME ?? 'Ahmad Store POS';

interface BrandMarkProps {
  size?: 'sm' | 'lg';
  onDark?: boolean;
}

export function BrandMark({ size = 'sm', onDark = false }: BrandMarkProps) {
  const iconSize = size === 'lg' ? 48 : 32;
  const textSize = size === 'lg' ? 'text-xl' : 'text-base';
  const squareFill = onDark ? '#F5F1E8' : '#0F3D3E';
  const receiptFill = onDark ? '#0F3D3E' : '#FFFFFF';
  const dashColor = onDark ? '#F5F1E8' : '#0F3D3E';
  const textColor = onDark ? 'text-[#F5F1E8]' : 'text-[#211F1C]';

  return (
    <div className="flex items-center gap-2.5" aria-label={BRAND_NAME}>
      {/* Logo mark */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Rounded square background */}
        <rect width="48" height="48" rx="10" fill={squareFill} />

        {/* Receipt body */}
        <rect x="13" y="10" width="22" height="26" rx="2" fill={receiptFill} />

        {/* Zigzag bottom edge of receipt (5 triangles) */}
        <path
          d="M13 36 L15.4 33.5 L17.8 36 L20.2 33.5 L22.6 36 L25 33.5 L27.4 36 L29.8 33.5 L32.2 36 L35 36 L35 38 L13 38 Z"
          fill={squareFill}
        />

        {/* Two dash lines on receipt */}
        <rect x="17" y="17" width="8" height="2" rx="1" fill={dashColor} opacity="0.6" />
        <rect x="17" y="22" width="14" height="2" rx="1" fill={dashColor} opacity="0.6" />

        {/* Marigold dot — signature 10% accent */}
        <circle cx="36" cy="12" r="4" fill="#F4A62A" />
      </svg>

      {/* Brand name */}
      <span
        className={`font-heading font-semibold leading-tight ${textSize} ${textColor}`}
        style={{ fontFamily: 'var(--font-heading, Georgia, serif)' }}
      >
        {BRAND_NAME}
      </span>
    </div>
  );
}

export default BrandMark;
