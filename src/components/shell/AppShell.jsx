import { lazy, Suspense, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { PageHelp } from '../guide/Guide.jsx';
import FocusTimer from './FocusTimer.jsx';
import Welcome from './Welcome.jsx';
import { seedBasics } from '../../store/seed.js';
import { useStore } from '../../store/index.js';
import { Sidebar, BottomBar } from './Nav.jsx';
import TopBar from './TopBar.jsx';
import CommandPalette from './CommandPalette.jsx';
import QuickCapture from './QuickCapture.jsx';
import { useUi } from './uiStore.js';
import PrivacyScreen from './PrivacyScreen.jsx';
import VaultGuard from './VaultGuard.jsx';
import { ClockOutBanner } from './ClockOut.jsx';
import Toasts from '../ui/Toasts.jsx';
import MainDecor from './MainDecor.jsx';
import ReminderEngine from './ReminderEngine.jsx';
import Shortcuts from './Shortcuts.jsx';

// The big overlays load the first time she opens them, so the app starts lighter on a phone.
const OVERLAYS = {
  calm: lazy(() => import('./CalmSanctuary.jsx')),
  shutdown: lazy(() => import('./ShutdownRitual.jsx')),
  backup: lazy(() => import('./BackupMenu.jsx')),
};

function Overlay({ name }) {
  const isOpen = useUi((s) => s[name]);
  const Comp = OVERLAYS[name];
  return isOpen ? (
    <Suspense fallback={null}>
      <Comp />
    </Suspense>
  ) : null;
}

/** Moves focus to the main content. A plain #main link would change the route under HashRouter. */
function skipToMain(e) {
  e.preventDefault();
  const main = document.getElementById('main');
  main?.focus();
  main?.scrollIntoView();
}

export default function AppShell() {
  useEffect(() => {
    // Templates go in after the cloud's copy, so they only fill what is truly missing.
    let alive = true;
    useStore.getState().settled().then(() => alive && useStore.getState().status === 'ready' && seedBasics());
    return () => {
      alive = false;
    };
  }, []);
  return (
    <div className="app-bg flex min-h-dvh">
      <a href="#main" onClick={skipToMain} className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[90] focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
        Skip to content
      </a>
      <MainDecor />
      <Sidebar />
      <div id="app-content" className="relative z-[1] flex min-w-0 flex-1 flex-col pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-8">
        <TopBar />
        <ClockOutBanner />
        <main id="main" tabIndex={-1} className="anim-rise outline-none mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-8">
          <Outlet />
          <PageHelp />
        </main>
      </div>
      <BottomBar />
      <QuickCapture />
      <CommandPalette />
      <Overlay name="backup" />
      <Overlay name="calm" />
      <Overlay name="shutdown" />
      <PrivacyScreen />
      <VaultGuard />
      <FocusTimer />
      <Welcome />
      <Toasts />
      <ReminderEngine />
      <Shortcuts />
    </div>
  );
}
