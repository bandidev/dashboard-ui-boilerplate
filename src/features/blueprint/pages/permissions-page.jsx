import { useEffect, useMemo, useRef, useState } from 'react';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import {
  ChevronDown,
  EllipsisVertical,
  Filter,
  Grid2x2Check,
  KeyRound,
  LayoutGrid,
  LoaderCircleIcon,
  Lock,
  Pencil,
  PlusIcon,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  TableProperties,
  Trash2,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  Can,
  ConfirmDialog,
  EmptyState,
  HexagonBadge,
  TableSkeleton,
} from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTable,
  CardTitle,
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
import { DataGridTable } from '@/components/ui/data-grid-table';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebounce } from '@/hooks/use-debounce';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { useAuth } from '@/providers/auth';
import { PermissionFormDialog } from '../components/permission-form-dialog';
import { getRoleVisual } from '../components/role-visuals';
import {
  useDeletePermissionMutation,
  useRbacPermissionsQuery,
  useRbacRolesQuery,
  useSyncRolePermissionsMutation,
} from '../hooks/use-rbac';
import { MATRIX_ACTION_BUCKETS } from '../schemas/rbac.schema';

const SUPERADMIN_LOCKED_SLUGS = new Set([
  'rbac.roles.view',
  'rbac.roles.manage',
  'rbac.permissions.view',
  'rbac.permissions.manage',
  'rbac.users.view',
  'rbac.users.manage',
  'audit.logs.view',
]);

/**
 * Authentic Metronic Permission Matrix & Registry page aligned strictly with `DESIGN.md`,
 * `metronic-950/vite/src/pages/account/members/permissions-check`, and `permissions-toggle`.
 */
export function BlueprintPermissionsPage() {
  useDocumentTitle('Matriks & Katalog Izin');

  const [searchParams, setSearchParams] = useSearchParams();
  const { hasPermission } = useAuth();
  const registrySearchRef = useRef(null);

  const [activeTab, setActiveTab] = useState('matrix');
  const [matrixMode, setMatrixMode] = useState('table');
  const [selectedRoleSlug, setSelectedRoleSlug] = useState(
    () => searchParams.get('role') || '',
  );
  const [draftSlugs, setDraftSlugs] = useState([]);

  const [registrySearch, setRegistrySearch] = useState('');
  const [selectedModules, setSelectedModules] = useState([]);
  const debouncedRegistrySearch = useDebounce(registrySearch, 200);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPerm, setEditingPerm] = useState(null);
  const [deletingPerm, setDeletingPerm] = useState(null);

  const { data: roles = [], isLoading: rolesLoading } = useRbacRolesQuery();
  const { data: catalog, isLoading: catalogLoading } = useRbacPermissionsQuery();

  const syncMutation = useSyncRolePermissionsMutation();
  const deletePermMutation = useDeletePermissionMutation();

  const canSyncMatrix = hasPermission([
    'rbac.roles.manage',
    'rbac.permissions.manage',
  ]);
  const canManageCatalog = hasPermission('rbac.permissions.manage');

  const modules = useMemo(() => catalog?.modules || [], [catalog]);
  const allPermissions = useMemo(() => catalog?.data || [], [catalog]);
  const moduleCounts = useMemo(() => catalog?.moduleCounts || {}, [catalog]);

  const selectedRole = useMemo(() => {
    if (!roles.length) return null;
    if (selectedRoleSlug) {
      const match = roles.find((r) => r.slug === selectedRoleSlug);
      if (match) return match;
    }
    return roles.find((r) => r.slug === 'operator') || roles[0];
  }, [roles, selectedRoleSlug]);

  const serverPermissionKey = useMemo(
    () => [...(selectedRole?.permissions || [])].sort().join('|'),
    [selectedRole],
  );

  useEffect(() => {
    if (!selectedRole) return;
    setDraftSlugs([...(selectedRole.permissions || [])]);
  }, [selectedRole?.id, serverPermissionKey, selectedRole]);

  const handleSelectRole = (slug) => {
    setSelectedRoleSlug(slug);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('role', slug);
      return next;
    });
  };

  const isSuperadmin = selectedRole?.slug === 'superadmin';

  const diffSummary = useMemo(() => {
    const serverSet = new Set(selectedRole?.permissions || []);
    const draftSet = new Set(draftSlugs);
    let added = 0;
    let removed = 0;
    for (const s of draftSet) {
      if (!serverSet.has(s)) added++;
    }
    for (const s of serverSet) {
      if (!draftSet.has(s)) removed++;
    }
    return { added, removed, total: added + removed };
  }, [selectedRole, draftSlugs]);

  const toggleSlug = (slug, checked) => {
    if (!canSyncMatrix) return;
    if (isSuperadmin && !checked && SUPERADMIN_LOCKED_SLUGS.has(slug)) return;
    setDraftSlugs((prev) =>
      checked
        ? Array.from(new Set([...prev, slug]))
        : prev.filter((s) => s !== slug),
    );
  };

  const toggleModuleAll = (modPermissions, checked) => {
    if (!canSyncMatrix) return;
    const slugs = modPermissions.map((p) => p.slug);
    setDraftSlugs((prev) => {
      if (checked) {
        return Array.from(new Set([...prev, ...slugs]));
      }
      return prev.filter(
        (s) =>
          !slugs.includes(s) || (isSuperadmin && SUPERADMIN_LOCKED_SLUGS.has(s)),
      );
    });
  };

  const handleReset = () => {
    if (!selectedRole) return;
    setDraftSlugs([...(selectedRole.permissions || [])]);
  };

  const handleSaveMatrix = async () => {
    if (!selectedRole) return;
    await syncMutation.mutateAsync({
      id: selectedRole.id,
      permissions: draftSlugs,
    });
  };

  const filteredRegistry = useMemo(() => {
    const q = debouncedRegistrySearch.trim().toLowerCase();
    return allPermissions.filter((perm) => {
      const matchModule =
        selectedModules.length === 0 || selectedModules.includes(perm.module);
      const matchSearch =
        !q ||
        perm.slug.toLowerCase().includes(q) ||
        (perm.display_name || '').toLowerCase().includes(q) ||
        (perm.description || '').toLowerCase().includes(q) ||
        perm.module.toLowerCase().includes(q);
      return matchModule && matchSearch;
    });
  }, [allPermissions, debouncedRegistrySearch, selectedModules]);

  const registryColumns = useMemo(
    () => [
      {
        id: 'permission',
        accessorKey: 'display_name',
        header: ({ column }) => (
          <DataGridColumnHeader title="Izin & Kode Slug" column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-foreground leading-3.5">
              {row.original.display_name}
            </span>
            <span className="text-xs text-muted-foreground">
              {row.original.slug}
            </span>
          </div>
        ),
        enableSorting: false,
        size: 260,
      },
      {
        id: 'module',
        accessorKey: 'module',
        header: ({ column }) => (
          <DataGridColumnHeader title="Modul" column={column} />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" appearance="light" className="whitespace-nowrap">
            {row.original.module}
          </Badge>
        ),
        enableSorting: false,
        size: 130,
      },
      {
        id: 'action',
        accessorKey: 'action',
        header: ({ column }) => (
          <DataGridColumnHeader title="Aksi" column={column} />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="whitespace-nowrap">
            {row.original.action}
          </Badge>
        ),
        enableSorting: false,
        size: 110,
      },
      {
        id: 'description',
        accessorKey: 'description',
        header: ({ column }) => (
          <DataGridColumnHeader title="Keterangan" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm font-normal text-secondary-foreground">
            {row.original.description || '-'}
          </span>
        ),
        enableSorting: false,
        size: 280,
      },
      {
        id: 'roles_count',
        accessorKey: 'roles_count',
        header: ({ column }) => (
          <DataGridColumnHeader title="Dipakai" column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm font-normal text-foreground tabular-nums whitespace-nowrap">
            {row.original.roles_count} role
          </span>
        ),
        enableSorting: false,
        size: 100,
      },
      {
        id: 'type',
        accessorKey: 'is_system',
        header: ({ column }) => (
          <DataGridColumnHeader title="Tipe" column={column} />
        ),
        cell: ({ row }) => (
          <Badge
            variant={row.original.is_system ? 'info' : 'success'}
            appearance="light"
            className="whitespace-nowrap"
          >
            {row.original.is_system ? (
              <>
                <Lock className="size-3" />
                Sistem
              </>
            ) : (
              'Kustom'
            )}
          </Badge>
        ),
        enableSorting: false,
        size: 110,
      },
      {
        id: 'actions',
        header: () => '',
        enableSorting: false,
        enableHiding: false,
        size: 52,
        cell: ({ row }) => {
          if (!canManageCatalog) return null;
          const perm = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button mode="icon" variant="ghost" size="sm">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="bottom">
                <DropdownMenuLabel>Aksi Izin</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    setEditingPerm(perm);
                    setDialogOpen(true);
                  }}
                >
                  <Pencil />
                  Ubah Metadata
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={perm.is_system}
                  onClick={() => setDeletingPerm(perm)}
                >
                  <Trash2 />
                  {perm.is_system ? 'Izin Sistem Terkunci' : 'Hapus Izin'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [canManageCatalog],
  );

  const registryTable = useReactTable({
    data: filteredRegistry,
    columns: registryColumns,
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
  });

  const selectedVisual = getRoleVisual(selectedRole || {});
  const SelectedRoleIcon = selectedVisual.Icon;
  const isLoading = rolesLoading || catalogLoading;

  const handleConfirmDeletePerm = async () => {
    if (!deletingPerm) return;
    try {
      await deletePermMutation.mutateAsync(deletingPerm.id);
      setDeletingPerm(null);
    } catch {
      // Handled by mutation onError
    }
  };

  return (
    <div className="container-fluid space-y-5 lg:space-y-7.5">
      {/* Metronic Page Header (aligned with DESIGN.md) */}
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            Matriks & Katalog Hak Akses
          </h1>
          <span className="text-sm text-muted-foreground">
            {allPermissions.length} kode izin terdaftar pada {modules.length}{' '}
            modul instansi.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Can permission="rbac.permissions.manage">
            <Button
              variant="mono"
              className="gap-2"
              onClick={() => {
                setEditingPerm(null);
                setDialogOpen(true);
              }}
            >
              <PlusIcon className="h-4 w-4" />
              Tambah Izin Kustom
            </Button>
          </Can>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList variant="line" size="md">
          <TabsTrigger value="matrix">
            <Grid2x2Check className="size-4" />
            Matriks per Role
          </TabsTrigger>
          <TabsTrigger value="registry">
            <KeyRound className="size-4" />
            Katalog Izin
            <Badge
              size="sm"
              variant={activeTab === 'registry' ? 'primary' : 'outline'}
              appearance="outline"
              className="rounded-full tabular-nums"
            >
              {allPermissions.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Interactive Permission Matrix (PermissionsCheck + PermissionsToggle) */}
        <TabsContent value="matrix" className="mt-0">
          <Card>
            <CardHeader className="gap-3 flex-wrap py-4">
              <div className="flex items-center flex-wrap gap-3">
                {selectedRole && (
                  <HexagonBadge
                    size="size-[44px]"
                    stroke={selectedVisual.stroke}
                    fill={selectedVisual.fill}
                    badge={<SelectedRoleIcon className={selectedVisual.iconClass} />}
                  />
                )}
                <div className="flex flex-col gap-1">
                  <CardTitle className="flex items-center gap-2.5 flex-wrap">
                    <span>Hak Akses Role:</span>
                    <div className="w-[240px]">
                      <Select
                        value={selectedRole?.slug || ''}
                        onValueChange={handleSelectRole}
                        disabled={rolesLoading || roles.length === 0}
                        indicatorPosition="right"
                      >
                        <SelectTrigger className="font-medium">
                          <SelectValue placeholder="Pilih role..." />
                        </SelectTrigger>
                        <SelectContent>
                          {roles.map((r) => (
                            <SelectItem key={r.id} value={r.slug}>
                              {r.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardTitle>
                  {selectedRole && (
                    <span className="text-xs text-muted-foreground">
                      {selectedRole.description} •{' '}
                      <span className="font-medium text-foreground tabular-nums">
                        {draftSlugs.length}
                      </span>{' '}
                      dari {allPermissions.length} izin aktif
                      {isSuperadmin && ' (izin inti RBAC terkunci anti-lockout)'}
                    </span>
                  )}
                </div>
              </div>

              {/* Canonical boxed TabsList for Matrix / Switch view toggle */}
              <CardToolbar>
                <Tabs value={matrixMode} onValueChange={setMatrixMode}>
                  <TabsList
                    size="sm"
                    className="border border-border/80 bg-muted/80"
                  >
                    <TabsTrigger value="table">
                      <TableProperties className="size-3.5" />
                      Matriks Tabel
                    </TabsTrigger>
                    <TabsTrigger value="toggle">
                      <LayoutGrid className="size-3.5" />
                      Daftar Switch
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardToolbar>
            </CardHeader>

            {isLoading ? (
              <CardContent className="p-5 space-y-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-12 w-full" />
                ))}
              </CardContent>
            ) : matrixMode === 'table' ? (
              /* Exact Metronic PermissionsCheck Table Pattern */
              <CardContent className="kt-scrollable-x-auto p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-accent/60">
                      <TableHead className="text-start text-secondary-foreground font-normal min-w-[230px] h-10 ps-5">
                        Modul Instansi
                      </TableHead>
                      {MATRIX_ACTION_BUCKETS.map((bucket) => (
                        <TableHead
                          key={bucket.key}
                          className="min-w-[104px] text-secondary-foreground font-normal text-center h-10"
                        >
                          {bucket.label}
                        </TableHead>
                      ))}
                      <TableHead className="min-w-[84px] text-secondary-foreground font-normal text-center h-10 pe-5">
                        Semua
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-mono font-medium">
                    {modules.map((mod) => {
                      const modSlugs = mod.permissions.map((p) => p.slug);
                      const modAllChecked =
                        modSlugs.length > 0 &&
                        modSlugs.every((s) => draftSlugs.includes(s));

                      return (
                        <TableRow key={mod.key}>
                          <TableCell className="py-5! ps-5 align-top">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-medium text-sm text-foreground">
                                {mod.label}
                              </span>
                              <span className="text-xs font-normal text-muted-foreground">
                                {mod.permissions.length} kode izin
                              </span>
                            </div>
                          </TableCell>

                          {MATRIX_ACTION_BUCKETS.map((bucket) => {
                            const bucketPerms = mod.permissions.filter((p) =>
                              bucket.actions.includes(p.action),
                            );

                            if (bucketPerms.length === 0) {
                              return (
                                <TableCell
                                  key={bucket.key}
                                  className="py-5! text-center font-normal text-muted-foreground/40"
                                >
                                  —
                                </TableCell>
                              );
                            }

                            if (bucketPerms.length === 1) {
                              const perm = bucketPerms[0];
                              const checked = draftSlugs.includes(perm.slug);
                              const locked =
                                !canSyncMatrix ||
                                (isSuperadmin &&
                                  SUPERADMIN_LOCKED_SLUGS.has(perm.slug));
                              return (
                                <TableCell
                                  key={bucket.key}
                                  className="py-5! text-center"
                                  title={`${perm.display_name} (${perm.slug})`}
                                >
                                  <div className="inline-flex items-center justify-center gap-1">
                                    <Checkbox
                                      aria-label={perm.display_name}
                                      checked={checked}
                                      disabled={locked}
                                      onCheckedChange={(val) =>
                                        toggleSlug(perm.slug, val === true)
                                      }
                                    />
                                    {isSuperadmin &&
                                      SUPERADMIN_LOCKED_SLUGS.has(perm.slug) && (
                                        <Lock className="size-3 text-muted-foreground" />
                                      )}
                                  </div>
                                </TableCell>
                              );
                            }

                            return (
                              <TableCell
                                key={bucket.key}
                                className="py-4 align-top"
                              >
                                <div className="flex flex-col gap-1.5 items-start mx-auto w-fit">
                                  {bucketPerms.map((perm) => {
                                    const checked = draftSlugs.includes(
                                      perm.slug,
                                    );
                                    const locked =
                                      !canSyncMatrix ||
                                      (isSuperadmin &&
                                        SUPERADMIN_LOCKED_SLUGS.has(perm.slug));
                                    const shortLabel =
                                      perm.slug.split('.').slice(1).join('.') ||
                                      perm.action;
                                    return (
                                      <label
                                        key={perm.id}
                                        title={`${perm.display_name} (${perm.slug})`}
                                        className="inline-flex items-center gap-1.5 text-xs font-normal text-secondary-foreground cursor-pointer"
                                      >
                                        <Checkbox
                                          size="sm"
                                          checked={checked}
                                          disabled={locked}
                                          onCheckedChange={(val) =>
                                            toggleSlug(perm.slug, val === true)
                                          }
                                        />
                                        <span className="truncate max-w-[125px]">
                                          {shortLabel}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </TableCell>
                            );
                          })}

                          <TableCell className="py-5! text-center pe-5">
                            <Checkbox
                              aria-label={`Pilih semua modul ${mod.label}`}
                              checked={modAllChecked}
                              disabled={!canSyncMatrix}
                              onCheckedChange={(val) =>
                                toggleModuleAll(mod.permissions, val === true)
                              }
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            ) : (
              /* Exact Metronic PermissionsToggle Switch Grid Pattern */
              <CardContent className="p-5 lg:p-7.5 space-y-6">
                {modules.map((mod) => (
                  <div key={mod.key} className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-medium text-mono">
                          {mod.label}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {mod.description}
                        </p>
                      </div>
                      <Badge variant="secondary" appearance="light" size="sm">
                        {
                          mod.permissions.filter((p) =>
                            draftSlugs.includes(p.slug),
                          ).length
                        }{' '}
                        / {mod.permissions.length} aktif
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {mod.permissions.map((perm) => {
                        const checked = draftSlugs.includes(perm.slug);
                        const locked =
                          !canSyncMatrix ||
                          (isSuperadmin &&
                            SUPERADMIN_LOCKED_SLUGS.has(perm.slug));

                        return (
                          <div
                            key={perm.id}
                            className="rounded-xl border border-border p-4 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <HexagonBadge
                                stroke={
                                  checked
                                    ? 'stroke-primary/40'
                                    : 'stroke-input'
                                }
                                fill={
                                  checked
                                    ? 'fill-primary/5'
                                    : 'fill-muted/30'
                                }
                                size="size-[44px]"
                                badge={
                                  <ShieldCheck
                                    className={
                                      checked
                                        ? 'size-4 text-primary'
                                        : 'size-4 text-muted-foreground'
                                    }
                                  />
                                }
                              />
                              <div className="flex flex-col gap-1 min-w-0">
                                <span className="flex items-center gap-1.5 leading-none font-medium text-sm text-mono">
                                  <span className="truncate">
                                    {perm.display_name}
                                  </span>
                                  {isSuperadmin &&
                                    SUPERADMIN_LOCKED_SLUGS.has(perm.slug) && (
                                      <Lock className="size-3 text-muted-foreground shrink-0" />
                                    )}
                                </span>
                                <span className="text-sm text-secondary-foreground truncate">
                                  {perm.description || perm.slug}
                                </span>
                              </div>
                            </div>

                            <Switch
                              size="sm"
                              checked={checked}
                              disabled={locked}
                              onCheckedChange={(val) =>
                                toggleSlug(perm.slug, val === true)
                              }
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </CardContent>
            )}

            <CardFooter className="justify-between py-5 gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {diffSummary.total > 0 ? (
                  <Badge variant="warning" appearance="light">
                    {diffSummary.total} perubahan belum disimpan (+
                    {diffSummary.added} / -{diffSummary.removed})
                  </Badge>
                ) : (
                  <span>Matriks tersinkron dengan PostgreSQL.</span>
                )}
              </div>

              {canSyncMatrix && (
                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={diffSummary.total === 0 || syncMutation.isPending}
                    onClick={handleReset}
                  >
                    <RotateCcw className="size-3.5" />
                    Reset Perubahan
                  </Button>
                  <Button
                    type="button"
                    variant="mono"
                    disabled={diffSummary.total === 0 || syncMutation.isPending}
                    onClick={handleSaveMatrix}
                  >
                    {syncMutation.isPending ? (
                      <LoaderCircleIcon className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-3.5" />
                    )}
                    Simpan Perubahan
                  </Button>
                </div>
              )}
            </CardFooter>
          </Card>
        </TabsContent>

        {/* TAB 2: Permission Registry DataGrid (exact customer-list.jsx CardHeader pattern) */}
        <TabsContent value="registry" className="mt-0">
          <DataGrid
            table={registryTable}
            recordCount={filteredRegistry.length}
            isLoading={catalogLoading}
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
                  Katalog Kode Izin
                </h3>

                <CardToolbar className="flex items-center gap-2 shrink-0 flex-wrap">
                  <div className="w-full sm:w-[200px]">
                    <InputWrapper>
                      <Search />
                      <Input
                        ref={registrySearchRef}
                        placeholder="Cari slug atau izin..."
                        value={registrySearch}
                        onChange={(e) => setRegistrySearch(e.target.value)}
                      />
                      {registrySearch !== '' && (
                        <Button
                          type="button"
                          variant="dim"
                          className="-me-4"
                          onClick={() => {
                            setRegistrySearch('');
                            registrySearchRef.current?.focus();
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
                            {Object.entries(moduleCounts).map(
                              ([modKey, count]) => {
                                const checked = selectedModules.includes(modKey);
                                return (
                                  <CommandItem
                                    key={modKey}
                                    value={modKey}
                                    className="flex items-center gap-2.5 bg-transparent!"
                                    onSelect={() =>
                                      setSelectedModules((prev) =>
                                        checked
                                          ? prev.filter((m) => m !== modKey)
                                          : [...prev, modKey],
                                      )
                                    }
                                  >
                                    <Checkbox
                                      id={`perm-mod-${modKey}`}
                                      checked={checked}
                                      onCheckedChange={(val) =>
                                        setSelectedModules((prev) =>
                                          val === true
                                            ? [...prev, modKey]
                                            : prev.filter((m) => m !== modKey),
                                        )
                                      }
                                      size="sm"
                                    />
                                    <Label
                                      htmlFor={`perm-mod-${modKey}`}
                                      className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                                    >
                                      <span>{modKey}</span>
                                      <span className="text-muted-foreground font-semibold me-1 tabular-nums">
                                        {count}
                                      </span>
                                    </Label>
                                  </CommandItem>
                                );
                              },
                            )}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <DataGridColumnVisibility
                    table={registryTable}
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
                {catalogLoading ? (
                  <TableSkeleton rows={6} columns={6} />
                ) : filteredRegistry.length === 0 ? (
                  <div className="py-10 px-5">
                    <EmptyState
                      title="Kode izin tidak ditemukan"
                      description="Ubah kata kunci pencarian atau tambahkan izin kustom baru."
                    />
                  </div>
                ) : (
                  <ScrollArea>
                    <DataGridTable />
                    <ScrollBar orientation="horizontal" />
                  </ScrollArea>
                )}
              </CardTable>
            </Card>
          </DataGrid>
        </TabsContent>
      </Tabs>

      <PermissionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        permission={editingPerm}
      />

      <ConfirmDialog
        open={Boolean(deletingPerm)}
        onOpenChange={(open) => !open && setDeletingPerm(null)}
        title={`Hapus Izin "${deletingPerm?.slug}"?`}
        description="Izin kustom ini akan dihapus dari katalog serta seluruh role yang memakainya."
        confirmLabel="Hapus Izin"
        variant="destructive"
        loading={deletePermMutation.isPending}
        onConfirm={handleConfirmDeletePerm}
      />
    </div>
  );
}
