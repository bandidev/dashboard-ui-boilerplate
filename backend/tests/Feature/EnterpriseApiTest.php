<?php

namespace Tests\Feature;

use App\Models\EnterpriseDocument;
use App\Models\OrgUnit;
use App\Models\User;
use Database\Seeders\EnterpriseBoilerplateSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EnterpriseApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(EnterpriseBoilerplateSeeder::class);
    }

    public function test_health_endpoint_reports_database_status(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'ok')
            ->assertJsonPath('data.database.connected', true);
    }

    public function test_auth_login_me_refresh_and_logout_lifecycle(): void
    {
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@instansi.go.id',
            'password' => 'password123',
        ]);

        $login->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.email', 'admin@instansi.go.id')
            ->assertJsonPath('data.user.roles.0', 'superadmin');

        $token = $login->json('data.access_token');
        $this->assertNotEmpty($token);

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.user.email', 'admin@instansi.go.id');

        $refresh = $this->withToken($token)
            ->postJson('/api/v1/auth/refresh');

        $refresh->assertOk();
        $newToken = $refresh->json('data.access_token');
        $this->assertNotSame($token, $newToken);

        $this->withToken($newToken)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();
    }

    public function test_rbac_blocks_auditor_from_creating_documents(): void
    {
        $auditor = User::query()->where('email', 'auditor@instansi.go.id')->firstOrFail();
        $unit = OrgUnit::query()->firstOrFail();

        $this->actingAs($auditor, 'sanctum')
            ->postJson('/api/v1/documents', [
                'code' => 'KEU/TEST/2026/999',
                'title' => 'Dokumen Uji Auditor',
                'module' => 'keuangan',
                'fiscal_year' => 2026,
                'org_unit_id' => $unit->id,
                'amount' => 1000000,
                'document_date' => '2026-08-01',
            ])
            ->assertForbidden();
    }

    public function test_document_crud_validation_and_multistep_approval_workflow(): void
    {
        $operator = User::query()->where('email', 'operator@instansi.go.id')->firstOrFail();
        $verifikator = User::query()->where('email', 'verifikator@instansi.go.id')->firstOrFail();
        $approver = User::query()->where('email', 'approver@instansi.go.id')->firstOrFail();
        $unit = OrgUnit::query()->where('code', 'BPKAD')->firstOrFail();

        // 1. Validation 422
        $this->actingAs($operator, 'sanctum')
            ->postJson('/api/v1/documents', [
                'code' => '',
                'title' => 'Hi',
                'module' => 'invalid',
                'amount' => -10,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code', 'title', 'module', 'amount']);

        // 2. Create draft as Operator
        $create = $this->actingAs($operator, 'sanctum')
            ->withHeaders(['X-Fiscal-Year' => '2026', 'X-Org-Unit-Id' => (string) $unit->id])
            ->postJson('/api/v1/documents', [
                'code' => 'KEU/SPJ/2026/777',
                'title' => 'SPJ Perjalanan Dinas Koordinasi Anggaran',
                'module' => 'keuangan',
                'fiscal_year' => 2026,
                'org_unit_id' => $unit->id,
                'amount' => 15750000,
                'document_date' => '2026-08-15',
                'notes' => 'Lampiran lengkap.',
            ]);

        $create->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.code', 'KEU/SPJ/2026/777');

        $docId = $create->json('data.id');

        // 3. Submit as Operator
        $this->actingAs($operator, 'sanctum')
            ->postJson("/api/v1/documents/{$docId}/transition", ['action' => 'submit'])
            ->assertOk()
            ->assertJsonPath('data.status', 'submitted');

        // 4. Operator cannot verify (403)
        $this->actingAs($operator, 'sanctum')
            ->postJson("/api/v1/documents/{$docId}/transition", ['action' => 'verify'])
            ->assertForbidden();

        // 5. Verify as Verifikator
        $this->actingAs($verifikator, 'sanctum')
            ->postJson("/api/v1/documents/{$docId}/transition", [
                'action' => 'verify',
                'note' => 'Dokumen valid.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'verified');

        // 6. Approve as Approver
        $approve = $this->actingAs($approver, 'sanctum')
            ->postJson("/api/v1/documents/{$docId}/transition", [
                'action' => 'approve',
                'note' => 'Disetujui untuk pencairan.',
            ]);

        $approve->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $this->assertGreaterThanOrEqual(4, count($approve->json('data.histories')));
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'documents.approved',
            'auditable_id' => (string) $docId,
        ]);

        // 7. Approved documents cannot be deleted
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();
        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/documents/{$docId}")
            ->assertUnprocessable();

        // 8. Paginated listing with byStatus/byModule facet counts + CSV export
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/documents?fiscal_year=2026&module=keuangan&search=777')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.summary.byStatus.approved', 1)
            ->assertJsonPath('meta.summary.byModule.keuangan', 1)
            ->assertJsonPath('data.0.code', 'KEU/SPJ/2026/777');

        // 9. Roles & Audit Logs endpoints
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/roles')
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/audit-logs')
            ->assertOk()
            ->assertJsonPath('success', true);

        $export = $this->actingAs($admin, 'sanctum')
            ->get('/api/v1/documents/export?fiscal_year=2026');

        $export->assertOk();
        $this->assertStringContainsString('text/csv', (string) $export->headers->get('Content-Type'));
        $this->assertDatabaseHas('enterprise_documents', ['id' => $docId, 'status' => 'approved']);
        $this->assertGreaterThan(0, EnterpriseDocument::count());
    }
}
