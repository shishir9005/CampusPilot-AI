import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters';

const ICONS = {
  success: { Icon: CheckCircle2, color: '#10b981' },
  danger: { Icon: AlertCircle, color: '#ef4444' },
  warning: { Icon: AlertCircle, color: '#f59e0b' },
  info: { Icon: Info, color: '#0ea5e9' },
};

export function GlassToastStack({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed top-24 right-4 z-[100] flex flex-col gap-2.5 w-[min(360px,calc(100vw-32px))] pointer-events-none">
      {toasts.map((t) => {
        const { Icon, color } = ICONS[t.variant] || ICONS.info;
        return (
          <div
            key={t.id}
            className="glass-elevated rounded-2xl px-4 py-3 flex items-start gap-3 animate-glass-in pointer-events-auto"
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" style={{ color }} />
            <div className="flex-1 min-w-0">
              {t.title && (
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {t.title}
                </p>
              )}
              <p className="text-xs mt-0.5 break-words" style={{ color: 'var(--text-secondary)' }}>
                {t.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="p-0.5 opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function GlassNotification({ item, onRead }) {
  return (
    <button
      type="button"
      onClick={() => onRead && onRead(item)}
      className="w-full text-left flex items-start gap-3 px-4 py-3 rounded-2xl glass-interactive"
      style={{
        background: item.is_read ? 'transparent' : 'var(--accent-soft)',
      }}
    >
      <span
        className="w-2 h-2 rounded-full mt-2 shrink-0"
        style={{ background: item.is_read ? 'transparent' : 'var(--accent-primary)' }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {item.title}
          </p>
          <span className="text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>
            {formatRelativeTime(item.created_at)}
          </span>
        </div>
        <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
          {item.message}
        </p>
      </div>
    </button>
  );
}
