import { useMemo, useRef } from 'react';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import {
  ChevronDown,
  Clock,
  EllipsisVertical,
  Filter,
  KeyRound,
  Pencil,
  Power,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { EmptyState, TableSkeleton } from '@/components/common';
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
import { formatDate, formatDateTime, formatNip } from '@/lib/format';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';

/**
 * Authentic Metronic DataGrid table aligned strictly with `DESIGN.md`,
 * `store-inventory/pages/tables/product-list.jsx`, and `documents-table.jsx`.
 */
export function UsersTable({
  users,
  totalCount,
  summary,
  roles,
  orgUnits,
  isLoading,
  pagination,
  onPaginationChange,
  statusTab,
  onStatusTabChange,
  searchQuery,
  onSearchChange,
  selectedRoles,
  onToggleRole,
  selectedOrgUnits,
  onToggleOrgUnit,
  canManage,
  currentUserId,
  onEdit,
  onToggleStatus,
  onRevokeTokens,
  onDelete,
}) {
  const inputRef = useRef(null);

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
        id: 'user',
        accessorKey: 'name',
        header: ({ column }) => (
          <DataGridColumnHeader title="Pengguna (ASN)" column={column} />
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={toAbsoluteUrl(item.avatar || '/media/avatars/300-2.png')}
                alt={item.name}
                className="size-9 rounded-full object-cover shrink-0 border border-border"
              />
              <div className="flex flex-col gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => onEdit?.(item)}
                  className="text-start text-sm font-medium text-foreground hover:text-primary leading-3.5 transition-colors truncate cursor-pointer"
                >
                  {item.name}
                </button>
                <span className="text-xs text-muted-foreground truncate">
                  {item.email}
                  {item.nip && (
                    <>
                      {' '}
                      •{' '}
                      <span className="font-medium text-secondary-foreground tabular-nums">
                        {formatNip(item.nip)}
                      </span>
                    </>
                  )}
                </span>
              </div>
            </div>
          );
        },
        enableSorting: false,
        size: 280,
      },
      {
        id: 'org_unit',
        accessorFn: (row) => row.org_unit?.name || '-',
        header: ({ column }) => (
          <DataGridColumnHeader title="Unit Kerja" column={column} />
        ),
        cell: ({ row }) => {
          const unit = row.original.org_unit;
          if (!unit) return <span className="text-sm text-muted-foreground">-</span>;
          return (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground leading-tight">
                {unit.code}
              </span>
              <span className="text-xs text-muted-foreground truncate max-w-[135px]">
                {unit.short_name || unit.name}
              </span>
            </div>
          );
        },
        enableSorting: false,
        size: 145,
      },
      {
        id: 'roles',
        accessorFn: (row) =>
          (row.role_assignments || []).map((a) => a.role_name).join(', '),
        header: ({ column }) => (
          <DataGridColumnHeader title="Penugasan Role & Lingkup" column={column} />
        ),
        cell: ({ row }) => {
          const assignments = row.original.role_assignments || [];
          const overridesCount = row.original.overrides_count || 0;

          return (
            <div className="flex flex-wrap gap-1.5">
              {assignments.map((a) => (
                <Badge
                  key={a.id}
                  variant={a.is_expired ? 'outline' : 'secondary'}
                  appearance={a.is_expired ? 'default' : 'light'}
                  className={cn(
                    'whitespace-nowrap',
                    a.is_expired && 'line-through opacity-60',
                  )}
                  title={
                    a.expires_at
                      ? `Berlaku s/d ${formatDate(a.expires_at)}`
                      : 'Penugasan permanen'
                  }
                >
                  <span>{a.role_name}</span>
                  {a.org_unit_code && (
                    <span className="text-muted-foreground">
                      • {a.org_unit_code}
                    </span>
                  )}
                  {a.expires_at && <Clock className="size-3 text-orange-500" />}
                </Badge>
              ))}
              {overridesCount > 0 && (
                <Badge variant="info" appearance="light" className="whitespace-nowrap">
                  <ShieldAlert className="size-3" />
                  {overridesCount} override
                </Badge>
              )}
            </div>
          );
        },
        enableSorting: false,
        size: 255,
      },
      {
        id: 'status',
        accessorKey: 'is_active',
        header: ({ column }) => (
          <DataGridColumnHeader title="Status" column={column} />
        ),
        cell: ({ row }) => (
          <Badge
            variant={row.original.is_active ? 'success' : 'destructive'}
            appearance="light"
            className="whitespace-nowrap"
          >
            {row.original.is_active ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
        enableSorting: false,
        size: 100,
      },
      {
        id: 'last_login_at',
        accessorKey: 'last_login_at',
        header: ({ column }) => (
          <DataGridColumnHeader title="Login Terakhir" column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-sm font-normal text-secondary-foreground tabular-nums whitespace-nowrap">
              {row.original.last_login_at
                ? formatDateTime(row.original.last_login_at)
                : 'Belum pernah'}
            </span>
            {row.original.active_tokens_count > 0 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.active_tokens_count} sesi aktif
              </span>
            )}
          </div>
        ),
        enableSorting: false,
        size: 155,
      },
      {
        id: 'actions',
        header: () => '',
        enableSorting: false,
        enableHiding: false,
        size: 52,
        cell: ({ row }) => {
          const item = row.original;
          const isSelf = Number(currentUserId) === Number(item.id);
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  aria-label={`Aksi pengguna ${item.name}`}
                >
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="bottom">
                <DropdownMenuLabel>Aksi Pengguna</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onEdit?.(item)}>
                  <Pencil />
                  {canManage ? 'Kelola Profil & Akses' : 'Lihat Detail Akses'}
                </DropdownMenuItem>
                {canManage && (
                  <>
                    <DropdownMenuItem
                      disabled={isSelf && item.is_active}
                      onClick={() => onToggleStatus?.(item)}
                    >
                      <Power />
                      {item.is_active
                        ? 'Nonaktifkan Akun'
                        : 'Aktifkan Kembali'}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onRevokeTokens?.(item)}>
                      <KeyRound />
                      Cabut Semua Sesi
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={isSelf}
                      onClick={() => onDelete?.(item)}
                    >
                      <Trash2 />
                      Hapus Pengguna
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [
      canManage,
      currentUserId,
      onEdit,
      onToggleStatus,
      onRevokeTokens,
      onDelete,
    ],
  );

  const table = useReactTable({
    data: users,
    columns,
    pageCount: Math.max(1, Math.ceil(totalCount / pagination.pageSize)),
    manualPagination: true,
    getRowId: (row) => String(row.id),
    state: { pagination },
    onPaginationChange,
    getCoreRowModel: getCoreRowModel(),
  });

  const tabs = [
    { id: 'all', label: 'Semua', badge: summary?.total || 0 },
    { id: 'active', label: 'Aktif', badge: summary?.active || 0 },
    { id: 'inactive', label: 'Nonaktif', badge: summary?.inactive || 0 },
    {
      id: 'overrides',
      label: 'Ada Override',
      badge: summary?.withOverrides || 0,
    },
  ];

  const selectableUnits = orgUnits.filter((u) => u.id !== 'all');

  return (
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
        {/* Single-row CardHeader with inline Status Tabs & Toolbar (exact product-list.jsx pattern) */}
        <CardHeader className="py-3 flex-wrap gap-3">
          <Tabs
            value={statusTab || 'all'}
            onValueChange={onStatusTabChange}
            className="m-0 p-0"
          >
            <TabsList className="h-auto p-0 bg-transparent border-b-0 rounded-none -ms-[3px]">
              <div className="flex items-center gap-0.5 flex-wrap">
                {tabs.map((tab) => {
                  const isActive = (statusTab || 'all') === tab.id;
                  return (
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      className={cn(
                        'relative text-foreground px-2 hover:text-primary data-[state=active]:text-primary data-[state=active]:shadow-none',
                        isActive ? 'font-medium' : 'font-normal',
                      )}
                    >
                      <div className="flex items-center gap-2">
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
            {/* Canonical InputWrapper Search */}
            <div className="w-full sm:w-[195px]">
              <InputWrapper>
                <Search />
                <Input
                  ref={inputRef}
                  placeholder="Cari nama, NIP, email..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                />
                {searchQuery !== '' && (
                  <Button
                    type="button"
                    variant="dim"
                    className="-me-4"
                    onClick={() => {
                      onSearchChange('');
                      inputRef.current?.focus();
                    }}
                  >
                    <X size={16} />
                  </Button>
                )}
              </InputWrapper>
            </div>

            {/* Canonical Command Popover Filter: Role */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">
                  Role
                  {selectedRoles.length > 0 && (
                    <Badge variant="outline" size="sm">
                      {selectedRoles.length}
                    </Badge>
                  )}
                  <ChevronDown className="size-4 opacity-70" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-60 p-0" align="end">
                <Command>
                  <CommandInput placeholder="Cari role..." />
                  <CommandList>
                    <CommandEmpty>Role tidak ditemukan.</CommandEmpty>
                    <CommandGroup>
                      {roles.map((r) => {
                        const checked = selectedRoles.includes(r.slug);
                        return (
                          <CommandItem
                            key={r.id}
                            value={r.name}
                            className="flex items-center gap-2.5 bg-transparent!"
                            onSelect={() => onToggleRole(!checked, r.slug)}
                          >
                            <Checkbox
                              id={`user-role-${r.slug}`}
                              checked={checked}
                              onCheckedChange={(val) =>
                                onToggleRole(val === true, r.slug)
                              }
                              size="sm"
                            />
                            <Label
                              htmlFor={`user-role-${r.slug}`}
                              className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                            >
                              <span className="truncate">{r.name}</span>
                              <span className="text-muted-foreground font-semibold me-1 tabular-nums">
                                {summary?.byRole?.[r.slug] || 0}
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

            {/* Canonical Command Popover Filter: OPD */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">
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
                        const unitIdStr = String(unit.id);
                        const checked = selectedOrgUnits.includes(unitIdStr);
                        return (
                          <CommandItem
                            key={unit.id}
                            value={`${unit.code} ${unit.name}`}
                            className="flex items-center gap-2.5 bg-transparent!"
                            onSelect={() => onToggleOrgUnit(!checked, unitIdStr)}
                          >
                            <Checkbox
                              id={`user-unit-${unit.id}`}
                              checked={checked}
                              onCheckedChange={(val) =>
                                onToggleOrgUnit(val === true, unitIdStr)
                              }
                              size="sm"
                            />
                            <Label
                              htmlFor={`user-unit-${unit.id}`}
                              className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                            >
                              <span className="truncate">
                                {unit.code} — {unit.shortName || unit.name}
                              </span>
                              <span className="text-muted-foreground font-semibold me-1 tabular-nums">
                                {summary?.byOrgUnit?.[unit.id] || 0}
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
            <TableSkeleton rows={5} columns={6} />
          ) : users.length === 0 ? (
            <div className="py-10 px-5">
              <EmptyState
                title="Pengguna tidak ditemukan"
                description="Sesuaikan kata kunci pencarian atau filter role/OPD."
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
  );
}
