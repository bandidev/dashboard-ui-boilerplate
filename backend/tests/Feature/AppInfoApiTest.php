<?php

namespace Tests\Feature;

use App\Models\AppProfile;
use App\Models\User;
use Database\Seeders\EnterpriseBoilerplateSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class AppInfoApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(EnterpriseBoilerplateSeeder::class);
    }

    public function test_public_info_endpoint_returns_safe_branding_without_auth(): void
    {
        // Hit twice consecutively (cold + warm cache) to verify plain-array caching
        // works cleanly under Laravel 13 cache.serializable_classes = false.
        for ($i = 0; $i < 2; $i++) {
            $res = $this->getJson('/api/v1/app-info/public');

            $res->assertOk()
                ->assertJsonPath('success', true)
                ->assertJsonPath('data.app_name', 'Enterprise Instansi Boilerplate')
                ->assertJsonPath('data.app_version', '1.3.0')
                ->assertJsonPath('data.logo_light_url', '/media/app/default-logo.svg')
                ->assertJsonMissingPath('data.session_timeout_minutes');
        }
    }

    public function test_admin_can_update_app_info_toggle_self_registration_and_record_audit(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();
        $auditor = User::query()->where('email', 'auditor@instansi.go.id')->firstOrFail();

        // Auditor can view & see diagnostics, but cannot mutate (403)
        $this->actingAs($auditor, 'sanctum')
            ->getJson('/api/v1/app-info')
            ->assertOk()
            ->assertJsonCount(4, 'data.releases');

        $this->actingAs($auditor, 'sanctum')
            ->getJson('/api/v1/app-info/diagnostics')
            ->assertOk()
            ->assertJsonPath('data.database.connected', true)
            ->assertJsonPath('data.counts.simpeg_employees', 18);

        $this->actingAs($auditor, 'sanctum')
            ->putJson('/api/v1/app-info', ['app_name' => 'Unauthorized'])
            ->assertForbidden();

        // Admin updates profile & disables self-registration
        $payload = [
            'app_name' => 'SIPD & SIMPEG Terpadu',
            'app_short_name' => 'SIPD-PEG',
            'browser_title' => 'Portal SIPD-PEG Jawa Barat',
            'app_tagline' => 'Tata Kelola Digital Instansi',
            'app_description' => 'Platform terpadu pemerintahan daerah.',
            'app_version' => '2.0.0',
            'build_number' => '2026.12.01',
            'release_date' => '2026-12-01',
            'environment_badge' => 'staging',
            'default_sidebar_theme' => 'dark',
            'organization_name' => 'Pemerintah Provinsi Jawa Barat',
            'organization_website' => 'https://jabarprov.go.id',
            'support_email' => 'helpdesk@jabarprov.go.id',
            'footer_copyright_owner' => 'Diskominfo Jawa Barat',
            'footer_copyright_url' => 'https://jabarprov.go.id',
            'footer_links' => [['label' => 'Docs', 'href' => 'https://jabarprov.go.id/docs']],
            'timezone' => 'Asia/Jakarta',
            'locale' => 'id-ID',
            'date_format' => 'dd MMM yyyy',
            'currency_code' => 'IDR',
            'announcement_enabled' => true,
            'announcement_variant' => 'warning',
            'announcement_text' => 'Uji coba versi 2.0.0 aktif.',
            'maintenance_mode' => false,
            'allow_self_registration' => false,
            'session_timeout_minutes' => 90,
            'audit_retention_days' => 730,
            'feature_flags' => ['module_simpeg' => true, 'module_documents' => true],
        ];

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/v1/app-info', $payload)
            ->assertOk()
            ->assertJsonPath('data.app_name', 'SIPD & SIMPEG Terpadu')
            ->assertJsonPath('data.app_version', '2.0.0')
            ->assertJsonPath('data.announcement_enabled', true)
            ->assertJsonPath('data.allow_self_registration', false);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'app_info.updated',
        ]);

        // Public register endpoint must now return 403 when self-registration is disabled
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Blocked User',
            'email' => 'blocked@instansi.go.id',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertForbidden();
    }

    public function test_branding_asset_upload_reset_releases_and_cache_clear(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->firstOrFail();

        // 1. Upload branding asset (fake PNG) & clean up via reset
        $fakeLogo = UploadedFile::fake()->create('custom-logo.png', 12, 'image/png');
        $upload = $this->actingAs($admin, 'sanctum')
            ->post('/api/v1/app-info/upload-asset', [
                'slot' => 'logo_light',
                'file' => $fakeLogo,
            ], ['Accept' => 'application/json']);

        $upload->assertOk()
            ->assertJsonPath('success', true);

        $uploadedUrl = $upload->json('data.logo_light_url');
        $this->assertStringStartsWith('/uploads/branding/logo_light-', $uploadedUrl);
        $this->assertTrue(File::exists(public_path(ltrim($uploadedUrl, '/'))));

        // Reset restores default & removes uploaded file
        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/v1/app-info/assets/logo_light')
            ->assertOk()
            ->assertJsonPath('data.logo_light_url', AppProfile::DEFAULT_ASSETS['logo_light']);

        $this->assertFalse(File::exists(public_path(ltrim($uploadedUrl, '/'))));

        // 2. Create new current release -> auto-updates app_profiles.app_version
        $rel = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/app-info/releases', [
                'version' => '1.4.0',
                'title' => 'Integrasi Modul Perencanaan RKPD',
                'release_type' => 'minor',
                'released_at' => '2026-12-15',
                'summary' => 'Penambahan modul perencanaan instansi.',
                'highlights' => ['Renstra 5 tahunan', 'RKPD & RKA'],
                'is_current' => true,
            ]);

        $rel->assertCreated()
            ->assertJsonPath('data.app_version', '1.4.0');

        $releaseId = $rel->json('meta.release_id');

        // Cannot delete active current release
        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/app-info/releases/{$releaseId}")
            ->assertUnprocessable();

        // 3. Clear cache endpoint
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/app-info/clear-cache')
            ->assertOk()
            ->assertJsonPath('success', true);
    }
}
