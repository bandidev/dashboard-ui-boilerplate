import { Navigate, Outlet } from 'react-router-dom';
import { siteConfig } from '@/config';
import { ScreenLoader } from '@/components/feedback';
import { useAuth, usePermission } from '@/providers/auth';

/**
 * RBAC Route Guard. Redirects unauthorized users to `/error/403`.
 *
 * Usage in router:
 *   <Route element={<RequirePermission permissions={['keuangan.spj.verify']} />}>
 *     <Route path="verifikasi-spj" element={<VerifySpjPage />} />
 *   </Route>
 */
export function RequirePermission({
  roles,
  permissions,
  mode = 'any',
  redirectTo = siteConfig.routes?.forbidden || '/error/403',
  children,
}) {
  const { loading } = useAuth();
  const { hasRole, hasPermission } = usePermission();

  if (loading) {
    return <ScreenLoader />;
  }

  const roleOk = roles ? hasRole(roles, { mode }) : true;
  const permissionOk = permissions ? hasPermission(permissions, { mode }) : true;

  if (!roleOk || !permissionOk) {
    return <Navigate to={redirectTo} replace />;
  }

  return children || <Outlet />;
}
