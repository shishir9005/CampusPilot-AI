import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GlassLoadingIndicator } from '../glass';

export function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <GlassLoadingIndicator label="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    const target = allowedRoles?.includes('ADMIN') && !allowedRoles?.includes('STUDENT')
      ? '/admin/login'
      : '/login';
    return <Navigate to={target} state={{ from: location }} replace />;
  }

  const role = isAdmin ? 'ADMIN' : 'STUDENT';
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/student/dashboard'} replace />;
  }

  return <Outlet />;
}
