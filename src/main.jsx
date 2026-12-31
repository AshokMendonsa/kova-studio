import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { triggerSingleReload } from './utils/lazyWithRetry.js';
import './index.css';

// Recover automatically once if a newer deployment changes lazy route chunk hashes while a tab is open
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    triggerSingleReload();
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Smoothly dismiss pre-paint boot loader right after React mounts
requestAnimationFrame(() => {
  const loader = document.getElementById('kova-boot-loader');
  if (!loader) return;
  loader.classList.add('kova-boot-exit');
  setTimeout(() => {
    loader.remove();
  }, 300);
});
