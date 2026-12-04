import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';
import { applyTheme } from './themes/ThemeProvider.jsx';

// Frame-busting: if another site puts Anchored inside a frame, show nothing.
// (GitHub Pages can't send the X-Frame-Options header, so this does the job.)
if (window.top !== window.self) {
  document.body.innerHTML = '';
} else {
  applyTheme('oxford');
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
