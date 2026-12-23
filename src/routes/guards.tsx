import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuthStore } from '@/stores/auth-store';

export function RequireAuth({ children }: { children: ReactNode }) {
  const session = useAuthStore(state => state.session);
  const location = useLocation();

  if (!session?.accessToken) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children;
}
