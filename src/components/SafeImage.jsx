import React, { useState, useEffect } from 'react';
import { KovaLogo } from './KovaLogo';

function optimizeImageUrl(rawSrc, maxWidth = 800) {
  if (!rawSrc || typeof rawSrc !== 'string') return rawSrc;
  if (!rawSrc.includes('images.unsplash.com/')) return rawSrc;
  let url = rawSrc;
  if (/[?&]w=\d+/.test(url) && maxWidth) {
    url = url.replace(/([?&])w=\d+/, `$1w=${maxWidth}`);
  } else if (maxWidth) {
    url += `${url.includes('?') ? '&' : '?'}w=${maxWidth}`;
  }
  if (!url.includes('auto=format')) {
    url += `${url.includes('?') ? '&' : '?'}auto=format`;
  }
  if (!/[?&]q=\d+/.test(url)) {
    url += '&q=75';
  } else {
    url = url.replace(/([?&])q=\d+/, '$1q=75');
  }
  return url;
}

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
  maxWidth = 800,
  ...props
}) {
  const optimizedSrc = optimizeImageUrl(src, maxWidth);
  const [hasError, setHasError] = useState(!optimizedSrc);

  useEffect(() => {
    setHasError(!optimizedSrc);
  }, [optimizedSrc]);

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
      src={optimizedSrc}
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
