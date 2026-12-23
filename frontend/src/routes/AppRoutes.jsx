import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { StudentLayout } from '../components/layout/StudentLayout';
import { AdminLayout } from '../components/layout/AdminLayout';
import { GlassLoadingIndicator } from '../components/glass';

// Route-based lazy loading for optimal bundle splitting (fixes B01)
const lazyNamed = (loader, name) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));

// Public
const LandingPage = lazyNamed(() => import('../pages/public/LandingPage'), 'LandingPage');
const LoginPage = lazyNamed(() => import('../pages/public/LoginPage'), 'LoginPage');
const AdminLoginPage = lazyNamed(() => import('../pages/public/AdminLoginPage'), 'AdminLoginPage');
const RegisterPage = lazyNamed(() => import('../pages/public/RegisterPage'), 'RegisterPage');

// Student
const StudentDashboard = lazyNamed(() => import('../pages/student/StudentDashboard'), 'StudentDashboard');
const ServicesDirectoryPage = lazyNamed(() => import('../pages/student/ServicesDirectoryPage'), 'ServicesDirectoryPage');
const ServiceDetailPage = lazyNamed(() => import('../pages/student/ServiceDetailPage'), 'ServiceDetailPage');
const NewRequestPage = lazyNamed(() => import('../pages/student/NewRequestPage'), 'NewRequestPage');
const MyRequestsPage = lazyNamed(() => import('../pages/student/MyRequestsPage'), 'MyRequestsPage');
const RequestDetailPage = lazyNamed(() => import('../pages/student/RequestDetailPage'), 'RequestDetailPage');
const AnnouncementsPage = lazyNamed(() => import('../pages/student/AnnouncementsPage'), 'AnnouncementsPage');
const NotificationsPage = lazyNamed(() => import('../pages/student/NotificationsPage'), 'NotificationsPage');
const FAQPage = lazyNamed(() => import('../pages/student/FAQPage'), 'FAQPage');
const KnowledgeBasePage = lazyNamed(() => import('../pages/student/KnowledgeBasePage'), 'KnowledgeBasePage');
const StudentProfileCenterPage = lazyNamed(() => import('../pages/student/StudentProfileCenterPage'), 'StudentProfileCenterPage');
const AssistantPage = lazyNamed(() => import('../pages/student/AssistantPage'), 'AssistantPage');

// Admin
const AdminDashboard = lazyNamed(() => import('../pages/admin/AdminDashboard'), 'AdminDashboard');
const AdminAnalyticsPage = lazyNamed(() => import('../pages/admin/AdminAnalyticsPage'), 'AdminAnalyticsPage');
const AdminRequestsPage = lazyNamed(() => import('../pages/admin/AdminRequestsPage'), 'AdminRequestsPage');
const AdminRequestDetailPage = lazyNamed(() => import('../pages/admin/AdminRequestDetailPage'), 'AdminRequestDetailPage');
const AdminServicesPage = lazyNamed(() => import('../pages/admin/AdminServicesPage'), 'AdminServicesPage');
const AdminCategoriesPage = lazyNamed(() => import('../pages/admin/AdminCategoriesPage'), 'AdminCategoriesPage');
const AdminAnnouncementsPage = lazyNamed(() => import('../pages/admin/AdminAnnouncementsPage'), 'AdminAnnouncementsPage');
const AdminFAQsPage = lazyNamed(() => import('../pages/admin/AdminFAQsPage'), 'AdminFAQsPage');
const AdminArticlesPage = lazyNamed(() => import('../pages/admin/AdminArticlesPage'), 'AdminArticlesPage');
const AdminUsersPage = lazyNamed(() => import('../pages/admin/AdminUsersPage'), 'AdminUsersPage');
const AdminStudentProfilesPage = lazyNamed(() => import('../pages/admin/AdminStudentProfilesPage'), 'AdminStudentProfilesPage');
const AdminAuditLogsPage = lazyNamed(() => import('../pages/admin/AdminAuditLogsPage'), 'AdminAuditLogsPage');
const AdminSupportChatPage = lazyNamed(() => import('../pages/admin/AdminSupportChatPage'), 'AdminSupportChatPage');
const AdminSettingsPage = lazyNamed(() => import('../pages/admin/AdminSettingsPage'), 'AdminSettingsPage');
const ProfilePage = lazyNamed(() => import('../pages/student/ProfilePage'), 'ProfilePage');

const RouteFallback = () => (
  <div className="min-h-[40vh] flex items-center justify-center p-6">
    <GlassLoadingIndicator label="Loading view..." />
  </div>
);

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Student Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="/student/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="services" element={<ServicesDirectoryPage />} />
            <Route path="services/:id" element={<ServiceDetailPage />} />
            <Route path="requests" element={<MyRequestsPage />} />
            <Route path="requests/new" element={<NewRequestPage />} />
            <Route path="requests/:id" element={<RequestDetailPage />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="announcements/:id" element={<AnnouncementsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="faq" element={<FAQPage />} />
            <Route path="knowledge-base" element={<KnowledgeBasePage />} />
            <Route path="assistant" element={<AssistantPage />} />
            <Route path="profile" element={<StudentProfileCenterPage />} />
          </Route>
        </Route>

        {/* Admin Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="requests" element={<AdminRequestsPage />} />
            <Route path="requests/:id" element={<AdminRequestDetailPage />} />
            <Route path="services" element={<AdminServicesPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="announcements" element={<AdminAnnouncementsPage />} />
            <Route path="faqs" element={<AdminFAQsPage />} />
            <Route path="articles" element={<AdminArticlesPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="students" element={<AdminStudentProfilesPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="support-chat" element={<AdminSupportChatPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
