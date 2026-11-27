import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Can } from '@/components/common/can';
import { RequirePermission } from '@/features/auth/require-permission';
import { AuthProvider, useAuth } from '@/providers/auth';

function RbacHarness() {
  const { roles, switchDemoRole } = useAuth();
  return (
    <div>
      <span data-testid="active-role">{roles[0]}</span>
      <button type="button" onClick={() => switchDemoRole('auditor')}>
        Set Auditor
      </button>
      <Can
        permission="documents.approve"
        fallback={<span data-testid="denied">No Approve</span>}
      >
        <button type="button">Approve Action</button>
      </Can>
    </div>
  );
}

function renderWithProviders(ui, initialEntries = ['/']) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider adapter={null}>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('RBAC AuthProvider, <Can>, and <RequirePermission>', () => {
  it('hides restricted actions when switching to auditor role', () => {
    renderWithProviders(<RbacHarness />);

    expect(screen.getByText('Approve Action')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Set Auditor'));

    expect(screen.getByTestId('active-role')).toHaveTextContent('auditor');
    expect(screen.queryByText('Approve Action')).not.toBeInTheDocument();
    expect(screen.getByTestId('denied')).toBeInTheDocument();
  });

  it('redirects unauthorized routes to /error/403 via RequirePermission', () => {
    const qc = new QueryClient();
    const adapter = {
      verify: async () => null,
    };

    localStorage.setItem(
      'app_auth_session',
      JSON.stringify({
        access_token: 'tok',
        user: {
          name: 'Auditor',
          roles: ['auditor'],
          permissions: ['documents.view'],
        },
      }),
    );

    render(
      <QueryClientProvider client={qc}>
        <AuthProvider adapter={adapter}>
          <MemoryRouter initialEntries={['/restricted']}>
            <Routes>
              <Route
                element={
                  <RequirePermission permissions={['keuangan.spj.verify']} />
                }
              >
                <Route path="/restricted" element={<div>Secret Page</div>} />
              </Route>
              <Route path="/error/403" element={<div>403 Forbidden Page</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText('403 Forbidden Page')).toBeInTheDocument();
    localStorage.removeItem('app_auth_session');
  });
});
