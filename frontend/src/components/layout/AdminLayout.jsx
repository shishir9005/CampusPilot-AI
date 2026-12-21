import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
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
  Settings,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supportChatApi } from '../../services/domainServices';
import { GlassNavbar, GlassSidebar, GlassTabBar } from '../glass';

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
  const [unreadChat, setUnreadChat] = useState(0);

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
    <div className="h-screen overflow-hidden flex gap-4">
      <GlassSidebar items={navItems} role="ADMIN" onLogout={handleLogout} />
      <main className="flex-1 min-w-0 h-full overflow-y-auto p-4 md:pl-0 pb-24 md:pb-8 space-y-5">
        <GlassNavbar title={title} subtitle={subtitle} />
        <div className="animate-glass-in">
          <Outlet />
        </div>
      </main>
      <GlassTabBar mode="dock" tabs={MOBILE_DOCK} />
    </div>
  );
}
