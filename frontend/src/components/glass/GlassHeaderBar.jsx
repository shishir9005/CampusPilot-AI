import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Monitor, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../hooks/useNotifications';
import { getInitials } from '../../utils/formatters';
import { GlassDropdown } from './GlassDropdown';
import { GlassNotification } from './GlassNotification';

export function GlassNavbar({ title, subtitle, actions }) {
  const { user, isAdmin, logout } = useAuth();
  const { preference, cycleTheme } = useTheme();
  const navigate = useNavigate();
  const { unreadCount, items, fetchList, markRead, markAllRead } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);

  const ThemeIcon = preference === 'dark' ? Moon : preference === 'light' ? Sun : Monitor;

  const handleLogout = async () => {
    await logout();
    navigate(isAdmin ? '/admin/login' : '/login');
  };

  return (
    <header className="sticky top-4 z-30 glass-surface rounded-[22px] px-4 sm:px-6 h-[66px] flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-base sm:text-lg font-semibold truncate tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {title}
        </h1>
        {subtitle && (
          <p className="text-[11px] truncate hidden sm:block" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {actions}

        <button
          type="button"
          onClick={cycleTheme}
          title={`Theme: ${preference}`}
          aria-label="Toggle theme"
          className="w-9 h-9 rounded-full glass-subtle flex items-center justify-center hover:opacity-85 transition"
          style={{ color: 'var(--text-primary)' }}
        >
          <ThemeIcon className="w-4 h-4" />
        </button>

        {user && (
          <>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next) fetchList();
                }}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full glass-subtle flex items-center justify-center hover:opacity-85 transition"
                style={{ color: 'var(--text-primary)' }}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
                    style={{ background: 'var(--danger-solid)' }}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 z-50 w-[min(340px,calc(100vw-32px))] glass-elevated rounded-[22px] p-3 animate-glass-in">
                    <div className="flex items-center justify-between px-2 pb-2 border-b" style={{ borderColor: 'var(--glass-border-subtle)' }}>
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Notifications
                      </p>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto py-1 space-y-1">
                      {items.length === 0 ? (
                        <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>
                          You&apos;re all caught up!
                        </p>
                      ) : (
                        items.map((n) => (
                          <GlassNotification
                            key={n.id}
                            item={n}
                            onRead={async (item) => {
                              if (!item.is_read) await markRead(item.id);
                              setNotifOpen(false);
                              if (item.link_url) navigate(item.link_url);
                            }}
                          />
                        ))
                      )}
                    </div>
                    <Link
                      to={isAdmin ? '/admin/notifications' : '/student/notifications'}
                      onClick={() => setNotifOpen(false)}
                      className="block text-center text-xs font-semibold pt-2 border-t"
                      style={{ borderColor: 'var(--glass-border-subtle)', color: 'var(--accent-primary)' }}
                    >
                      View all notifications
                    </Link>
                  </div>
                </>
              )}
            </div>

            <GlassDropdown
              trigger={
                <button
                  type="button"
                  className="h-9 pl-1.5 pr-3 rounded-full glass-subtle flex items-center gap-2 hover:opacity-90 transition"
                >
                  <span
                    className="w-7 h-7 rounded-full text-[11px] font-bold text-white flex items-center justify-center"
                    style={{
                      background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                    }}
                  >
                    {getInitials(user.full_name || user.username)}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold max-w-[110px] truncate" style={{ color: 'var(--text-primary)' }}>
                    {user.full_name || user.username}
                  </span>
                </button>
              }
            >
              <Link
                to={isAdmin ? '/admin/profile' : '/student/profile'}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-white/20"
                style={{ color: 'var(--text-primary)' }}
              >
                <User className="w-3.5 h-3.5" />
                My Profile
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-red-500/10"
                style={{ color: 'var(--danger-solid)' }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </GlassDropdown>
          </>
        )}
      </div>
    </header>
  );
}
