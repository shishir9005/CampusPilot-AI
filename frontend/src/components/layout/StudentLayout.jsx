import { Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Compass,
  FilePlus2,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { GlassNavbar, GlassSidebar, GlassTabBar } from '../glass';

const STUDENT_NAV = [
  { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/student/services', label: 'Services', icon: Compass },
  { to: '/student/requests', label: 'My Requests', icon: FileText },
  { to: '/student/requests/new', label: 'New Request', icon: FilePlus2 },
  { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/faq', label: 'FAQ', icon: HelpCircle },
  { to: '/student/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { to: '/student/profile', label: 'Profile', icon: User },
];

const MOBILE_DOCK = [
  { to: '/student/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/student/services', label: 'Services', icon: Compass },
  { to: '/student/requests', label: 'Requests', icon: FileText },
  { to: '/student/faq', label: 'Guides', icon: HelpCircle },
  { to: '/student/profile', label: 'Profile', icon: User },
];

export function StudentLayout({ title = 'Student Portal', subtitle = 'International Student Service Platform' }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex gap-4">
      <GlassSidebar items={STUDENT_NAV} role="STUDENT" onLogout={handleLogout} />
      <main className="flex-1 min-w-0 p-4 md:pl-0 pb-24 md:pb-8 space-y-5">
        <GlassNavbar title={title} subtitle={subtitle} />
        <div className="animate-glass-in">
          <Outlet />
        </div>
      </main>
      <GlassTabBar mode="dock" tabs={MOBILE_DOCK} />
    </div>
  );
}
