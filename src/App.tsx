import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { AppSidebar, AppTopBar, getViewMeta } from '@/components/layout';
import { GamePage } from '@/pages/Game';
import { GamesPage } from '@/pages/Games';
import { HomePage } from '@/pages/Home';
import { SettingsPage } from '@/pages/Settings';
import { TrainPage } from '@/pages/Train';

export default function App() {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const meta = useMemo(() => getViewMeta(location.pathname), [location.pathname]);
  const isGameRoute = location.pathname.startsWith('/game/');

  useEffect(() => {
    const stored = localStorage.getItem('dulchess-sidebar-collapsed');
    setSidebarCollapsed(stored === '1');
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((value) => {
      const next = !value;
      localStorage.setItem('dulchess-sidebar-collapsed', next ? '1' : '0');
      return next;
    });
  };

  return (
    <div className="h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text-primary)]">
      <div className="app-frame flex h-full w-full overflow-hidden bg-[var(--panel-bg)]">
        <AppSidebar collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} />

        <div className="flex min-w-0 flex-1 flex-col">
          <AppTopBar breadcrumbs={meta.breadcrumbs} />

          <main
            className={`min-h-0 flex-1 overflow-x-hidden ${isGameRoute ? 'overflow-hidden' : 'overflow-y-auto'}`}
            style={{ scrollbarGutter: 'stable' }}
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/games" element={<GamesPage />} />
              <Route path="/game/:gameId" element={<GamePage />} />
              <Route path="/train" element={<TrainPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}
