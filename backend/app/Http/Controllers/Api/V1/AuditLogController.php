<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $baseQuery = AuditLog::query()->with(['user:id,name,email,nip']);

        if ($search = $request->string('search')->trim()->toString()) {
            $operator = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $baseQuery->where(function (Builder $q) use ($search, $operator) {
                $q->where('action', $operator, "%{$search}%")
                    ->orWhere('ip_address', $operator, "%{$search}%")
                    ->orWhere('auditable_id', $operator, "%{$search}%")
                    ->orWhereHas('user', fn (Builder $u) => $u->where('name', $operator, "%{$search}%"));
            });
        }

        $actionCounts = (clone $baseQuery)
            ->selectRaw('action, COUNT(*) as total')
            ->groupBy('action')
            ->pluck('total', 'action')
            ->all();

        $query = clone $baseQuery;
        if ($request->filled('action')) {
            $rawActions = $request->input('action');
            $actions = is_array($rawActions)
                ? $rawActions
                : array_filter(array_map('trim', explode(',', (string) $rawActions)));
            if ($actions !== []) {
                $query->whereIn('action', $actions);
            }
        }

        $perPage = min(100, max(1, (int) $request->integer('per_page', 10)));
        $paginator = $query->orderByDesc('created_at')->orderByDesc('id')->paginate($perPage);

        return ApiResponse::paginated(
            $paginator,
            fn (AuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'auditable_type' => $log->auditable_type ? class_basename($log->auditable_type) : null,
                'auditable_id' => $log->auditable_id,
                'fiscal_year' => $log->fiscal_year,
                'org_unit_id' => $log->org_unit_id,
                'ip_address' => $log->ip_address,
                'user_agent' => $log->user_agent,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
                'user' => $log->user ? [
                    'id' => $log->user->id,
                    'name' => $log->user->name,
                    'email' => $log->user->email,
                    'nip' => $log->user->nip,
                ] : null,
                'created_at' => $log->created_at?->toISOString(),
            ],
            [
                'actionCounts' => $actionCounts,
            ],
        );
    }
}
