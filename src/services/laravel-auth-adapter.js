import { apiClient } from './api-client';

/**
 * Ready-to-use AuthProvider adapter for Laravel API + Sanctum personal/rotated tokens.
 * Enable by setting VITE_AUTH_MODE=laravel in .env.
 *
 * Expected Laravel endpoints (implemented in backend/routes/api.php):
 * - POST /api/v1/auth/login
 * - POST /api/v1/auth/register
 * - GET  /api/v1/auth/me
 * - POST /api/v1/auth/refresh
 * - POST /api/v1/auth/logout
 * - POST /api/v1/auth/forgot-password
 * - POST /api/v1/auth/reset-password
 */
export const laravelAuthAdapter = {
  async login(email, password) {
    const res = await apiClient.post(
      '/auth/login',
      { email, password },
      { skipAuthRefresh: true },
    );
    const payload = res?.data || res;
    return {
      auth: {
        access_token: payload.access_token,
        token_type: payload.token_type || 'Bearer',
        expires_at: payload.expires_at || null,
      },
      user: payload.user,
    };
  },

  async register({ email, password, firstName, lastName }) {
    const name = [firstName, lastName].filter(Boolean).join(' ').trim() || email;
    return apiClient.post(
      '/auth/register',
      {
        name,
        email,
        password,
        password_confirmation: password,
      },
      { skipAuthRefresh: true },
    );
  },

  async verify() {
    const res = await apiClient.get('/auth/me');
    const payload = res?.data || res;
    return payload?.user || payload;
  },

  async refresh() {
    const res = await apiClient.post(
      '/auth/refresh',
      {},
      { skipAuthRefresh: true },
    );
    const payload = res?.data || res;
    return {
      access_token: payload.access_token,
      token_type: payload.token_type || 'Bearer',
      expires_at: payload.expires_at || null,
      user: payload.user,
    };
  },

  async requestPasswordReset(email) {
    return apiClient.post(
      '/auth/forgot-password',
      { email },
      { skipAuthRefresh: true },
    );
  },

  async resetPassword(password, token, email) {
    return apiClient.post(
      '/auth/reset-password',
      {
        token,
        email,
        password,
        password_confirmation: password,
      },
      { skipAuthRefresh: true },
    );
  },

  async logout() {
    try {
      await apiClient.post('/auth/logout', {}, { skipAuthRefresh: true });
    } catch {
      // Ignore network/401 errors during local logout cleanup
    }
  },
};
