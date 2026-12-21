import { Link, useLocation } from 'react-router-dom';
import { Compass, LogOut } from 'lucide-react';
import { GlassBadge } from './GlassBadge';

export function GlassSidebar({ items = [], role = 'STUDENT', onLogout }) {
  const location = useLocation();

  return (
    <aside className="hidden md:flex flex-col w-[264px] shrink-0 h-[calc(100vh-32px)] ml-4 my-4 glass-surface rounded-[26px] p-4 overflow-hidden">
      <div className="shrink-0 flex items-center gap-3 px-2 pb-4 border-b" style={{ borderColor: 'var(--glass-border-subtle)' }}>
        <div
          className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0"
          style={{
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
          }}
        >
          <Compass className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold tracking-tight truncate" style={{ color: 'var(--text-primary)' }}>
            CampusPilot
          </p>
          <div className="mt-0.5">
            <GlassBadge status={role} />
          </div>
        </div>
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 space-y-1">
        {items.map((item, idx) => {
          const Icon = item.icon;
          const prevGroup = idx > 0 ? items[idx - 1].group : null;
          const showGroup = item.group && item.group !== prevGroup;
          const [basePath, query] = item.to.split('?');
          const active = item.exact
            ? location.pathname === basePath && !location.search
            : query
            ? `${location.pathname}${location.search}` === item.to
            : location.pathname === basePath && (!location.search || !item.hasSiblings)
              ? true
              : location.pathname.startsWith(`${basePath}/`);
          return (
            <div key={item.to}>
              {showGroup && (
                <p
                  className="px-3.5 pt-3.5 pb-1 text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.group}
                </p>
              )}
              <Link
                to={item.to}
                className={`flex items-center gap-3 px-3.5 py-2 rounded-2xl text-sm font-medium transition-all duration-150 ${
                  active ? 'glass-active-pill font-semibold' : 'border border-transparent hover:bg-white/20 dark:hover:bg-white/5'
                }`}
                style={active ? undefined : { color: 'var(--text-secondary)' }}
              >
                {Icon && <Icon className="w-4 h-4 shrink-0" />}
                <span className="truncate flex-1">{item.label}</span>
                {item.badge > 0 && (
                  <span
                    className="min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                    style={{ background: 'var(--danger-solid)' }}
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </Link>
            </div>
          );
        })}
      </nav>

      {onLogout && (
        <div className="shrink-0 pt-3 border-t" style={{ borderColor: 'var(--glass-border-subtle)' }}>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors hover:bg-red-500/10"
            style={{ color: 'var(--danger-solid)' }}
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </aside>
  );
}
