import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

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
