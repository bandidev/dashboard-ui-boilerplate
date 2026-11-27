import { Navigate, Route, Routes } from 'react-router-dom';
import { RequirePermission } from '@/features/auth/require-permission';
import { BlueprintSessionGate } from '@/features/blueprint/components/blueprint-session-gate';
import { SimpegDashboardPage } from './pages/dashboard-page';
import { SimpegEmployeesPage } from './pages/employees-page';

export default function SimpegFeature() {
  return (
    <Routes>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route
        path="dashboard"
        element={
          <BlueprintSessionGate>
            <RequirePermission
              permissions={['simpeg.dashboard.view', 'simpeg.employees.view']}
              mode="any"
            >
              <SimpegDashboardPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route
        path="dark-sidebar"
        element={
          <BlueprintSessionGate>
            <RequirePermission
              permissions={['simpeg.dashboard.view', 'simpeg.employees.view']}
              mode="any"
            >
              <SimpegDashboardPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route
        path="employees"
        element={
          <BlueprintSessionGate>
            <RequirePermission permissions={['simpeg.employees.view']}>
              <SimpegEmployeesPage />
            </RequirePermission>
          </BlueprintSessionGate>
        }
      />
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  );
}
