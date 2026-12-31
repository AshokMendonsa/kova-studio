import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { getInitialTheme, toggleTheme } from '../utils/theme';

export function ThemeToggle({ className = '', showLabel = false }) {
  const [theme, setTheme] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
      ? 'dark'
      : getInitialTheme()
  );

  useEffect(() => {
    const onThemeChange = (e) => {
      if (e?.detail === 'dark' || e?.detail === 'light') {
        setTheme(e.detail);
      }
    };
    window.addEventListener('kova-theme-change', onThemeChange);
    return () => window.removeEventListener('kova-theme-change', onThemeChange);
  }, []);

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(toggleTheme())}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center justify-center gap-1.5 p-2 text-[#111111] hover:bg-white border border-transparent hover:border-[#E5E5E0] transition-colors cursor-pointer rounded-sm ${className}`}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      {showLabel && (
        <span className="font-mono text-[10px] uppercase tracking-[0.1em]">
          {isDark ? 'Light' : 'Dark'}
        </span>
      )}
    </button>
  );
}

export default ThemeToggle;
