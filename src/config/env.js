/**
 * Validated runtime environment configuration.
 * Centralizes all VITE_* variables with safe defaults and startup checks.
 */
function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
}

function parseNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const rawAuthMode = (import.meta.env.VITE_AUTH_MODE || 'demo').toLowerCase();
const authMode = rawAuthMode === 'laravel' ? 'laravel' : 'demo';

export const env = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME || 'Metronic - Store Inventory',
  authMode,
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, ''),
  apiTimeoutMs: parseNumber(import.meta.env.VITE_API_TIMEOUT_MS, 30_000),
  defaultFiscalYear: parseNumber(
    import.meta.env.VITE_DEFAULT_FISCAL_YEAR,
    new Date().getFullYear(),
  ),
  enableQueryDevtools: parseBoolean(
    import.meta.env.VITE_ENABLE_QUERY_DEVTOOLS,
    false,
  ),
  isDev: Boolean(import.meta.env.DEV),
  isProd: Boolean(import.meta.env.PROD),
});

if (env.isProd && env.authMode === 'laravel' && !import.meta.env.VITE_API_BASE_URL) {
  console.warn(
    '[env] VITE_API_BASE_URL is not configured for production Laravel mode. Falling back to "/api/v1".',
  );
}
