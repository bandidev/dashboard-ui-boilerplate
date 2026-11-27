<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\FiscalYear;
use App\Models\OrgUnit;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class ContextController extends Controller
{
    public function orgUnits(): JsonResponse
    {
        $units = OrgUnit::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get()
            ->map(fn (OrgUnit $unit) => [
                'id' => (string) $unit->id,
                'code' => $unit->code,
                'name' => $unit->name,
                'shortName' => $unit->short_name ?: $unit->name,
            ]);

        return ApiResponse::success($units);
    }

    public function fiscalYears(): JsonResponse
    {
        $years = FiscalYear::query()
            ->orderByDesc('year')
            ->get()
            ->map(fn (FiscalYear $fy) => [
                'year' => $fy->year,
                'label' => $fy->label,
                'isActive' => $fy->is_active,
                'isLocked' => $fy->is_locked,
            ]);

        return ApiResponse::success($years);
    }
}
