import { useMemo, useState } from 'react';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Eye, Search, X } from 'lucide-react';
import { EmptyState, TableSkeleton } from '@/components/common';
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
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { Input, InputWrapper } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/format';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { CATEGORY_META, formatNip } from '../../schemas/simpeg.schema';

const URGENCY_BADGE = {
  expired: { label: 'Lewat Batas', variant: 'destructive' },
  critical: { label: 'Kritis (≤30 hr)', variant: 'destructive' },
  warning: { label: 'Perhatian', variant: 'warning' },
  info: { label: 'Terjadwal', variant: 'info' },
};

/**
 * Modeled verbatim after `store-inventory/pages/tables/product-list.jsx` & `recent-orders.jsx`.
 */
export function PriorityDueTable({
  items = [],
  isLoading,
  onSelectEmployee,
}) {
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 5 });

  const counts = useMemo(
    () => ({
      all: items.length,
      kontrak: items.filter((i) => i.due_type === 'kontrak').length,
      kgb: items.filter((i) => i.due_type === 'kgb').length,
      pensiun: items.filter((i) => i.due_type === 'pensiun').length,
      str: items.filter((i) => i.due_type === 'str').length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTab !== 'all' && item.due_type !== activeTab) return false;
      if (!q) return true;
      return (
        item.employee_name.toLowerCase().includes(q) ||
        item.identifier.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.org_unit_short.toLowerCase().includes(q)
      );
    });
  }, [items, activeTab, search]);

  const tabs = [
    { id: 'all', label: 'Semua Jatuh Tempo', badge: counts.all },
    { id: 'kontrak', label: 'Kontrak PPPK/PW/BLUD', badge: counts.kontrak },
    { id: 'kgb', label: 'KGB Berkala', badge: counts.kgb },
    { id: 'pensiun', label: 'Pensiun BUP', badge: counts.pensiun },
    { id: 'str', label: 'STR / SIP', badge: counts.str },
  ];

  const columns = useMemo(
    () => [
      {
        id: 'employee',
        accessorKey: 'employee_name',
        header: ({ column }) => (
          <DataGridColumnHeader title="Pegawai" column={column} />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const initials = item.employee_name
            .split(' ')
            .slice(0, 2)
            .map((w) => w[0])
            .join('')
            .toUpperCase();
          return (
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="size-9 shrink-0">
                <AvatarImage src={toAbsoluteUrl(item.avatar_url)} alt={item.employee_name} />
                <AvatarFallback className="text-xs font-medium">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col gap-0.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectEmployee?.(item.employee_id)}
                  className="text-sm font-medium text-foreground hover:text-primary leading-3.5 text-left truncate"
                >
                  {item.employee_name}
                </button>
                <span className="text-xs text-muted-foreground tabular-nums truncate">
                  {formatNip(item.identifier)}
                </span>
              </div>
            </div>
          );
        },
        size: 260,
      },
      {
        id: 'category',
        accessorKey: 'category',
        header: ({ column }) => (
          <DataGridColumnHeader title="Kategori" column={column} />
        ),
        cell: ({ row }) => {
          const meta = CATEGORY_META[row.original.category];
          return (
            <Badge
              variant={meta?.variant || 'secondary'}
              appearance="light"
              className="whitespace-nowrap"
            >
              {meta?.shortLabel || row.original.category}
            </Badge>
          );
        },
        size: 140,
      },
      {
        id: 'org_unit',
        accessorKey: 'org_unit_short',
        header: ({ column }) => (
          <DataGridColumnHeader title="Unit Kerja" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-secondary-foreground whitespace-nowrap">
            {row.original.org_unit_short}
          </span>
        ),
        size: 120,
      },
      {
        id: 'due_label',
        accessorKey: 'due_label',
        header: ({ column }) => (
          <DataGridColumnHeader title="Jenis Agenda" column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-sm font-medium text-foreground leading-tight">
              {row.original.due_label}
            </span>
            <span className="text-xs text-muted-foreground truncate max-w-[200px]">
              {row.original.detail}
            </span>
          </div>
        ),
        size: 210,
      },
      {
        id: 'due_date',
        accessorKey: 'due_date',
        header: ({ column }) => (
          <DataGridColumnHeader title="Tanggal Jatuh Tempo" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-foreground tabular-nums whitespace-nowrap">
            {formatDate(row.original.due_date)}
          </span>
        ),
        size: 140,
      },
      {
        id: 'urgency',
        accessorKey: 'days_remaining',
        header: ({ column }) => (
          <DataGridColumnHeader title="Sisa Waktu" column={column} />
        ),
        cell: ({ row }) => {
          const { days_remaining: days, urgency } = row.original;
          const badgeCfg = URGENCY_BADGE[urgency] || URGENCY_BADGE.warning;
          return (
            <Badge
              variant={badgeCfg.variant}
              appearance="light"
              className="whitespace-nowrap tabular-nums"
            >
              {days < 0
                ? `Lewat ${Math.abs(days)} hari`
                : `Sisa ${days} hari`}
            </Badge>
          );
        },
        size: 130,
      },
      {
        id: 'actions',
        header: () => '',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onSelectEmployee?.(row.original.employee_id)}
          >
            <Eye className="size-3.5" />
            Profil 360°
          </Button>
        ),
        size: 118,
      },
    ],
    [onSelectEmployee],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <DataGrid
      table={table}
      recordCount={filtered.length}
      isLoading={isLoading}
      tableLayout={{ cellBorder: true }}
    >
      <Card>
        <CardHeader className="py-3 flex-wrap gap-3">
          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val);
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            }}
            className="m-0 p-0"
          >
            <TabsList className="h-auto p-0 bg-transparent border-b-0 rounded-none -ms-[3px]">
              <div className="flex items-center gap-1 flex-wrap">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      className={cn(
                        'relative text-foreground px-2 hover:text-primary data-[state=active]:text-primary data-[state=active]:shadow-none',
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

          <CardToolbar className="flex items-center gap-2 shrink-0">
            <div className="w-full sm:w-[200px]">
              <InputWrapper>
                <Search />
                <Input
                  placeholder="Cari pegawai / agenda..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                  }}
                />
                {search !== '' && (
                  <Button
                    type="button"
                    variant="dim"
                    className="-me-4"
                    onClick={() => setSearch('')}
                  >
                    <X size={16} />
                  </Button>
                )}
              </InputWrapper>
            </div>
          </CardToolbar>
        </CardHeader>

        <CardTable>
          {isLoading ? (
            <TableSkeleton rows={5} columns={6} />
          ) : filtered.length === 0 ? (
            <div className="py-10 px-5">
              <EmptyState
                title="Tidak ada jatuh tempo prioritas"
                description="Seluruh kontrak, jadwal KGB, Pensiun BUP, dan STR/SIP dalam batas aman."
              />
            </div>
          ) : (
            <ScrollArea>
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          )}
        </CardTable>

        {!isLoading && filtered.length > 0 && (
          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        )}
      </Card>
    </DataGrid>
  );
}
