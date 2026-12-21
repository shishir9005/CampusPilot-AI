import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { GlassButton, GlassCard, GlassLoadingIndicator, GlassNotification } from '../../components/glass';
import { EmptyState } from '../../components/common/EmptyState';

export function NotificationsPage() {
  const navigate = useNavigate();
  const { items, unreadCount, loading, fetchList, markRead, markAllRead } = useNotifications();

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'All notifications read'}
        </p>
        {unreadCount > 0 && (
          <GlassButton variant="secondary" size="sm" onClick={markAllRead}>
            <CheckCheck className="w-4 h-4" /> Mark all as read
          </GlassButton>
        )}
      </div>

      {loading ? (
        <GlassLoadingIndicator variant="table" rows={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" description="You will receive real-time alerts when your requests are updated or urgent notices are posted." />
      ) : (
        <GlassCard padding="p-2">
          <div className="space-y-1">
            {items.map((n) => (
              <GlassNotification
                key={n.id}
                item={n}
                onRead={async (item) => {
                  if (!item.is_read) await markRead(item.id);
                  if (item.link_url) navigate(item.link_url);
                }}
              />
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
