import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Compass,
  FileText,
  FolderKanban,
  Headphones,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Settings,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supportChatApi } from '../../services/domainServices';
import { GlassNavbar, GlassSidebar, GlassTabBar } from '../glass';
import { CallProvider } from '../../context/CallContext';

const BASE_ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/requests', label: 'Requests Queue', icon: FileText },
  { to: '/admin/services', label: 'Services CRUD', icon: Compass },
  { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
  { to: '/admin/articles', label: 'KB Articles', icon: BookOpen },
  { to: '/admin/students', label: 'Student Records', icon: Users },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/support-chat', label: 'Messenger', icon: Headphones, hasUnread: true },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: Activity },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const MOBILE_DOCK = [
  { to: '/admin/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/admin/requests', label: 'Requests', icon: FileText },
  { to: '/admin/support-chat', label: 'Messenger', icon: Headphones },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout({ title = 'Admin Console', subtitle = 'International Student Service Platform' }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadChat, setUnreadChat] = useState(0);
  const messengerActive = location.pathname.startsWith('/admin/support-chat');

  useEffect(() => {
    const fetchUnread = () => {
      supportChatApi
        .adminThreads()
        .then((list) => {
          const total = (Array.isArray(list) ? list : []).reduce(
            (sum, t) => sum + (t.unread_count || 0),
            0
          );
          setUnreadChat(total);
        })
        .catch(() => {});
    };
    fetchUnread();
    const id = setInterval(fetchUnread, 20000);
    return () => clearInterval(id);
  }, []);

  const navItems = BASE_ADMIN_NAV.map((item) =>
    item.hasUnread ? { ...item, badge: unreadChat } : item
  );

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <CallProvider>
      <div className="h-screen overflow-hidden flex gap-4">
        <GlassSidebar items={navItems} role="ADMIN" onLogout={handleLogout} />
        <main className="flex-1 min-w-0 h-full overflow-y-auto flex flex-col gap-4 p-4 md:pl-0 pb-24 md:pb-6">
          <GlassNavbar
            title={title}
            subtitle={subtitle}
            actions={
              <Link
                to="/admin/support-chat"
                title="Messenger"
                aria-label="Open Messenger"
                className={`relative w-9 h-9 rounded-full flex items-center justify-center hover:opacity-85 transition ${
                  messengerActive ? 'glass-active-pill' : 'glass-subtle'
                }`}
                style={messengerActive ? undefined : { color: 'var(--text-primary)' }}
              >
                <MessageCircle className="w-4 h-4" />
                {unreadChat > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
                    style={{ background: 'var(--danger-solid)' }}
                  >
                    {unreadChat > 99 ? '99+' : unreadChat}
                  </span>
                )}
              </Link>
            }
          />
          <div className="flex-1 min-h-0 animate-glass-in">
            <Outlet />
          </div>
        </main>
        <GlassTabBar mode="dock" tabs={MOBILE_DOCK} />
      </div>
    </CallProvider>
  );
}
