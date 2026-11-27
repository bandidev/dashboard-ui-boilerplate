<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Rbac\StoreUserAccessRequest;
use App\Http\Requests\Rbac\UpdateUserAccessRequest;
use App\Models\Role;
use App\Models\User;
use App\Models\UserPermissionOverride;
use App\Models\UserRoleAssignment;
use App\Services\AuditLogger;
use App\Services\RbacService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class UserAccessController extends Controller
{
    public function __construct(
        private readonly RbacService $rbac,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $baseQuery = User::query()
            ->with([
                'orgUnit:id,code,name,short_name',
                'roleAssignments.role:id,slug,name,color,scope',
                'roleAssignments.orgUnit:id,code,name,short_name',
                'permissionOverrides.permission:id,slug,display_name,module',
            ])
            ->withCount(['permissionOverrides', 'tokens']);

        if ($search = $request->string('search')->trim()->toString()) {
            $operator = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $baseQuery->where(function (Builder $q) use ($search, $operator) {
                $q->where('name', $operator, "%{$search}%")
                    ->orWhere('email', $operator, "%{$search}%")
                    ->orWhere('nip', $operator, "%{$search}%");
            });
        }

        if ($request->filled('org_unit_id') && $request->input('org_unit_id') !== 'all') {
            $rawUnits = $request->input('org_unit_id');
            $unitIds = is_array($rawUnits)
                ? array_filter(array_map('intval', $rawUnits))
                : array_filter(array_map('intval', explode(',', (string) $rawUnits)));
            if ($unitIds !== []) {
                $baseQuery->whereIn('org_unit_id', $unitIds);
            }
        }

        // Compute status tab counts before applying status/role filter
        $totalCount = (clone $baseQuery)->count();
        $activeCount = (clone $baseQuery)->where('is_active', true)->count();
        $inactiveCount = (clone $baseQuery)->where('is_active', false)->count();
        $withOverridesCount = (clone $baseQuery)->whereHas('permissionOverrides')->count();

        $byRole = UserRoleAssignment::query()
            ->join('roles', 'roles.id', '=', 'user_role.role_id')
            ->selectRaw('roles.slug as slug, COUNT(DISTINCT user_role.user_id) as total')
            ->groupBy('roles.slug')
            ->pluck('total', 'slug')
            ->map(fn ($v) => (int) $v)
            ->all();

        $byOrgUnit = User::query()
            ->whereNotNull('org_unit_id')
            ->selectRaw('org_unit_id, COUNT(*) as total')
            ->groupBy('org_unit_id')
            ->pluck('total', 'org_unit_id')
            ->map(fn ($v) => (int) $v)
            ->all();

        $query = clone $baseQuery;

        $status = $request->string('status')->trim()->toString();
        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        } elseif ($status === 'overrides') {
            $query->whereHas('permissionOverrides');
        }

        if ($request->filled('role')) {
            $rawRoles = $request->input('role');
            $roleSlugs = is_array($rawRoles)
                ? $rawRoles
                : array_filter(array_map('trim', explode(',', (string) $rawRoles)));
            if ($roleSlugs !== []) {
                $query->whereHas('roleAssignments.role', fn (Builder $r) => $r->whereIn('slug', $roleSlugs));
            }
        }

        $perPage = min(100, max(1, (int) $request->integer('per_page', 10)));
        $paginator = $query->orderByDesc('is_active')->orderBy('name')->paginate($perPage);

        return ApiResponse::paginated(
            $paginator,
            fn (User $user) => $this->transformUserSummary($user),
            [
                'summary' => [
                    'total' => $totalCount,
                    'active' => $activeCount,
                    'inactive' => $inactiveCount,
                    'withOverrides' => $withOverridesCount,
                    'byRole' => $byRole,
                    'byOrgUnit' => $byOrgUnit,
                ],
            ],
        );
    }

    public function show(Request $request, User $user): JsonResponse
    {
        $user->load([
            'orgUnit:id,code,name,short_name',
            'roleAssignments.role.permissions',
            'roleAssignments.orgUnit:id,code,name,short_name',
            'roleAssignments.assignedBy:id,name',
            'permissionOverrides.permission:id,slug,display_name,module,action',
            'permissionOverrides.assignedBy:id,name',
        ]);
        $user->loadCount(['permissionOverrides', 'tokens']);

        $orgUnitId = $request->integer('context_org_unit_id') ?: null;
        $effective = $this->rbac->resolveEffectiveAccess($user, $orgUnitId);

        $tokens = $user->tokens()
            ->orderByDesc('last_used_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn ($token) => [
                'id' => $token->id,
                'name' => $token->name,
                'last_used_at' => $token->last_used_at?->toISOString(),
                'expires_at' => $token->expires_at?->toISOString(),
                'created_at' => $token->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        return ApiResponse::success(array_merge(
            $this->transformUserSummary($user),
            [
                'effective_access' => $effective,
                'active_tokens' => $tokens,
            ],
        ));
    }

    public function store(StoreUserAccessRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $actorId = $request->user()?->id;

        $user = DB::transaction(function () use ($validated, $actorId) {
            $user = User::create([
                'name' => $validated['name'],
                'nip' => $validated['nip'] ?? null,
                'email' => $validated['email'],
                'org_unit_id' => $validated['org_unit_id'],
                'password' => $validated['password'],
                'is_active' => $validated['is_active'] ?? true,
                'avatar_url' => $validated['avatar_url'] ?? '/media/avatars/300-2.png',
                'email_verified_at' => now(),
            ]);

            $this->syncRoleAssignments($user, $validated['role_assignments'], $actorId);
            $this->syncPermissionOverrides($user, $validated['permission_overrides'] ?? [], $actorId);

            return $user;
        });

        $user->load([
            'orgUnit',
            'roleAssignments.role',
            'roleAssignments.orgUnit',
            'permissionOverrides.permission',
        ]);

        AuditLogger::record(
            $request,
            'rbac.user.created',
            $user,
            null,
            $this->buildUserAuditSnapshot($user),
        );

        return ApiResponse::created(
            $this->transformUserSummary($user),
            'Pengguna dan penugasan role berhasil dibuat.',
        );
    }

    public function update(UpdateUserAccessRequest $request, User $user): JsonResponse
    {
        $validated = $request->validated();
        /** @var User $actor */
        $actor = $request->user();

        $nextIsActive = (bool) $validated['is_active'];
        if (! $nextIsActive) {
            $this->rbac->assertNotSelfDestructiveAction($actor, $user, 'menonaktifkan');
        }

        // Check whether user will still be an active superadmin after this update
        $superadminRoleId = Role::query()->where('slug', 'superadmin')->value('id');
        $hasActiveSuperadminAssignment = collect($validated['role_assignments'])->contains(function (array $row) use ($superadminRoleId) {
            if ((int) $row['role_id'] !== (int) $superadminRoleId) {
                return false;
            }
            if (empty($row['expires_at'])) {
                return true;
            }

            return Carbon::parse($row['expires_at'])->isFuture();
        });

        $this->rbac->assertNotLastSuperAdmin($user, $nextIsActive && $hasActiveSuperadminAssignment);

        $user->load([
            'orgUnit',
            'roleAssignments.role',
            'roleAssignments.orgUnit',
            'permissionOverrides.permission',
        ]);
        $oldSnapshot = $this->buildUserAuditSnapshot($user);
        $wasActive = $user->is_active;

        DB::transaction(function () use ($user, $validated, $actor, $nextIsActive) {
            $updateData = [
                'name' => $validated['name'],
                'nip' => $validated['nip'] ?? null,
                'email' => $validated['email'],
                'org_unit_id' => $validated['org_unit_id'],
                'is_active' => $nextIsActive,
            ];

            if (! empty($validated['avatar_url'])) {
                $updateData['avatar_url'] = $validated['avatar_url'];
            }

            if (! empty($validated['password'])) {
                $updateData['password'] = $validated['password'];
            }

            $user->update($updateData);
            $this->syncRoleAssignments($user, $validated['role_assignments'], $actor->id);
            $this->syncPermissionOverrides($user, $validated['permission_overrides'] ?? [], $actor->id);
        });

        $revokedCount = 0;
        if ($wasActive && ! $nextIsActive) {
            $revokedCount = $this->rbac->revokeAllTokens($user);
        }

        $user->refresh()->load([
            'orgUnit',
            'roleAssignments.role.permissions',
            'roleAssignments.orgUnit',
            'permissionOverrides.permission',
        ]);
        $user->loadCount(['permissionOverrides', 'tokens']);

        $newSnapshot = $this->buildUserAuditSnapshot($user);
        if ($revokedCount > 0) {
            $newSnapshot['tokens_revoked'] = $revokedCount;
        }

        AuditLogger::record($request, 'rbac.user.updated', $user, $oldSnapshot, $newSnapshot);

        return ApiResponse::success(
            $this->transformUserSummary($user),
            'Profil dan hak akses pengguna berhasil diperbarui.',
        );
    }

    public function toggleStatus(Request $request, User $user): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $nextStatus = ! $user->is_active;

        if (! $nextStatus) {
            $this->rbac->assertNotSelfDestructiveAction($actor, $user, 'menonaktifkan');
            $this->rbac->assertNotLastSuperAdmin($user, false);
        }

        $oldStatus = $user->is_active;
        $user->update(['is_active' => $nextStatus]);

        $revoked = 0;
        if (! $nextStatus) {
            $revoked = $this->rbac->revokeAllTokens($user);
        }

        AuditLogger::record(
            $request,
            'rbac.user.status_toggled',
            $user,
            ['is_active' => $oldStatus],
            ['is_active' => $nextStatus, 'tokens_revoked' => $revoked],
        );

        $user->load(['orgUnit', 'roleAssignments.role', 'roleAssignments.orgUnit', 'permissionOverrides.permission']);
        $user->loadCount(['permissionOverrides', 'tokens']);

        return ApiResponse::success(
            $this->transformUserSummary($user),
            $nextStatus
                ? 'Akun pengguna berhasil diaktifkan kembali.'
                : 'Akun pengguna dinonaktifkan dan seluruh sesi aktif telah dicabut.',
        );
    }

    public function revokeTokens(Request $request, User $user): JsonResponse
    {
        $tokenId = $request->integer('token_id');

        if ($tokenId > 0) {
            $revoked = (int) $user->tokens()->where('id', $tokenId)->delete();
        } else {
            $revoked = $this->rbac->revokeAllTokens($user);
        }

        AuditLogger::record(
            $request,
            'rbac.user.tokens_revoked',
            $user,
            null,
            ['token_id' => $tokenId ?: 'all', 'revoked_count' => $revoked],
        );

        return ApiResponse::success(
            ['revoked_count' => $revoked],
            $revoked > 0
                ? "{$revoked} sesi Sanctum aktif berhasil dicabut."
                : 'Tidak ada sesi aktif yang ditemukan.',
        );
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();

        $this->rbac->assertNotSelfDestructiveAction($actor, $user, 'menghapus');
        $this->rbac->assertNotLastSuperAdmin($user, false);

        $user->load(['orgUnit', 'roleAssignments.role', 'permissionOverrides.permission']);
        $snapshot = $this->buildUserAuditSnapshot($user);

        $this->rbac->revokeAllTokens($user);
        AuditLogger::record($request, 'rbac.user.deleted', $user, $snapshot, null);
        $user->delete();

        return ApiResponse::success(null, 'Pengguna berhasil dihapus.');
    }

    /**
     * @param  array<int, array<string, mixed>>  $assignments
     */
    private function syncRoleAssignments(User $user, array $assignments, ?int $actorId): void
    {
        $user->roleAssignments()->delete();

        $seen = [];
        foreach ($assignments as $row) {
            $roleId = (int) $row['role_id'];
            $orgUnitId = isset($row['org_unit_id']) && $row['org_unit_id'] !== '' ? (int) $row['org_unit_id'] : null;
            $key = "{$roleId}:".($orgUnitId ?? 'global');
            if (isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;

            UserRoleAssignment::create([
                'user_id' => $user->id,
                'role_id' => $roleId,
                'org_unit_id' => $orgUnitId,
                'expires_at' => ! empty($row['expires_at']) ? Carbon::parse($row['expires_at'])->endOfDay() : null,
                'assigned_by' => $actorId,
            ]);
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $overrides
     */
    private function syncPermissionOverrides(User $user, array $overrides, ?int $actorId): void
    {
        $user->permissionOverrides()->delete();

        $seen = [];
        foreach ($overrides as $row) {
            $permId = (int) $row['permission_id'];
            if (isset($seen[$permId])) {
                continue;
            }
            $seen[$permId] = true;

            UserPermissionOverride::create([
                'user_id' => $user->id,
                'permission_id' => $permId,
                'effect' => $row['effect'] === 'deny' ? 'deny' : 'allow',
                'reason' => $row['reason'] ?? null,
                'expires_at' => ! empty($row['expires_at']) ? Carbon::parse($row['expires_at'])->endOfDay() : null,
                'assigned_by' => $actorId,
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function buildUserAuditSnapshot(User $user): array
    {
        return [
            'name' => $user->name,
            'email' => $user->email,
            'nip' => $user->nip,
            'org_unit' => $user->orgUnit?->code,
            'is_active' => $user->is_active,
            'roles' => $user->roleAssignments->map(fn ($a) => [
                'role' => $a->role?->slug,
                'org_unit' => $a->orgUnit?->code ?? 'GLOBAL',
                'expires_at' => $a->expires_at?->toDateString(),
            ])->values()->all(),
            'overrides' => $user->permissionOverrides->map(fn ($o) => [
                'permission' => $o->permission?->slug,
                'effect' => $o->effect,
                'reason' => $o->reason,
            ])->values()->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function transformUserSummary(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'nip' => $user->nip,
            'email' => $user->email,
            'avatar' => $user->avatar_url ?: '/media/avatars/300-2.png',
            'is_active' => $user->is_active,
            'org_unit_id' => $user->org_unit_id,
            'org_unit' => $user->orgUnit ? [
                'id' => $user->orgUnit->id,
                'code' => $user->orgUnit->code,
                'name' => $user->orgUnit->name,
                'short_name' => $user->orgUnit->short_name,
            ] : null,
            'role_assignments' => $user->roleAssignments->map(fn (UserRoleAssignment $a) => [
                'id' => $a->id,
                'role_id' => $a->role_id,
                'role_slug' => $a->role?->slug,
                'role_name' => $a->role?->name,
                'role_color' => $a->role?->color ?? 'slate',
                'org_unit_id' => $a->org_unit_id,
                'org_unit_code' => $a->orgUnit?->code,
                'org_unit_name' => $a->orgUnit?->name,
                'expires_at' => $a->expires_at?->toISOString(),
                'is_expired' => $a->isExpired(),
            ])->values()->all(),
            'permission_overrides' => $user->permissionOverrides->map(fn (UserPermissionOverride $o) => [
                'id' => $o->id,
                'permission_id' => $o->permission_id,
                'permission_slug' => $o->permission?->slug,
                'permission_name' => $o->permission?->display_name,
                'module' => $o->permission?->module,
                'effect' => $o->effect,
                'reason' => $o->reason,
                'expires_at' => $o->expires_at?->toISOString(),
                'is_expired' => $o->isExpired(),
            ])->values()->all(),
            'overrides_count' => (int) ($user->permission_overrides_count ?? $user->permissionOverrides->count()),
            'active_tokens_count' => (int) ($user->tokens_count ?? 0),
            'last_login_at' => $user->last_login_at?->toISOString(),
            'created_at' => $user->created_at?->toISOString(),
        ];
    }
}
