import {
  ArrowRightStartOnRectangleIcon,
  Cog6ToothIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline';
import { Link, useLocation } from 'react-router-dom';

import { NavLinkIcon } from '@/components/layout/sidebar/SidebarNavigation';
import { useSession, useThemeContext } from '@/contexts';

interface SidebarFooterProps {
  collapsed: boolean;
}

function SidebarFooterSkeleton({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={`mt-3 flex items-center gap-2 px-2 py-2 ${collapsed ? 'justify-center px-0' : ''}`}>
      <div className="h-8 w-8 animate-pulse rounded-full bg-slate-500/20" />
      {!collapsed ? (
        <>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="h-3 w-20 animate-pulse rounded bg-slate-500/20" />
            <div className="h-2.5 w-16 animate-pulse rounded bg-slate-500/15" />
          </div>
          <div className="h-8 w-8 animate-pulse rounded-md bg-slate-500/20" />
        </>
      ) : null}
    </div>
  );
}

export function SidebarFooter({ collapsed }: SidebarFooterProps) {
  const { profileName, avatarUrl, isLoggedIn, isSessionLoading, clearUsername } = useSession();
  const { isDarkMode, isThemeLoading, toggleTheme } = useThemeContext();
  const { pathname } = useLocation();

  const isLoading = isSessionLoading || isThemeLoading;

  return (
    <div className="mt-auto px-3 py-3">
      <Link
        to="/settings"
        className={`sidebar-link flex w-full ${collapsed ? 'justify-center px-1.5' : ''} ${pathname === '/settings' ? 'sidebar-link-active' : ''}`}
        title="Settings"
      >
        <NavLinkIcon active={pathname === '/settings'} icon={<Cog6ToothIcon className="h-5 w-5" />} />
        {!collapsed ? <span className="text-sm">Settings</span> : null}
      </Link>

      {isLoading ? (
        <SidebarFooterSkeleton collapsed={collapsed} />
      ) : (
        <div className={`mt-3 flex items-center gap-2 px-2 py-2 ${collapsed ? 'justify-center px-0' : ''}`}>
          <img
            src={avatarUrl}
            alt={`${profileName} avatar`}
            className="h-8 w-8 rounded-full border border-[var(--panel-border)] object-cover"
          />

          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{profileName}</p>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => void toggleTheme()}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="btn-secondary grid h-8 w-8 place-items-center p-0"
          >
            {isDarkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          {isLoggedIn ? (
            <button
              type="button"
              onClick={clearUsername}
              aria-label="Logout"
              title="Logout"
              className="btn-secondary grid h-8 w-8 place-items-center p-0 text-red-600 hover:text-red-700"
            >
              <ArrowRightStartOnRectangleIcon className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
