import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  apiClient,
  ApiError,
  applyServerErrorsToForm,
  buildUrl,
  normalizeLaravelPagination,
  parseLaravelValidationErrors,
  setAuthTokenProvider,
  setContextHeadersProvider,
  setRefreshTokenHandler,
  setUnauthorizedHandler,
} from '../api-client';

describe('apiClient & Laravel helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setRefreshTokenHandler(null);
    setUnauthorizedHandler(null);
    setAuthTokenProvider(() => null);
    setContextHeadersProvider(() => ({}));
  });

  it('parses Laravel 422 errors and applies them to react-hook-form setError', () => {
    const err = new ApiError('Validation failed', {
      status: 422,
      data: {
        message: 'The given data was invalid.',
        errors: {
          code: ['Nomor dokumen sudah terdaftar.'],
          amount: ['Nominal tidak boleh negatif.'],
        },
      },
    });

    expect(err.isValidationError).toBe(true);
    expect(parseLaravelValidationErrors(err.data)).toEqual({
      code: 'Nomor dokumen sudah terdaftar.',
      amount: 'Nominal tidak boleh negatif.',
    });

    const setError = vi.fn();
    expect(applyServerErrorsToForm(err, setError)).toBe(true);
    expect(setError).toHaveBeenCalledWith('code', {
      type: 'server',
      message: 'Nomor dokumen sudah terdaftar.',
    });
    expect(setError).toHaveBeenCalledWith('amount', {
      type: 'server',
      message: 'Nominal tidak boleh negatif.',
    });
  });

  it('normalizes Laravel paginator response shape', () => {
    const normalized = normalizeLaravelPagination({
      data: [{ id: 1 }, { id: 2 }],
      meta: { current_page: 2, per_page: 10, total: 25, last_page: 3 },
    });

    expect(normalized.data).toHaveLength(2);
    expect(normalized.meta).toEqual({
      currentPage: 2,
      perPage: 10,
      total: 25,
      lastPage: 3,
      from: 11,
      to: 20,
    });
  });

  it('builds URLs with array and scalar query parameters', () => {
    expect(
      buildUrl(
        '/documents',
        { page: 2, search: 'SPJ', empty: '', tags: ['keuangan', 'spj'] },
        '/api/v1',
      ),
    ).toBe('/api/v1/documents?page=2&search=SPJ&tags%5B%5D=keuangan&tags%5B%5D=spj');
  });

  it('injects enterprise context headers and performs single-flight 401 refresh', async () => {
    let activeToken = 'expired-token';
    setAuthTokenProvider(() => activeToken);
    setContextHeadersProvider(() => ({
      'X-Fiscal-Year': '2026',
      'X-Org-Unit-Id': '4',
    }));

    const refreshSpy = vi.fn(async () => {
      activeToken = 'fresh-token';
      return activeToken;
    });
    setRefreshTokenHandler(refreshSpy);

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      expect(init.headers['X-Fiscal-Year']).toBe('2026');
      expect(init.headers['X-Org-Unit-Id']).toBe('4');

      if (init.headers.Authorization === 'Bearer expired-token') {
        return new Response(JSON.stringify({ message: 'Unauthenticated.' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true, data: { ok: true } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const [r1, r2, r3] = await Promise.all([
      apiClient.get('/documents'),
      apiClient.get('/documents'),
      apiClient.get('/documents'),
    ]);

    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(r1.data.ok).toBe(true);
    expect(r2.data.ok).toBe(true);
    expect(r3.data.ok).toBe(true);
  });
});
