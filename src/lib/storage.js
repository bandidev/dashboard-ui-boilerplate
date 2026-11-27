export const STORAGE_KEYS = {
  AUTH_SESSION: 'app_auth_session',
  THEME: 'app-theme',
  WORKSPACE_CONTEXT: 'app_workspace_context',
};

export function getStorageItem(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function setStorageItem(key, value) {
  try {
    if (value === undefined || value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function removeStorageItem(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}
