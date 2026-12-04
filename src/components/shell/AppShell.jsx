import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import FocusTimer from './FocusTimer.jsx';
import Welcome from './Welcome.jsx';
import { seedBasics } from '../../store/seed.js';
import { Sidebar, BottomBar } from './Nav.jsx';
import TopBar from './TopBar.jsx';
import CommandPalette from './CommandPalette.jsx';
import QuickCapture from './QuickCapture.jsx';
import CalmSanctuary from './CalmSanctuary.jsx';
import ShutdownRitual from './ShutdownRitual.jsx';
import BackupMenu from './BackupMenu.jsx';
import PrivacyScreen from './PrivacyScreen.jsx';
import VaultGuard from './VaultGuard.jsx';
import { ClockOutBanner } from './ClockOut.jsx';
import Toasts from '../ui/Toasts.jsx';
import MainDecor from './MainDecor.jsx';

export default function AppShell() {
  useEffect(() => {
    seedBasics();
  }, []);
  return (
    <div className="app-bg flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[90] focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
        Skip to content
      </a>
      <MainDecor />
      <Sidebar />
      <div id="app-content" className="relative z-[1] flex min-w-0 flex-1 flex-col pb-24 md:pb-8">
        <TopBar />
        <ClockOutBanner />
        <main id="main" className="anim-rise mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
      <BottomBar />
      <QuickCapture />
      <CommandPalette />
      <BackupMenu />
      <CalmSanctuary />
      <ShutdownRitual />
      <PrivacyScreen />
      <VaultGuard />
      <FocusTimer />
      <Welcome />
      <Toasts />
    </div>
  );
}
