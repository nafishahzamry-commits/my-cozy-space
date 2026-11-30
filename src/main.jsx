import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/poppins/latin-300.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-ext-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-ext-600.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/caveat/latin-500.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/amiri/arabic-700.css';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

// Offline support / installable app (only where service workers are allowed)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && window.self === window.top) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* not available here */ });
  });
}

// iPad/iPhone Home Screen apps report a viewport shorter than the screen (by the status bar),
// which left an empty strip at the bottom. Size the app to the real screen instead.
function fitHomeScreenApp() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const root = document.documentElement.style;
  if (!standalone) { root.removeProperty('--app-h'); return; }
  const landscape = innerWidth > innerHeight;
  const screenH = landscape ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  const missing = screenH - innerHeight;
  if (missing > 0 && missing <= 60) root.setProperty('--app-h', screenH + 'px');
  else root.removeProperty('--app-h');
}
fitHomeScreenApp();
addEventListener('resize', fitHomeScreenApp);
addEventListener('orientationchange', () => setTimeout(() => { fitHomeScreenApp(); scrollTo(0, 0); }, 350));
