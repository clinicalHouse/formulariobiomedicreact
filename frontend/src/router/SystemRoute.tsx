import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { isSystemUser } from '../types/auth';

export function SystemRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!isSystemUser(user)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
