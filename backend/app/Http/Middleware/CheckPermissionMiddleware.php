<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Route-level RBAC middleware.
 * Usage: `->middleware('permission:documents.approve')`
 * Multiple (OR): `->middleware('permission:documents.verify|documents.approve')`
 *
 * Evaluates effective permissions within the active `X-Org-Unit-Id` workspace context
 * (respecting scoped role assignments, Plt./Plh. expiry, and allow/deny overrides).
 */
class CheckPermissionMiddleware
{
    public function handle(Request $request, Closure $next, string $permissions): Response
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('Unauthenticated.', 401);
        }

        if (! $user->is_active) {
            return ApiResponse::error(
                'Akun Anda telah dinonaktifkan. Hubungi administrator.',
                403,
            );
        }

        $orgUnitId = $request->attributes->get('org_unit_id');
        $required = array_values(array_filter(explode('|', $permissions)));

        if ($required !== [] && ! $user->hasPermission($required, is_int($orgUnitId) ? $orgUnitId : null)) {
            return ApiResponse::error(
                'Anda tidak memiliki hak akses untuk tindakan ini.',
                403,
            );
        }

        return $next($request);
    }
}
