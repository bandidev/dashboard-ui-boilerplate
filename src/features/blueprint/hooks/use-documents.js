import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/query-keys';
import {
  auditLogsApi,
  contextApi,
  documentsApi,
  rolesApi,
} from '../api/documents.api';

export function useOrgUnitsQuery() {
  return useQuery({
    queryKey: queryKeys.context.orgUnits,
    queryFn: () => contextApi.orgUnits(),
    staleTime: 1000 * 60 * 10,
  });
}

export function useFiscalYearsQuery() {
  return useQuery({
    queryKey: queryKeys.context.fiscalYears,
    queryFn: () => contextApi.fiscalYears(),
    staleTime: 1000 * 60 * 10,
  });
}

export function useDocumentsQuery(params, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.documents.list(params),
    queryFn: () => documentsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useDocumentDetailQuery(id, enabled = true) {
  return useQuery({
    queryKey: queryKeys.documents.detail(id),
    queryFn: () => documentsApi.getById(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useRolesQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.roles.lists(),
    queryFn: () => rolesApi.list(),
    enabled,
  });
}

export function useAuditLogsQuery(params, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.auditLogs.list(params),
    queryFn: () => auditLogsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useCreateDocumentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => documentsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Dokumen berhasil dibuat.');
    },
  });
}

export function useUpdateDocumentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => documentsApi.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.documents.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Dokumen berhasil diperbarui.');
    },
  });
}

export function useDeleteDocumentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => documentsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Dokumen berhasil dihapus.');
    },
  });
}

export function useTransitionDocumentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, note }) =>
      documentsApi.transition(id, { action, note }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.documents.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      toast.success('Status persetujuan dokumen diperbarui.');
    },
  });
}
