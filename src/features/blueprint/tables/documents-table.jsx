import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { format } from 'date-fns';
import {
  AlertCircle,
  ChevronDown,
  EllipsisVertical,
  Eye,
  Filter,
  Info,
  LoaderCircleIcon,
  Pencil,
  RotateCcw,
  Search,
  Trash,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Can, EmptyState, TableSkeleton } from '@/components/common';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input, InputWrapper } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { formatCurrency, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { MODULE_OPTIONS, STATUS_OPTIONS } from '../schemas/document.schema';

const MODULE_SHORT_LABELS = {
  simpeg: 'SIMPEG',
  perencanaan: 'Perencanaan',
  keuangan: 'Keuangan',
  sekretariat: 'Sekretariat',
};

const MODULE_VARIANT_MAP = {
  simpeg: 'info',
  perencanaan: 'primary',
  keuangan: 'success',
  sekretariat: 'warning',
};

function toIsoDate(date) {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Authentic Metronic DataGrid table modeled directly after
 * `store-inventory/pages/tables/product-list.jsx` & `inbound-stock.jsx`,
 * powered by server-side Laravel 13 + PostgreSQL API.
 */
export function DocumentsTable({
  rows = [],
  totalCount = 0,
  summary,
  pagination,
  onPaginationChange,
  sorting,
  onSortingChange,
  activeStatus = 'all',
  onStatusChange,
  selectedModules = [],
  onModulesChange,
  dateRange,
  onDateRangeChange,
  searchValue = '',
  onSearchChange,
  isLoading,
  isFetching,
  error,
  onRetry,
  onViewDetail,
  onEdit,
  onDelete,
}) {
  const [rowSelection, setRowSelection] = useState({});
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [tempDateRange, setTempDateRange] = useState(() => ({
    from: dateRange?.from ? new Date(dateRange.from) : undefined,
    to: dateRange?.to ? new Date(dateRange.to) : undefined,
  }));
  const inputRef = useRef(null);

  const byModule = summary?.byModule || {};

  const tabs = useMemo(() => {
    const byStatus = summary?.byStatus || {};
    return [
      { id: 'all', label: 'Semua', badge: byStatus.all ?? totalCount },
      { id: 'draft', label: 'Draft', badge: byStatus.draft ?? 0 },
      { id: 'submitted', label: 'Diajukan', badge: byStatus.submitted ?? 0 },
      { id: 'verified', label: 'Terverifikasi', badge: byStatus.verified ?? 0 },
      { id: 'approved', label: 'Disetujui', badge: byStatus.approved ?? 0 },
      { id: 'rejected', label: 'Ditolak', badge: byStatus.rejected ?? 0 },
    ];
  }, [summary, totalCount]);

  useEffect(() => {
    const selectedIds = Object.keys(rowSelection);
    if (selectedIds.length > 0) {
      toast.custom(
        (t) => (
          <Alert
            variant="mono"
            icon="success"
            close={true}
            onClose={() => toast.dismiss(t)}
          >
            <AlertIcon>
              <Info />
            </AlertIcon>
            <AlertTitle>
              {selectedIds.length} dokumen dipilih (ID: {selectedIds.join(', ')})
            </AlertTitle>
          </Alert>
        ),
        { duration: 4000 },
      );
    }
  }, [rowSelection]);

  const handleToggleModule = (modValue) => {
    const next = selectedModules.includes(modValue)
      ? selectedModules.filter((m) => m !== modValue)
      : [...selectedModules, modValue];
    onModulesChange?.(next);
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
        id: 'title',
        accessorKey: 'title',
        header: ({ column }) => (
          <DataGridColumnHeader title="Dokumen" column={column} />
        ),
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="flex flex-col gap-1 min-w-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => onViewDetail?.(doc.id)}
                    className="text-sm font-medium text-foreground hover:text-primary leading-3.5 text-left truncate"
                  >
                    {doc.title}
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{doc.title}</p>
                </TooltipContent>
              </Tooltip>
              <span className="text-xs text-muted-foreground uppercase">
                kode:{' '}
                <span className="text-xs font-medium text-secondary-foreground tabular-nums">
                  {doc.code}
                </span>
              </span>
            </div>
          );
        },
        enableSorting: true,
        size: 270,
      },
      {
        id: 'module',
        accessorKey: 'module',
        header: ({ column }) => (
          <DataGridColumnHeader title="Modul" column={column} />
        ),
        cell: ({ row }) => (
          <Badge
            variant={MODULE_VARIANT_MAP[row.original.module] || 'secondary'}
            appearance="light"
            className="whitespace-nowrap"
          >
            {MODULE_SHORT_LABELS[row.original.module] || row.original.module}
          </Badge>
        ),
        enableSorting: true,
        size: 120,
      },
      {
        id: 'org_unit',
        accessorFn: (row) => row.org_unit?.name || '-',
        header: ({ column }) => (
          <DataGridColumnHeader title="Unit Kerja" column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-foreground leading-tight">
              {row.original.org_unit?.short_name ||
                row.original.org_unit?.code ||
                '-'}
            </span>
            <span className="text-xs text-muted-foreground truncate max-w-[135px]">
              {row.original.org_unit?.name || ''}
            </span>
          </div>
        ),
        enableSorting: false,
        size: 145,
      },
      {
        id: 'document_date',
        accessorKey: 'document_date',
        header: ({ column }) => (
          <DataGridColumnHeader title="Tanggal" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-secondary-foreground tabular-nums whitespace-nowrap">
            {formatDate(row.original.document_date)}
          </span>
        ),
        enableSorting: true,
        size: 115,
      },
      {
        id: 'amount',
        accessorKey: 'amount',
        header: ({ column }) => (
          <DataGridColumnHeader title="Nominal" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm font-medium text-foreground tabular-nums whitespace-nowrap">
            {formatCurrency(row.original.amount)}
          </span>
        ),
        enableSorting: true,
        size: 145,
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: ({ column }) => (
          <DataGridColumnHeader title="Status" column={column} />
        ),
        cell: ({ row }) => {
          const st = STATUS_OPTIONS.find((s) => s.value === row.original.status);
          return (
            <Badge
              variant={st?.variant || 'secondary'}
              appearance="light"
              className="whitespace-nowrap"
            >
              {st?.label || row.original.status}
            </Badge>
          );
        },
        enableSorting: true,
        size: 115,
      },
      {
        id: 'actions',
        header: () => '',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const doc = row.original;
          const canEdit = ['draft', 'rejected'].includes(doc.status);
          const canDelete = doc.status !== 'approved';

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" mode="icon" size="sm">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="bottom">
                <DropdownMenuLabel>Aksi Dokumen</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onViewDetail?.(doc.id)}>
                  <Eye />
                  Detail & Persetujuan
                </DropdownMenuItem>
                {canEdit && (
                  <Can permission="documents.update">
                    <DropdownMenuItem onClick={() => onEdit?.(doc)}>
                      <Pencil />
                      Ubah Dokumen
                    </DropdownMenuItem>
                  </Can>
                )}
                {canDelete && (
                  <Can permission="documents.delete">
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete?.(doc)}
                    >
                      <Trash />
                      Hapus
                    </DropdownMenuItem>
                  </Can>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
        size: 52,
      },
    ],
    [onViewDetail, onEdit, onDelete],
  );

  const pageCount = Math.max(
    1,
    Math.ceil(totalCount / Math.max(1, pagination.pageSize)),
  );

  const table = useReactTable({
    data: rows,
    columns,
    pageCount,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    getRowId: (row) => String(row.id),
    state: {
      pagination,
      sorting,
      rowSelection,
    },
    onPaginationChange,
    onSortingChange,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
  });

  const parsedFrom = dateRange?.from ? new Date(dateRange.from) : undefined;
  const parsedTo = dateRange?.to ? new Date(dateRange.to) : undefined;

  return (
    <TooltipProvider>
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
          {/* Authentic Metronic CardHeader with Status Tabs (exact product-list.jsx pattern) */}
          <CardHeader className="py-3 flex-wrap gap-3">
            <Tabs
              value={activeStatus || 'all'}
              onValueChange={onStatusChange}
              className="m-0 p-0"
            >
              <TabsList className="h-auto p-0 bg-transparent border-b-0 rounded-none -ms-[3px]">
                <div className="flex items-center gap-0.5 flex-wrap">
                  {tabs.map((tab) => {
                    const isActive = (activeStatus || 'all') === tab.id;
                    return (
                      <TabsTrigger
                        key={tab.id}
                        value={tab.id}
                        className={cn(
                          'relative text-foreground px-1.5 hover:text-primary data-[state=active]:text-primary data-[state=active]:shadow-none',
                          isActive ? 'font-medium' : 'font-normal',
                        )}
                      >
                        <div className="flex items-center gap-1.5">
                          {tab.label}
                          <Badge
                            size="sm"
                            variant={isActive ? 'primary' : 'outline'}
                            appearance="outline"
                            className={cn(
                              'rounded-full tabular-nums',
                              isActive ? '' : 'bg-muted/60',
                            )}
                          >
                            {tab.badge}
                          </Badge>
                        </div>
                        {isActive && (
                          <div className="absolute bottom-0 left-0 right-0 h-px bg-primary -mb-[14px]" />
                        )}
                      </TabsTrigger>
                    );
                  })}
                </div>
              </TabsList>
            </Tabs>

            <CardToolbar className="flex items-center gap-2 shrink-0 flex-wrap">
              {isFetching && !isLoading && (
                <LoaderCircleIcon className="size-4 animate-spin text-muted-foreground" />
              )}

              {/* Search */}
              <div className="w-full sm:w-[165px]">
                <InputWrapper>
                  <Search />
                  <Input
                    ref={inputRef}
                    placeholder="Cari dokumen..."
                    value={searchValue}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                  />
                  {searchValue !== '' && (
                    <Button
                      type="button"
                      onClick={() => {
                        onSearchChange?.('');
                        inputRef.current?.focus();
                      }}
                      variant="dim"
                      className="-me-4"
                    >
                      <X size={16} />
                    </Button>
                  )}
                </InputWrapper>
              </div>

              {/* Module Faceted Popover Filter (exact inbound-stock.jsx pattern) */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="relative">
                    Modul
                    {selectedModules.length > 0 && (
                      <Badge variant="outline" size="sm">
                        {selectedModules.length}
                      </Badge>
                    )}
                    <ChevronDown className="size-4 opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-60 p-0" align="end">
                  <Command>
                    <CommandInput placeholder="Cari modul..." />
                    <CommandList>
                      <CommandEmpty>Modul tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        {MODULE_OPTIONS.map((mod) => {
                          const checked = selectedModules.includes(mod.value);
                          return (
                            <CommandItem
                              key={mod.value}
                              value={mod.label}
                              className="flex items-center gap-2.5 bg-transparent!"
                              onSelect={() => handleToggleModule(mod.value)}
                            >
                              <Checkbox
                                id={`mod-${mod.value}`}
                                checked={checked}
                                onCheckedChange={() =>
                                  handleToggleModule(mod.value)
                                }
                                size="sm"
                              />
                              <Label
                                htmlFor={`mod-${mod.value}`}
                                className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                              >
                                <Badge
                                  variant={
                                    MODULE_VARIANT_MAP[mod.value] || 'secondary'
                                  }
                                  appearance="light"
                                >
                                  {mod.label}
                                </Badge>
                                <span className="text-muted-foreground font-semibold me-1 tabular-nums">
                                  {byModule[mod.value] ?? 0}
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

              {/* Date Range Popover Filter (exact inbound-stock.jsx pattern) */}
              <Popover
                open={isDatePickerOpen}
                onOpenChange={(open) => {
                  if (open) {
                    setTempDateRange({ from: parsedFrom, to: parsedTo });
                  }
                  setIsDatePickerOpen(open);
                }}
              >
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline">
                    {parsedFrom ? (
                      parsedTo ? (
                        <>
                          {format(parsedFrom, 'dd MMM')} -{' '}
                          {format(parsedTo, 'dd MMM yyyy')}
                        </>
                      ) : (
                        format(parsedFrom, 'dd MMM yyyy')
                      )
                    ) : (
                      <span>Tanggal</span>
                    )}
                    <ChevronDown className="size-4 opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    autoFocus
                    mode="range"
                    numberOfMonths={2}
                    showOutsideDays={false}
                    selected={tempDateRange}
                    onSelect={(selected) =>
                      setTempDateRange({
                        from: selected?.from,
                        to: selected?.to,
                      })
                    }
                  />
                  <div className="flex items-center justify-between border-t border-border p-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setTempDateRange({ from: undefined, to: undefined });
                        onDateRangeChange?.({ from: '', to: '' });
                        setIsDatePickerOpen(false);
                      }}
                    >
                      Reset
                    </Button>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsDatePickerOpen(false)}
                      >
                        Batal
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          onDateRangeChange?.({
                            from: toIsoDate(tempDateRange?.from),
                            to: toIsoDate(tempDateRange?.to),
                          });
                          setIsDatePickerOpen(false);
                        }}
                      >
                        Terapkan
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {/* Column Visibility */}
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
            {error ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 px-5 text-center">
                <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <AlertCircle className="size-5" />
                </div>
                <div className="space-y-1 max-w-md">
                  <p className="text-sm font-medium text-foreground">
                    Gagal memuat data dari Laravel API
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {error?.message || 'Periksa koneksi server backend.'}
                  </p>
                </div>
                {onRetry && (
                  <Button variant="outline" size="sm" onClick={onRetry}>
                    <RotateCcw className="size-3.5" />
                    Coba Lagi
                  </Button>
                )}
              </div>
            ) : isLoading ? (
              <TableSkeleton rows={6} columns={6} />
            ) : rows.length === 0 ? (
              <div className="py-10 px-5">
                <EmptyState
                  title="Belum ada dokumen ditemukan"
                  description="Sesuaikan filter Tahun Anggaran, OPD, Modul, atau buat dokumen baru."
                />
              </div>
            ) : (
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </CardTable>

          {!error && !isLoading && totalCount > 0 && (
            <CardFooter>
              <DataGridPagination />
            </CardFooter>
          )}
        </Card>
      </DataGrid>
    </TooltipProvider>
  );
}
