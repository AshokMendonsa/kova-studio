import React from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, ArrowDown, X } from 'lucide-react';
import { formatINR } from '../utils/commerce';

const EASE_PRO = [0.22, 1, 0.36, 1];

/**
 * PaymentFailedCard - Animated architectural settlement failure card kept inline on /checkout
 * so customers can inspect the failure reason and retry or switch payment methods without losing cart state.
 */
export function PaymentFailedCard({
  failure,
  onRetry,
  onSwitchMethod,
  onDismiss,
}) {
  if (!failure) return null;

  return (
    <motion.div
      role="alert"
      aria-live="assertive"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: EASE_PRO }}
      className="mb-8 bg-white border border-[#991B1B]/35 overflow-hidden shadow-xs"
    >
      {/* Top animated crimson alert bar */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.55, ease: EASE_PRO }}
        style={{ transformOrigin: 'left' }}
        className="h-[2.5px] w-full bg-[#991B1B]"
      />

      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          {/* Animated crimson seal with micro-shake and drawn X */}
          <motion.div
            initial={{ x: 0 }}
            animate={{ x: [0, -6, 6, -4, 4, 0] }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="relative w-12 h-12 flex items-center justify-center shrink-0"
          >
            <motion.span
              initial={{ scale: 0.85, opacity: 0.45 }}
              animate={{ scale: 1.4, opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className="absolute inset-0 rounded-full border border-[#991B1B]"
            />
            <div className="w-12 h-12 rounded-full bg-[#991B1B]/8 flex items-center justify-center">
              <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none" aria-hidden="true">
                <motion.circle
                  cx="18"
                  cy="18"
                  r="15"
                  stroke="#991B1B"
                  strokeWidth="1.5"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: EASE_PRO }}
                />
                <motion.path
                  d="M13 13L23 23"
                  stroke="#991B1B"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.22, delay: 0.22, ease: EASE_PRO }}
                />
                <motion.path
                  d="M23 13L13 23"
                  stroke="#991B1B"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.22, delay: 0.34, ease: EASE_PRO }}
                />
              </svg>
            </div>
          </motion.div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 bg-[#991B1B] text-white">
                Payment Not Completed
              </span>
              {failure.gateway && (
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  {failure.gateway}
                </span>
              )}
              {failure.amount > 0 && (
                <span className="font-mono text-[10px] text-[#111111]">
                  · {formatINR(failure.amount)}
                </span>
              )}
            </div>

            <h2 className="text-base font-semibold text-[#111111]">
              Payment could not be authorized — no charge was finalized
            </h2>
            <p className="text-xs text-[#6B6B6B] leading-relaxed break-words">
              {failure.reason}
              {failure.reference && !String(failure.reason || '').includes(failure.reference)
                ? ` (Ref: ${failure.reference})`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onRetry && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#111111] text-white font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#2A2A2A] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Payment
            </motion.button>
          )}
          {onSwitchMethod && (
            <button
              type="button"
              onClick={onSwitchMethod}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-[#E5E5E0] bg-[#FAF9F6] text-[#111111] font-mono text-[11px] uppercase tracking-[0.12em] hover:border-[#111111] transition-colors cursor-pointer"
            >
              Switch Method <ArrowDown className="w-3.5 h-3.5" />
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss payment alert"
              className="p-2 border border-[#E5E5E0] text-[#6B6B6B] hover:text-[#111111] hover:border-[#111111] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default PaymentFailedCard;
