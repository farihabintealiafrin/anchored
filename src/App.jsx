import { HashRouter } from 'react-router-dom';
import AuthGate from './auth/AuthGate.jsx';
import ThemeProvider from './themes/ThemeProvider.jsx';
import AppRoutes from './routes.jsx';

// HashRouter (URLs like /anchored/#/today) because GitHub Pages can't rewrite deep links.
export default function App() {
  return (
    <HashRouter>
      <ThemeProvider>
        <AuthGate>
          <AppRoutes />
        </AuthGate>
      </ThemeProvider>
    </HashRouter>
  );
}
