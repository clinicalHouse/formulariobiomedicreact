import { Navigate } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { isDashboardUser, isSystemUser } from '../types/auth';

export function HomeRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/formulario" replace />;
  }

  if (isSystemUser(user)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Navigate to={isDashboardUser(user) ? '/dashboard' : '/formulario'} replace />;
}
