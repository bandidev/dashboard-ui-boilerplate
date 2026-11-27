<?php

namespace App\Services;

use App\Models\AppProfile;
use App\Models\AppRelease;
use App\Models\AuditLog;
use App\Models\EnterpriseDocument;
use App\Models\OrgUnit;
use App\Models\Permission;
use App\Models\Role;
use App\Models\Simpeg\SimpegEmployee;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class AppInfoService
{
    public const LEGACY_CACHE_KEY = 'enterprise:app_profile:v1';

    public const CACHE_KEY = 'enterprise:app_profile:public:v2';

    public const SLOT_COLUMN_MAP = [
        'logo_light' => 'logo_light_url',
        'logo_dark' => 'logo_dark_url',
        'logo_mini' => 'logo_mini_url',
        'favicon' => 'favicon_url',
    ];

    /**
     * Always loads the singleton Eloquent model directly (never serialized into cache,
     * keeping compatibility with Laravel 13 `cache.serializable_classes = false`).
     */
    public function getProfile(bool $fresh = false): AppProfile
    {
        if ($fresh) {
            $this->forgetCache();
        }

        $existing = AppProfile::query()->with('updater:id,name,email')->first();
        if ($existing) {
            return $existing;
        }

        return AppProfile::query()->create([
            'app_name' => config('app.name', 'Enterprise Instansi Boilerplate'),
            'app_short_name' => 'E-INSTANSI',
            'browser_title' => config('app.name', 'Enterprise Instansi Boilerplate'),
            'app_version' => '1.3.0',
            'logo_light_url' => AppProfile::DEFAULT_ASSETS['logo_light'],
            'logo_dark_url' => AppProfile::DEFAULT_ASSETS['logo_dark'],
            'logo_mini_url' => AppProfile::DEFAULT_ASSETS['logo_mini'],
            'favicon_url' => AppProfile::DEFAULT_ASSETS['favicon'],
            'feature_flags' => [
                'module_simpeg' => true,
                'module_documents' => true,
                'module_rbac' => true,
                'module_audit_logs' => true,
                'module_perencanaan' => false,
                'module_keuangan' => false,
                'module_sekretariat' => false,
                'feature_auto_provision_user' => true,
                'feature_csv_export' => true,
                'feature_dark_sidebar' => true,
            ],
        ]);
    }

    /**
     * Cached plain associative array for the unauthenticated public branding endpoint.
     *
     * @return array<string, mixed>
     */
    public function getCachedPublicPayload(): array
    {
        $cached = Cache::get(self::CACHE_KEY);
        if (is_array($cached) && isset($cached['app_name'])) {
            return $cached;
        }

        $payload = $this->toPublicPayload($this->getProfile());
        Cache::put(self::CACHE_KEY, $payload, 60);

        return $payload;
    }

    public function forgetCache(): void
    {
        Cache::forget(self::CACHE_KEY);
        Cache::forget(self::LEGACY_CACHE_KEY);
    }

    /**
     * Safe public branding & runtime metadata consumed before and after login.
     *
     * @return array<string, mixed>
     */
    public function toPublicPayload(AppProfile $p): array
    {
        return [
            'app_name' => $p->app_name,
            'app_short_name' => $p->app_short_name,
            'browser_title' => $p->browser_title ?: $p->app_name,
            'app_tagline' => $p->app_tagline,
            'app_description' => $p->app_description,
            'app_version' => $p->app_version,
            'build_number' => $p->build_number,
            'release_date' => $p->release_date?->format('Y-m-d'),
            'environment_badge' => $p->environment_badge,
            'logo_light_url' => $p->logo_light_url ?: AppProfile::DEFAULT_ASSETS['logo_light'],
            'logo_dark_url' => $p->logo_dark_url ?: AppProfile::DEFAULT_ASSETS['logo_dark'],
            'logo_mini_url' => $p->logo_mini_url ?: AppProfile::DEFAULT_ASSETS['logo_mini'],
            'favicon_url' => $p->favicon_url ?: AppProfile::DEFAULT_ASSETS['favicon'],
            'default_sidebar_theme' => $p->default_sidebar_theme ?: 'light',
            'auth_headline' => $p->auth_headline,
            'auth_description' => $p->auth_description,
            'organization_name' => $p->organization_name,
            'organization_short_name' => $p->organization_short_name,
            'support_email' => $p->support_email,
            'support_phone' => $p->support_phone,
            'footer_copyright_owner' => $p->footer_copyright_owner,
            'footer_copyright_url' => $p->footer_copyright_url,
            'footer_note' => $p->footer_note,
            'footer_links' => $p->footer_links ?? [],
            'timezone' => $p->timezone,
            'locale' => $p->locale,
            'date_format' => $p->date_format,
            'currency_code' => $p->currency_code,
            'announcement_enabled' => (bool) $p->announcement_enabled,
            'announcement_variant' => $p->announcement_variant ?: 'info',
            'announcement_text' => $p->announcement_text,
            'maintenance_mode' => (bool) $p->maintenance_mode,
            'maintenance_message' => $p->maintenance_message,
            'allow_self_registration' => (bool) $p->allow_self_registration,
            'feature_flags' => $p->feature_flags ?? [],
        ];
    }

    /**
     * Full admin payload including organization metadata, security policies, and release history.
     *
     * @return array<string, mixed>
     */
    public function toAdminPayload(AppProfile $p): array
    {
        $p->loadMissing('updater:id,name,email');

        $releases = AppRelease::query()
            ->with('creator:id,name')
            ->orderByDesc('is_current')
            ->orderByDesc('released_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (AppRelease $r) => [
                'id' => $r->id,
                'version' => $r->version,
                'title' => $r->title,
                'release_type' => $r->release_type,
                'released_at' => $r->released_at?->format('Y-m-d'),
                'summary' => $r->summary,
                'highlights' => $r->highlights ?? [],
                'is_current' => (bool) $r->is_current,
                'created_by_name' => $r->creator?->name ?? 'Sistem',
            ])
            ->values()
            ->all();

        return array_merge($this->toPublicPayload($p), [
            'id' => $p->id,
            'organization_code' => $p->organization_code,
            'organization_npwp' => $p->organization_npwp,
            'organization_address' => $p->organization_address,
            'organization_website' => $p->organization_website,
            'support_whatsapp' => $p->support_whatsapp,
            'support_hours' => $p->support_hours,
            'session_timeout_minutes' => (int) $p->session_timeout_minutes,
            'audit_retention_days' => (int) $p->audit_retention_days,
            'updated_by_name' => $p->updater?->name ?? 'Sistem',
            'updated_at' => $p->updated_at?->toISOString(),
            'releases' => $releases,
        ]);
    }

    /**
     * Stores an uploaded branding file into `public/uploads/branding/` and removes any prior custom upload.
     *
     * @return array{slot: string, old_url: string|null, new_url: string}
     */
    public function storeBrandingAsset(AppProfile $profile, string $slot, UploadedFile $file, ?int $actorId): array
    {
        $column = self::SLOT_COLUMN_MAP[$slot];
        $oldUrl = $profile->{$column};

        $targetDir = public_path('uploads/branding');
        File::ensureDirectoryExists($targetDir);

        $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'png');
        $filename = sprintf('%s-%s-%s.%s', $slot, now()->format('YmdHis'), Str::lower(Str::random(6)), $ext);
        $file->move($targetDir, $filename);

        $newUrl = '/uploads/branding/'.$filename;

        $this->deleteLocalUploadIfOwned($oldUrl);

        $profile->forceFill([
            $column => $newUrl,
            'updated_by' => $actorId,
        ])->save();

        $this->forgetCache();

        return [
            'slot' => $slot,
            'old_url' => $oldUrl,
            'new_url' => $newUrl,
        ];
    }

    /**
     * Resets a branding slot back to its canonical default asset.
     *
     * @return array{slot: string, old_url: string|null, new_url: string}
     */
    public function resetBrandingAsset(AppProfile $profile, string $slot, ?int $actorId): array
    {
        $column = self::SLOT_COLUMN_MAP[$slot];
        $oldUrl = $profile->{$column};
        $defaultUrl = AppProfile::DEFAULT_ASSETS[$slot];

        $this->deleteLocalUploadIfOwned($oldUrl);

        $profile->forceFill([
            $column => $defaultUrl,
            'updated_by' => $actorId,
        ])->save();

        $this->forgetCache();

        return [
            'slot' => $slot,
            'old_url' => $oldUrl,
            'new_url' => $defaultUrl,
        ];
    }

    /**
     * Collects live runtime, database, and record counts across all enterprise tables.
     *
     * @return array<string, mixed>
     */
    public function collectDiagnostics(): array
    {
        $driver = DB::connection()->getDriverName();
        $dbConnected = false;
        $dbVersion = '-';

        try {
            DB::connection()->getPdo();
            $dbConnected = true;
            if ($driver === 'pgsql') {
                $row = DB::selectOne('SELECT version() AS v');
                $dbVersion = $row?->v ? Str::before($row->v, ' on ') : 'PostgreSQL';
            } elseif ($driver === 'sqlite') {
                $row = DB::selectOne('SELECT sqlite_version() AS v');
                $dbVersion = 'SQLite '.($row?->v ?? '3');
            }
        } catch (\Throwable) {
            $dbConnected = false;
        }

        $uploadsDir = public_path('uploads/branding');
        $uploadsWritable = File::isDirectory($uploadsDir)
            ? is_writable($uploadsDir)
            : is_writable(public_path());

        return [
            'runtime' => [
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'app_env' => (string) config('app.env'),
                'app_debug' => (bool) config('app.debug'),
                'app_timezone' => (string) config('app.timezone'),
                'cache_store' => (string) config('cache.default'),
                'queue_connection' => (string) config('queue.default'),
                'storage_writable' => is_writable(storage_path()),
                'uploads_writable' => $uploadsWritable,
                'server_time' => now()->toISOString(),
            ],
            'database' => [
                'driver' => $driver,
                'connected' => $dbConnected,
                'version' => $dbVersion,
            ],
            'counts' => [
                'org_units' => OrgUnit::query()->count(),
                'users' => User::query()->count(),
                'active_users' => User::query()->where('is_active', true)->count(),
                'roles' => Role::query()->count(),
                'permissions' => Permission::query()->count(),
                'simpeg_employees' => SimpegEmployee::query()->count(),
                'enterprise_documents' => EnterpriseDocument::query()->count(),
                'audit_logs' => AuditLog::query()->count(),
                'app_releases' => AppRelease::query()->count(),
            ],
        ];
    }

    private function deleteLocalUploadIfOwned(?string $url): void
    {
        if (! $url || ! str_starts_with($url, '/uploads/branding/')) {
            return;
        }

        $relative = ltrim($url, '/');
        $fullPath = public_path($relative);
        if (File::exists($fullPath)) {
            File::delete($fullPath);
        }
    }
}
