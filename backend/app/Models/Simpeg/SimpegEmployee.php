<?php

namespace App\Models\Simpeg;

use App\Models\OrgUnit;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class SimpegEmployee extends Model
{
    use SoftDeletes;

    protected $table = 'simpeg_employees';

    public const CATEGORY_PNS = 'pns';

    public const CATEGORY_PPPK = 'pppk';

    public const CATEGORY_PPPK_PARUH_WAKTU = 'pppk_paruh_waktu';

    public const CATEGORY_BLUD = 'blud';

    public const CATEGORIES = [
        self::CATEGORY_PNS,
        self::CATEGORY_PPPK,
        self::CATEGORY_PPPK_PARUH_WAKTU,
        self::CATEGORY_BLUD,
    ];

    public const ACTIVE_STATUSES = ['aktif', 'cuti', 'tugas_belajar'];

    protected $fillable = [
        'user_id',
        'org_unit_id',
        'category',
        'nip',
        'employee_number',
        'nik',
        'full_name',
        'front_title',
        'back_title',
        'gender',
        'birth_place',
        'birth_date',
        'email',
        'phone',
        'address',
        'avatar_url',
        'employment_status',
        'join_date',
        'rank_id',
        'position_id',
        'position_title',
        'position_type',
        'echelon',
        'job_class',
        'work_unit_detail',
        'pns_status',
        'tmt_cpns',
        'tmt_pns',
        'tmt_rank',
        'tmt_position',
        'mkg_years',
        'mkg_months',
        'next_kgb_date',
        'next_promotion_date',
        'bup_age',
        'retirement_date',
        'karpeg_number',
        'contract_number',
        'contract_start_date',
        'contract_end_date',
        'work_hours_per_week',
        'work_schedule_note',
        'transition_status',
        'blud_employment_type',
        'funding_source',
        'credential_number',
        'credential_expires_at',
        'base_salary',
        'allowance_amount',
        'service_incentive',
        'annual_leave_quota',
        'annual_leave_used',
        'notes',
        'created_by',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
            'join_date' => 'date',
            'tmt_cpns' => 'date',
            'tmt_pns' => 'date',
            'tmt_rank' => 'date',
            'tmt_position' => 'date',
            'next_kgb_date' => 'date',
            'next_promotion_date' => 'date',
            'retirement_date' => 'date',
            'contract_start_date' => 'date',
            'contract_end_date' => 'date',
            'credential_expires_at' => 'date',
            'job_class' => 'integer',
            'mkg_years' => 'integer',
            'mkg_months' => 'integer',
            'bup_age' => 'integer',
            'work_hours_per_week' => 'integer',
            'annual_leave_quota' => 'integer',
            'annual_leave_used' => 'integer',
            'base_salary' => 'decimal:2',
            'allowance_amount' => 'decimal:2',
            'service_incentive' => 'decimal:2',
        ];
    }

    public function getDisplayNameAttribute(): string
    {
        $parts = [];
        if ($this->front_title) {
            $parts[] = trim($this->front_title);
        }
        $parts[] = trim($this->full_name);
        $name = implode(' ', $parts);

        if ($this->back_title) {
            return $name.', '.trim($this->back_title);
        }

        return $name;
    }

    public function getTotalRemunerationAttribute(): float
    {
        return (float) $this->base_salary + (float) $this->allowance_amount + (float) $this->service_incentive;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function orgUnit(): BelongsTo
    {
        return $this->belongsTo(OrgUnit::class);
    }

    public function rank(): BelongsTo
    {
        return $this->belongsTo(SimpegRank::class, 'rank_id');
    }

    public function position(): BelongsTo
    {
        return $this->belongsTo(SimpegPosition::class, 'position_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function careers(): HasMany
    {
        return $this->hasMany(SimpegEmployeeCareer::class, 'employee_id')->orderByDesc('tmt_date')->orderByDesc('id');
    }

    public function contracts(): HasMany
    {
        return $this->hasMany(SimpegEmployeeContract::class, 'employee_id')->orderByDesc('start_date')->orderByDesc('id');
    }

    public function educations(): HasMany
    {
        return $this->hasMany(SimpegEmployeeEducation::class, 'employee_id')->orderByDesc('is_highest')->orderByDesc('graduation_year')->orderByDesc('id');
    }
}
