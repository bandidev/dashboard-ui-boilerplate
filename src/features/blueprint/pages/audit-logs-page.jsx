import { useMemo, useRef, useState } from 'react';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileEdit,
  Filter,
  KeyRound,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { Can, EmptyState, TableSkeleton } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardToolbar,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import {
  DataGridTable,
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from '@/components/ui/data-grid-table';
import { Input, InputWrapper } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useDebounce } from '@/hooks/use-debounce';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { exportToCsv, formatDateTime } from '@/lib/format';
import { AuditLogDetailSheet } from '../components/audit-log-detail-sheet';
import { useAuditLogsQuery } from '../hooks/use-documents';

function getActionMeta(action) {
  if (action?.includes('deleted') || action?.includes('revoked')) {
    return {
      icon: <Trash2 size={16} className="text-destructive shrink-0" />,
      variant: 'destructive',
    };
  }
  if (action?.startsWith('rbac.user.')) {
    return {
      icon: <UserCog size={16} className="text-violet-500 shrink-0" />,
      variant: 'info',
    };
  }
  if (action?.startsWith('rbac.')) {
    return {
      icon: <ShieldCheck size={16} className="text-blue-500 shrink-0" />,
      variant: 'primary',
    };
  }
  if (action?.includes('approved')) {
    return {
      icon: <CheckCircle2 size={16} className="text-green-500 shrink-0" />,
      variant: 'success',
    };
  }
  if (action?.includes('verified')) {
    return {
      icon: <ShieldCheck size={16} className="text-blue-500 shrink-0" />,
      variant: 'info',
    };
  }
  if (action?.includes('rejected')) {
    return {
      icon: <ShieldAlert size={16} className="text-destructive shrink-0" />,
      variant: 'destructive',
    };
  }
  if (action?.includes('submitted')) {
    return {
      icon: <Send size={16} className="text-primary shrink-0" />,
      variant: 'primary',
    };
  }
  if (action?.startsWith('auth.')) {
    return {
      icon: <KeyRound size={16} className="text-yellow-500 shrink-0" />,
      variant: 'warning',
    };
  }
  return {
    icon: <FileEdit size={16} className="text-muted-foreground shrink-0" />,
    variant: 'secondary',
  };
}

/**
 * Authentic Metronic Audit Log table aligned strictly with `DESIGN.md`
 * and `store-inventory/pages/tables/customer-list.jsx`.
 */
export function BlueprintAuditLogsPage() {
  useDocumentTitle('Audit Log Aktivitas');

  const inputRef = useRef(null);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActions, setSelectedActions] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 250);

  const queryParams = useMemo(
    () => ({
      page: pagination.pageIndex + 1,
      per_page: pagination.pageSize,
      search: debouncedSearch || undefined,
      action: selectedActions.length > 0 ? selectedActions.join(',') : undefined,
    }),
    [pagination, debouncedSearch, selectedActions],
  );

  const { data: response, isLoading } = useAuditLogsQuery(queryParams);
  const rows = response?.data || [];
  const totalCount = response?.meta?.total || 0;
  const actionCounts = response?.actionCounts || {};

  const handleToggleAction = (checked, action) => {
    setSelectedActions((prev) =>
      checked ? [...prev, action] : prev.filter((a) => a !== action),
    );
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const handleExportCsv = () => {
    exportToCsv(
      rows,
      [
        { header: 'ID', key: 'id' },
        { header: 'Waktu', accessor: (log) => formatDateTime(log.created_at) },
        { header: 'Aktivitas', key: 'action' },
        { header: 'Pengguna', accessor: (log) => log.user?.name || 'Sistem' },
        { header: 'Email', accessor: (log) => log.user?.email || '-' },
        {
          header: 'Objek',
          accessor: (log) =>
            log.auditable_type
              ? `${log.auditable_type} #${log.auditable_id}`
              : '-',
        },
        { header: 'IP', accessor: (log) => log.ip_address || '-' },
      ],
      'audit-log-aktivitas.csv',
    );
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: 'id',
        header: () => <DataGridTableRowSelectAll />,
        cell: ({ row }) => <DataGridTableRowSelect row={row} />,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        size: 44,
      },
      {
        id: 'created_at',
        accessorKey: 'created_at',
        header: ({ column }) => (
          <DataGridColumnHeader title="Waktu" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm font-normal text-secondary-foreground tabular-nums whitespace-nowrap">
            {formatDateTime(row.original.created_at)}
          </span>
        ),
        enableSorting: false,
        size: 170,
      },
      {
        id: 'action',
        accessorKey: 'action',
        header: ({ column }) => (
          <DataGridColumnHeader title="Aktivitas" column={column} />
        ),
        cell: ({ row }) => {
          const meta = getActionMeta(row.original.action);
          return (
            <button
              type="button"
              onClick={() => setSelectedLog(row.original)}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
            >
              {meta.icon}
              <Badge variant={meta.variant} appearance="light" className="whitespace-nowrap">
                {row.original.action}
              </Badge>
            </button>
          );
        },
        enableSorting: false,
        size: 220,
      },
      {
        id: 'user',
        accessorFn: (row) => row.user?.name || 'Sistem',
        header: ({ column }) => (
          <DataGridColumnHeader title="Pengguna" column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground leading-3.5">
              {row.original.user?.name || 'Sistem'}
            </span>
            <span className="text-xs text-muted-foreground">
              {row.original.user?.email || '-'}
            </span>
          </div>
        ),
        enableSorting: false,
        size: 205,
      },
      {
        id: 'auditable',
        accessorFn: (row) => row.auditable_type || '-',
        header: ({ column }) => (
          <DataGridColumnHeader title="Objek" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm font-normal text-secondary-foreground whitespace-nowrap">
            {row.original.auditable_type
              ? `${row.original.auditable_type} #${row.original.auditable_id}`
              : '-'}
          </span>
        ),
        enableSorting: false,
        size: 165,
      },
      {
        id: 'ip_address',
        accessorKey: 'ip_address',
        header: ({ column }) => (
          <DataGridColumnHeader title="Alamat IP" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm font-normal text-secondary-foreground tabular-nums whitespace-nowrap">
            {row.original.ip_address || '-'}
          </span>
        ),
        enableSorting: false,
        size: 120,
      },
      {
        id: 'diff',
        header: () => '',
        enableSorting: false,
        enableHiding: false,
        size: 86,
        cell: ({ row }) => {
          const hasDiff = Boolean(
            row.original.old_values || row.original.new_values,
          );
          return (
            <Button
              size="sm"
              variant={hasDiff ? 'outline' : 'ghost'}
              onClick={() => setSelectedLog(row.original)}
            >
              <Eye className="size-3.5" />
              {hasDiff ? 'Diff' : 'Detail'}
            </Button>
          );
        },
      },
    ],
    [],
  );

  const table = useReactTable({
    data: rows,
    columns,
    pageCount: Math.max(1, Math.ceil(totalCount / pagination.pageSize)),
    manualPagination: true,
    getRowId: (row) => String(row.id),
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="container-fluid space-y-5 lg:space-y-7.5">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            Audit Log Aktivitas
          </h1>
          <span className="text-sm text-muted-foreground">
            Rekaman jejak audit real-time dari tabel PostgreSQL{' '}
            <code>audit_logs</code> (jsonb) beserta diff perubahan RBAC &
            dokumen.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Can permission="audit.logs.export">
            <Button
              variant="outline"
              className="gap-2"
              disabled={rows.length === 0}
              onClick={handleExportCsv}
            >
              <Download className="h-4 w-4" />
              Ekspor CSV
            </Button>
          </Can>
        </div>
      </div>

      <DataGrid
        table={table}
        recordCount={totalCount}
        isLoading={isLoading}
        tableLayout={{
          columnsPinnable: true,
          columnsMovable: true,
          columnsVisibility: true,
          cellBorder: true,
        }}
      >
        <Card>
          <CardHeader className="py-3 flex-wrap gap-3">
            <h3 className="text-base font-semibold text-foreground leading-none">
              Jejak Aktivitas ({totalCount})
            </h3>

            <CardToolbar className="flex items-center gap-2 shrink-0 flex-wrap">
              <div className="w-full sm:w-[200px]">
                <InputWrapper>
                  <Search />
                  <Input
                    ref={inputRef}
                    placeholder="Cari log..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                    }}
                  />
                  {searchQuery !== '' && (
                    <Button
                      type="button"
                      variant="dim"
                      className="-me-4"
                      onClick={() => {
                        setSearchQuery('');
                        inputRef.current?.focus();
                      }}
                    >
                      <X size={16} />
                    </Button>
                  )}
                </InputWrapper>
              </div>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    Aktivitas
                    {selectedActions.length > 0 && (
                      <Badge variant="outline" size="sm">
                        {selectedActions.length}
                      </Badge>
                    )}
                    <ChevronDown className="size-4 opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-0" align="end">
                  <Command>
                    <CommandInput placeholder="Cari aktivitas..." />
                    <CommandList>
                      <CommandEmpty>Aktivitas tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        {Object.entries(actionCounts).map(([action, count]) => {
                          const checked = selectedActions.includes(action);
                          return (
                            <CommandItem
                              key={action}
                              value={action}
                              className="flex items-center gap-2.5 bg-transparent!"
                              onSelect={() =>
                                handleToggleAction(!checked, action)
                              }
                            >
                              <Checkbox
                                id={`log-${action}`}
                                checked={checked}
                                onCheckedChange={(val) =>
                                  handleToggleAction(val === true, action)
                                }
                                size="sm"
                              />
                              <Label
                                htmlFor={`log-${action}`}
                                className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                              >
                                <span className="truncate">{action}</span>
                                <span className="text-muted-foreground font-semibold me-1 tabular-nums">
                                  {count}
                                </span>
                              </Label>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              <DataGridColumnVisibility
                table={table}
                trigger={
                  <Button variant="outline">
                    <Filter className="size-3.5" />
                    Kolom
                  </Button>
                }
              />
            </CardToolbar>
          </CardHeader>

          <CardTable>
            {isLoading ? (
              <TableSkeleton rows={6} columns={6} />
            ) : rows.length === 0 ? (
              <div className="py-10 px-5">
                <EmptyState
                  title="Belum ada aktivitas tercatat"
                  description="Setiap login, perubahan RBAC, dan persetujuan dokumen akan otomatis masuk ke sini."
                />
              </div>
            ) : (
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </CardTable>

          {!isLoading && totalCount > 0 && (
            <CardFooter>
              <DataGridPagination />
            </CardFooter>
          )}
        </Card>
      </DataGrid>

      <AuditLogDetailSheet
        open={Boolean(selectedLog)}
        onOpenChange={(open) => !open && setSelectedLog(null)}
        log={selectedLog}
        actionMeta={selectedLog ? getActionMeta(selectedLog.action) : null}
      />
    </div>
  );
}
