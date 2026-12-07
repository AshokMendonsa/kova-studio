import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { QuickCompareDrawer } from './QuickCompareDrawer';
import { useUserPrefsStore } from '../stores/userPrefsStore';

export function StorefrontLayout() {
  const { pathname, search } = useLocation();
  const reducedMotion = useUserPrefsStore((s) => s.prefs.reducedMotion);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#111111]">
        <Navbar />
        <main className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
        <CartDrawer />
        <QuickCompareDrawer />
        {showTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })}
            aria-label="Back to top"
            title="Back to top"
            className={`fixed right-4 z-30 p-2.5 bg-white border border-[#E5E5E0] hover:border-[#111111] text-[#111111] shadow-sm cursor-pointer transition-colors ${
              pathname.startsWith('/product/') || pathname === '/checkout'
                ? 'bottom-20 md:bottom-6'
                : 'bottom-4'
            }`}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
      </div>
    </MotionConfig>
  );
}

export default StorefrontLayout;
