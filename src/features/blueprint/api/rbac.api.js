import { apiClient, normalizeLaravelPagination } from '@/services/api-client';

/**
 * Pure Laravel 13 + PostgreSQL API client for the Enterprise RBAC module.
 * All operations execute directly against `/api/v1/roles`, `/api/v1/permissions`, and `/api/v1/users`.
 */
export const rbacRolesApi = {
  async list(params = {}) {
    const res = await apiClient.get('/roles', { params });
    return res?.data || [];
  },

  async getById(id) {
    const res = await apiClient.get(`/roles/${id}`);
    return res?.data || res;
  },

  async create(payload) {
    const res = await apiClient.post('/roles', payload);
    return res?.data || res;
  },

  async update(id, payload) {
    const res = await apiClient.put(`/roles/${id}`, payload);
    return res?.data || res;
  },

  async syncPermissions(id, permissions) {
    const res = await apiClient.put(`/roles/${id}/permissions`, {
      permissions,
    });
    return {
      role: res?.data || res,
      diff: res?.meta?.diff || { added: [], removed: [] },
    };
  },

  async duplicate(id) {
    const res = await apiClient.post(`/roles/${id}/duplicate`);
    return res?.data || res;
  },

  async remove(id) {
    return apiClient.delete(`/roles/${id}`);
  },
};

export const rbacPermissionsApi = {
  async list(params = {}) {
    const res = await apiClient.get('/permissions', { params });
    return {
      data: res?.data || [],
      modules: res?.meta?.modules || [],
      moduleCounts: res?.meta?.moduleCounts || {},
      total: res?.meta?.total ?? (res?.data?.length || 0),
    };
  },

  async create(payload) {
    const res = await apiClient.post('/permissions', payload);
    return res?.data || res;
  },

  async update(id, payload) {
    const res = await apiClient.put(`/permissions/${id}`, payload);
    return res?.data || res;
  },

  async remove(id) {
    return apiClient.delete(`/permissions/${id}`);
  },
};

export const rbacUsersApi = {
  async list(params = {}) {
    const res = await apiClient.get('/users', { params });
    const normalized = normalizeLaravelPagination(res);
    return {
      ...normalized,
      summary: res?.meta?.summary || {
        total: normalized.meta.total,
        active: 0,
        inactive: 0,
        withOverrides: 0,
        byRole: {},
        byOrgUnit: {},
      },
    };
  },

  async getById(id, params = {}) {
    const res = await apiClient.get(`/users/${id}`, { params });
    return res?.data || res;
  },

  async create(payload) {
    const res = await apiClient.post('/users', payload);
    return res?.data || res;
  },

  async update(id, payload) {
    const res = await apiClient.put(`/users/${id}`, payload);
    return res?.data || res;
  },

  async toggleStatus(id) {
    const res = await apiClient.post(`/users/${id}/toggle-status`);
    return res?.data || res;
  },

  async revokeTokens(id, tokenId = null) {
    const res = await apiClient.post(
      `/users/${id}/revoke-tokens`,
      tokenId ? { token_id: tokenId } : {},
    );
    return res?.data || res;
  },

  async remove(id) {
    return apiClient.delete(`/users/${id}`);
  },
};
