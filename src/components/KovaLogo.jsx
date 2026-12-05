import React from 'react';

/**
 * KovaLogo - Architectural rounded monogram seal & geometric KOVA wordmark.
 * Uses evenodd path geometry on a 32x32 integer grid so edges stay razor-sharp on 1x/2x displays
 * and inherit contrast seamlessly on both light and dark surfaces.
 *
 * @param {{ variant?: 'full' | 'mark', className?: string, markSize?: number }} props
 */
export function KovaLogo({ variant = 'full', className = '', markSize = 26 }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        shapeRendering="geometricPrecision"
        className="shrink-0"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M7 1 H25 A6 6 0 0 1 31 7 V25 A6 6 0 0 1 25 31 H7 A6 6 0 0 1 1 25 V7 A6 6 0 0 1 7 1 Z M8 7 V25 H12 V7 H8 Z M13 14.2 L19.8 7 H24.5 L16 16 L24.5 25 H19.8 L13 17.8 V14.2 Z"
          fill="currentColor"
        />
      </svg>
      {variant === 'full' && (
        <span
          className="font-bold uppercase text-[15px] leading-none tracking-[0.22em]"
          style={{
            fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
          }}
        >
          KOVA
        </span>
      )}
    </span>
  );
}

export default KovaLogo;
