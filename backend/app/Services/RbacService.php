<?php

namespace App\Services;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\UserPermissionOverride;
use App\Models\UserRoleAssignment;
use Illuminate\Validation\ValidationException;

class RbacService
{
    /**
     * Critical permissions that must never be stripped from the superadmin role.
     *
     * @var list<string>
     */
    public const SUPERADMIN_LOCKED_PERMISSIONS = [
        'rbac.roles.view',
        'rbac.roles.manage',
        'rbac.permissions.view',
        'rbac.permissions.manage',
        'rbac.users.view',
        'rbac.users.manage',
        'audit.logs.view',
    ];

    /**
     * Resolve effective permissions for a user in an optional OPD context.
     *
     * Precedence:
     * 1. Active `superadmin` role -> wildcard `*`
     * 2. Union of permissions from non-expired roles matching active OPD (or global)
     * 3. Add non-expired `allow` direct user overrides
     * 4. Subtract non-expired `deny` direct user overrides (deny always wins)
     *
     * @return array{
     *     is_superadmin: bool,
     *     org_unit_id: ?int,
     *     active_roles: list<string>,
     *     from_roles: list<string>,
     *     direct_allows: list<string>,
     *     direct_denies: list<string>,
     *     effective: list<string>,
     *     sources: array<string, array{effect: string, roles: list<string>, reason: ?string}>
     * }
     */
    public function resolveEffectiveAccess(User $user, ?int $orgUnitId = null): array
    {
        $user->loadMissing([
            'roleAssignments.role.permissions',
            'permissionOverrides.permission',
        ]);

        $applicableAssignments = $user->roleAssignments->filter(function (UserRoleAssignment $assignment) use ($orgUnitId) {
            if ($assignment->isExpired() || ! $assignment->role) {
                return false;
            }

            if ($orgUnitId === null) {
                return true;
            }

            return $assignment->org_unit_id === null
                || (int) $assignment->org_unit_id === $orgUnitId;
        });

        $activeRoleSlugs = $applicableAssignments
            ->map(fn (UserRoleAssignment $a) => $a->role->slug)
            ->unique()
            ->values()
            ->all();

        $isSuperadmin = in_array('superadmin', $activeRoleSlugs, true);

        $rolePermissionSources = [];
        foreach ($applicableAssignments as $assignment) {
            $roleName = $assignment->role->name;
            foreach ($assignment->role->permissions as $permission) {
                $rolePermissionSources[$permission->slug] ??= [];
                if (! in_array($roleName, $rolePermissionSources[$permission->slug], true)) {
                    $rolePermissionSources[$permission->slug][] = $roleName;
                }
            }
        }

        $fromRoles = array_keys($rolePermissionSources);
        sort($fromRoles);

        $directAllows = [];
        $directDenies = [];
        $overrideMeta = [];

        foreach ($user->permissionOverrides as $override) {
            if ($override->isExpired() || ! $override->permission) {
                continue;
            }

            $slug = $override->permission->slug;
            $overrideMeta[$slug] = [
                'effect' => $override->effect,
                'reason' => $override->reason,
            ];

            if ($override->effect === 'deny') {
                $directDenies[] = $slug;
            } else {
                $directAllows[] = $slug;
            }
        }

        $directAllows = array_values(array_unique($directAllows));
        $directDenies = array_values(array_unique($directDenies));
        sort($directAllows);
        sort($directDenies);

        if ($isSuperadmin) {
            return [
                'is_superadmin' => true,
                'org_unit_id' => $orgUnitId,
                'active_roles' => $activeRoleSlugs,
                'from_roles' => $fromRoles,
                'direct_allows' => $directAllows,
                'direct_denies' => $directDenies,
                'effective' => ['*'],
                'sources' => [],
            ];
        }

        $effective = array_values(array_diff(
            array_unique(array_merge($fromRoles, $directAllows)),
            $directDenies,
        ));
        sort($effective);

        $sources = [];
        $allTracked = array_values(array_unique(array_merge($fromRoles, $directAllows, $directDenies)));
        sort($allTracked);

        foreach ($allTracked as $slug) {
            $rolesForSlug = $rolePermissionSources[$slug] ?? [];
            if (in_array($slug, $directDenies, true)) {
                $sources[$slug] = [
                    'effect' => 'deny',
                    'roles' => $rolesForSlug,
                    'reason' => $overrideMeta[$slug]['reason'] ?? null,
                ];
            } elseif (in_array($slug, $directAllows, true)) {
                $sources[$slug] = [
                    'effect' => 'allow',
                    'roles' => $rolesForSlug,
                    'reason' => $overrideMeta[$slug]['reason'] ?? null,
                ];
            } else {
                $sources[$slug] = [
                    'effect' => 'role',
                    'roles' => $rolesForSlug,
                    'reason' => null,
                ];
            }
        }

        return [
            'is_superadmin' => false,
            'org_unit_id' => $orgUnitId,
            'active_roles' => $activeRoleSlugs,
            'from_roles' => $fromRoles,
            'direct_allows' => $directAllows,
            'direct_denies' => $directDenies,
            'effective' => $effective,
            'sources' => $sources,
        ];
    }

    /**
     * Guard: prevent renaming a system role slug or stripping superadmin lockout permissions.
     *
     * @param  list<string>|null  $permissionSlugs
     */
    public function assertCanModifyRole(Role $role, ?string $newSlug = null, ?array $permissionSlugs = null): void
    {
        if ($role->is_system && $newSlug !== null && $newSlug !== $role->slug) {
            throw ValidationException::withMessages([
                'slug' => ["Slug role sistem '{$role->slug}' tidak dapat diubah."],
            ]);
        }

        if ($role->slug === 'superadmin' && $permissionSlugs !== null) {
            $missing = array_values(array_diff(self::SUPERADMIN_LOCKED_PERMISSIONS, $permissionSlugs));
            if ($missing !== []) {
                throw ValidationException::withMessages([
                    'permissions' => [
                        'Role Super Administrator tidak dapat dilepas dari izin tata kelola inti: '.implode(', ', $missing),
                    ],
                ]);
            }
        }
    }

    /**
     * Guard: prevent deleting system roles or roles still assigned to users.
     */
    public function assertCanDeleteRole(Role $role): void
    {
        if ($role->is_system) {
            throw ValidationException::withMessages([
                'role' => ["Role bawaan sistem '{$role->name}' tidak dapat dihapus."],
            ]);
        }

        $assignedUsersCount = UserRoleAssignment::query()
            ->where('role_id', $role->id)
            ->distinct('user_id')
            ->count('user_id');

        if ($assignedUsersCount > 0) {
            throw ValidationException::withMessages([
                'role' => [
                    "Role '{$role->name}' masih digunakan oleh {$assignedUsersCount} pengguna. Pindahkan penugasan pengguna terlebih dahulu.",
                ],
            ]);
        }
    }

    /**
     * Guard: prevent deleting system permissions.
     */
    public function assertCanDeletePermission(Permission $permission): void
    {
        if ($permission->is_system) {
            throw ValidationException::withMessages([
                'permission' => ["Izin sistem '{$permission->slug}' tidak dapat dihapus."],
            ]);
        }
    }

    /**
     * Guard: prevent self-deactivation or self-deletion.
     */
    public function assertNotSelfDestructiveAction(User $actor, User $target, string $verb = 'mengubah status'): void
    {
        if ($actor->id === $target->id) {
            throw ValidationException::withMessages([
                'user' => ["Anda tidak dapat {$verb} akun Anda sendiri yang sedang aktif."],
            ]);
        }
    }

    /**
     * Guard: prevent removing the last active global Super Administrator.
     */
    public function assertNotLastSuperAdmin(User $target, bool $willRemainActiveSuperAdmin): void
    {
        if ($willRemainActiveSuperAdmin) {
            return;
        }

        $isCurrentlyActiveSuperAdmin = $target->is_active && UserRoleAssignment::query()
            ->active()
            ->where('user_id', $target->id)
            ->whereHas('role', fn ($q) => $q->where('slug', 'superadmin'))
            ->exists();

        if (! $isCurrentlyActiveSuperAdmin) {
            return;
        }

        $otherSuperAdminsCount = User::query()
            ->where('id', '!=', $target->id)
            ->where('is_active', true)
            ->whereHas('roleAssignments', function ($q) {
                $q->active()->whereHas('role', fn ($r) => $r->where('slug', 'superadmin'));
            })
            ->count();

        if ($otherSuperAdminsCount === 0) {
            throw ValidationException::withMessages([
                'roles' => [
                    'Tidak dapat menonaktifkan, menghapus, atau mencabut role Super Administrator aktif terakhir.',
                ],
            ]);
        }
    }

    /**
     * Revoke all active Sanctum access tokens for a user (used on deactivation / force logout).
     */
    public function revokeAllTokens(User $user): int
    {
        return (int) $user->tokens()->delete();
    }
}
