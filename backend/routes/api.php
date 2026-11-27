<?php

use App\Http\Controllers\Api\V1\AppInfoController;
use App\Http\Controllers\Api\V1\AuditLogController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ContextController;
use App\Http\Controllers\Api\V1\DocumentController;
use App\Http\Controllers\Api\V1\PermissionController;
use App\Http\Controllers\Api\V1\RoleController;
use App\Http\Controllers\Api\V1\Simpeg\SimpegDashboardController;
use App\Http\Controllers\Api\V1\Simpeg\SimpegEmployeeController;
use App\Http\Controllers\Api\V1\Simpeg\SimpegReferenceController;
use App\Http\Controllers\Api\V1\UserAccessController;
use App\Support\ApiResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Health & Readiness check (verifies PostgreSQL connectivity)
    Route::get('/health', function () {
        $dbConnected = false;
        try {
            DB::connection()->getPdo();
            $dbConnected = true;
        } catch (\Throwable) {
            $dbConnected = false;
        }

        return ApiResponse::success([
            'service' => config('app.name'),
            'status' => $dbConnected ? 'ok' : 'degraded',
            'database' => [
                'driver' => config('database.default'),
                'connected' => $dbConnected,
            ],
            'timestamp' => now()->toISOString(),
        ]);
    });

    // Public Auth Routes
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:30,1');
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
        Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');
    });

    // Public master context options for workspace switcher
    Route::prefix('context')->group(function () {
        Route::get('/org-units', [ContextController::class, 'orgUnits']);
        Route::get('/fiscal-years', [ContextController::class, 'fiscalYears']);
    });

    // Public application branding & identity metadata (for Login, Favicon & Shell)
    Route::get('/app-info/public', [AppInfoController::class, 'publicInfo']);

    // Protected API Routes (Sanctum Bearer Token)
    Route::middleware('auth:sanctum')->group(function () {
        Route::prefix('auth')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/refresh', [AuthController::class, 'refresh']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });

        // Enterprise RBAC Management: Roles
        Route::prefix('roles')->group(function () {
            Route::get('/', [RoleController::class, 'index'])
                ->middleware('permission:rbac.roles.view');
            Route::post('/', [RoleController::class, 'store'])
                ->middleware('permission:rbac.roles.manage');
            Route::get('/{role}', [RoleController::class, 'show'])
                ->middleware('permission:rbac.roles.view');
            Route::put('/{role}', [RoleController::class, 'update'])
                ->middleware('permission:rbac.roles.manage');
            Route::put('/{role}/permissions', [RoleController::class, 'syncPermissions'])
                ->middleware('permission:rbac.roles.manage|rbac.permissions.manage');
            Route::post('/{role}/duplicate', [RoleController::class, 'duplicate'])
                ->middleware('permission:rbac.roles.manage');
            Route::delete('/{role}', [RoleController::class, 'destroy'])
                ->middleware('permission:rbac.roles.manage');
        });

        // Enterprise RBAC Management: Permissions Matrix & Registry
        Route::prefix('permissions')->group(function () {
            Route::get('/', [PermissionController::class, 'index'])
                ->middleware('permission:rbac.permissions.view|rbac.roles.view');
            Route::post('/', [PermissionController::class, 'store'])
                ->middleware('permission:rbac.permissions.manage');
            Route::put('/{permission}', [PermissionController::class, 'update'])
                ->middleware('permission:rbac.permissions.manage');
            Route::delete('/{permission}', [PermissionController::class, 'destroy'])
                ->middleware('permission:rbac.permissions.manage');
        });

        // Enterprise RBAC Management: Users, Scoped Roles & Direct Overrides
        Route::prefix('users')->group(function () {
            Route::get('/', [UserAccessController::class, 'index'])
                ->middleware('permission:rbac.users.view');
            Route::post('/', [UserAccessController::class, 'store'])
                ->middleware('permission:rbac.users.manage');
            Route::get('/{user}', [UserAccessController::class, 'show'])
                ->middleware('permission:rbac.users.view');
            Route::put('/{user}', [UserAccessController::class, 'update'])
                ->middleware('permission:rbac.users.manage');
            Route::post('/{user}/toggle-status', [UserAccessController::class, 'toggleStatus'])
                ->middleware('permission:rbac.users.manage');
            Route::post('/{user}/revoke-tokens', [UserAccessController::class, 'revokeTokens'])
                ->middleware('permission:rbac.users.manage');
            Route::delete('/{user}', [UserAccessController::class, 'destroy'])
                ->middleware('permission:rbac.users.manage');
        });

        // Security Audit Logs
        Route::get('/audit-logs', [AuditLogController::class, 'index'])
            ->middleware('permission:audit.logs.view');

        // Enterprise Application Info, Branding, Releases & System Diagnostics
        Route::prefix('app-info')->group(function () {
            Route::get('/', [AppInfoController::class, 'show'])
                ->middleware('permission:settings.app.view');
            Route::put('/', [AppInfoController::class, 'update'])
                ->middleware('permission:settings.app.manage');
            Route::post('/upload-asset', [AppInfoController::class, 'uploadAsset'])
                ->middleware('permission:settings.app.manage');
            Route::delete('/assets/{slot}', [AppInfoController::class, 'resetAsset'])
                ->middleware('permission:settings.app.manage');
            Route::post('/releases', [AppInfoController::class, 'storeRelease'])
                ->middleware('permission:settings.app.manage');
            Route::delete('/releases/{release}', [AppInfoController::class, 'destroyRelease'])
                ->middleware('permission:settings.app.manage');
            Route::get('/diagnostics', [AppInfoController::class, 'diagnostics'])
                ->middleware('permission:settings.app.view');
            Route::post('/clear-cache', [AppInfoController::class, 'clearCache'])
                ->middleware('permission:settings.app.manage');
        });

        // Golden Reference Blueprint: Enterprise Documents (CRUD + Approval Workflow + CSV Export)
        Route::prefix('documents')->group(function () {
            Route::get('/', [DocumentController::class, 'index'])
                ->middleware('permission:documents.view');
            Route::get('/export', [DocumentController::class, 'export'])
                ->middleware('permission:documents.export');
            Route::post('/', [DocumentController::class, 'store'])
                ->middleware('permission:documents.create');
            Route::get('/{document}', [DocumentController::class, 'show'])
                ->middleware('permission:documents.view');
            Route::put('/{document}', [DocumentController::class, 'update'])
                ->middleware('permission:documents.update');
            Route::delete('/{document}', [DocumentController::class, 'destroy'])
                ->middleware('permission:documents.delete');
            Route::post('/{document}/transition', [DocumentController::class, 'transition']);
        });

        /*
         |----------------------------------------------------------------------
         | Enterprise Module Route Groups (Ready to Extend)
         |----------------------------------------------------------------------
         | - /api/v1/simpeg/*       -> Data Pegawai, Cuti, Kenaikan Pangkat, Mutasi
         | - /api/v1/perencanaan/*  -> Renstra, RKPD, RKA, Indikator Kinerja
         | - /api/v1/keuangan/*     -> Anggaran, DPA, SPP/SPM/SP2D, SPJ, Akuntansi
         | - /api/v1/sekretariat/*  -> Notulen Rapat, SPPD, Agenda Pimpinan
         */
        // Modul Kepegawaian (SIMPEG — PNS, PPPK, PPPK Paruh Waktu, BLUD)
        Route::prefix('simpeg')->group(function () {
            Route::get('/dashboard', [SimpegDashboardController::class, 'index'])
                ->middleware('permission:simpeg.dashboard.view|simpeg.employees.view');
            Route::get('/references', [SimpegReferenceController::class, 'index'])
                ->middleware('permission:simpeg.employees.view|simpeg.dashboard.view');

            Route::prefix('employees')->group(function () {
                Route::get('/', [SimpegEmployeeController::class, 'index'])
                    ->middleware('permission:simpeg.employees.view');
                Route::get('/export', [SimpegEmployeeController::class, 'export'])
                    ->middleware('permission:simpeg.employees.export|simpeg.employees.view');
                Route::post('/', [SimpegEmployeeController::class, 'store'])
                    ->middleware('permission:simpeg.employees.create|simpeg.employees.manage');
                Route::get('/{employee}', [SimpegEmployeeController::class, 'show'])
                    ->middleware('permission:simpeg.employees.view');
                Route::put('/{employee}', [SimpegEmployeeController::class, 'update'])
                    ->middleware('permission:simpeg.employees.update|simpeg.employees.manage');
                Route::delete('/{employee}', [SimpegEmployeeController::class, 'destroy'])
                    ->middleware('permission:simpeg.employees.delete|simpeg.employees.manage');

                Route::post('/{employee}/careers', [SimpegEmployeeController::class, 'storeCareer'])
                    ->middleware('permission:simpeg.employees.update|simpeg.employees.manage');
                Route::post('/{employee}/contracts', [SimpegEmployeeController::class, 'storeContract'])
                    ->middleware('permission:simpeg.employees.update|simpeg.employees.manage');
                Route::post('/{employee}/educations', [SimpegEmployeeController::class, 'storeEducation'])
                    ->middleware('permission:simpeg.employees.update|simpeg.employees.manage');
                Route::delete('/{employee}/educations/{education}', [SimpegEmployeeController::class, 'destroyEducation'])
                    ->middleware('permission:simpeg.employees.update|simpeg.employees.manage');
                Route::post('/{employee}/transition-category', [SimpegEmployeeController::class, 'transitionCategory'])
                    ->middleware('permission:simpeg.employees.manage|simpeg.employees.update');
            });
        });

        Route::prefix('perencanaan')->middleware('permission:perencanaan.rkpd.view')->group(function () {
            Route::get('/status', fn () => ApiResponse::success(['module' => 'perencanaan', 'ready' => true]));
        });

        Route::prefix('keuangan')->middleware('permission:keuangan.spj.view')->group(function () {
            Route::get('/status', fn () => ApiResponse::success(['module' => 'keuangan', 'ready' => true]));
        });

        Route::prefix('sekretariat')->middleware('permission:sekretariat.sppd.view')->group(function () {
            Route::get('/status', fn () => ApiResponse::success(['module' => 'sekretariat', 'ready' => true]));
        });
    });
});
