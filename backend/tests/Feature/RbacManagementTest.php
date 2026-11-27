<?php

namespace Tests\Feature;

use App\Models\OrgUnit;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\UserRoleAssignment;
use Database\Seeders\EnterpriseBoilerplateSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RbacManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(EnterpriseBoilerplateSeeder::class);
    }

    public function test_role_crud_duplicate_sync_and_system_guards(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();

        // 1. Create custom role with initial permissions
        $create = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/roles', [
            'name' => 'Bendahara Pengeluaran',
            'slug' => 'bendahara_pengeluaran',
            'description' => 'Mengelola pencairan dan SPJ belanja unit kerja.',
            'scope' => 'org_unit',
            'color' => 'green',
            'icon' => 'shield-check',
            'permissions' => ['documents.view', 'keuangan.spj.view', 'keuangan.spj.verify'],
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.slug', 'bendahara_pengeluaran')
            ->assertJsonPath('data.is_system', false)
            ->assertJsonPath('data.permissions_count', 3);

        $roleId = $create->json('data.id');

        // 2. Sync permissions matrix endpoint + diff metadata + audit_logs
        $sync = $this->actingAs($admin, 'sanctum')->putJson("/api/v1/roles/{$roleId}/permissions", [
            'permissions' => ['documents.view', 'documents.export', 'keuangan.spj.view'],
        ]);

        $sync->assertOk()
            ->assertJsonPath('data.permissions_count', 3)
            ->assertJsonPath('meta.diff.added.0', 'documents.export')
            ->assertJsonPath('meta.diff.removed.0', 'keuangan.spj.verify');

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'rbac.role.permissions_synced',
            'auditable_id' => (string) $roleId,
        ]);

        // 3. Duplicate role
        $duplicate = $this->actingAs($admin, 'sanctum')->postJson("/api/v1/roles/{$roleId}/duplicate");
        $duplicate->assertCreated()
            ->assertJsonPath('data.slug', 'bendahara_pengeluaran_copy')
            ->assertJsonPath('data.is_system', false);
        $copyId = $duplicate->json('data.id');

        // 4. Cannot rename system role slug or strip superadmin locked permissions
        $superadminRole = Role::query()->where('slug', 'superadmin')->firstOrFail();
        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/v1/roles/{$superadminRole->id}", [
                'name' => 'Super Admin',
                'slug' => 'hacked_slug',
                'scope' => 'global',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/v1/roles/{$superadminRole->id}/permissions", [
                'permissions' => ['documents.view'],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['permissions']);

        // 5. Cannot delete system role
        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/roles/{$superadminRole->id}")
            ->assertUnprocessable();

        // 6. Cannot delete custom role if assigned to user
        $operator = User::query()->where('email', 'operator@instansi.go.id')->firstOrFail();
        UserRoleAssignment::create([
            'user_id' => $operator->id,
            'role_id' => $roleId,
            'org_unit_id' => null,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/roles/{$roleId}")
            ->assertUnprocessable();

        // 7. Unassigned custom copy CAN be deleted
        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/roles/{$copyId}")
            ->assertOk();
        $this->assertDatabaseMissing('roles', ['id' => $copyId]);
    }

    public function test_permission_registry_crud_and_system_protection(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();

        // 1. Grouped modules metadata returned
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/permissions')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data', 'meta' => ['total', 'modules', 'moduleCounts']]);

        // 2. Create custom permission
        $created = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/permissions', [
            'slug' => 'simpeg.cuti.approve',
            'module' => 'simpeg',
            'display_name' => 'Setujui Cuti ASN',
            'action' => 'approve',
            'description' => 'Memberikan persetujuan cuti tahunan dan cuti besar ASN.',
        ]);

        $created->assertCreated()
            ->assertJsonPath('data.slug', 'simpeg.cuti.approve')
            ->assertJsonPath('data.is_system', false);

        $permId = $created->json('data.id');

        // 3. Update & delete custom permission
        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/v1/permissions/{$permId}", [
                'display_name' => 'Persetujuan Cuti ASN',
                'action' => 'approve',
                'description' => 'Diperbarui.',
            ])
            ->assertOk()
            ->assertJsonPath('data.display_name', 'Persetujuan Cuti ASN');

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/permissions/{$permId}")
            ->assertOk();

        // 4. Cannot delete system permission
        $sysPerm = Permission::query()->where('slug', 'documents.view')->firstOrFail();
        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/permissions/{$sysPerm->id}")
            ->assertUnprocessable();
    }

    public function test_user_access_scoped_roles_plt_expiry_overrides_and_lockout_guards(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();
        $setda = OrgUnit::query()->where('code', 'SETDA')->firstOrFail();
        $bpkad = OrgUnit::query()->where('code', 'BPKAD')->firstOrFail();
        $operatorRole = Role::query()->where('slug', 'operator')->firstOrFail();
        $verifikatorRole = Role::query()->where('slug', 'verifikator')->firstOrFail();
        $exportPerm = Permission::query()->where('slug', 'documents.export')->firstOrFail();
        $auditExportPerm = Permission::query()->where('slug', 'audit.logs.export')->firstOrFail();

        // 1. Create user with:
        //    - Global Operator role
        //    - Scoped Plt. Verifikator role at SETDA (active +10 days)
        //    - Expired Approver role (yesterday -> must be ignored)
        //    - Direct DENY override on `documents.export` (must override Operator's grant)
        //    - Direct ALLOW override on `audit.logs.export`
        $approverRole = Role::query()->where('slug', 'approver')->firstOrFail();

        $create = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'Rina Kartika, S.AP',
            'nip' => '199105142019032011',
            'email' => 'rina.kartika@instansi.go.id',
            'org_unit_id' => $setda->id,
            'password' => 'password123',
            'is_active' => true,
            'role_assignments' => [
                ['role_id' => $operatorRole->id, 'org_unit_id' => null, 'expires_at' => null],
                ['role_id' => $verifikatorRole->id, 'org_unit_id' => $setda->id, 'expires_at' => now()->addDays(10)->toDateString()],
                ['role_id' => $approverRole->id, 'org_unit_id' => null, 'expires_at' => now()->subDays(2)->toDateString()],
            ],
            'permission_overrides' => [
                ['permission_id' => $exportPerm->id, 'effect' => 'deny', 'reason' => 'Pembatasan sementara ekspor'],
                ['permission_id' => $auditExportPerm->id, 'effect' => 'allow', 'reason' => 'Tim pendamping pemeriksaan'],
            ],
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.email', 'rina.kartika@instansi.go.id');

        $newUser = User::query()->findOrFail($create->json('data.id'));

        // Effective permissions checks:
        // - In SETDA context: has `documents.verify` (from scoped Plt. Verifikator)
        $this->assertTrue($newUser->hasPermission('documents.verify', $setda->id));
        // - In BPKAD context: does NOT have `documents.verify` (scoped to SETDA only)
        $this->assertFalse($newUser->hasPermission('documents.verify', $bpkad->id));
        // - Expired Approver role is ignored
        $this->assertFalse($newUser->hasPermission('documents.approve', $setda->id));
        // - Direct DENY overrides role grant for `documents.export`
        $this->assertFalse($newUser->hasPermission('documents.export', $setda->id));
        // - Direct ALLOW grants `audit.logs.export`
        $this->assertTrue($newUser->hasPermission('audit.logs.export', $setda->id));

        // 2. Detail endpoint returns effective_access & active_tokens
        $token = $newUser->createToken('web-spa')->plainTextToken;
        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/v1/users/{$newUser->id}")
            ->assertOk()
            ->assertJsonPath('data.effective_access.direct_denies.0', 'documents.export')
            ->assertJsonPath('data.effective_access.direct_allows.0', 'audit.logs.export')
            ->assertJsonCount(1, 'data.active_tokens');

        // 3. Deactivating user immediately revokes Sanctum tokens
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/users/{$newUser->id}/toggle-status")
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertSame(0, $newUser->tokens()->count());

        // Reset in-memory Sanctum guard from actingAs() so bearer token is genuinely verified
        $this->app['auth']->forgetGuards();

        // Old bearer token must now fail
        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized();

        // 4. Safety guards: Admin cannot deactivate or delete self (and last active superadmin)
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/users/{$admin->id}/toggle-status")
            ->assertUnprocessable();

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/users/{$admin->id}")
            ->assertUnprocessable();

        // 5. RBAC enforcement on admin endpoints: Operator -> 403, Auditor -> 200 read / 403 write
        $operator = User::query()->where('email', 'operator@instansi.go.id')->firstOrFail();
        $auditor = User::query()->where('email', 'auditor@instansi.go.id')->firstOrFail();

        $this->actingAs($operator, 'sanctum')->getJson('/api/v1/roles')->assertForbidden();
        $this->actingAs($operator, 'sanctum')->getJson('/api/v1/users')->assertForbidden();
        $this->actingAs($operator, 'sanctum')->getJson('/api/v1/audit-logs')->assertForbidden();

        $this->actingAs($auditor, 'sanctum')->getJson('/api/v1/roles')->assertOk();
        $this->actingAs($auditor, 'sanctum')->getJson('/api/v1/permissions')->assertOk();
        $this->actingAs($auditor, 'sanctum')->getJson('/api/v1/users')->assertOk();
        $this->actingAs($auditor, 'sanctum')->getJson('/api/v1/audit-logs')->assertOk();
        $this->actingAs($auditor, 'sanctum')->postJson('/api/v1/roles', [
            'name' => 'Unauthorized',
            'slug' => 'unauthorized_role',
            'scope' => 'org_unit',
        ])->assertForbidden();
    }
}
