import { useCallback } from 'react';
import { useAuth } from './use-auth';

/**
 * Convenience RBAC hook for enterprise modules (SIMPEG, Perencanaan, Keuangan, Sekretariat).
 *
 * Example:
 *   const { can, hasRole } = usePermission();
 *   if (can('documents.approve')) { ... }
 */
export function usePermission() {
  const { roles, permissions, hasRole, hasPermission } = useAuth();

  const can = useCallback(
    (permission, options) => hasPermission(permission, options),
    [hasPermission],
  );

  const canAll = useCallback(
    (permissionList) => hasPermission(permissionList, { mode: 'all' }),
    [hasPermission],
  );

  const canAny = useCallback(
    (permissionList) => hasPermission(permissionList, { mode: 'any' }),
    [hasPermission],
  );

  return {
    roles,
    permissions,
    can,
    canAll,
    canAny,
    hasRole,
    hasPermission,
  };
}
