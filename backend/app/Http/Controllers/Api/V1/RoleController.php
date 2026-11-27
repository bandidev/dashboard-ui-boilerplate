<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Rbac\StoreRoleRequest;
use App\Http\Requests\Rbac\UpdateRoleRequest;
use App\Models\Permission;
use App\Models\Role;
use App\Services\AuditLogger;
use App\Services\RbacService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RoleController extends Controller
{
    public function __construct(
        private readonly RbacService $rbac,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Role::query()
            ->with([
                'permissions:id,slug,module,display_name,action',
                'assignments.user:id,name,email,nip,avatar_url,is_active',
            ])
            ->withCount([
                'permissions',
                'assignments as users_count' => fn (Builder $q) => $q->select(DB::raw('count(distinct user_id)')),
            ]);

        if ($search = $request->string('search')->trim()->toString()) {
            $operator = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function (Builder $q) use ($search, $operator) {
                $q->where('name', $operator, "%{$search}%")
                    ->orWhere('slug', $operator, "%{$search}%")
                    ->orWhere('description', $operator, "%{$search}%");
            });
        }

        if ($scope = $request->string('scope')->trim()->toString()) {
            if (in_array($scope, ['global', 'org_unit'], true)) {
                $query->where('scope', $scope);
            }
        }

        $roles = $query
            ->orderBy('level')
            ->orderBy('id')
            ->get()
            ->map(fn (Role $role) => $this->transformRole($role));

        return ApiResponse::success($roles);
    }

    public function show(Role $role): JsonResponse
    {
        $role->load([
            'permissions:id,slug,module,display_name,action,description,is_system',
            'assignments.user:id,name,email,nip,avatar_url,is_active,org_unit_id',
            'assignments.orgUnit:id,code,name,short_name',
        ]);
        $role->loadCount([
            'permissions',
            'assignments as users_count' => fn (Builder $q) => $q->select(DB::raw('count(distinct user_id)')),
        ]);

        return ApiResponse::success($this->transformRole($role, includeMembers: true));
    }

    public function store(StoreRoleRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $permissionSlugs = array_values(array_unique($validated['permissions'] ?? []));

        $role = DB::transaction(function () use ($validated, $permissionSlugs) {
            $role = Role::create([
                'name' => $validated['name'],
                'slug' => $validated['slug'],
                'description' => $validated['description'] ?? null,
                'scope' => $validated['scope'],
                'color' => $validated['color'] ?? 'slate',
                'icon' => $validated['icon'] ?? 'shield-check',
                'level' => $validated['level'] ?? 50,
                'is_system' => false,
            ]);

            if ($permissionSlugs !== []) {
                $ids = Permission::query()->whereIn('slug', $permissionSlugs)->pluck('id')->all();
                $role->permissions()->sync($ids);
            }

            return $role;
        });

        AuditLogger::record(
            $request,
            'rbac.role.created',
            $role,
            null,
            [
                'name' => $role->name,
                'slug' => $role->slug,
                'scope' => $role->scope,
                'permissions' => $permissionSlugs,
            ],
        );

        $role->load(['permissions', 'assignments.user']);
        $role->loadCount([
            'permissions',
            'assignments as users_count' => fn (Builder $q) => $q->select(DB::raw('count(distinct user_id)')),
        ]);

        return ApiResponse::created($this->transformRole($role), 'Role baru berhasil dibuat.');
    }

    public function update(UpdateRoleRequest $request, Role $role): JsonResponse
    {
        $validated = $request->validated();
        $hasPermissions = array_key_exists('permissions', $validated);
        $permissionSlugs = $hasPermissions
            ? array_values(array_unique($validated['permissions'] ?? []))
            : null;

        $this->rbac->assertCanModifyRole(
            $role,
            $validated['slug'] ?? $role->slug,
            $permissionSlugs,
        );

        $oldSnapshot = [
            'name' => $role->name,
            'slug' => $role->slug,
            'description' => $role->description,
            'scope' => $role->scope,
            'color' => $role->color,
            'icon' => $role->icon,
            'permissions' => $role->permissions()->pluck('slug')->sort()->values()->all(),
        ];

        DB::transaction(function () use ($role, $validated, $hasPermissions, $permissionSlugs) {
            $role->update([
                'name' => $validated['name'],
                'slug' => $role->is_system ? $role->slug : ($validated['slug'] ?? $role->slug),
                'description' => $validated['description'] ?? null,
                'scope' => $validated['scope'],
                'color' => $validated['color'] ?? $role->color,
                'icon' => $validated['icon'] ?? $role->icon,
                'level' => $validated['level'] ?? $role->level,
            ]);

            if ($hasPermissions && $permissionSlugs !== null) {
                $ids = Permission::query()->whereIn('slug', $permissionSlugs)->pluck('id')->all();
                $role->permissions()->sync($ids);
            }
        });

        $role->refresh()->load(['permissions', 'assignments.user']);
        $role->loadCount([
            'permissions',
            'assignments as users_count' => fn (Builder $q) => $q->select(DB::raw('count(distinct user_id)')),
        ]);

        $newSnapshot = [
            'name' => $role->name,
            'slug' => $role->slug,
            'description' => $role->description,
            'scope' => $role->scope,
            'color' => $role->color,
            'icon' => $role->icon,
            'permissions' => $role->permissions->pluck('slug')->sort()->values()->all(),
        ];

        AuditLogger::record($request, 'rbac.role.updated', $role, $oldSnapshot, $newSnapshot);

        return ApiResponse::success($this->transformRole($role), 'Role berhasil diperbarui.');
    }

    public function syncPermissions(Request $request, Role $role): JsonResponse
    {
        $validated = $request->validate([
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', 'exists:permissions,slug'],
        ]);

        $newSlugs = array_values(array_unique($validated['permissions']));
        sort($newSlugs);

        $this->rbac->assertCanModifyRole($role, null, $newSlugs);

        $oldSlugs = $role->permissions()->pluck('slug')->sort()->values()->all();
        $ids = Permission::query()->whereIn('slug', $newSlugs)->pluck('id')->all();
        $role->permissions()->sync($ids);

        $added = array_values(array_diff($newSlugs, $oldSlugs));
        $removed = array_values(array_diff($oldSlugs, $newSlugs));

        AuditLogger::record(
            $request,
            'rbac.role.permissions_synced',
            $role,
            ['permissions' => $oldSlugs],
            [
                'role' => $role->slug,
                'permissions' => $newSlugs,
                'added' => $added,
                'removed' => $removed,
            ],
        );

        $role->refresh()->load(['permissions', 'assignments.user']);
        $role->loadCount([
            'permissions',
            'assignments as users_count' => fn (Builder $q) => $q->select(DB::raw('count(distinct user_id)')),
        ]);

        return ApiResponse::success(
            $this->transformRole($role),
            'Matriks hak akses role berhasil disimpan.',
            200,
            ['diff' => ['added' => $added, 'removed' => $removed]],
        );
    }

    public function duplicate(Request $request, Role $role): JsonResponse
    {
        $baseSlug = $role->slug.'_copy';
        $slug = $baseSlug;
        $counter = 2;
        while (Role::query()->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}_{$counter}";
            $counter++;
        }

        $permissionIds = $role->permissions()->pluck('permissions.id')->all();
        $permissionSlugs = $role->permissions()->pluck('permissions.slug')->sort()->values()->all();

        $copy = DB::transaction(function () use ($role, $slug, $permissionIds) {
            $copy = Role::create([
                'name' => $role->name.' (Salinan)',
                'slug' => $slug,
                'description' => $role->description,
                'scope' => $role->scope,
                'color' => $role->color,
                'icon' => $role->icon,
                'level' => min(999, $role->level + 5),
                'is_system' => false,
            ]);
            $copy->permissions()->sync($permissionIds);

            return $copy;
        });

        AuditLogger::record(
            $request,
            'rbac.role.duplicated',
            $copy,
            ['source_role' => $role->slug],
            ['name' => $copy->name, 'slug' => $copy->slug, 'permissions' => $permissionSlugs],
        );

        $copy->load(['permissions', 'assignments.user']);
        $copy->loadCount([
            'permissions',
            'assignments as users_count' => fn (Builder $q) => $q->select(DB::raw('count(distinct user_id)')),
        ]);

        return ApiResponse::created($this->transformRole($copy), 'Role berhasil diduplikasi.');
    }

    public function destroy(Request $request, Role $role): JsonResponse
    {
        $this->rbac->assertCanDeleteRole($role);

        $snapshot = [
            'id' => $role->id,
            'slug' => $role->slug,
            'name' => $role->name,
            'permissions' => $role->permissions()->pluck('slug')->values()->all(),
        ];

        AuditLogger::record($request, 'rbac.role.deleted', $role, $snapshot, null);
        $role->delete();

        return ApiResponse::success(null, 'Role berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function transformRole(Role $role, bool $includeMembers = false): array
    {
        $firstActiveUser = $role->assignments
            ->map(fn ($a) => $a->user)
            ->filter(fn ($u) => $u && $u->is_active)
            ->first();

        $payload = [
            'id' => $role->id,
            'slug' => $role->slug,
            'name' => $role->name,
            'description' => $role->description,
            'scope' => $role->scope,
            'color' => $role->color,
            'icon' => $role->icon,
            'level' => $role->level,
            'is_system' => $role->is_system,
            'users_count' => (int) ($role->users_count ?? 0),
            'permissions_count' => (int) ($role->permissions_count ?? $role->permissions->count()),
            'permissions' => $role->permissions->pluck('slug')->values()->all(),
            'sample_user' => $firstActiveUser ? [
                'id' => $firstActiveUser->id,
                'name' => $firstActiveUser->name,
                'email' => $firstActiveUser->email,
                'nip' => $firstActiveUser->nip,
                'avatar' => $firstActiveUser->avatar_url ?: '/media/avatars/300-2.png',
            ] : null,
            'created_at' => $role->created_at?->toISOString(),
            'updated_at' => $role->updated_at?->toISOString(),
        ];

        if ($includeMembers) {
            $payload['members'] = $role->assignments
                ->filter(fn ($a) => $a->user !== null)
                ->map(fn ($a) => [
                    'assignment_id' => $a->id,
                    'user_id' => $a->user->id,
                    'name' => $a->user->name,
                    'email' => $a->user->email,
                    'nip' => $a->user->nip,
                    'is_active' => $a->user->is_active,
                    'org_unit_id' => $a->org_unit_id,
                    'org_unit_code' => $a->orgUnit?->code,
                    'expires_at' => $a->expires_at?->toISOString(),
                    'is_expired' => $a->isExpired(),
                ])
                ->values()
                ->all();
        }

        return $payload;
    }
}
