import { useEffect, useState } from 'react';

/**
 * Debounces a fast-changing value (e.g. search input for server-side DataTable queries).
 */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
