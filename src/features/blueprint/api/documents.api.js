import { apiClient, normalizeLaravelPagination } from '@/services/api-client';

/**
 * Pure Laravel 13 + PostgreSQL API layer for Enterprise Boilerplate.
 * Zero hardcoded mock arrays — all reads, writes, workflows, facets, and CSV exports
 * execute directly against `/api/v1/*`.
 */
export const documentsApi = {
  async list(params = {}) {
    const res = await apiClient.get('/documents', { params });
    const normalized = normalizeLaravelPagination(res);
    return {
      ...normalized,
      summary: res?.meta?.summary || {
        totalCount: normalized.meta.total,
        totalAmount: 0,
        approvedCount: 0,
        pendingCount: 0,
        approvedRate: 0,
        byStatus: {
          all: normalized.meta.total,
          draft: 0,
          submitted: 0,
          verified: 0,
          approved: 0,
          rejected: 0,
        },
        byModule: {
          simpeg: 0,
          perencanaan: 0,
          keuangan: 0,
          sekretariat: 0,
        },
      },
    };
  },

  async getById(id) {
    const res = await apiClient.get(`/documents/${id}`);
    return res?.data || res;
  },

  async create(payload) {
    const res = await apiClient.post('/documents', payload);
    return res?.data || res;
  },

  async update(id, payload) {
    const res = await apiClient.put(`/documents/${id}`, payload);
    return res?.data || res;
  },

  async remove(id) {
    return apiClient.delete(`/documents/${id}`);
  },

  async transition(id, { action, note }) {
    const res = await apiClient.post(`/documents/${id}/transition`, {
      action,
      note,
    });
    return res?.data || res;
  },

  async exportCsv(params = {}) {
    return apiClient.download('/documents/export', {
      params,
      filename: `dokumen-instansi-ta-${params.fiscal_year || 'all'}.csv`,
    });
  },
};

export const contextApi = {
  async orgUnits() {
    const res = await apiClient.get('/context/org-units');
    return res?.data || [];
  },

  async fiscalYears() {
    const res = await apiClient.get('/context/fiscal-years');
    return res?.data || [];
  },
};

export const rolesApi = {
  async list() {
    const res = await apiClient.get('/roles');
    return res?.data || [];
  },
};

export const auditLogsApi = {
  async list(params = {}) {
    const res = await apiClient.get('/audit-logs', { params });
    const normalized = normalizeLaravelPagination(res);
    return {
      ...normalized,
      actionCounts: res?.meta?.actionCounts || {},
    };
  },
};
