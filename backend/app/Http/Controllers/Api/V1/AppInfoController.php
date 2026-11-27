<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\AppInfo\StoreAppReleaseRequest;
use App\Http\Requests\AppInfo\UpdateAppProfileRequest;
use App\Http\Requests\AppInfo\UploadAppAssetRequest;
use App\Models\AppRelease;
use App\Services\AppInfoService;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

class AppInfoController extends Controller
{
    public function __construct(
        private readonly AppInfoService $appInfo,
    ) {}

    public function publicInfo(): JsonResponse
    {
        return ApiResponse::success($this->appInfo->getCachedPublicPayload());
    }

    public function show(): JsonResponse
    {
        $profile = $this->appInfo->getProfile(fresh: true);

        return ApiResponse::success($this->appInfo->toAdminPayload($profile));
    }

    public function update(UpdateAppProfileRequest $request): JsonResponse
    {
        $profile = $this->appInfo->getProfile(fresh: true);
        $validated = $request->validated();
        $actorId = $request->user()?->id;

        $oldValues = $profile->only(array_keys($validated));

        DB::transaction(function () use ($profile, $validated, $actorId, $oldValues, $request) {
            $profile->fill($validated);
            $profile->updated_by = $actorId;
            $profile->save();

            AuditLogger::record(
                $request,
                'app_info.updated',
                $profile,
                $oldValues,
                $profile->only(array_keys($validated)),
            );
        });

        $this->appInfo->forgetCache();

        return ApiResponse::success(
            $this->appInfo->toAdminPayload($profile->refresh()),
            'Info dan pengaturan aplikasi berhasil disimpan.',
        );
    }

    public function uploadAsset(UploadAppAssetRequest $request): JsonResponse
    {
        $profile = $this->appInfo->getProfile(fresh: true);
        $slot = (string) $request->validated('slot');
        $file = $request->file('file');

        $result = $this->appInfo->storeBrandingAsset(
            $profile,
            $slot,
            $file,
            $request->user()?->id,
        );

        AuditLogger::record(
            $request,
            'app_info.asset_uploaded',
            $profile,
            [$slot => $result['old_url']],
            [$slot => $result['new_url']],
        );

        return ApiResponse::success(
            $this->appInfo->toAdminPayload($profile->refresh()),
            'Aset branding berhasil diunggah dan langsung diterapkan.',
            200,
            ['asset' => $result],
        );
    }

    public function resetAsset(Request $request, string $slot): JsonResponse
    {
        if (! array_key_exists($slot, AppInfoService::SLOT_COLUMN_MAP)) {
            return ApiResponse::error('Slot aset tidak dikenal.', 422);
        }

        $profile = $this->appInfo->getProfile(fresh: true);
        $result = $this->appInfo->resetBrandingAsset(
            $profile,
            $slot,
            $request->user()?->id,
        );

        AuditLogger::record(
            $request,
            'app_info.asset_reset',
            $profile,
            [$slot => $result['old_url']],
            [$slot => $result['new_url']],
        );

        return ApiResponse::success(
            $this->appInfo->toAdminPayload($profile->refresh()),
            'Aset branding dikembalikan ke bawaan default.',
        );
    }

    public function storeRelease(StoreAppReleaseRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $actorId = $request->user()?->id;
        $profile = $this->appInfo->getProfile(fresh: true);

        $release = DB::transaction(function () use ($validated, $actorId, $profile, $request) {
            $isCurrent = (bool) ($validated['is_current'] ?? false);

            if ($isCurrent) {
                AppRelease::query()->update(['is_current' => false]);
            }

            $release = AppRelease::create([
                'version' => $validated['version'],
                'title' => $validated['title'],
                'release_type' => $validated['release_type'],
                'released_at' => $validated['released_at'],
                'summary' => $validated['summary'] ?? null,
                'highlights' => array_values(array_filter($validated['highlights'] ?? [])),
                'is_current' => $isCurrent,
                'created_by' => $actorId,
            ]);

            if ($isCurrent) {
                $profile->forceFill([
                    'app_version' => $release->version,
                    'release_date' => $release->released_at,
                    'updated_by' => $actorId,
                ])->save();
            }

            AuditLogger::record(
                $request,
                'app_info.release_created',
                $release,
                null,
                [
                    'version' => $release->version,
                    'title' => $release->title,
                    'is_current' => $release->is_current,
                ],
            );

            return $release;
        });

        $this->appInfo->forgetCache();

        return ApiResponse::created(
            $this->appInfo->toAdminPayload($profile->refresh()),
            "Rilis v{$release->version} berhasil dicatat.",
            ['release_id' => $release->id],
        );
    }

    public function destroyRelease(Request $request, AppRelease $release): JsonResponse
    {
        if ($release->is_current) {
            return ApiResponse::error(
                'Rilis yang sedang aktif (current) tidak dapat dihapus. Tandai rilis lain sebagai aktif terlebih dahulu.',
                422,
            );
        }

        AuditLogger::record(
            $request,
            'app_info.release_deleted',
            $release,
            ['version' => $release->version, 'title' => $release->title],
            null,
        );

        $release->delete();

        $profile = $this->appInfo->getProfile(fresh: true);

        return ApiResponse::success(
            $this->appInfo->toAdminPayload($profile),
            'Riwayat rilis berhasil dihapus.',
        );
    }

    public function diagnostics(): JsonResponse
    {
        return ApiResponse::success($this->appInfo->collectDiagnostics());
    }

    public function clearCache(Request $request): JsonResponse
    {
        $profile = $this->appInfo->getProfile(fresh: true);
        Artisan::call('cache:clear');
        $this->appInfo->forgetCache();

        AuditLogger::record(
            $request,
            'app_info.cache_cleared',
            $profile,
            null,
            ['cleared_at' => now()->toISOString()],
        );

        return ApiResponse::success(
            ['cleared_at' => now()->toISOString()],
            'Cache aplikasi berhasil dibersihkan.',
        );
    }
}
