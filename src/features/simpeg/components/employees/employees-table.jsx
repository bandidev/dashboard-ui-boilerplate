import { useMemo, useRef, useState } from 'react';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import {
  AlertCircle,
  ChevronDown,
  EllipsisVertical,
  Eye,
  Filter,
  LoaderCircleIcon,
  Pencil,
  RotateCcw,
  Search,
  Trash,
  X,
} from 'lucide-react';
import { Can, EmptyState, TableSkeleton } from '@/components/common';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import {
  CATEGORY_META,
  EMPLOYMENT_STATUS_OPTIONS,
  formatNip,
  STATUS_META,
} from '../../schemas/simpeg.schema';

/**
 * Authentic Metronic DataGrid table modeled after `store-inventory/pages/tables/product-list.jsx`,
 * `customer-list.jsx`, and `metronic-950/team-info/members.tsx`.
 */
export function EmployeesTable({
  rows = [],
  totalCount = 0,
  summary,
  orgUnits = [],
  pagination,
  onPaginationChange,
  sorting,
  onSortingChange,
  activeCategory = 'all',
  onCategoryChange,
  selectedOrgUnits = [],
  onOrgUnitsChange,
  selectedStatuses = [],
  onStatusesChange,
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
  const inputRef = useRef(null);

  const byCategory = summary?.byCategory || {};
  const byStatus = summary?.byStatus || {};
  const byOrgUnit = summary?.byOrgUnit || {};

  const tabs = useMemo(
    () => [
      { id: 'all', label: 'Semua', badge: byCategory.all ?? totalCount },
      { id: 'pns', label: 'PNS', badge: byCategory.pns ?? 0 },
      { id: 'pppk', label: 'PPPK', badge: byCategory.pppk ?? 0 },
      {
        id: 'pppk_paruh_waktu',
        label: 'PPPK Paruh Waktu',
        badge: byCategory.pppk_paruh_waktu ?? 0,
      },
      { id: 'blud', label: 'BLUD', badge: byCategory.blud ?? 0 },
    ],
    [byCategory, totalCount],
  );

  const toggleItem = (list, val, cb) => {
    const next = list.includes(val)
      ? list.filter((x) => x !== val)
      : [...list, val];
    cb?.(next);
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
        size: 40,
      },
      {
        id: 'full_name',
        accessorKey: 'full_name',
        header: ({ column }) => (
          <DataGridColumnHeader title="Pegawai" column={column} />
        ),
        cell: ({ row }) => {
          const emp = row.original;
          const initials = emp.full_name
            .split(' ')
            .slice(0, 2)
            .map((w) => w[0])
            .join('')
            .toUpperCase();
          return (
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="size-9 shrink-0">
                <AvatarImage
                  src={toAbsoluteUrl(emp.avatar_url)}
                  alt={emp.display_name}
                />
                <AvatarFallback className="text-xs font-medium">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col gap-0.5 min-w-0">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => onViewDetail?.(emp.id)}
                      className="text-sm font-medium text-mono hover:text-primary leading-snug text-left truncate"
                    >
                      {emp.display_name}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{emp.display_name}</p>
                  </TooltipContent>
                </Tooltip>
                <span className="text-xs font-normal text-secondary-foreground/80 tabular-nums leading-tight truncate">
                  {formatNip(emp.identifier)}
                </span>
              </div>
            </div>
          );
        },
        enableSorting: true,
        size: 240,
      },
      {
        id: 'category',
        accessorKey: 'category',
        header: ({ column }) => (
          <DataGridColumnHeader title="Kategori" column={column} />
        ),
        cell: ({ row }) => {
          const emp = row.original;
          const cat = CATEGORY_META[emp.category];
          let sub = '';
          let tooltipDesc = cat?.label || emp.category;
          if (emp.category === 'pns') {
            if (emp.pns_status === 'cpns') {
              sub = 'CPNS';
              tooltipDesc = 'Calon Pegawai Negeri Sipil (CPNS)';
            } else {
              tooltipDesc = 'Pegawai Negeri Sipil (ASN Tetap)';
            }
          } else if (emp.category === 'pppk_paruh_waktu') {
            sub = emp.work_hours_per_week
              ? `${emp.work_hours_per_week} jam/mgg`
              : 'Paruh Waktu';
            tooltipDesc = `PPPK Paruh Waktu (${sub})`;
          } else if (emp.category === 'blud') {
            if (emp.blud_employment_type === 'kontrak_pkwt') {
              sub = 'PKWT';
              tooltipDesc = 'Pegawai BLUD Kontrak (PKWT)';
            } else {
              tooltipDesc = 'Pegawai Tetap Non-ASN BLUD';
            }
          } else {
            tooltipDesc = 'PPPK Penuh Waktu';
          }

          return (
            <div className="flex flex-col gap-1 items-start">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    variant={cat?.variant || 'secondary'}
                    appearance="light"
                    className="whitespace-nowrap"
                  >
                    {cat?.shortLabel || emp.category}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{tooltipDesc}</p>
                </TooltipContent>
              </Tooltip>
              {sub && (
                <span className="text-xs font-normal text-muted-foreground leading-tight whitespace-nowrap">
                  {sub}
                </span>
              )}
            </div>
          );
        },
        enableSorting: true,
        size: 132,
      },
      {
        id: 'position_title',
        accessorKey: 'position_title',
        header: ({ column }) => (
          <DataGridColumnHeader title="Jabatan & Golongan" column={column} />
        ),
        cell: ({ row }) => {
          const emp = row.original;
          const subtitle = emp.rank
            ? emp.rank.label
            : emp.work_unit_detail || 'Non-Golongan';
          return (
            <div className="flex flex-col gap-0.5 min-w-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-sm font-normal text-foreground leading-snug truncate max-w-[186px]">
                    {emp.position_title}
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="font-medium">{emp.position_title}</p>
                  <p className="text-xs opacity-80">{subtitle}</p>
                </TooltipContent>
              </Tooltip>
              <span className="text-xs font-normal text-muted-foreground leading-tight truncate max-w-[186px]">
                {subtitle}
              </span>
            </div>
          );
        },
        enableSorting: true,
        size: 200,
      },
      {
        id: 'org_unit',
        accessorFn: (row) => row.org_unit?.name || '-',
        header: ({ column }) => (
          <DataGridColumnHeader title="Unit Kerja" column={column} />
        ),
        cell: ({ row }) => {
          const shortLabel =
            row.original.org_unit?.short_name ||
            row.original.org_unit?.code ||
            '-';
          const fullName = row.original.org_unit?.name || shortLabel;
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-sm font-normal text-foreground leading-none whitespace-nowrap">
                  {shortLabel}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>{fullName}</p>
              </TooltipContent>
            </Tooltip>
          );
        },
        enableSorting: false,
        size: 98,
      },
      {
        id: 'contract_end_date',
        accessorKey: 'contract_end_date',
        header: ({ column }) => (
          <DataGridColumnHeader title="Kontrak / BUP" column={column} />
        ),
        cell: ({ row }) => {
          const emp = row.original;
          if (emp.category === 'pns') {
            return (
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-normal text-secondary-foreground tabular-nums leading-snug whitespace-nowrap">
                  {emp.retirement_date
                    ? formatDate(emp.retirement_date)
                    : '-'}
                </span>
                <span className="text-xs font-normal text-muted-foreground leading-tight whitespace-nowrap">
                  BUP {emp.bup_age || 58} thn
                </span>
              </div>
            );
          }

          if (!emp.contract_end_date) {
            return (
              <span className="text-sm font-normal text-secondary-foreground leading-none whitespace-nowrap">
                Tetap BLUD
              </span>
            );
          }

          const cs = emp.contract_status;
          const urgencyTone =
            cs?.urgency === 'critical' || cs?.urgency === 'expired'
              ? 'text-destructive font-medium'
              : cs?.urgency === 'warning'
                ? 'text-yellow-600 dark:text-yellow-400 font-medium'
                : 'text-muted-foreground font-normal';

          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-normal text-secondary-foreground tabular-nums leading-snug whitespace-nowrap">
                {formatDate(emp.contract_end_date)}
              </span>
              {cs?.label && (
                <span
                  className={cn(
                    'text-xs leading-tight whitespace-nowrap',
                    urgencyTone,
                  )}
                >
                  {cs.label}
                </span>
              )}
            </div>
          );
        },
        enableSorting: true,
        size: 114,
      },
      {
        id: 'base_salary',
        accessorKey: 'base_salary',
        header: ({ column }) => (
          <DataGridColumnHeader title="Remunerasi" column={column} />
        ),
        cell: ({ row }) => {
          const emp = row.original;
          const fundingLabel =
            emp.funding_source === 'pendapatan_blud'
              ? 'Pendapatan BLUD'
              : 'APBD';
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-sm font-normal text-foreground tabular-nums leading-none whitespace-nowrap">
                  {formatCurrency(emp.total_remuneration)}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>Total Remunerasi / Bln ({fundingLabel})</p>
              </TooltipContent>
            </Tooltip>
          );
        },
        enableSorting: true,
        size: 120,
      },
      {
        id: 'employment_status',
        accessorKey: 'employment_status',
        header: ({ column }) => (
          <DataGridColumnHeader title="Status" column={column} />
        ),
        cell: ({ row }) => {
          const st = STATUS_META[row.original.employment_status];
          return (
            <Badge
              variant={st?.variant || 'secondary'}
              appearance="light"
              className="whitespace-nowrap"
            >
              {st?.label || row.original.employment_status}
            </Badge>
          );
        },
        enableSorting: true,
        size: 90,
      },
      {
        id: 'actions',
        header: () => '',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const emp = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="size-7" variant="ghost" mode="icon">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="bottom">
                <DropdownMenuLabel>Aksi Pegawai</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onViewDetail?.(emp.id)}>
                  <Eye />
                  Profil 360° &amp; Riwayat
                </DropdownMenuItem>
                <Can
                  permission={[
                    'simpeg.employees.update',
                    'simpeg.employees.manage',
                  ]}
                  mode="any"
                >
                  <DropdownMenuItem onClick={() => onEdit?.(emp)}>
                    <Pencil />
                    Ubah Data Pegawai
                  </DropdownMenuItem>
                </Can>
                <Can
                  permission={[
                    'simpeg.employees.delete',
                    'simpeg.employees.manage',
                  ]}
                  mode="any"
                >
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDelete?.(emp)}
                  >
                    <Trash />
                    Arsipkan Pegawai
                  </DropdownMenuItem>
                </Can>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
        size: 44,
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

  const selectableUnits = orgUnits.filter((u) => u.id !== 'all');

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
          <CardHeader className="py-3 flex-wrap gap-3">
            <Tabs
              value={activeCategory || 'all'}
              onValueChange={onCategoryChange}
              className="m-0 p-0"
            >
              <TabsList className="h-auto p-0 bg-transparent border-b-0 rounded-none -ms-[3px]">
                <div className="flex items-center gap-0.5 flex-wrap">
                  {tabs.map((tab) => {
                    const isActive = (activeCategory || 'all') === tab.id;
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

              <div className="w-full sm:w-[190px]">
                <InputWrapper>
                  <Search />
                  <Input
                    ref={inputRef}
                    placeholder="Cari nama, NIP, BLUD..."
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

              {/* OPD Faceted Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="relative">
                    OPD
                    {selectedOrgUnits.length > 0 && (
                      <Badge variant="outline" size="sm">
                        {selectedOrgUnits.length}
                      </Badge>
                    )}
                    <ChevronDown className="size-4 opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-0" align="end">
                  <Command>
                    <CommandInput placeholder="Cari OPD..." />
                    <CommandList>
                      <CommandEmpty>OPD tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        {selectableUnits.map((unit) => {
                          const val = String(unit.id);
                          const checked = selectedOrgUnits.includes(val);
                          return (
                            <CommandItem
                              key={val}
                              value={`${unit.code} ${unit.name}`}
                              className="flex items-center gap-2.5 bg-transparent!"
                              onSelect={() =>
                                toggleItem(
                                  selectedOrgUnits,
                                  val,
                                  onOrgUnitsChange,
                                )
                              }
                            >
                              <Checkbox
                                id={`opd-${val}`}
                                checked={checked}
                                onCheckedChange={() =>
                                  toggleItem(
                                    selectedOrgUnits,
                                    val,
                                    onOrgUnitsChange,
                                  )
                                }
                                size="sm"
                              />
                              <Label
                                htmlFor={`opd-${val}`}
                                className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                              >
                                <span className="text-sm text-foreground truncate">
                                  {unit.shortName || unit.code}
                                </span>
                                <span className="text-muted-foreground font-semibold me-1 tabular-nums">
                                  {byOrgUnit[unit.id] ?? 0}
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

              {/* Status Faceted Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="relative">
                    Status
                    {selectedStatuses.length > 0 && (
                      <Badge variant="outline" size="sm">
                        {selectedStatuses.length}
                      </Badge>
                    )}
                    <ChevronDown className="size-4 opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-0" align="end">
                  <Command>
                    <CommandInput placeholder="Cari status..." />
                    <CommandList>
                      <CommandEmpty>Status tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        {EMPLOYMENT_STATUS_OPTIONS.map((st) => {
                          const checked = selectedStatuses.includes(st.value);
                          return (
                            <CommandItem
                              key={st.value}
                              value={st.label}
                              className="flex items-center gap-2.5 bg-transparent!"
                              onSelect={() =>
                                toggleItem(
                                  selectedStatuses,
                                  st.value,
                                  onStatusesChange,
                                )
                              }
                            >
                              <Checkbox
                                id={`st-${st.value}`}
                                checked={checked}
                                onCheckedChange={() =>
                                  toggleItem(
                                    selectedStatuses,
                                    st.value,
                                    onStatusesChange,
                                  )
                                }
                                size="sm"
                              />
                              <Label
                                htmlFor={`st-${st.value}`}
                                className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                              >
                                <Badge variant={st.variant} appearance="light">
                                  {st.label}
                                </Badge>
                                <span className="text-muted-foreground font-semibold me-1 tabular-nums">
                                  {byStatus[st.value] ?? 0}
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
            {error ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 px-5 text-center">
                <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <AlertCircle className="size-5" />
                </div>
                <div className="space-y-1 max-w-md">
                  <p className="text-sm font-medium text-foreground">
                    Gagal memuat data kepegawaian dari Laravel API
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
              <TableSkeleton rows={6} columns={7} />
            ) : rows.length === 0 ? (
              <div className="py-10 px-5">
                <EmptyState
                  title="Belum ada pegawai ditemukan"
                  description="Sesuaikan filter kategori (PNS, PPPK, Paruh Waktu, BLUD), OPD, status, atau tambahkan pegawai baru."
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
