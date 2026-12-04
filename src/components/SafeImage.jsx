import React, { useState, useEffect } from 'react';
import { KovaLogo } from './KovaLogo';

/**
 * SafeImage - Guarantees no broken image icon ever renders.
 * Falls back to a clean architectural KOVA neutral surface placeholder.
 */
export function SafeImage({
  src,
  alt = 'KOVA Product',
  className = '',
  fallbackLabel,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  ...props
}) {
  const [hasError, setHasError] = useState(!src);

  useEffect(() => {
    setHasError(!src);
  }, [src]);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE6] text-[#6B6B6B] border border-[#E5E5E0] select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <KovaLogo variant="mark" markSize={28} className="text-[#111111]/30 mb-2" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B6B6B] px-3 text-center">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onError={() => setHasError(true)}
      className={className}
      {...props}
    />
  );
}

export default SafeImage;
