export function GlassStatCard({ title, value, subtitle, icon: Icon, accentColor }) {
  return (
    <div className="glass-surface glass-interactive rounded-[22px] p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-caption uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          {title}
        </p>
        <p className="text-2xl sm:text-3xl font-bold mt-1.5 tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {value ?? '—'}
        </p>
        {subtitle && (
          <p className="text-xs mt-1 truncate" style={{ color: 'var(--text-secondary)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {Icon && (
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
          style={{
            background: accentColor ? `${accentColor}22` : 'var(--accent-soft)',
            color: accentColor || 'var(--accent-primary)',
          }}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
