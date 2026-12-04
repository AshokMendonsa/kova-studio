import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Search, User, ShoppingBag, Menu, X, Heart } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { KovaLogo } from './KovaLogo';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '../stores/authStore';
import { useUserPrefsStore } from '../stores/userPrefsStore';
import { SearchModal } from './SearchModal';

const NAV_LINKS = [
  { to: '/shop', label: 'Shop All' },
  { to: '/shop?category=tech', label: 'Tech' },
  { to: '/shop?category=workspace', label: 'Workspace' },
  { to: '/shop?category=carry', label: 'Carry' },
];

export function Navbar() {
  const items = useCartStore((s) => s.items);
  const openCart = useCartStore((s) => s.openCart);
  const user = useAuthStore((s) => s.user);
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
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#F9F8F6]/80 border-b border-[#E5E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Mobile menu button + Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-1.5 text-[#111111] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="text-[#111111]">
              <KovaLogo variant="full" />
            </Link>
          </div>

          {/* Center Category Links */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                className="text-xs uppercase tracking-[0.14em] text-[#6B6B6B] hover:text-[#111111] transition-colors"
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 sm:gap-3">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] transition-colors"
              >
                Admin
              </Link>
            )}
            {(user?.role === 'staff' || user?.role === 'admin') && (
              <Link
                to="/staff"
                className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 border border-[#E5E5E0] bg-white hover:border-[#111111] transition-colors"
              >
                Staff
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog (Ctrl+K)"
              title="Search catalog (Ctrl+K)"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-[#111111] hover:bg-white border border-transparent hover:border-[#E5E5E0] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span className="hidden lg:inline font-mono text-[10px] text-[#6B6B6B] border border-[#E5E5E0] px-1 py-0.5 bg-[#F9F8F6]">
                ⌘K
              </span>
            </button>

            <Link
              to="/account?tab=saved"
              aria-label="Saved objects"
              title="Saved objects"
              className="relative p-2 text-[#111111] hover:bg-white border border-transparent hover:border-[#E5E5E0] transition-colors"
            >
              <Heart className="w-4 h-4" />
              {savedCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[#111111] text-white font-mono text-[9px] flex items-center justify-center rounded-full">
                  {savedCount}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              aria-label="Account & Settings"
              title="Account & Settings"
              className="p-2 text-[#111111] hover:bg-white border border-transparent hover:border-[#E5E5E0] transition-colors"
            >
              <User className="w-4 h-4" />
            </Link>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={openCart}
              aria-label="Open bag"
              className="relative inline-flex items-center gap-2 px-3 py-2 bg-white border border-[#E5E5E0] hover:border-[#111111] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="font-mono text-xs">{itemCount}</span>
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
              className="relative z-10 w-72 bg-[#F9F8F6] border-r border-[#E5E5E0] h-full p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-[#E5E5E0]">
                  <KovaLogo variant="full" />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="p-1.5 border border-[#E5E5E0] bg-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="py-6 space-y-4">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.label}
                      to={link.to}
                      onClick={() => setMobileOpen(false)}
                      className="block text-base font-medium text-[#111111]"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <Link
                    to="/account"
                    onClick={() => setMobileOpen(false)}
                    className="block text-base font-medium text-[#111111] pt-4 border-t border-[#E5E5E0]"
                  >
                    Account &amp; Orders
                  </Link>
                  {(user?.role === 'staff' || user?.role === 'admin') && (
                    <Link
                      to="/staff"
                      onClick={() => setMobileOpen(false)}
                      className="block font-mono text-xs uppercase tracking-[0.14em] text-[#6B6B6B]"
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
              <p className="font-mono text-[11px] text-[#6B6B6B]">
                KOVA STUDIO · BENGALURU
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export default Navbar;
