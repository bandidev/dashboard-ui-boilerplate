import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/query-keys';
import { simpegApi } from '../api/simpeg.api';

export function useSimpegDashboardQuery(params = {}) {
  return useQuery({
    queryKey: queryKeys.simpeg.dashboard(params),
    queryFn: () => simpegApi.dashboard(params),
    placeholderData: keepPreviousData,
  });
}

export function useSimpegReferencesQuery() {
  return useQuery({
    queryKey: queryKeys.simpeg.references,
    queryFn: () => simpegApi.references(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useEmployeesQuery(params = {}) {
  return useQuery({
    queryKey: queryKeys.simpeg.employees.list(params),
    queryFn: () => simpegApi.listEmployees(params),
    placeholderData: keepPreviousData,
  });
}

export function useEmployeeDetailQuery(id, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.simpeg.employees.detail(id || 'none'),
    queryFn: () => simpegApi.getEmployee(id),
    enabled: Boolean(id) && enabled,
  });
}

function invalidateSimpegAll(qc, employeeId) {
  qc.invalidateQueries({ queryKey: queryKeys.simpeg.employees.all });
  qc.invalidateQueries({ queryKey: ['simpeg', 'dashboard'] });
  qc.invalidateQueries({ queryKey: queryKeys.users.all });
  qc.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
  if (employeeId) {
    qc.invalidateQueries({
      queryKey: queryKeys.simpeg.employees.detail(employeeId),
    });
  }
}

export function useCreateEmployeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => simpegApi.createEmployee(payload),
    onSuccess: (result) => {
      invalidateSimpegAll(qc, result?.employee?.id);
      toast.success(
        result?.message ||
          'Pegawai baru dan akun login otomatis berhasil dibuat.',
      );
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal mendaftarkan pegawai.');
      }
    },
  });
}

export function useUpdateEmployeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => simpegApi.updateEmployee(id, payload),
    onSuccess: (result, vars) => {
      invalidateSimpegAll(qc, vars.id);
      toast.success(result?.message || 'Data pegawai berhasil diperbarui.');
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal memperbarui data pegawai.');
      }
    },
  });
}

export function useDeleteEmployeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => simpegApi.deleteEmployee(id),
    onSuccess: (_, id) => {
      invalidateSimpegAll(qc, id);
      toast.success(
        'Data pegawai berhasil diarsipkan dan akun login dinonaktifkan.',
      );
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal mengarsipkan data pegawai.');
    },
  });
}

export function useAddCareerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, payload }) =>
      simpegApi.addCareer(employeeId, payload),
    onSuccess: (_, vars) => {
      invalidateSimpegAll(qc, vars.employeeId);
      toast.success('Riwayat SK karier berhasil dicatat.');
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal menyimpan riwayat SK karier.');
      }
    },
  });
}

export function useRenewContractMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, payload }) =>
      simpegApi.renewContract(employeeId, payload),
    onSuccess: (_, vars) => {
      invalidateSimpegAll(qc, vars.employeeId);
      toast.success('Perpanjangan perjanjian kerja berhasil disimpan.');
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal memproses perpanjangan kontrak.');
      }
    },
  });
}

export function useAddEducationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, payload }) =>
      simpegApi.addEducation(employeeId, payload),
    onSuccess: (_, vars) => {
      invalidateSimpegAll(qc, vars.employeeId);
      toast.success('Riwayat pendidikan / sertifikasi berhasil ditambahkan.');
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal menyimpan riwayat pendidikan.');
      }
    },
  });
}

export function useDeleteEducationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, educationId }) =>
      simpegApi.deleteEducation(employeeId, educationId),
    onSuccess: (_, vars) => {
      invalidateSimpegAll(qc, vars.employeeId);
      toast.success('Riwayat pendidikan / sertifikasi dihapus.');
    },
    onError: (err) => {
      toast.error(err?.message || 'Gagal menghapus riwayat.');
    },
  });
}

export function useTransitionCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, payload }) =>
      simpegApi.transitionCategory(employeeId, payload),
    onSuccess: (result, vars) => {
      invalidateSimpegAll(qc, vars.employeeId);
      toast.success(
        result?.message || 'Transisi kategori kepegawaian berhasil diproses.',
      );
    },
    onError: (err) => {
      if (err?.status !== 422) {
        toast.error(err?.message || 'Gagal memproses transisi kategori.');
      }
    },
  });
}
