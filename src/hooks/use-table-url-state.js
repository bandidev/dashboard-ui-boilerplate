import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Syncs server-side DataTable pagination, sorting, search, and custom filters
 * directly with URL search params (`?page=1&per_page=10&search=...&status=...`).
 * Preserves filters across browser refreshes and shareable deep links.
 */
export function useTableUrlState({
  defaultPageSize = 10,
  defaultSortBy = '',
  defaultSortDir = 'desc',
  filterKeys = [],
} = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const perPage = Math.max(
    1,
    Number(searchParams.get('per_page')) || defaultPageSize,
  );
  const search = searchParams.get('search') || '';
  const sortBy = searchParams.get('sort_by') || defaultSortBy;
  const sortDir = searchParams.get('sort_dir') || defaultSortDir;

  const filters = useMemo(() => {
    const acc = {};
    filterKeys.forEach((key) => {
      acc[key] = searchParams.get(key) || '';
    });
    return acc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, filterKeys.join(',')]);

  const pagination = useMemo(
    () => ({ pageIndex: page - 1, pageSize: perPage }),
    [page, perPage],
  );

  const sorting = useMemo(
    () => (sortBy ? [{ id: sortBy, desc: sortDir !== 'asc' }] : []),
    [sortBy, sortDir],
  );

  const patchParams = useCallback(
    (updates, { resetPage = false } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([key, value]) => {
            if (value === undefined || value === null || value === '') {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });
          if (resetPage) {
            next.delete('page');
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setPagination = useCallback(
    (updater) => {
      const next =
        typeof updater === 'function' ? updater(pagination) : updater;
      patchParams({
        page: next.pageIndex + 1 > 1 ? next.pageIndex + 1 : '',
        per_page: next.pageSize !== defaultPageSize ? next.pageSize : '',
      });
    },
    [pagination, defaultPageSize, patchParams],
  );

  const setSorting = useCallback(
    (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater;
      const first = next?.[0];
      patchParams(
        {
          sort_by: first?.id || '',
          sort_dir: first ? (first.desc ? 'desc' : 'asc') : '',
        },
        { resetPage: true },
      );
    },
    [sorting, patchParams],
  );

  const setSearch = useCallback(
    (value) => patchParams({ search: value }, { resetPage: true }),
    [patchParams],
  );

  const setFilter = useCallback(
    (key, value) => patchParams({ [key]: value }, { resetPage: true }),
    [patchParams],
  );

  const resetAll = useCallback(() => {
    const cleared = { page: '', search: '' };
    filterKeys.forEach((key) => {
      cleared[key] = '';
    });
    patchParams(cleared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patchParams, filterKeys.join(',')]);

  const queryParams = useMemo(() => {
    const params = {
      page,
      per_page: perPage,
    };
    if (search) params.search = search;
    if (sortBy) {
      params.sort_by = sortBy;
      params.sort_dir = sortDir;
    }
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    return params;
  }, [page, perPage, search, sortBy, sortDir, filters]);

  const activeFilterCount = useMemo(() => {
    let count = search ? 1 : 0;
    Object.values(filters).forEach((v) => {
      if (v) count += 1;
    });
    return count;
  }, [search, filters]);

  return {
    page,
    perPage,
    search,
    sortBy,
    sortDir,
    filters,
    pagination,
    sorting,
    queryParams,
    activeFilterCount,
    setPagination,
    setSorting,
    setSearch,
    setFilter,
    resetAll,
  };
}
