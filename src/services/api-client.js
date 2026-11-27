import { env } from '@/config/env';
import { getStorageItem, STORAGE_KEYS } from '@/lib/storage';

/**
 * Parses Laravel 422 validation error payloads:
 * `{ message: "...", errors: { title: ["The title field is required."] } }`
 * into a flat map `{ title: "The title field is required." }`.
 */
export function parseLaravelValidationErrors(data) {
  if (!data || typeof data !== 'object' || !data.errors || typeof data.errors !== 'object') {
    return {};
  }

  return Object.entries(data.errors).reduce((acc, [field, messages]) => {
    if (Array.isArray(messages) && messages.length > 0) {
      acc[field] = String(messages[0]);
    } else if (typeof messages === 'string') {
      acc[field] = messages;
    }
    return acc;
  }, {});
}

/**
 * Maps Laravel 422 ApiError field errors onto a react-hook-form instance.
 * Returns true if at least one field error was applied.
 */
export function applyServerErrorsToForm(error, setError) {
  const fieldErrors = error?.fieldErrors || parseLaravelValidationErrors(error?.data);
  const entries = Object.entries(fieldErrors || {});
  if (entries.length === 0 || typeof setError !== 'function') {
    return false;
  }

  entries.forEach(([field, message]) => {
    setError(field, { type: 'server', message });
  });
  return true;
}

/**
 * Normalizes Laravel Resource/LengthAwarePaginator responses into a consistent table shape.
 * Supports both `{ data: [...], meta: { current_page, last_page, per_page, total } }`
 * and root-level paginator `{ data: [...], current_page, last_page, per_page, total }`.
 */
export function normalizeLaravelPagination(payload) {
  const data = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload)
      ? payload
      : [];
  const metaSource = payload?.meta && typeof payload.meta === 'object' ? payload.meta : payload || {};

  const currentPage = Number(metaSource.current_page ?? 1);
  const perPage = Number(metaSource.per_page ?? (data.length || 10));
  const total = Number(metaSource.total ?? data.length);
  const lastPage = Number(
    metaSource.last_page ?? Math.max(1, Math.ceil(total / Math.max(1, perPage))),
  );

  return {
    data,
    meta: {
      currentPage,
      perPage,
      total,
      lastPage,
      from: metaSource.from ?? (total > 0 ? (currentPage - 1) * perPage + 1 : 0),
      to: metaSource.to ?? Math.min(total, currentPage * perPage),
    },
  };
}

export class ApiError extends Error {
  constructor(message, { status = 0, data = null, code = null, isTimeout = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.code = code;
    this.isTimeout = isTimeout;
    this.fieldErrors = status === 422 ? parseLaravelValidationErrors(data) : {};
    this.isValidationError = status === 422;
    this.isUnauthorized = status === 401;
    this.isForbidden = status === 403;
  }
}

let tokenProvider = () => {
  const session = getStorageItem(STORAGE_KEYS.AUTH_SESSION);
  return session?.access_token || null;
};

let contextHeadersProvider = () => {
  const ctx = getStorageItem(STORAGE_KEYS.WORKSPACE_CONTEXT);
  const headers = {};
  if (ctx?.fiscalYear) headers['X-Fiscal-Year'] = String(ctx.fiscalYear);
  if (ctx?.orgUnitId) headers['X-Org-Unit-Id'] = String(ctx.orgUnitId);
  return headers;
};

let refreshTokenHandler = null;
let unauthorizedHandler = null;
let refreshPromise = null;

export function setAuthTokenProvider(fn) {
  tokenProvider = fn;
}

export function setContextHeadersProvider(fn) {
  contextHeadersProvider = fn;
}

export function setRefreshTokenHandler(fn) {
  refreshTokenHandler = fn;
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function buildUrl(path, params, baseUrl = env.apiBaseUrl) {
  const base = (baseUrl || '').replace(/\/$/, '');
  const normalizedPath = /^https?:\/\//i.test(path)
    ? path
    : `${base}${path.startsWith('/') ? path : `/${path}`}`;

  if (!params || Object.keys(params).length === 0) {
    return normalizedPath;
  }

  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          search.append(`${key}[]`, String(item));
        }
      });
    } else {
      search.append(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `${normalizedPath}?${query}` : normalizedPath;
}

function combineAbortSignals(externalSignal, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;

  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    wasTimedOut: () => timedOut,
    cleanup: () => {
      if (timer) clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

async function runSingleFlightRefresh() {
  if (!refreshTokenHandler) return null;
  if (!refreshPromise) {
    refreshPromise = Promise.resolve()
      .then(() => refreshTokenHandler())
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function parseFilenameFromHeader(disposition, fallback = 'download') {
  if (!disposition) return fallback;
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const match = disposition.match(/filename="?([^";\n]+)"?/i);
  return match?.[1]?.trim() || fallback;
}

async function executeFetch(
  method,
  path,
  {
    params,
    body,
    headers = {},
    signal,
    timeoutMs = env.apiTimeoutMs,
    responseType = 'json',
    skipAuthRefresh = false,
    credentials = 'same-origin',
    baseUrl = env.apiBaseUrl,
  } = {},
  hasRetried = false,
) {
  const token = tokenProvider?.();
  const contextHeaders = contextHeadersProvider?.() || {};
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const finalHeaders = {
    Accept: responseType === 'blob' ? '*/*' : 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...contextHeaders,
    ...(!isFormData && body !== undefined
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const { signal: mergedSignal, wasTimedOut, cleanup } = combineAbortSignals(
    signal,
    timeoutMs,
  );

  let response;
  try {
    response = await fetch(buildUrl(path, params, baseUrl), {
      method,
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal: mergedSignal,
      credentials,
    });
  } catch (err) {
    cleanup();
    if (wasTimedOut()) {
      throw new ApiError('Request timed out. Please try again.', {
        status: 408,
        code: 'TIMEOUT',
        isTimeout: true,
      });
    }
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      err?.message || 'Tidak dapat terhubung ke server. Periksa koneksi Anda.',
      { status: 0, code: 'NETWORK_ERROR' },
    );
  } finally {
    cleanup();
  }

  // Single-flight 401 token refresh & transparent retry
  if (response.status === 401 && !skipAuthRefresh && !hasRetried) {
    if (refreshTokenHandler) {
      try {
        const refreshedToken = await runSingleFlightRefresh();
        if (refreshedToken) {
          return executeFetch(
            method,
            path,
            {
              params,
              body,
              headers,
              signal,
              timeoutMs,
              responseType,
              skipAuthRefresh: true,
              credentials,
              baseUrl,
            },
            true,
          );
        }
      } catch {
        // fall through to unauthorized handler
      }
    }
    unauthorizedHandler?.();
  }

  if (responseType === 'blob') {
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      let parsed = null;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = text;
      }
      const message =
        (parsed && typeof parsed === 'object' && (parsed.message || parsed.error)) ||
        `Download failed with status ${response.status}`;
      throw new ApiError(message, { status: response.status, data: parsed });
    }

    const blob = await response.blob();
    const filename = parseFilenameFromHeader(
      response.headers.get('content-disposition'),
      'download',
    );
    return { blob, filename, headers: response.headers };
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, { status: response.status, data });
  }

  return data;
}

export const apiClient = {
  get: (path, options) => executeFetch('GET', path, options),
  post: (path, body, options) => executeFetch('POST', path, { ...options, body }),
  put: (path, body, options) => executeFetch('PUT', path, { ...options, body }),
  patch: (path, body, options) => executeFetch('PATCH', path, { ...options, body }),
  delete: (path, options) => executeFetch('DELETE', path, options),

  /**
   * Streams a file (PDF/Excel/CSV) from Laravel and optionally triggers a browser download.
   */
  async download(path, { filename, triggerSave = true, ...options } = {}) {
    const result = await executeFetch('GET', path, {
      ...options,
      responseType: 'blob',
    });
    const finalName = filename || result.filename;

    if (triggerSave && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const objectUrl = window.URL.createObjectURL(result.blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = finalName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(objectUrl);
    }

    return { ...result, filename: finalName };
  },
};
