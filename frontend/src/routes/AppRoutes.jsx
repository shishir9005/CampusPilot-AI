import { AssistantPage } from "../pages/student/AssistantPage";
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { StudentLayout } from '../components/layout/StudentLayout';
import { AdminLayout } from '../components/layout/AdminLayout';

// Public
import { LandingPage } from '../pages/public/LandingPage';
import { LoginPage } from '../pages/public/LoginPage';
import { AdminLoginPage } from '../pages/public/AdminLoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';

// Student
import { StudentDashboard } from '../pages/student/StudentDashboard';
import { ServicesDirectoryPage } from '../pages/student/ServicesDirectoryPage';
import { ServiceDetailPage } from '../pages/student/ServiceDetailPage';
import { NewRequestPage } from '../pages/student/NewRequestPage';
import { MyRequestsPage } from '../pages/student/MyRequestsPage';
import { RequestDetailPage } from '../pages/student/RequestDetailPage';
import { AnnouncementsPage } from '../pages/student/AnnouncementsPage';
import { NotificationsPage } from '../pages/student/NotificationsPage';
import { FAQPage } from '../pages/student/FAQPage';
import { KnowledgeBasePage } from '../pages/student/KnowledgeBasePage';
import { ProfilePage } from '../pages/student/ProfilePage';
import { StudentProfileCenterPage } from '../pages/student/StudentProfileCenterPage';

// Admin
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminAnalyticsPage } from '../pages/admin/AdminAnalyticsPage';
import { AdminRequestsPage } from '../pages/admin/AdminRequestsPage';
import { AdminRequestDetailPage } from '../pages/admin/AdminRequestDetailPage';
import { AdminServicesPage } from '../pages/admin/AdminServicesPage';
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage';
import { AdminAnnouncementsPage } from '../pages/admin/AdminAnnouncementsPage';
import { AdminFAQsPage } from '../pages/admin/AdminFAQsPage';
import { AdminArticlesPage } from '../pages/admin/AdminArticlesPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { AdminStudentProfilesPage } from '../pages/admin/AdminStudentProfilesPage';
import { AdminAuditLogsPage } from '../pages/admin/AdminAuditLogsPage';
import { AdminSupportChatPage } from '../pages/admin/AdminSupportChatPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';

export function AppRoutes() {
  return (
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
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="knowledge-base" element={<KnowledgeBasePage />} />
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
  );
}
