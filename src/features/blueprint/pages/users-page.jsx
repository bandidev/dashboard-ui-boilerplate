import { useMemo, useState } from 'react';
import { Download, UserRoundPlus } from 'lucide-react';
import { Can, ConfirmDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { useDebounce } from '@/hooks/use-debounce';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { exportToCsv } from '@/lib/format';
import { useAuth } from '@/providers/auth';
import { useWorkspace } from '@/providers/workspace-context';
import { UserAccessSheet } from '../components/user-access-sheet';
import { UserAccessSummaryCard } from '../components/user-access-summary-card';
import {
  useDeleteUserMutation,
  useRbacRolesQuery,
  useRbacUsersQuery,
  useRevokeUserTokensMutation,
  useToggleUserStatusMutation,
} from '../hooks/use-rbac';
import { UsersTable } from '../tables/users-table';

/**
 * Authentic Metronic User Access & Role Assignment page backed 100% live by
 * Laravel 13 + PostgreSQL 17 (`/api/v1/users`).
 */
export function BlueprintUsersPage() {
  useDocumentTitle('Pengguna & Penugasan Role');

  const { user: currentUser, hasPermission } = useAuth();
  const { orgUnits } = useWorkspace();

  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [statusTab, setStatusTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [selectedOrgUnits, setSelectedOrgUnits] = useState([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [revokingUser, setRevokingUser] = useState(null);

  const debouncedSearch = useDebounce(searchQuery, 250);
  const canManageUsers = hasPermission('rbac.users.manage');

  const queryParams = useMemo(
    () => ({
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      status: statusTab !== 'all' ? statusTab : undefined,
      search: debouncedSearch || undefined,
      role: selectedRoles.length > 0 ? selectedRoles.join(',') : undefined,
      org_unit_id:
        selectedOrgUnits.length > 0 ? selectedOrgUnits.join(',') : undefined,
    }),
    [
      pagination,
      statusTab,
      debouncedSearch,
      selectedRoles,
      selectedOrgUnits,
    ],
  );

  const { data: usersResponse, isLoading } = useRbacUsersQuery(queryParams);
  const { data: roles = [] } = useRbacRolesQuery();

  const toggleStatusMutation = useToggleUserStatusMutation();
  const revokeTokensMutation = useRevokeUserTokensMutation();
  const deleteUserMutation = useDeleteUserMutation();

  const users = usersResponse?.data || [];
  const totalCount = usersResponse?.meta?.total || 0;
  const summary = usersResponse?.summary || {
    total: 0,
    active: 0,
    inactive: 0,
    withOverrides: 0,
    byRole: {},
    byOrgUnit: {},
  };

  const handleToggleRole = (checked, slug) => {
    setSelectedRoles((prev) =>
      checked ? [...prev, slug] : prev.filter((r) => r !== slug),
    );
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleToggleOrgUnit = (checked, unitId) => {
    setSelectedOrgUnits((prev) =>
      checked ? [...prev, unitId] : prev.filter((u) => u !== unitId),
    );
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleExportCsv = () => {
    exportToCsv(
      users,
      [
        { header: 'Nama', key: 'name' },
        { header: 'NIP', accessor: (u) => u.nip || '-' },
        { header: 'Email', key: 'email' },
        {
          header: 'OPD',
          accessor: (u) =>
            u.org_unit ? `${u.org_unit.code} - ${u.org_unit.name}` : '-',
        },
        {
          header: 'Role',
          accessor: (u) =>
            (u.role_assignments || [])
              .map(
                (a) =>
                  `${a.role_name}${a.org_unit_code ? ` (${a.org_unit_code})` : ''}`,
              )
              .join('; '),
        },
        {
          header: 'Status',
          accessor: (u) => (u.is_active ? 'Aktif' : 'Nonaktif'),
        },
        { header: 'Override', accessor: (u) => u.overrides_count || 0 },
      ],
      'daftar-pengguna-rbac.csv',
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    try {
      await deleteUserMutation.mutateAsync(deletingUser.id);
      setDeletingUser(null);
    } catch {
      // Toast shown by mutation onError
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokingUser) return;
    try {
      await revokeTokensMutation.mutateAsync({ id: revokingUser.id });
      setRevokingUser(null);
    } catch {
      // Toast shown by mutation onError
    }
  };

  return (
    <div className="container-fluid space-y-5 lg:space-y-7.5">
      {/* Metronic Page Header (aligned with DESIGN.md) */}
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            Pengguna & Penugasan Role
          </h1>
          <span className="text-sm text-muted-foreground">
            {summary.active} pengguna aktif dari {summary.total} akun terdaftar
            di instansi.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="gap-2"
            disabled={users.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </Button>

          <Can permission="rbac.users.manage">
            <Button
              variant="mono"
              className="gap-2"
              onClick={() => {
                setEditingUserId(null);
                setSheetOpen(true);
              }}
            >
              <UserRoundPlus className="h-4 w-4" />
              Tambah Pengguna
            </Button>
          </Can>
        </div>
      </div>

      {/* Horizontal Summary Card */}
      <UserAccessSummaryCard
        summary={summary}
        roles={roles}
        isLoading={isLoading}
      />

      {/* Server-side Paginated Metronic DataGrid */}
      <UsersTable
        users={users}
        totalCount={totalCount}
        summary={summary}
        roles={roles}
        orgUnits={orgUnits}
        isLoading={isLoading}
        pagination={pagination}
        onPaginationChange={setPagination}
        statusTab={statusTab}
        onStatusTabChange={(val) => {
          setStatusTab(val);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        selectedRoles={selectedRoles}
        onToggleRole={handleToggleRole}
        selectedOrgUnits={selectedOrgUnits}
        onToggleOrgUnit={handleToggleOrgUnit}
        canManage={canManageUsers}
        currentUserId={currentUser?.id}
        onEdit={(item) => {
          setEditingUserId(item.id);
          setSheetOpen(true);
        }}
        onToggleStatus={(item) => toggleStatusMutation.mutate(item.id)}
        onRevokeTokens={(item) => setRevokingUser(item)}
        onDelete={(item) => setDeletingUser(item)}
      />

      {/* 2-Column Split User Access Sheet */}
      <UserAccessSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        userId={editingUserId}
        canManage={canManageUsers}
      />

      {/* Revoke All Tokens Dialog */}
      <ConfirmDialog
        open={Boolean(revokingUser)}
        onOpenChange={(open) => !open && setRevokingUser(null)}
        title={`Cabut Semua Sesi "${revokingUser?.name}"?`}
        description="Seluruh token Sanctum aktif milik pengguna ini akan langsung hangus dan pengguna harus login ulang."
        confirmLabel="Cabut Sesi"
        variant="destructive"
        loading={revokeTokensMutation.isPending}
        onConfirm={handleConfirmRevoke}
      />

      {/* Delete User Safeguard Dialog */}
      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(null)}
        title={`Hapus Pengguna "${deletingUser?.name}"?`}
        description="Akun, penugasan role, override izin, serta token sesi pengguna akan dihapus permanen dan dicatat di Audit Log."
        confirmLabel="Hapus Pengguna"
        variant="destructive"
        loading={deleteUserMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
