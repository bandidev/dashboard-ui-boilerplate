import { useEffect, useMemo, useState } from 'react';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { AlertCircle, LoaderCircleIcon, RotateCcw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardTitle,
  CardToolbar,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { Input, InputWrapper } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { EmptyState } from './empty-state';
import { TableSkeleton } from './page-skeleton';

/**
 * Reusable enterprise DataTable built on @tanstack/react-table + DataGrid.
 * Supports BOTH:
 * - `mode="client"` (default): in-memory search, sort, pagination
 * - `mode="server"`: manual pagination/sorting synced with Laravel + TanStack Query + URL params
 */
export function DataTable({
  mode = 'client',
  title,
  columns,
  data = [],
  totalCount,
  pageSize = 10,
  initialSorting = [],
  // Controlled server-mode state
  pagination: controlledPagination,
  onPaginationChange,
  sorting: controlledSorting,
  onSortingChange,
  searchValue: controlledSearch,
  onSearchChange,
  // UX states
  isLoading = false,
  isFetching = false,
  error = null,
  onRetry,
  emptyTitle = 'Belum ada data',
  emptyDescription = 'Data tidak ditemukan atau belum tersedia untuk filter yang dipilih.',
  emptyAction,
  // Toolbar options
  searchable = true,
  searchPlaceholder = 'Search...',
  searchKeys,
  toolbarLeft,
  toolbarActions,
  headerContent,
  onRowSelectionChange,
  getRowId = (row, index) => String(row?.id ?? index),
  tableLayout = {
    columnsPinnable: true,
    columnsMovable: true,
    columnsVisibility: true,
    cellBorder: true,
  },
}) {
  const isServer = mode === 'server';

  const [internalSearch, setInternalSearch] = useState('');
  const [internalPagination, setInternalPagination] = useState({
    pageIndex: 0,
    pageSize,
  });
  const [internalSorting, setInternalSorting] = useState(initialSorting);
  const [rowSelection, setRowSelection] = useState({});

  const searchQuery =
    controlledSearch !== undefined ? controlledSearch : internalSearch;
  const pagination = controlledPagination ?? internalPagination;
  const sorting = controlledSorting ?? internalSorting;

  const handleSearchChange = (nextValue) => {
    if (onSearchChange) {
      onSearchChange(nextValue);
    } else {
      setInternalSearch(nextValue);
      setInternalPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  };

  useEffect(() => {
    onRowSelectionChange?.(Object.keys(rowSelection));
  }, [rowSelection, onRowSelectionChange]);

  const filteredData = useMemo(() => {
    if (isServer) return data;
    const query = searchQuery.trim().toLowerCase();
    if (!query) return data;

    return data.filter((row) => {
      const keys = searchKeys?.length ? searchKeys : Object.keys(row || {});
      return keys.some((key) => {
        const value = row?.[key];
        if (value == null) return false;
        if (typeof value === 'object') {
          return JSON.stringify(value).toLowerCase().includes(query);
        }
        return String(value).toLowerCase().includes(query);
      });
    });
  }, [isServer, data, searchQuery, searchKeys]);

  const recordCount = isServer
    ? Number(totalCount ?? data.length)
    : filteredData.length;

  const pageCount = Math.max(
    1,
    Math.ceil(recordCount / Math.max(1, pagination.pageSize)),
  );

  const table = useReactTable({
    columns,
    data: filteredData,
    pageCount,
    manualPagination: isServer,
    manualSorting: isServer,
    manualFiltering: isServer,
    getRowId,
    state: { pagination, sorting, rowSelection },
    onPaginationChange: onPaginationChange || setInternalPagination,
    onSortingChange: onSortingChange || setInternalSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    ...(isServer
      ? {}
      : {
          getFilteredRowModel: getFilteredRowModel(),
          getPaginationRowModel: getPaginationRowModel(),
          getSortedRowModel: getSortedRowModel(),
        }),
  });

  const showHeader = Boolean(
    title || searchable || toolbarLeft || toolbarActions || headerContent,
  );

  return (
    <DataGrid
      table={table}
      recordCount={recordCount}
      isLoading={isLoading}
      tableLayout={tableLayout}
    >
      <Card>
        {showHeader && (
          <CardHeader className="py-3.5 gap-3">
            {headerContent ? (
              <div className="w-full">{headerContent}</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  {title && <CardTitle>{title}</CardTitle>}
                  {toolbarLeft}
                </div>
                <CardToolbar className="flex-wrap">
                  {isFetching && !isLoading && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <LoaderCircleIcon className="size-3.5 animate-spin" />
                      Memuat...
                    </span>
                  )}
                  {searchable && (
                    <div className="w-full sm:w-[220px]">
                      <InputWrapper>
                        <Search />
                        <Input
                          placeholder={searchPlaceholder}
                          value={searchQuery}
                          onChange={(e) => handleSearchChange(e.target.value)}
                        />
                        {searchQuery !== '' && (
                          <Button
                            type="button"
                            onClick={() => handleSearchChange('')}
                            variant="dim"
                            className="-me-4"
                            aria-label="Clear search"
                          >
                            <X size={16} />
                          </Button>
                        )}
                      </InputWrapper>
                    </div>
                  )}
                  {toolbarActions}
                </CardToolbar>
              </>
            )}
          </CardHeader>
        )}

        <CardTable>
          {error ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 px-5 text-center">
              <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertCircle className="size-5" />
              </div>
              <div className="space-y-1 max-w-md">
                <p className="text-sm font-medium text-foreground">
                  Gagal memuat data
                </p>
                <p className="text-xs text-muted-foreground">
                  {error?.message || 'Terjadi kesalahan saat menghubungi server.'}
                </p>
              </div>
              {onRetry && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRetry}
                >
                  <RotateCcw className="size-3.5" />
                  Coba Lagi
                </Button>
              )}
            </div>
          ) : isLoading ? (
            <TableSkeleton
              rows={Math.min(pagination.pageSize, 6)}
              columns={Math.min(columns.length, 6)}
            />
          ) : filteredData.length === 0 ? (
            <div className="py-10 px-5">
              <EmptyState
                title={emptyTitle}
                description={emptyDescription}
                action={emptyAction}
              />
            </div>
          ) : (
            <ScrollArea>
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          )}
        </CardTable>

        {!error && !isLoading && recordCount > 0 && (
          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        )}
      </Card>
    </DataGrid>
  );
}
