<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Extracts enterprise workspace headers injected by the React frontend (`apiClient`):
 * - `X-Fiscal-Year` (Tahun Anggaran aktif)
 * - `X-Org-Unit-Id` (Unit Kerja / OPD aktif)
 */
class EnterpriseContextMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $fiscalYear = $request->header('X-Fiscal-Year');
        if ($fiscalYear !== null && is_numeric($fiscalYear)) {
            $year = (int) $fiscalYear;
            if ($year >= 2000 && $year <= 2100) {
                $request->attributes->set('fiscal_year', $year);
            }
        }

        $orgUnitId = $request->header('X-Org-Unit-Id');
        if ($orgUnitId !== null && is_numeric($orgUnitId)) {
            $request->attributes->set('org_unit_id', (int) $orgUnitId);
        }

        return $next($request);
    }
}
