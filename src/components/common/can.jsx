import { usePermission } from '@/providers/auth';

/**
 * Declarative RBAC guard component for buttons, tabs, and sections.
 *
 * Usage:
 *   <Can permission="documents.approve">
 *     <Button>Setujui</Button>
 *   </Can>
 */
export function Can({
  permission,
  permissions,
  role,
  roles,
  mode = 'any',
  fallback = null,
  children,
}) {
  const { hasRole, hasPermission } = usePermission();

  const reqPerms = permissions ?? permission;
  const reqRoles = roles ?? role;

  const permOk = reqPerms ? hasPermission(reqPerms, { mode }) : true;
  const roleOk = reqRoles ? hasRole(reqRoles, { mode }) : true;

  if (!permOk || !roleOk) {
    return fallback;
  }

  return children;
}
