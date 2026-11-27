<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Rbac\StorePermissionRequest;
use App\Http\Requests\Rbac\UpdatePermissionRequest;
use App\Models\Permission;
use App\Services\AuditLogger;
use App\Services\RbacService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PermissionController extends Controller
{
    private const MODULE_META = [
        'documents' => [
            'label' => 'Dokumen Instansi',
            'description' => 'CRUD dokumen lintas OPD, alur persetujuan berjenjang, dan ekspor rekap.',
            'order' => 10,
        ],
        'simpeg' => [
            'label' => 'SIMPEG / HRIS',
            'description' => 'Pengelolaan data kepegawaian ASN, cuti, mutasi, dan kenaikan pangkat.',
            'order' => 20,
        ],
        'perencanaan' => [
            'label' => 'Perencanaan (Renstra / RKPD)',
            'description' => 'Penyusunan Renstra, RKPD, RKA, dan indikator kinerja perangkat daerah.',
            'order' => 30,
        ],
        'keuangan' => [
            'label' => 'Penatausahaan & Keuangan',
            'description' => 'Anggaran, DPA, SPP/SPM, verifikasi SPJ, dan laporan realisasi.',
            'order' => 40,
        ],
        'sekretariat' => [
            'label' => 'Sekretariat & SPPD',
            'description' => 'Notulen rapat pimpinan, surat perjalanan dinas (SPPD), dan agenda.',
            'order' => 50,
        ],
        'rbac' => [
            'label' => 'Tata Kelola RBAC',
            'description' => 'Administrasi role, matriks izin, penugasan pengguna, dan override.',
            'order' => 60,
        ],
        'audit' => [
            'label' => 'Audit & Keamanan',
            'description' => 'Pemantauan jejak audit aktivitas sistem dan ekspor bukti pemeriksaan.',
            'order' => 70,
        ],
    ];

    public function __construct(
        private readonly RbacService $rbac,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Permission::query()
            ->with(['roles:id,slug,name'])
            ->withCount('roles');

        if ($search = $request->string('search')->trim()->toString()) {
            $operator = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function (Builder $q) use ($search, $operator) {
                $q->where('slug', $operator, "%{$search}%")
                    ->orWhere('display_name', $operator, "%{$search}%")
                    ->orWhere('description', $operator, "%{$search}%")
                    ->orWhere('module', $operator, "%{$search}%");
            });
        }

        if ($module = $request->string('module')->trim()->toString()) {
            $query->where('module', $module);
        }

        $permissions = $query->orderBy('module')->orderBy('id')->get();

        $transformed = $permissions->map(fn (Permission $p) => $this->transformPermission($p))->values();

        $grouped = $permissions
            ->groupBy('module')
            ->map(function ($items, string $moduleKey) {
                $meta = self::MODULE_META[$moduleKey] ?? [
                    'label' => ucfirst(str_replace(['_', '-'], ' ', $moduleKey)),
                    'description' => "Hak akses modul kustom {$moduleKey}.",
                    'order' => 99,
                ];

                return [
                    'key' => $moduleKey,
                    'label' => $meta['label'],
                    'description' => $meta['description'],
                    'order' => $meta['order'],
                    'permissions' => $items->map(fn (Permission $p) => $this->transformPermission($p))->values()->all(),
                ];
            })
            ->sortBy('order')
            ->values()
            ->all();

        $moduleCounts = Permission::query()
            ->selectRaw('module, COUNT(*) as total')
            ->groupBy('module')
            ->pluck('total', 'module')
            ->all();

        return ApiResponse::success($transformed, 'OK', 200, [
            'total' => $transformed->count(),
            'modules' => $grouped,
            'moduleCounts' => $moduleCounts,
        ]);
    }

    public function store(StorePermissionRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $permission = Permission::create([
            'slug' => $validated['slug'],
            'module' => $validated['module'],
            'display_name' => $validated['display_name'],
            'action' => $validated['action'],
            'description' => $validated['description'] ?? null,
            'is_system' => false,
        ]);

        AuditLogger::record(
            $request,
            'rbac.permission.created',
            $permission,
            null,
            $permission->only(['slug', 'module', 'display_name', 'action', 'description']),
        );

        $permission->load('roles:id,slug,name')->loadCount('roles');

        return ApiResponse::created(
            $this->transformPermission($permission),
            'Izin kustom berhasil ditambahkan ke katalog.',
        );
    }

    public function update(UpdatePermissionRequest $request, Permission $permission): JsonResponse
    {
        $validated = $request->validated();
        $oldSnapshot = $permission->only(['slug', 'module', 'display_name', 'action', 'description']);

        $permission->update([
            'module' => $permission->is_system ? $permission->module : ($validated['module'] ?? $permission->module),
            'display_name' => $validated['display_name'],
            'action' => $validated['action'],
            'description' => $validated['description'] ?? null,
        ]);

        AuditLogger::record(
            $request,
            'rbac.permission.updated',
            $permission,
            $oldSnapshot,
            $permission->only(['slug', 'module', 'display_name', 'action', 'description']),
        );

        $permission->load('roles:id,slug,name')->loadCount('roles');

        return ApiResponse::success(
            $this->transformPermission($permission),
            'Metadata izin berhasil diperbarui.',
        );
    }

    public function destroy(Request $request, Permission $permission): JsonResponse
    {
        $this->rbac->assertCanDeletePermission($permission);

        $snapshot = $permission->only(['id', 'slug', 'module', 'display_name', 'action']);
        AuditLogger::record($request, 'rbac.permission.deleted', $permission, $snapshot, null);

        $permission->delete();

        return ApiResponse::success(null, 'Izin kustom berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function transformPermission(Permission $permission): array
    {
        return [
            'id' => $permission->id,
            'slug' => $permission->slug,
            'module' => $permission->module,
            'display_name' => $permission->display_name ?: $permission->slug,
            'action' => $permission->action ?: 'view',
            'description' => $permission->description,
            'is_system' => $permission->is_system,
            'roles_count' => (int) ($permission->roles_count ?? $permission->roles->count()),
            'roles' => $permission->roles->pluck('slug')->values()->all(),
            'created_at' => $permission->created_at?->toISOString(),
            'updated_at' => $permission->updated_at?->toISOString(),
        ];
    }
}
