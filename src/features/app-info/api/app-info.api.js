import { apiClient } from '@/services/api-client';

export const appInfoApi = {
  async getPublic() {
    const res = await apiClient.get('/app-info/public');
    return res?.data || res;
  },

  async getAdmin() {
    const res = await apiClient.get('/app-info');
    return res?.data || res;
  },

  async update(payload) {
    const res = await apiClient.put('/app-info', payload);
    return {
      profile: res?.data || res,
      message: res?.message,
    };
  },

  async uploadAsset(slot, file) {
    const formData = new FormData();
    formData.append('slot', slot);
    formData.append('file', file);
    const res = await apiClient.post('/app-info/upload-asset', formData);
    return {
      profile: res?.data || res,
      asset: res?.meta?.asset,
      message: res?.message,
    };
  },

  async resetAsset(slot) {
    const res = await apiClient.delete(`/app-info/assets/${slot}`);
    return {
      profile: res?.data || res,
      message: res?.message,
    };
  },

  async createRelease(payload) {
    const res = await apiClient.post('/app-info/releases', payload);
    return {
      profile: res?.data || res,
      message: res?.message,
    };
  },

  async deleteRelease(releaseId) {
    const res = await apiClient.delete(`/app-info/releases/${releaseId}`);
    return {
      profile: res?.data || res,
      message: res?.message,
    };
  },

  async getDiagnostics() {
    const res = await apiClient.get('/app-info/diagnostics');
    return res?.data || res;
  },

  async clearCache() {
    const res = await apiClient.post('/app-info/clear-cache');
    return res;
  },
};
