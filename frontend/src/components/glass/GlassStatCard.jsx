export function GlassStatCard({ title, value, subtitle, icon: Icon, accentColor }) {
  return (
    <div className="glass-surface glass-interactive rounded-[22px] p-4 sm:p-5 flex items-start justify-between gap-2.5 sm:gap-4 min-w-0">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider truncate" style={{ color: 'var(--text-muted)' }}>
          {title}
        </p>
        <p className="text-xl sm:text-3xl font-bold mt-1.5 tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {value ?? '—'}
        </p>
        {subtitle && (
          <p className="text-[11px] sm:text-xs mt-1 truncate" style={{ color: 'var(--text-secondary)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {Icon && (
        <div
          className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0"
          style={{
            background: accentColor ? `${accentColor}22` : 'var(--accent-soft)',
            color: accentColor || 'var(--accent-primary)',
          }}
        >
          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      )}
    </div>
  );
}
