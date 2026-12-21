import { Inbox } from 'lucide-react';
import { GlassCard } from '../glass';

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <GlassCard className="text-center">
      <div className="flex flex-col items-center justify-center py-6 gap-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
        >
          <Icon className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {title}
        </h3>
        {description && (
          <p className="text-xs max-w-sm" style={{ color: 'var(--text-muted)' }}>
            {description}
          </p>
        )}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </GlassCard>
  );
}
