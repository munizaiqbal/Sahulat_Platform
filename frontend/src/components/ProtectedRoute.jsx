import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    const fallback =
      user?.role === 'admin'
        ? '/dashboard/admin'
        : user?.role === 'provider'
          ? '/dashboard/provider'
          : '/dashboard/customer';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
