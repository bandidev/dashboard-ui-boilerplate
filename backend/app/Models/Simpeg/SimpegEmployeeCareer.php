<?php

namespace App\Models\Simpeg;

use App\Models\OrgUnit;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SimpegEmployeeCareer extends Model
{
    protected $table = 'simpeg_employee_careers';

    protected $fillable = [
        'employee_id',
        'record_type',
        'sk_number',
        'sk_date',
        'tmt_date',
        'rank_id',
        'position_id',
        'position_title',
        'org_unit_id',
        'previous_category',
        'new_category',
        'base_salary',
        'status',
        'notes',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'sk_date' => 'date',
            'tmt_date' => 'date',
            'approved_at' => 'datetime',
            'base_salary' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(SimpegEmployee::class, 'employee_id');
    }

    public function rank(): BelongsTo
    {
        return $this->belongsTo(SimpegRank::class, 'rank_id');
    }

    public function position(): BelongsTo
    {
        return $this->belongsTo(SimpegPosition::class, 'position_id');
    }

    public function orgUnit(): BelongsTo
    {
        return $this->belongsTo(OrgUnit::class, 'org_unit_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
