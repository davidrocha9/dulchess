import {
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

interface SidebarHeaderProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function SidebarHeader({ collapsed, onToggleCollapse }: SidebarHeaderProps) {
  return (
    <div className="flex h-14 items-center border-b border-[var(--panel-border)] px-3">
      <Link to="/" className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
        <img
          src="/dulchess.png"
          alt="Dulchess"
          className="h-7 w-7 rounded-md border border-[var(--panel-border)] object-cover"
        />
        {!collapsed ? <span className="truncate">Dulchess</span> : null}
      </Link>

      <button
        type="button"
        onClick={onToggleCollapse}
        className="btn-secondary ml-auto grid h-8 w-8 place-items-center p-0"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronDoubleRightIcon className="h-4 w-4" /> : <ChevronDoubleLeftIcon className="h-4 w-4" />}
      </button>
    </div>
  );
}
