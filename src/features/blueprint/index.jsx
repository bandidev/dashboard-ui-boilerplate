import { Navigate, Route, Routes } from 'react-router-dom';
import { AppInfoPage } from '@/features/app-info/pages/app-info-page';
import { RequirePermission } from '@/features/auth/require-permission';
import { BlueprintSessionGate } from './components/blueprint-session-gate';
import { BlueprintAuditLogsPage } from './pages/audit-logs-page';
import { BlueprintDocumentsPage } from './pages/documents-page';
import { BlueprintPermissionsPage } from './pages/permissions-page';
import { BlueprintRolesPage } from './pages/roles-page';
import { BlueprintUsersPage } from './pages/users-page';

export default function BlueprintFeature() {
  return (
    <Routes>
      <Route index element={<Navigate to="documents" replace />} />
      <Route
        path="documents"
        element={
          <BlueprintSessionGate>
            <RequirePermission permissions={['documents.view']}>
              <BlueprintDocumentsPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route
        path="roles"
        element={
          <BlueprintSessionGate>
            <RequirePermission permissions={['rbac.roles.view']}>
              <BlueprintRolesPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route
        path="permissions"
        element={
          <BlueprintSessionGate>
            <RequirePermission permissions={['rbac.permissions.view']}>
              <BlueprintPermissionsPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route
        path="users"
        element={
          <BlueprintSessionGate>
            <RequirePermission permissions={['rbac.users.view']}>
              <BlueprintUsersPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route
        path="audit-logs"
        element={
          <BlueprintSessionGate>
            <RequirePermission permissions={['audit.logs.view']}>
              <BlueprintAuditLogsPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route
        path="app-info"
        element={
          <BlueprintSessionGate>
            <RequirePermission permissions={['settings.app.view']}>
              <AppInfoPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route path="*" element={<Navigate to="documents" replace />} />
    </Routes>
  );
}
