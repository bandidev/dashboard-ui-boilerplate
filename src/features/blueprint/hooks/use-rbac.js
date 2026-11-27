import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/query-keys';
import { useAuth } from '@/providers/auth';
import {
  rbacPermissionsApi,
  rbacRolesApi,
  rbacUsersApi,
} from '../api/rbac.api';

// ---- ROLES ----

export function useRbacRolesQuery(params = {}, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.roles.list(params),
    queryFn: () => rbacRolesApi.list(params),
    enabled,
  });
}

export function useRbacRoleDetailQuery(id, enabled = true) {
  return useQuery({
    queryKey: queryKeys.roles.detail(id),
    queryFn: () => rbacRolesApi.getById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => rbacRolesApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Role baru berhasil dibuat.');
    },
  });
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient();
  const { verify } = useAuth();
  return useMutation({
    mutationFn: ({ id, payload }) => rbacRolesApi.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.roles.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      verify?.().catch(() => {});
      toast.success('Role berhasil diperbarui.');
    },
  });
}

export function useSyncRolePermissionsMutation() {
  const queryClient = useQueryClient();
  const { verify } = useAuth();
  return useMutation({
    mutationFn: ({ id, permissions }) =>
      rbacRolesApi.syncPermissions(id, permissions),
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.roles.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      verify?.().catch(() => {});
      const added = res?.diff?.added?.length || 0;
      const removed = res?.diff?.removed?.length || 0;
      toast.success(
        `Matriks izin role disimpan (+${added} ditambah, -${removed} dicabut).`,
      );
    },
  });
}

export function useDuplicateRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => rbacRolesApi.duplicate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Role berhasil diduplikasi.');
    },
  });
}

export function useDeleteRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => rbacRolesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Role berhasil dihapus.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Role tidak dapat dihapus.');
    },
  });
}

// ---- PERMISSIONS ----

export function useRbacPermissionsQuery(params = {}, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.permissions.list(params),
    queryFn: () => rbacPermissionsApi.list(params),
    enabled,
  });
}

export function useCreatePermissionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => rbacPermissionsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Izin kustom berhasil ditambahkan ke katalog.');
    },
  });
}

export function useUpdatePermissionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => rbacPermissionsApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Metadata izin berhasil diperbarui.');
    },
  });
}

export function useDeletePermissionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => rbacPermissionsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Izin kustom berhasil dihapus.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Izin tidak dapat dihapus.');
    },
  });
}

// ---- USERS & ACCESS ----

export function useRbacUsersQuery(params = {}, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => rbacUsersApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useRbacUserDetailQuery(id, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.detail(id),
    queryFn: () => rbacUsersApi.getById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => rbacUsersApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Pengguna baru & penugasan role berhasil dibuat.');
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();
  const { user: currentUser, verify } = useAuth();
  return useMutation({
    mutationFn: ({ id, payload }) => rbacUsersApi.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      if (Number(currentUser?.id) === Number(variables.id)) {
        verify?.().catch(() => {});
      }
      toast.success('Profil dan hak akses pengguna berhasil diperbarui.');
    },
  });
}

export function useToggleUserStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => rbacUsersApi.toggleStatus(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      if (updated?.id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.users.detail(updated.id),
        });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success(
        updated?.is_active
          ? 'Akun pengguna diaktifkan kembali.'
          : 'Akun dinonaktifkan dan sesi aktif dicabut.',
      );
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal mengubah status pengguna.');
    },
  });
}

export function useRevokeUserTokensMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tokenId }) => rbacUsersApi.revokeTokens(id, tokenId),
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success(
        res?.revoked_count > 0
          ? `${res.revoked_count} sesi aktif berhasil dicabut.`
          : 'Tidak ada sesi aktif yang tersisa.',
      );
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal mencabut sesi pengguna.');
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => rbacUsersApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Pengguna berhasil dihapus.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Pengguna tidak dapat dihapus.');
    },
  });
}
