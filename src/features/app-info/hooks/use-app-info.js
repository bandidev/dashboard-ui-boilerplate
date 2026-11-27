import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/query-keys';
import { appInfoApi } from '../api/app-info.api';

export function useAppInfoDetailQuery() {
  return useQuery({
    queryKey: queryKeys.appInfo.detail,
    queryFn: () => appInfoApi.getAdmin(),
  });
}

export function useAppDiagnosticsQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.appInfo.diagnostics,
    queryFn: () => appInfoApi.getDiagnostics(),
    enabled,
  });
}

function invalidateAppInfo(qc) {
  qc.invalidateQueries({ queryKey: queryKeys.appInfo.all });
  qc.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
}

export function useUpdateAppInfoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => appInfoApi.update(payload),
    onSuccess: (res) => {
      invalidateAppInfo(qc);
      toast.success(
        res?.message || 'Info & pengaturan aplikasi berhasil disimpan.',
      );
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal menyimpan pengaturan aplikasi.');
      }
    },
  });
}

export function useUploadAppAssetMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slot, file }) => appInfoApi.uploadAsset(slot, file),
    onSuccess: (res) => {
      invalidateAppInfo(qc);
      toast.success(res?.message || 'Aset branding berhasil diunggah.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal mengunggah file branding.');
    },
  });
}

export function useResetAppAssetMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slot) => appInfoApi.resetAsset(slot),
    onSuccess: (res) => {
      invalidateAppInfo(qc);
      toast.success(res?.message || 'Aset dikembalikan ke bawaan default.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal mengembalikan aset.');
    },
  });
}

export function useCreateReleaseMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => appInfoApi.createRelease(payload),
    onSuccess: (res) => {
      invalidateAppInfo(qc);
      toast.success(res?.message || 'Rilis versi baru berhasil dicatat.');
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal mencatat rilis baru.');
      }
    },
  });
}

export function useDeleteReleaseMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (releaseId) => appInfoApi.deleteRelease(releaseId),
    onSuccess: (res) => {
      invalidateAppInfo(qc);
      toast.success(res?.message || 'Riwayat rilis dihapus.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal menghapus riwayat rilis.');
    },
  });
}

export function useClearCacheMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => appInfoApi.clearCache(),
    onSuccess: () => {
      invalidateAppInfo(qc);
      toast.success('Cache aplikasi Laravel berhasil dibersihkan.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal membersihkan cache aplikasi.');
    },
  });
}
