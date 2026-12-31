import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Search, User, ShoppingBag, Menu, X, Heart } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { KovaLogo } from './KovaLogo';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '../stores/authStore';
import { useUserPrefsStore } from '../stores/userPrefsStore';
import { SearchModal } from './SearchModal';
import { ThemeToggle } from './ThemeToggle';
import { prefetchRoute } from '../utils/prefetch';

const NAV_LINKS = [
  { to: '/shop', label: 'Shop All' },
  { to: '/shop?category=tech', label: 'Tech' },
  { to: '/shop?category=workspace', label: 'Workspace' },
  { to: '/shop?category=carry', label: 'Carry' },
  { to: '/track-order', label: 'Track Order' },
];

export function Navbar() {
  const items = useCartStore((s) => s.items);
  const openCart = useCartStore((s) => s.openCart);
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const savedCount = useUserPrefsStore((s) => s.savedIds.length);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#F9F8F6]/90 border-b border-[#E5E5E0]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile menu button + Logo */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-1.5 -ml-1 text-[#111111] cursor-pointer rounded-sm hover:bg-white transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="text-[#111111] shrink-0">
              <span className="sm:hidden">
                <KovaLogo variant="full" markSize={22} className="gap-1.5 [&>span]:text-[13px] [&>span]:tracking-[0.18em]" />
              </span>
              <span className="hidden sm:inline-flex">
                <KovaLogo variant="full" />
              </span>
            </Link>
          </div>

          {/* Center Category Links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                onMouseEnter={() => prefetchRoute(link.to)}
                onFocus={() => prefetchRoute(link.to)}
                className="text-xs uppercase tracking-[0.14em] text-[#6B6B6B] hover:text-[#111111] transition-colors whitespace-nowrap"
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onMouseEnter={() => prefetchRoute('/admin')}
                onTouchStart={() => prefetchRoute('/admin')}
                className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] transition-colors"
              >
                Admin
              </Link>
            )}
            {(user?.role === 'staff' || user?.role === 'admin') && (
              <Link
                to="/staff"
                onMouseEnter={() => prefetchRoute('/staff')}
                onTouchStart={() => prefetchRoute('/staff')}
                className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] transition-colors"
              >
                Staff
              </Link>
            )}

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog"
              title="Search catalog (Ctrl+K)"
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 text-[#111111] hover:bg-white border border-transparent hover:border-[#E5E5E0] transition-colors cursor-pointer rounded-sm"
            >
              <Search className="w-4 h-4" />
              <span className="hidden lg:inline text-xs font-medium text-[#6B6B6B]">
                Search
              </span>
            </button>

            <Link
              to="/account?tab=saved"
              aria-label="Saved objects"
              title="Saved objects"
              className="relative p-2 text-[#111111] hover:bg-white border border-transparent hover:border-[#E5E5E0] transition-colors rounded-sm"
            >
              <Heart className="w-4 h-4" />
              {savedCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 bg-[#2D4A3E] text-white font-mono text-[9px] flex items-center justify-center rounded-full leading-none">
                  {savedCount}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              onMouseEnter={() => prefetchRoute('/account')}
              onTouchStart={() => prefetchRoute('/account')}
              aria-label="Account & Settings"
              title={user ? `Account (${user.full_name || user.email})` : 'Sign In / Account'}
              className="relative p-2 text-[#111111] hover:bg-white border border-transparent hover:border-[#E5E5E0] transition-colors rounded-sm"
            >
              <User className="w-4 h-4" />
              {user && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#2D4A3E]"
                />
              )}
            </Link>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={openCart}
              aria-label={`Open bag (${itemCount} items)`}
              className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 ml-0.5 border transition-all cursor-pointer rounded-sm shrink-0 ${
                itemCount > 0
                  ? 'bg-[#111111] text-white border-[#111111] hover:bg-[#2D4A3E] hover:border-[#2D4A3E] shadow-xs'
                  : 'bg-white text-[#111111] border-[#D5D5CE] hover:border-[#111111]'
              }`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="text-xs font-medium">Bag</span>
              <span
                className={`font-mono text-[11px] px-1.5 py-0.5 rounded-full leading-none ${
                  itemCount > 0
                    ? 'bg-white text-[#111111] font-semibold'
                    : 'bg-[#F9F8F6] text-[#6B6B6B]'
                }`}
              >
                {itemCount}
              </span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#111111]/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 w-[84vw] max-w-xs bg-[#F9F8F6] border-r border-[#E5E5E0] h-full p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#E5E5E0]">
                  <KovaLogo variant="full" />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu"
                    className="p-2 border border-[#E5E5E0] bg-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="py-5 space-y-3">
                  {[
                    ...NAV_LINKS,
                    { to: '/shop?category=audio', label: 'Audio' },
                    { to: '/shop?category=lighting', label: 'Lighting' },
                  ].map((link) => (
                    <Link
                      key={link.label}
                      to={link.to}
                      onClick={() => setMobileOpen(false)}
                      className="block py-1 text-base font-medium text-[#111111]"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <div className="pt-4 border-t border-[#E5E5E0] space-y-3">
                    <Link
                      to="/account?tab=saved"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between text-sm font-medium text-[#111111]"
                    >
                      <span>Saved Objects</span>
                      {savedCount > 0 && (
                        <span className="font-mono text-[11px] px-2 py-0.5 bg-[#111111] text-white">
                          {savedCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/account"
                      onClick={() => setMobileOpen(false)}
                      className="block text-sm font-medium text-[#111111]"
                    >
                      Account, Orders &amp; Settings
                    </Link>
                  </div>
                  {(user?.role === 'staff' || user?.role === 'admin') && (
                    <Link
                      to="/staff"
                      onClick={() => setMobileOpen(false)}
                      className="block pt-2 font-mono text-xs uppercase tracking-[0.14em] text-[#6B6B6B]"
                    >
                      Staff Workspace
                    </Link>
                  )}
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-[#6B6B6B]"
                    >
                      Admin Console
                    </Link>
                  )}
                </nav>
              </div>
              <div className="space-y-3 pt-4 border-t border-[#E5E5E0]">
                {user && (
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      setMobileOpen(false);
                    }}
                    className="w-full py-2.5 border border-red-200 bg-red-50/50 text-red-700 font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                  >
                    Sign Out
                  </button>
                )}
                <p className="font-mono text-[11px] text-[#6B6B6B]">
                  KOVA STUDIO · BENGALURU
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export default Navbar;
