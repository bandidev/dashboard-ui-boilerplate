<?php

namespace App\Models;

use App\Models\Simpeg\SimpegEmployee;
use App\Services\RbacService;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'nip',
        'org_unit_id',
        'email',
        'password',
        'is_active',
        'avatar_url',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'is_active' => 'boolean',
            'password' => 'hashed',
        ];
    }

    public function orgUnit(): BelongsTo
    {
        return $this->belongsTo(OrgUnit::class);
    }

    public function simpegEmployee(): HasOne
    {
        return $this->hasOne(SimpegEmployee::class, 'user_id');
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_role')
            ->withPivot(['id', 'org_unit_id', 'expires_at', 'assigned_by'])
            ->withTimestamps();
    }

    public function roleAssignments(): HasMany
    {
        return $this->hasMany(UserRoleAssignment::class, 'user_id');
    }

    public function permissionOverrides(): HasMany
    {
        return $this->hasMany(UserPermissionOverride::class, 'user_id');
    }

    /**
     * Active non-expired role slugs for the given OPD context.
     *
     * @return list<string>
     */
    public function roleSlugs(?int $orgUnitId = null): array
    {
        return app(RbacService::class)->resolveEffectiveAccess($this, $orgUnitId)['active_roles'];
    }

    /**
     * Effective permission slugs (Role Grants + Direct Allows - Direct Denies).
     *
     * @return list<string>
     */
    public function permissionSlugs(?int $orgUnitId = null): array
    {
        return app(RbacService::class)->resolveEffectiveAccess($this, $orgUnitId)['effective'];
    }

    public function hasRole(string|array $roles, ?int $orgUnitId = null): bool
    {
        if (! $this->is_active) {
            return false;
        }

        $required = (array) $roles;
        $userRoles = $this->roleSlugs($orgUnitId);

        if (in_array('superadmin', $userRoles, true)) {
            return true;
        }

        return count(array_intersect($required, $userRoles)) > 0;
    }

    public function hasPermission(string|array $permissions, ?int $orgUnitId = null): bool
    {
        if (! $this->is_active) {
            return false;
        }

        $required = (array) $permissions;
        $userPermissions = $this->permissionSlugs($orgUnitId);

        if (in_array('*', $userPermissions, true)) {
            return true;
        }

        return count(array_intersect($required, $userPermissions)) > 0;
    }

    /**
     * Normalized user payload consumed by the React AuthProvider.
     *
     * @return array<string, mixed>
     */
    public function toAuthPayload(?int $orgUnitId = null): array
    {
        $this->loadMissing([
            'orgUnit',
            'roleAssignments.role.permissions',
            'roleAssignments.orgUnit',
            'permissionOverrides.permission',
        ]);

        $access = app(RbacService::class)->resolveEffectiveAccess($this, $orgUnitId);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'nip' => $this->nip,
            'email' => $this->email,
            'avatar' => $this->avatar_url ?: '/media/avatars/300-2.png',
            'is_active' => $this->is_active,
            'org_unit_id' => $this->org_unit_id,
            'org_unit' => $this->orgUnit ? [
                'id' => $this->orgUnit->id,
                'code' => $this->orgUnit->code,
                'name' => $this->orgUnit->name,
                'short_name' => $this->orgUnit->short_name,
            ] : null,
            'roles' => $access['active_roles'],
            'permissions' => $access['effective'],
            'role_assignments' => $this->roleAssignments
                ->map(fn (UserRoleAssignment $a) => [
                    'id' => $a->id,
                    'role_id' => $a->role_id,
                    'role_slug' => $a->role?->slug,
                    'role_name' => $a->role?->name,
                    'org_unit_id' => $a->org_unit_id,
                    'org_unit_code' => $a->orgUnit?->code,
                    'org_unit_name' => $a->orgUnit?->name,
                    'expires_at' => $a->expires_at?->toISOString(),
                    'is_expired' => $a->isExpired(),
                ])
                ->values()
                ->all(),
            'overrides_count' => $this->permissionOverrides->count(),
        ];
    }
}
