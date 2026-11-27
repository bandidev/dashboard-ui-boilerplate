import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ScreenLoader } from '@/components/feedback';
import { useAuth } from '@/providers/auth';

/**
 * Route guard modeled after Metronic's RequireAuth.
 * Wrap any protected <Route element={<RequireAuth />}> in src/app/router.jsx.
 */
export function RequireAuth({ redirectTo = '/auth/signin' }) {
  const { auth, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <ScreenLoader />;
  }

  if (!auth?.access_token) {
    return (
      <Navigate
        to={`${redirectTo}?next=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  return <Outlet />;
}
