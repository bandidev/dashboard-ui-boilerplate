import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  EllipsisVertical,
  Grid2x2Check,
  LoaderCircleIcon,
  LogIn,
  Pencil,
  PlusIcon,
  Rocket,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Can, ConfirmDialog, EmptyState, HexagonBadge } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input, InputWrapper } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebounce } from '@/hooks/use-debounce';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useAuth } from '@/providers/auth';
import { useTheme } from '@/providers/theme-provider';
import { RoleFormSheet } from '../components/role-form-sheet';
import { getRoleVisual } from '../components/role-visuals';
import {
  useDeleteRoleMutation,
  useDuplicateRoleMutation,
  useRbacRolesQuery,
} from '../hooks/use-rbac';

/**
 * Authentic Metronic Roles Grid aligned strictly with `DESIGN.md`,
 * `metronic-950/vite/src/pages/account/members/roles/components/roles.tsx`,
 * `card-role.tsx`, and `card-add-new.tsx`.
 */
export function BlueprintRolesPage() {
  useDocumentTitle('Role & Hak Akses');

  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const { roles: activeRoles, user, login, hasPermission } = useAuth();
  const inputRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState('all');
  const debouncedSearch = useDebounce(searchQuery, 200);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [deletingRole, setDeletingRole] = useState(null);
  const [switchingSlug, setSwitchingSlug] = useState(null);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      scope: scopeFilter !== 'all' ? scopeFilter : undefined,
    }),
    [debouncedSearch, scopeFilter],
  );

  const { data: roles = [], isLoading } = useRbacRolesQuery(queryParams);
  const duplicateMutation = useDuplicateRoleMutation();
  const deleteMutation = useDeleteRoleMutation();

  const canManageRoles = hasPermission('rbac.roles.manage');

  const handleCreate = () => {
    setEditingRole(null);
    setFormOpen(true);
  };

  const handleEdit = (role) => {
    setEditingRole(role);
    setFormOpen(true);
  };

  const handleDuplicate = async (role) => {
    await duplicateMutation.mutateAsync(role.id);
  };

  const handleConfirmDelete = async () => {
    if (!deletingRole) return;
    try {
      await deleteMutation.mutateAsync(deletingRole.id);
      setDeletingRole(null);
    } catch {
      // Error toast handled by mutation onError
    }
  };

  const handleSwitchAccount = async (role) => {
    const email = role?.sample_user?.email;
    if (!email) return;
    setSwitchingSlug(role.slug);
    try {
      const nextUser = await login(email, 'password123');
      const nextPerms = nextUser?.permissions || [];
      const canStillViewRoles =
        nextPerms.includes('*') || nextPerms.includes('rbac.roles.view');
      toast.success(`Sesi Sanctum aktif berpindah ke ${role.name} (${email}).`);
      if (!canStillViewRoles) {
        navigate('/blueprint/documents');
      }
    } catch (err) {
      toast.error(err?.message || 'Gagal berpindah role.');
    } finally {
      setSwitchingSlug(null);
    }
  };

  return (
    <div className="container-fluid space-y-5 lg:space-y-7.5">
      {/* Metronic Page Header (aligned with DESIGN.md) */}
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            Role & Hak Akses (RBAC)
          </h1>
          <span className="text-sm text-muted-foreground">
            {roles.length} role terdaftar • Sesi aktif: {user?.name || '-'} (
            {activeRoles.join(', ') || '-'}).
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Can permission="rbac.permissions.view">
            <Button variant="outline" className="gap-2" asChild>
              <Link to="/blueprint/permissions">
                <Grid2x2Check className="h-4 w-4" />
                Matriks Izin
              </Link>
            </Button>
          </Can>

          <Can permission="rbac.roles.manage">
            <Button variant="mono" className="gap-2" onClick={handleCreate}>
              <PlusIcon className="h-4 w-4" />
              Tambah Role
            </Button>
          </Can>
        </div>
      </div>

      {/* Canonical Toolbar: Boxed Tabs + InputWrapper Search */}
      <div className="flex items-center flex-wrap gap-3 justify-between">
        <Tabs value={scopeFilter} onValueChange={setScopeFilter}>
          <TabsList className="border border-border/80 bg-muted/80">
            <TabsTrigger value="all">Semua Lingkup</TabsTrigger>
            <TabsTrigger value="global">Global</TabsTrigger>
            <TabsTrigger value="org_unit">Per OPD</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="w-full sm:w-64">
          <InputWrapper>
            <Search />
            <Input
              ref={inputRef}
              placeholder="Cari nama atau slug role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
      </div>

      {/* Metronic Role Cards Grid + CardAddNew */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-7.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-5 lg:p-7.5 space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-11 rounded-md" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-4 w-32" />
            </Card>
          ))}
        </div>
      ) : roles.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="Role tidak ditemukan"
            description="Ubah kata kunci pencarian atau filter lingkup, atau tambahkan role baru."
            action={
              canManageRoles ? (
                <Button variant="mono" className="gap-2" onClick={handleCreate}>
                  <PlusIcon className="h-4 w-4" />
                  Tambah Role
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-7.5">
          {roles.map((role) => {
            const visual = getRoleVisual(role);
            const Icon = visual.Icon;
            const isCurrent = activeRoles.includes(role.slug);
            const isSwitching = switchingSlug === role.slug;
            const subtitle = `${role.is_system ? 'Role sistem' : 'Role kustom'} • ${role.scope === 'global' ? 'Global' : 'Per OPD'}`;

            return (
              <Card
                key={role.id}
                className="flex flex-col justify-between gap-5 p-5 lg:p-7.5"
              >
                <div className="flex flex-col gap-4">
                  {/* Exact Metronic CardRole header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <HexagonBadge
                        size="size-[44px]"
                        stroke={visual.stroke}
                        fill={visual.fill}
                        badge={<Icon className={visual.iconClass} />}
                      />
                      <div className="flex flex-col min-w-0">
                        <button
                          type="button"
                          onClick={() => canManageRoles && handleEdit(role)}
                          className="text-start text-base font-medium text-mono hover:text-primary leading-snug mb-px cursor-pointer"
                        >
                          {role.name}
                        </button>
                        <span className="text-sm text-secondary-foreground truncate">
                          {subtitle}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isCurrent && (
                        <Badge variant="success" appearance="light" size="sm">
                          <CheckCircle2 className="size-3" />
                          Aktif
                        </Badge>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            mode="icon"
                            size="sm"
                            aria-label={`Menu role ${role.name}`}
                          >
                            <EllipsisVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>{role.slug}</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {canManageRoles && (
                            <DropdownMenuItem onClick={() => handleEdit(role)}>
                              <Pencil />
                              Ubah Role & Izin
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() =>
                              navigate(`/blueprint/permissions?role=${role.slug}`)
                            }
                          >
                            <Grid2x2Check />
                            Atur di Matriks Izin
                          </DropdownMenuItem>
                          {canManageRoles && (
                            <DropdownMenuItem
                              disabled={duplicateMutation.isPending}
                              onClick={() => handleDuplicate(role)}
                            >
                              <Copy />
                              Duplikasi Role
                            </DropdownMenuItem>
                          )}
                          {!isCurrent && role.sample_user?.email && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                disabled={isSwitching}
                                onClick={() => handleSwitchAccount(role)}
                              >
                                <LogIn />
                                Uji Sesi sebagai {role.name}
                              </DropdownMenuItem>
                            </>
                          )}
                          {canManageRoles && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                disabled={role.is_system}
                                onClick={() => setDeletingRole(role)}
                              >
                                <Trash2 />
                                {role.is_system
                                  ? 'Role Sistem Terkunci'
                                  : 'Hapus Role'}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <p className="text-sm text-secondary-foreground leading-relaxed">
                    {role.description || 'Belum ada deskripsi kewenangan.'}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {role.permissions.slice(0, 6).map((perm) => (
                      <Badge
                        key={perm}
                        variant="secondary"
                        appearance="light"
                        size="sm"
                      >
                        {perm}
                      </Badge>
                    ))}
                    {role.permissions.length > 6 && (
                      <Badge variant="outline" size="sm">
                        +{role.permissions.length - 6} izin
                      </Badge>
                    )}
                    {role.permissions.length === 0 && (
                      <span className="text-xs text-muted-foreground">
                        Belum ada izin ditugaskan.
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                  <span className="text-sm text-foreground tabular-nums">
                    {role.users_count} pengguna • {role.permissions_count} izin
                  </span>
                  <div className="flex items-center gap-1.5">
                    {canManageRoles && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(role)}
                      >
                        Kelola
                      </Button>
                    )}
                    {!isCurrent && role.sample_user?.email && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={Boolean(switchingSlug)}
                        onClick={() => handleSwitchAccount(role)}
                      >
                        {isSwitching ? (
                          <LoaderCircleIcon className="size-3.5 animate-spin" />
                        ) : (
                          <LogIn className="size-3.5" />
                        )}
                        Uji
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {/* Authentic Metronic CardAddNew dashed card */}
          <Can permission="rbac.roles.manage">
            <button
              type="button"
              onClick={handleCreate}
              className="text-start cursor-pointer group focus:outline-none"
            >
              <Card
                className="border-2 border-dashed border-orange-200 dark:border-orange-950 hover:border-orange-400 dark:hover:border-orange-700 transition-colors bg-center bg-[length:600px] bg-no-repeat h-full min-h-[240px] flex items-center justify-center"
                style={{
                  backgroundImage:
                    resolvedTheme === 'dark'
                      ? `url('${toAbsoluteUrl('/media/images/2600x1200/bg-10-dark.png')}')`
                      : `url('${toAbsoluteUrl('/media/images/2600x1200/bg-10.png')}')`,
                }}
              >
                <CardContent className="py-8">
                  <div className="flex flex-col gap-3 items-center">
                    <HexagonBadge
                      size="size-[60px]"
                      badge={<Rocket className="size-5 text-orange-400" />}
                      stroke="stroke-orange-200 dark:stroke-orange-950"
                      fill="fill-orange-50 dark:fill-orange-950/30"
                    />
                    <div className="flex flex-col text-center gap-1">
                      <span className="text-lg font-medium text-mono group-hover:text-primary transition-colors">
                        Tambah Role Baru
                      </span>
                      <span className="text-sm text-secondary-foreground max-w-[240px]">
                        Buat peran kustom instansi & atur izin akses lintas modul
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </button>
          </Can>
        </div>
      )}

      {/* 2-Column Metronic Role Create / Edit Sheet */}
      <RoleFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        role={editingRole}
      />

      {/* Delete Role Safeguard Dialog */}
      <ConfirmDialog
        open={Boolean(deletingRole)}
        onOpenChange={(open) => !open && setDeletingRole(null)}
        title={`Hapus Role "${deletingRole?.name}"?`}
        description={
          deletingRole?.users_count > 0
            ? `Role ini masih digunakan oleh ${deletingRole.users_count} pengguna. Server akan menolak penghapusan hingga penugasan dipindahkan.`
            : 'Role kustom beserta relasi izinnya akan dihapus permanen dan dicatat di Audit Log.'
        }
        confirmLabel="Hapus Role"
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
