<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class AuditLogger
{
    public static function record(
        Request $request,
        string $action,
        ?Model $model = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?int $actorId = null,
    ): AuditLog {
        return AuditLog::create([
            'user_id' => $actorId ?? $request->user()?->id,
            'action' => $action,
            'auditable_type' => $model ? $model::class : null,
            'auditable_id' => $model ? (string) $model->getKey() : null,
            'fiscal_year' => $request->attributes->get('fiscal_year'),
            'org_unit_id' => $request->attributes->get('org_unit_id') ?? $request->user()?->org_unit_id,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);
    }
}
