import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { NAV_ITEMS } from '@/components/layout/navigation';

export function NavLinkIcon({ active, icon }: { active: boolean; icon: ReactNode }) {
  return (
    <span
      className={`grid h-7 w-7 place-items-center rounded-md transition ${
        active
          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
          : 'bg-transparent text-slate-500 dark:text-slate-300'
      }`}
    >
      {icon}
    </span>
  );
}

interface SidebarNavigationProps {
  collapsed: boolean;
}

export function SidebarNavigation({ collapsed }: SidebarNavigationProps) {
  const { pathname } = useLocation();

  return (
    <div className={`px-3 py-3 ${collapsed ? 'items-center' : ''}`}>
      <nav className="mt-2 grid gap-1">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);

          return (
            <Link
              key={item.to}
              to={item.to}
              className={`sidebar-link ${collapsed ? 'justify-center px-1.5' : ''} ${active ? 'sidebar-link-active' : ''}`}
              title={item.label}
            >
              <NavLinkIcon active={active} icon={item.icon} />
              {!collapsed ? <span className="text-sm">{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
