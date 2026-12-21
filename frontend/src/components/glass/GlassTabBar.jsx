import { Link, useLocation } from 'react-router-dom';

export function GlassTabBar({
  tabs = [],
  activeValue,
  onChange,
  mode = 'segmented',
  className = '',
}) {
  const location = useLocation();

  if (mode === 'dock') {
    return (
      <nav
        aria-label="Mobile navigation"
        className={`fixed bottom-3 left-3 right-3 z-40 md:hidden glass-elevated rounded-[26px] px-2 py-2 pb-safe flex items-center justify-around ${className}`}
      >
        {tabs.map((tab) => {
          const isActive =
            tab.to === location.pathname ||
            (tab.to && tab.to !== '/' && location.pathname.startsWith(tab.to) && tab.to.split('/').length > 2);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to || tab.value}
              to={tab.to}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-colors"
              style={{
                background: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}
            >
              {Icon && <Icon className="w-5 h-5" />}
              <span className="text-[10px] font-semibold">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-full glass-subtle overflow-x-auto max-w-full ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = tab.value === activeValue;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange && onChange(tab.value)}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 shrink-0"
            style={{
              background: active ? 'var(--accent-gradient)' : 'transparent',
              color: active ? '#ffffff' : 'var(--text-secondary)',
              boxShadow: active ? 'inset 0 1px 0 rgba(255,255,255,0.4), var(--accent-glow)' : 'none',
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
