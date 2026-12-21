import { Loader2 } from 'lucide-react';

export function GlassLoadingIndicator({ variant = 'spinner', rows = 4, label = 'Loading...' }) {
  if (variant === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="glass-surface rounded-[22px] p-6 space-y-3">
            <div className="glass-skeleton h-5 w-2/3" />
            <div className="glass-skeleton h-3.5 w-full" />
            <div className="glass-skeleton h-3.5 w-4/5" />
            <div className="glass-skeleton h-8 w-24 rounded-full mt-2" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="glass-surface rounded-[22px] p-5 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="glass-skeleton h-10 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="glass-surface w-12 h-12 rounded-2xl flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent-primary)' }} />
      </div>
      {label && (
        <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {label}
        </p>
      )}
    </div>
  );
}
