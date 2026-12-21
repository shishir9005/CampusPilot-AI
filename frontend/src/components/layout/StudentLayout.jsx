import { Sparkles } from "lucide-react";
import { Link, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Compass,
  FilePlus2,
  FileText,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { GlassNavbar, GlassSidebar, GlassTabBar } from '../glass';
import { SupportHelplineWidget } from '../common/SupportHelplineWidget';
import { CallProvider } from '../../context/CallContext';

const STUDENT_NAV = [
  { group: 'Overview', to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { group: 'Student Services', to: '/student/services', label: 'Browse Services', icon: Compass },
  { group: 'Student Services', to: '/student/requests', label: 'My Requests', icon: FileText, exact: true },
  { group: 'Student Services', to: '/student/requests/new', label: 'Submit Request', icon: FilePlus2 },
  { group: 'My Information', to: '/student/profile', label: 'My Profile', icon: User, exact: true, hasSiblings: true },
  { group: 'My Information', to: '/student/profile?tab=passport', label: 'Passport & Visa', icon: Shield },
  { group: 'My Information', to: '/student/profile?tab=documents', label: 'Document Center', icon: FolderOpen },
  { group: 'Communication', to: '/student/notifications', label: 'Notifications', icon: Bell },
  { group: 'Communication', to: '/student/announcements', label: 'Announcements', icon: Megaphone },
  { group: 'Resources', to: '/student/faq', label: 'FAQs', icon: HelpCircle },
  { group: "Resources", to: "/student/assistant", label: "CampusPilot AI", icon: Sparkles },
  { group: 'Resources', to: '/student/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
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
    <CallProvider>
      <div className="h-screen overflow-hidden flex gap-4">
        <GlassSidebar items={STUDENT_NAV} role="STUDENT" onLogout={handleLogout} />
        <main className="flex-1 min-w-0 h-full overflow-y-auto p-4 md:pl-0 pb-44 scroll-pb-44 md:pb-24 md:scroll-pb-24 space-y-5">
          <GlassNavbar title={title} subtitle={subtitle} actions={
            <Link to="/student/assistant" aria-label="CampusPilot AI"
              className="md:hidden flex items-center gap-1 p-2 text-sm font-semibold">
              <Sparkles size={16} /> AI
            </Link>
          } />
          <div className="animate-glass-in">
            <Outlet />
          </div>
        </main>
        <GlassTabBar mode="dock" tabs={MOBILE_DOCK} />
        <SupportHelplineWidget />
      </div>
    </CallProvider>
  );
}
