import { apiClient, normalizeLaravelPagination } from '@/services/api-client';

/**
 * Pure Laravel 13 + PostgreSQL API client for Modul Kepegawaian (SIMPEG).
 * Zero mock arrays — all reads, writes, histories, category transitions,
 * and CSV exports execute directly against `/api/v1/simpeg/*`.
 */
export const simpegApi = {
  async dashboard(params = {}) {
    const res = await apiClient.get('/simpeg/dashboard', { params });
    return res?.data || res;
  },

  async references() {
    const res = await apiClient.get('/simpeg/references');
    return res?.data || res;
  },

  async listEmployees(params = {}) {
    const res = await apiClient.get('/simpeg/employees', { params });
    const normalized = normalizeLaravelPagination(res);
    return {
      ...normalized,
      summary: res?.meta?.summary || {
        totalCount: normalized.meta.total,
        activeCount: 0,
        expiringContractsCount: 0,
        totalMonthlyRemuneration: 0,
        byCategory: {
          all: normalized.meta.total,
          pns: 0,
          pppk: 0,
          pppk_paruh_waktu: 0,
          blud: 0,
        },
        byStatus: {},
        byOrgUnit: {},
        byPositionType: {},
      },
    };
  },

  async getEmployee(id) {
    const res = await apiClient.get(`/simpeg/employees/${id}`);
    return res?.data || res;
  },

  async createEmployee(payload) {
    const res = await apiClient.post('/simpeg/employees', payload);
    return {
      employee: res?.data || res,
      provisionedAccount: res?.meta?.provisioned_account || null,
      message: res?.message,
    };
  },

  async updateEmployee(id, payload) {
    const res = await apiClient.put(`/simpeg/employees/${id}`, payload);
    return {
      employee: res?.data || res,
      message: res?.message,
    };
  },

  async deleteEmployee(id) {
    return apiClient.delete(`/simpeg/employees/${id}`);
  },

  async addCareer(employeeId, payload) {
    const res = await apiClient.post(
      `/simpeg/employees/${employeeId}/careers`,
      payload,
    );
    return res?.data || res;
  },

  async renewContract(employeeId, payload) {
    const res = await apiClient.post(
      `/simpeg/employees/${employeeId}/contracts`,
      payload,
    );
    return res?.data || res;
  },

  async addEducation(employeeId, payload) {
    const res = await apiClient.post(
      `/simpeg/employees/${employeeId}/educations`,
      payload,
    );
    return res?.data || res;
  },

  async deleteEducation(employeeId, educationId) {
    const res = await apiClient.delete(
      `/simpeg/employees/${employeeId}/educations/${educationId}`,
    );
    return res?.data || res;
  },

  async transitionCategory(employeeId, payload) {
    const res = await apiClient.post(
      `/simpeg/employees/${employeeId}/transition-category`,
      payload,
    );
    return {
      employee: res?.data || res,
      message: res?.message,
    };
  },

  async exportEmployeesCsv(params = {}) {
    return apiClient.download('/simpeg/employees/export', {
      params,
      filename: `duk-pegawai-simpeg-${params.category || 'semua'}.csv`,
    });
  },
};
