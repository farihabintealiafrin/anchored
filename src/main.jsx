import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';
import { applyTheme } from './themes/ThemeProvider.jsx';
import { registerSW } from 'virtual:pwa-register';
import { listenForInstall } from './lib/install.js';

// Frame-busting: if another site puts Anchored inside a frame, show nothing.
// (GitHub Pages can't send the X-Frame-Options header, so this does the job.)
if (window.top !== window.self) {
  document.body.innerHTML = '';
} else {
  applyTheme('oxford');
  listenForInstall();
  // Offline support. When a new version is published, the phone picks it up and reloads
  // once, so an installed app never stays on an old copy. It checks again each hour and
  // whenever she comes back to the app.
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      setInterval(() => reg.update(), 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update());
    },
  });
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
