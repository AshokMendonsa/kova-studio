import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * PageLoader - Precision geometric architectural loader for lazy route suspense.
 */
export function PageLoader({ label = 'Loading Workspace' }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="min-h-[64vh] flex flex-col items-center justify-center bg-[#F9F8F6] text-[#111111] px-4"
    >
      <div className="relative w-16 h-16 flex items-center justify-center bg-white border border-[#E5E5E0]">
        <span className="absolute -top-[1px] -left-[1px] w-2 h-2 border-t-[1.5px] border-l-[1.5px] border-[#111111]" />
        <span className="absolute -top-[1px] -right-[1px] w-2 h-2 border-t-[1.5px] border-r-[1.5px] border-[#111111]" />
        <span className="absolute -bottom-[1px] -left-[1px] w-2 h-2 border-b-[1.5px] border-l-[1.5px] border-[#111111]" />
        <span className="absolute -bottom-[1px] -right-[1px] w-2 h-2 border-b-[1.5px] border-r-[1.5px] border-[#111111]" />
        <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect
            x="6"
            y="5"
            width="5"
            height="22"
            fill="#111111"
            style={{
              transformOrigin: 'bottom',
              animation: 'kovaBarRise 520ms cubic-bezier(0.22, 1, 0.36, 1) infinite alternate',
            }}
          />
          <polygon
            points="12.5,14 20.8,5 26.2,5 16,16 26.2,27 20.8,27 12.5,18"
            fill="#111111"
            style={{
              animation: 'kovaChevronShift 520ms cubic-bezier(0.22, 1, 0.36, 1) infinite alternate',
            }}
          />
        </svg>
      </div>
      <div className="w-36 h-[1.5px] bg-[#E5E5E0] overflow-hidden mt-4 relative">
        <div
          className="absolute inset-0 w-[45%]"
          style={{
            background: 'linear-gradient(90deg, transparent, #2D4A3E, #111111)',
            animation: 'kovaSweepX 760ms cubic-bezier(0.4, 0, 0.2, 1) infinite',
          }}
        />
      </div>
      <span className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#6B6B6B]">
        {label}
      </span>
    </div>
  );
}

/**
 * TopProgressBar - Ultra-fast hardware-accelerated hairline navigation progress indicator.
 */
export function TopProgressBar() {
  const { pathname, search } = useLocation();
  const [pulseKey, setPulseKey] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setPulseKey((k) => k + 1);
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 360);
    return () => clearTimeout(t);
  }, [pathname, search]);

  if (!visible) return null;

  return (
    <div
      key={pulseKey}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none bg-gradient-to-r from-[#2D4A3E] via-[#111111] to-[#111111] kova-topbar-active"
    />
  );
}

/**
 * InitialSplashCurtain - Fast non-blocking initial entrance fade (340ms) for seamless studio load.
 */
export function InitialSplashCurtain() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 320);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] pointer-events-none bg-[#F9F8F6] flex flex-col items-center justify-center"
        >
          <motion.div
            initial={{ opacity: 0.4, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3"
          >
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect x="6" y="5" width="5" height="22" fill="#111111" />
              <polygon points="12.5,14 20.8,5 26.2,5 16,16 26.2,27 20.8,27 12.5,18" fill="#111111" />
            </svg>
            <span className="font-mono text-xs tracking-[0.28em] uppercase text-[#111111]">
              KOVA STUDIO
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default PageLoader;
