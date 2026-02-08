interface AppTopBarProps {
  breadcrumbs: string[];
}

export function AppTopBar({ breadcrumbs }: AppTopBarProps) {
  return (
    <header className="flex h-14 items-center border-b border-[var(--panel-border)] px-4 md:px-5">
      <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
        {breadcrumbs.map((crumb, index) => (
          <div key={`${crumb}-${index}`} className="flex items-center gap-2">
            {index > 0 ? <span>/</span> : null}
            <span className={index === breadcrumbs.length - 1 ? 'font-medium text-[var(--text-primary)]' : ''}>
              {crumb}
            </span>
          </div>
        ))}
      </div>
    </header>
  );
}
