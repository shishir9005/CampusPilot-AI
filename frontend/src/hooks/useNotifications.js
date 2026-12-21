import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../services/domainServices';

export function useNotifications(pollMs = 45000) {
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshUnread = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationApi.unreadCount();
      setUnreadCount(res.unread_count || 0);
    } catch {
      // ignore transient network errors
    }
  }, [isAuthenticated]);

  const fetchList = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await notificationApi.list({ page_size: 15 });
      setItems(Array.isArray(data) ? data : data.results || []);
      await refreshUnread();
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, refreshUnread]);

  const markRead = useCallback(
    async (id) => {
      await notificationApi.markRead(id);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    },
    []
  );

  const markAllRead = useCallback(async () => {
    await notificationApi.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setItems([]);
      return undefined;
    }
    refreshUnread();
    const id = setInterval(refreshUnread, pollMs);
    const onFocus = () => refreshUnread();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthenticated, pollMs, refreshUnread]);

  return { unreadCount, items, loading, fetchList, refreshUnread, markRead, markAllRead };
}
