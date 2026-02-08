import { SidebarFooter } from '@/components/layout/sidebar/SidebarFooter';
import { SidebarHeader } from '@/components/layout/sidebar/SidebarHeader';
import { SidebarNavigation } from '@/components/layout/sidebar/SidebarNavigation';

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function AppSidebar({ collapsed, onToggleCollapse }: AppSidebarProps) {
  return (
    <aside
      onTransitionEnd={(event) => {
        if (event.propertyName === 'width') {
          window.dispatchEvent(new Event('resize'));
        }
      }}
      className={`hidden border-r border-[var(--panel-border)] bg-[var(--sidebar-bg)] transition-[width] duration-200 md:flex md:flex-col ${
        collapsed ? 'w-[86px]' : 'w-[300px]'
      }`}
    >
      <SidebarHeader collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
      <SidebarNavigation collapsed={collapsed} />
      <SidebarFooter collapsed={collapsed} />
    </aside>
  );
}
