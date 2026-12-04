import React from 'react';

/**
 * KovaLogo - Minimalist geometric emblem & wordmark.
 * @param {{ variant?: 'full' | 'mark', className?: string, markSize?: number }} props
 */
export function KovaLogo({ variant = 'full', className = '', markSize = 24 }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Vertical monolith bar */}
        <rect x="3" y="3" width="4.2" height="18" fill="currentColor" />
        {/* Angled chevron cutout forming abstract K */}
        <polygon
          points="10.2,12 20.5,3 15.2,3 7.8,10.2 7.8,13.8 15.2,21 20.5,21"
          fill="currentColor"
        />
      </svg>
      {variant === 'full' && (
        <span
          className="font-semibold uppercase text-[15px] leading-none"
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            letterSpacing: '0.18em',
          }}
        >
          KOVA
        </span>
      )}
    </span>
  );
}

export default KovaLogo;
