<?php

namespace Tests\Feature;

use App\Models\OrgUnit;
use App\Models\Role;
use App\Models\Simpeg\SimpegEmployee;
use App\Models\Simpeg\SimpegRank;
use App\Models\User;
use Database\Seeders\EnterpriseBoilerplateSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SimpegApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(EnterpriseBoilerplateSeeder::class);
    }

    public function test_dashboard_and_references_return_four_category_aggregates(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();

        $dashboard = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/simpeg/dashboard');

        $dashboard->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.totals.pns', 6)
            ->assertJsonPath('data.totals.pppk', 4)
            ->assertJsonPath('data.totals.pppk_paruh_waktu', 4)
            ->assertJsonPath('data.totals.blud', 4)
            ->assertJsonPath('data.totals.total', 18)
            ->assertJsonCount(4, 'data.by_category')
            ->assertJsonStructure([
                'data' => [
                    'totals',
                    'by_category',
                    'top_org_units',
                    'trends' => ['6M', '1Y', '3Y', 'All'],
                    'remuneration_chart' => ['by_opd', 'by_category'],
                    'service_metrics',
                    'priority_due',
                ],
            ]);

        $refs = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/simpeg/references');

        $refs->assertOk()
            ->assertJsonCount(17, 'data.ranks.pns')
            ->assertJsonCount(17, 'data.ranks.pppk');
    }

    public function test_category_conditional_validation_enforces_domain_rules(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();
        $unit = OrgUnit::query()->where('code', 'BKPSDM')->firstOrFail();
        $pnsRank = SimpegRank::query()->where('category', 'pns')->where('code', 'III/a')->firstOrFail();

        // 1. PNS missing NIP 18 digit, birth_date & pns_status
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/simpeg/employees', [
                'category' => 'pns',
                'org_unit_id' => $unit->id,
                'full_name' => 'Uji Validasi PNS',
                'gender' => 'L',
                'email' => 'uji.pns@instansi.go.id',
                'employment_status' => 'aktif',
                'join_date' => '2024-01-01',
                'position_title' => 'Analis Kebijakan',
                'position_type' => 'fungsional',
                'base_salary' => 3000000,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nip', 'birth_date', 'rank_id', 'pns_status']);

        // 2. PPPK given a PNS rank instead of PPPK rank & missing contract dates
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/simpeg/employees', [
                'category' => 'pppk',
                'org_unit_id' => $unit->id,
                'nip' => '199501012025211099',
                'full_name' => 'Uji Validasi PPPK',
                'gender' => 'L',
                'email' => 'uji.pppk@instansi.go.id',
                'employment_status' => 'aktif',
                'join_date' => '2025-01-01',
                'rank_id' => $pnsRank->id,
                'position_title' => 'Analis SDM',
                'position_type' => 'fungsional',
                'base_salary' => 3200000,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['rank_id', 'contract_start_date', 'contract_end_date']);

        // 3. PPPK Paruh Waktu missing work_hours_per_week
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/simpeg/employees', [
                'category' => 'pppk_paruh_waktu',
                'org_unit_id' => $unit->id,
                'nip' => '199701012025211088',
                'full_name' => 'Uji Validasi PW',
                'gender' => 'L',
                'email' => 'uji.pw@instansi.go.id',
                'employment_status' => 'aktif',
                'join_date' => '2025-01-01',
                'contract_start_date' => '2025-01-01',
                'contract_end_date' => '2025-12-31',
                'position_title' => 'Operator Layanan',
                'position_type' => 'operasional_pw',
                'base_salary' => 2800000,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['work_hours_per_week']);

        // 4. BLUD missing employee_number & blud_employment_type
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/simpeg/employees', [
                'category' => 'blud',
                'org_unit_id' => $unit->id,
                'full_name' => 'Uji Validasi BLUD',
                'gender' => 'P',
                'email' => 'uji.blud@rsud-blud.go.id',
                'employment_status' => 'aktif',
                'join_date' => '2025-01-01',
                'position_title' => 'Perawat IGD',
                'position_type' => 'profesional_blud',
                'base_salary' => 4100000,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['employee_number', 'blud_employment_type']);
    }

    public function test_employee_creation_auto_provisions_login_account_and_syncs_deactivation(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();
        $rsud = OrgUnit::query()->where('code', 'RSUD')->firstOrFail();
        $operatorRole = Role::query()->where('slug', 'operator')->firstOrFail();

        // Create BLUD Kontrak employee (auto-provisions `users` account with generated password)
        $create = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/simpeg/employees', [
                'category' => 'blud',
                'org_unit_id' => $rsud->id,
                'employee_number' => 'BLUD-2026-0999',
                'full_name' => 'Dinda Permatasari',
                'front_title' => 'dr.',
                'gender' => 'P',
                'birth_place' => 'Bandung',
                'birth_date' => '1994-05-12',
                'email' => 'dinda.blud@rsud-blud.go.id',
                'phone' => '0812-9405-1299',
                'employment_status' => 'aktif',
                'join_date' => '2026-01-02',
                'position_title' => 'Dokter Umum IGD (BLUD)',
                'position_type' => 'profesional_blud',
                'blud_employment_type' => 'kontrak_blud',
                'funding_source' => 'pendapatan_blud',
                'contract_number' => 'PKWT-BLUD/2026/0999',
                'contract_start_date' => '2026-01-02',
                'contract_end_date' => '2026-12-31',
                'credential_number' => 'STR-DR-2026-0999',
                'credential_expires_at' => '2030-05-12',
                'base_salary' => 6500000,
                'allowance_amount' => 1500000,
                'service_incentive' => 5200000,
                'account_role_id' => $operatorRole->id,
            ]);

        $create->assertCreated()
            ->assertJsonPath('data.category', 'blud')
            ->assertJsonPath('data.funding_source', 'pendapatan_blud')
            ->assertJsonPath('data.user_account.email', 'dinda.blud@rsud-blud.go.id')
            ->assertJsonPath('data.user_account.is_active', true);

        $empId = $create->json('data.id');
        $plainPassword = $create->json('meta.provisioned_account.plain_password');
        $this->assertNotEmpty($plainPassword);
        $this->assertTrue($create->json('meta.provisioned_account.password_generated'));

        $this->assertDatabaseHas('users', [
            'email' => 'dinda.blud@rsud-blud.go.id',
            'nip' => 'BLUD-2026-0999',
            'is_active' => true,
        ]);

        // Auto-provisioned user can log in immediately using generated password
        $this->app['auth']->forgetGuards();
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'dinda.blud@rsud-blud.go.id',
            'password' => $plainPassword,
        ]);
        $login->assertOk();
        $bearer = $login->json('data.access_token');

        // Updating employee to `nonaktif` deactivates linked `users` account & revokes bearer token
        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/v1/simpeg/employees/{$empId}", [
                'category' => 'blud',
                'org_unit_id' => $rsud->id,
                'employee_number' => 'BLUD-2026-0999',
                'full_name' => 'Dinda Permatasari',
                'front_title' => 'dr.',
                'gender' => 'P',
                'email' => 'dinda.blud@rsud-blud.go.id',
                'employment_status' => 'nonaktif',
                'join_date' => '2026-01-02',
                'position_title' => 'Dokter Umum IGD (BLUD)',
                'position_type' => 'profesional_blud',
                'blud_employment_type' => 'kontrak_blud',
                'contract_start_date' => '2026-01-02',
                'contract_end_date' => '2026-12-31',
                'base_salary' => 6500000,
                'allowance_amount' => 1500000,
                'service_incentive' => 5200000,
            ])
            ->assertOk()
            ->assertJsonPath('data.user_account.is_active', false);

        $this->app['auth']->forgetGuards();
        $this->withToken($bearer)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized();
    }

    public function test_contract_renewal_category_transition_nested_histories_and_rbac(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();
        $auditor = User::query()->where('email', 'auditor@instansi.go.id')->firstOrFail();

        $pwEmployee = SimpegEmployee::query()
            ->where('category', 'pppk_paruh_waktu')
            ->firstOrFail();
        $pppkRankIx = SimpegRank::query()
            ->where('category', 'pppk')
            ->where('code', 'IX')
            ->firstOrFail();

        // 1. Auditor cannot mutate employees (403)
        $this->actingAs($auditor, 'sanctum')
            ->postJson("/api/v1/simpeg/employees/{$pwEmployee->id}/contracts", [
                'contract_number' => 'PK-PW/UNAUTH/01',
                'start_date' => '2026-02-01',
                'end_date' => '2027-01-31',
            ])
            ->assertForbidden();

        // 2. Renew contract for PPPK Paruh Waktu
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/simpeg/employees/{$pwEmployee->id}/contracts", [
                'contract_number' => 'PK-PW/2026/0888',
                'start_date' => '2026-02-01',
                'end_date' => '2027-01-31',
                'work_hours_per_week' => 24,
                'evaluation_score' => 92.5,
                'evaluation_grade' => 'Sangat Baik',
                'notes' => 'Perpanjangan kontrak tahun kedua.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.contract_number', 'PK-PW/2026/0888')
            ->assertJsonPath('data.contract_end_date', '2027-01-31');

        // 3. Add education / certification and verify detail payload
        $eduRes = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/simpeg/employees/{$pwEmployee->id}/educations", [
                'entry_type' => 'diklat',
                'level' => 'Diklat',
                'institution' => 'BPSDM Provinsi Jawa Barat',
                'major' => 'Pelatihan Pelayanan Publik Digital',
                'graduation_year' => 2026,
                'certificate_number' => 'SERT-BPSDM-2026-101',
            ]);
        $eduRes->assertCreated();

        // 4. Formal Transition: PPPK Paruh Waktu -> PPPK Penuh Waktu
        $transition = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/simpeg/employees/{$pwEmployee->id}/transition-category", [
                'target_category' => 'pppk',
                'sk_number' => 'SK-PPPK/2026/0401',
                'sk_date' => '2026-03-01',
                'tmt_date' => '2026-04-01',
                'rank_id' => $pppkRankIx->id,
                'contract_end_date' => '2031-03-31',
                'base_salary' => 3203600,
                'allowance_amount' => 4800000,
                'notes' => 'Lulus evaluasi kinerja & formasi PPPK Penuh Waktu.',
            ]);

        $transition->assertOk()
            ->assertJsonPath('data.category', 'pppk')
            ->assertJsonPath('data.rank.code', 'IX')
            ->assertJsonPath('data.work_hours_per_week', null)
            ->assertJsonPath('data.transition_status', 'approved');

        $this->assertDatabaseHas('simpeg_employee_careers', [
            'employee_id' => $pwEmployee->id,
            'record_type' => 'transisi_kategori',
            'previous_category' => 'pppk_paruh_waktu',
            'new_category' => 'pppk',
            'sk_number' => 'SK-PPPK/2026/0401',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'simpeg.employee.category_transitioned',
            'auditable_id' => (string) $pwEmployee->id,
        ]);

        // 5. Safety guard: Admin cannot delete their own linked employee record
        $adminEmployee = SimpegEmployee::query()->where('user_id', $admin->id)->firstOrFail();
        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/simpeg/employees/{$adminEmployee->id}")
            ->assertUnprocessable();

        // 6. Listing + Export CSV
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/simpeg/employees?category=blud')
            ->assertOk()
            ->assertJsonPath('meta.total', 4)
            ->assertJsonPath('meta.summary.byCategory.blud', 4);

        $csv = $this->actingAs($admin, 'sanctum')
            ->get('/api/v1/simpeg/employees/export');
        $csv->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csv->headers->get('Content-Type'));
    }
}
