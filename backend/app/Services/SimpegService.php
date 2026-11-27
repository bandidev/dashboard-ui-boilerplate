<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Role;
use App\Models\Simpeg\SimpegEmployee;
use App\Models\Simpeg\SimpegEmployeeCareer;
use App\Models\Simpeg\SimpegEmployeeContract;
use App\Models\Simpeg\SimpegEmployeeEducation;
use App\Models\Simpeg\SimpegPosition;
use App\Models\User;
use App\Models\UserRoleAssignment;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class SimpegService
{
    public function __construct(
        private readonly RbacService $rbac,
    ) {}

    public function computeRetirementDate(?string $birthDate, int $bupAge = 58): ?string
    {
        if (! $birthDate) {
            return null;
        }

        return Carbon::parse($birthDate)
            ->addYears($bupAge)
            ->addMonthNoOverflow()
            ->startOfMonth()
            ->toDateString();
    }

    /**
     * Automatically provisions a `users` login account whenever a new employee is created.
     *
     * @param  array{account_role_id?: int|null, account_password?: string|null}  $options
     * @return array{user: User, plain_password: string, password_generated: bool, role_name: string}
     */
    public function provisionUserAccount(SimpegEmployee $employee, array $options, ?int $actorId): array
    {
        $passwordGenerated = empty($options['account_password']);
        $plainPassword = $passwordGenerated
            ? 'Smg#'.Str::upper(Str::random(4)).random_int(1000, 9999)
            : (string) $options['account_password'];

        $isActive = in_array($employee->employment_status, SimpegEmployee::ACTIVE_STATUSES, true);

        $user = User::create([
            'name' => $employee->display_name,
            'nip' => $employee->nip ?: $employee->employee_number,
            'org_unit_id' => $employee->org_unit_id,
            'email' => $employee->email,
            'password' => $plainPassword,
            'is_active' => $isActive,
            'avatar_url' => $employee->avatar_url ?: '/media/avatars/300-2.png',
            'email_verified_at' => now(),
        ]);

        $role = ! empty($options['account_role_id'])
            ? Role::query()->find($options['account_role_id'])
            : null;

        if (! $role) {
            $role = Role::query()->where('slug', 'operator')->first();
        }

        if ($role) {
            UserRoleAssignment::create([
                'user_id' => $user->id,
                'role_id' => $role->id,
                'org_unit_id' => $role->scope === 'org_unit' ? $employee->org_unit_id : null,
                'expires_at' => null,
                'assigned_by' => $actorId,
            ]);
        }

        $employee->forceFill(['user_id' => $user->id])->save();

        return [
            'user' => $user,
            'plain_password' => $plainPassword,
            'password_generated' => $passwordGenerated,
            'role_name' => $role?->name ?? 'Tanpa Role',
        ];
    }

    /**
     * Keeps linked `users` login account synchronized when employee profile changes.
     * Immediately revokes Sanctum tokens if employee becomes inactive.
     */
    public function syncLinkedUserAccount(SimpegEmployee $employee, ?User $actor = null): int
    {
        $user = $employee->user;
        if (! $user) {
            return 0;
        }

        $nextActive = in_array($employee->employment_status, SimpegEmployee::ACTIVE_STATUSES, true);
        $wasActive = (bool) $user->is_active;

        if ($wasActive && ! $nextActive) {
            if ($actor) {
                $this->rbac->assertNotSelfDestructiveAction($actor, $user, 'menonaktifkan');
            }
            $this->rbac->assertNotLastSuperAdmin($user, false);
        }

        $user->update([
            'name' => $employee->display_name,
            'nip' => $employee->nip ?: $employee->employee_number,
            'email' => $employee->email,
            'org_unit_id' => $employee->org_unit_id,
            'avatar_url' => $employee->avatar_url ?: $user->avatar_url,
            'is_active' => $nextActive,
        ]);

        if ($wasActive && ! $nextActive) {
            return $this->rbac->revokeAllTokens($user);
        }

        return 0;
    }

    /**
     * Renews or registers an active contract for PPPK, PPPK Paruh Waktu, or BLUD employees.
     *
     * @param  array<string, mixed>  $data
     */
    public function renewContract(SimpegEmployee $employee, array $data, ?int $actorId): SimpegEmployeeContract
    {
        $employee->contracts()
            ->where('status', 'aktif')
            ->update(['status' => 'diperpanjang']);

        $contractType = match ($employee->category) {
            SimpegEmployee::CATEGORY_PPPK => 'pppk',
            SimpegEmployee::CATEGORY_PPPK_PARUH_WAKTU => 'pppk_paruh_waktu',
            SimpegEmployee::CATEGORY_BLUD => $employee->blud_employment_type === 'tetap_blud' ? 'blud_tetap' : 'blud_kontrak',
            default => 'pppk',
        };

        $workHours = $employee->category === SimpegEmployee::CATEGORY_PPPK_PARUH_WAKTU
            ? (int) ($data['work_hours_per_week'] ?? $employee->work_hours_per_week ?? 20)
            : null;

        $remuneration = isset($data['remuneration_amount'])
            ? (float) $data['remuneration_amount']
            : $employee->total_remuneration;

        $contract = SimpegEmployeeContract::create([
            'employee_id' => $employee->id,
            'contract_number' => $data['contract_number'],
            'contract_type' => $contractType,
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'] ?? null,
            'work_hours_per_week' => $workHours,
            'remuneration_amount' => $remuneration,
            'funding_source' => $employee->funding_source,
            'evaluation_score' => $data['evaluation_score'] ?? null,
            'evaluation_grade' => $data['evaluation_grade'] ?? 'Baik',
            'status' => 'aktif',
            'notes' => $data['notes'] ?? null,
            'created_by' => $actorId,
        ]);

        $employee->forceFill([
            'contract_number' => $contract->contract_number,
            'contract_start_date' => $contract->start_date,
            'contract_end_date' => $contract->end_date,
            'work_hours_per_week' => $workHours,
            'base_salary' => isset($data['base_salary']) ? (float) $data['base_salary'] : $employee->base_salary,
            'updated_by' => $actorId,
        ])->save();

        return $contract;
    }

    /**
     * Formal category transition:
     * - PPPK Paruh Waktu -> PPPK Penuh Waktu (KepmenPANRB 16/2025)
     * - BLUD Kontrak -> BLUD Tetap (Permendagri 79/2018)
     *
     * @param  array<string, mixed>  $data
     */
    public function transitionCategory(SimpegEmployee $employee, array $data, ?int $actorId): SimpegEmployeeCareer
    {
        $previousCategory = $employee->category;
        $targetCategory = (string) $data['target_category'];

        if ($previousCategory === SimpegEmployee::CATEGORY_PPPK_PARUH_WAKTU && $targetCategory === SimpegEmployee::CATEGORY_PPPK) {
            $employee->contracts()
                ->where('status', 'aktif')
                ->update(['status' => 'ditingkatkan_pppk']);

            $employee->forceFill([
                'category' => SimpegEmployee::CATEGORY_PPPK,
                'rank_id' => $data['rank_id'],
                'work_hours_per_week' => null,
                'work_schedule_note' => null,
                'transition_status' => 'approved',
                'contract_number' => $data['sk_number'],
                'contract_start_date' => $data['contract_start_date'] ?? $data['tmt_date'],
                'contract_end_date' => $data['contract_end_date'],
                'base_salary' => (float) $data['base_salary'],
                'allowance_amount' => (float) ($data['allowance_amount'] ?? $employee->allowance_amount),
                'next_kgb_date' => Carbon::parse($data['tmt_date'])->addYears(2)->toDateString(),
                'updated_by' => $actorId,
            ])->save();

            SimpegEmployeeContract::create([
                'employee_id' => $employee->id,
                'contract_number' => $data['sk_number'],
                'contract_type' => 'pppk',
                'start_date' => $data['contract_start_date'] ?? $data['tmt_date'],
                'end_date' => $data['contract_end_date'],
                'work_hours_per_week' => null,
                'remuneration_amount' => $employee->total_remuneration,
                'funding_source' => 'apbd',
                'evaluation_grade' => 'Sangat Baik',
                'status' => 'aktif',
                'notes' => 'Pengangkatan resmi dari PPPK Paruh Waktu menjadi PPPK Penuh Waktu.',
                'created_by' => $actorId,
            ]);
        } elseif ($previousCategory === SimpegEmployee::CATEGORY_BLUD && $targetCategory === 'blud_tetap') {
            $employee->contracts()
                ->where('status', 'aktif')
                ->update(['status' => 'diperpanjang']);

            $employee->forceFill([
                'blud_employment_type' => 'tetap_blud',
                'contract_number' => $data['sk_number'],
                'contract_start_date' => $data['tmt_date'],
                'contract_end_date' => null,
                'base_salary' => (float) $data['base_salary'],
                'allowance_amount' => (float) ($data['allowance_amount'] ?? $employee->allowance_amount),
                'service_incentive' => (float) ($data['service_incentive'] ?? $employee->service_incentive),
                'updated_by' => $actorId,
            ])->save();

            SimpegEmployeeContract::create([
                'employee_id' => $employee->id,
                'contract_number' => $data['sk_number'],
                'contract_type' => 'blud_tetap',
                'start_date' => $data['tmt_date'],
                'end_date' => null,
                'remuneration_amount' => $employee->total_remuneration,
                'funding_source' => 'pendapatan_blud',
                'evaluation_grade' => 'Sangat Baik',
                'status' => 'aktif',
                'notes' => 'Pengangkatan dari Pegawai Kontrak/PKWT BLUD menjadi Pegawai Tetap BLUD.',
                'created_by' => $actorId,
            ]);
        }

        return SimpegEmployeeCareer::create([
            'employee_id' => $employee->id,
            'record_type' => 'transisi_kategori',
            'sk_number' => $data['sk_number'],
            'sk_date' => $data['sk_date'],
            'tmt_date' => $data['tmt_date'],
            'rank_id' => $employee->rank_id,
            'position_id' => $employee->position_id,
            'position_title' => $employee->position_title,
            'org_unit_id' => $employee->org_unit_id,
            'previous_category' => $previousCategory === SimpegEmployee::CATEGORY_BLUD ? 'blud_kontrak' : $previousCategory,
            'new_category' => $targetCategory,
            'base_salary' => $employee->base_salary,
            'status' => 'approved',
            'notes' => $data['notes'] ?? 'Transisi status kepegawaian disetujui.',
            'approved_by' => $actorId,
            'approved_at' => now(),
        ]);
    }

    /**
     * @return array{years: int, months: int, label: string}
     */
    public function computeTenure(SimpegEmployee $emp): array
    {
        if (! $emp->join_date) {
            return ['years' => 0, 'months' => 0, 'label' => '0 thn 0 bln'];
        }

        $diff = Carbon::parse($emp->join_date)->diff(Carbon::today());
        $years = (int) $diff->y;
        $months = (int) $diff->m;

        return [
            'years' => $years,
            'months' => $months,
            'label' => "{$years} thn {$months} bln",
        ];
    }

    /**
     * @return array{days_remaining: int|null, urgency: string, label: string}
     */
    public function computeContractStatus(SimpegEmployee $emp): array
    {
        if ($emp->category === SimpegEmployee::CATEGORY_PNS) {
            return ['days_remaining' => null, 'urgency' => 'permanent', 'label' => 'PNS Tetap'];
        }

        if ($emp->category === SimpegEmployee::CATEGORY_BLUD && $emp->blud_employment_type === 'tetap_blud') {
            return ['days_remaining' => null, 'urgency' => 'permanent', 'label' => 'Tetap BLUD'];
        }

        if (! $emp->contract_end_date) {
            return ['days_remaining' => null, 'urgency' => 'safe', 'label' => 'Belum diatur'];
        }

        $days = (int) Carbon::today()->diffInDays(Carbon::parse($emp->contract_end_date), false);

        if ($days < 0) {
            return ['days_remaining' => $days, 'urgency' => 'expired', 'label' => 'Berakhir '.abs($days).' hr lalu'];
        }
        if ($days <= 30) {
            return ['days_remaining' => $days, 'urgency' => 'critical', 'label' => "Sisa {$days} hari"];
        }
        if ($days <= 90) {
            return ['days_remaining' => $days, 'urgency' => 'warning', 'label' => "Sisa {$days} hari"];
        }

        return ['days_remaining' => $days, 'urgency' => 'safe', 'label' => "Sisa {$days} hari"];
    }

    public function computeProfileCompleteness(SimpegEmployee $emp): int
    {
        $checks = [
            ! empty($emp->full_name),
            ! empty($emp->email),
            ! empty($emp->phone),
            ! empty($emp->nik),
            ! empty($emp->birth_date),
            ! empty($emp->address),
            ! empty($emp->position_title),
            ! empty($emp->work_unit_detail),
            $emp->category === SimpegEmployee::CATEGORY_BLUD
                ? ! empty($emp->employee_number)
                : ! empty($emp->nip),
            (float) $emp->base_salary > 0,
            ! empty($emp->user_id),
            $emp->relationLoaded('educations')
                ? $emp->educations->isNotEmpty()
                : ($emp->educations_count ?? 0) > 0,
        ];

        $filled = count(array_filter($checks));

        return (int) round(($filled / count($checks)) * 100);
    }

    /**
     * Resolves denormalized position fields from `simpeg_positions` if selected.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function enrichFromPositionAndRules(array $data): array
    {
        if (! empty($data['position_id'])) {
            $pos = SimpegPosition::query()->find($data['position_id']);
            if ($pos) {
                $data['position_title'] = $data['position_title'] ?? $pos->name;
                $data['position_type'] = $data['position_type'] ?? $pos->position_type;
                $data['echelon'] = $data['echelon'] ?? $pos->echelon;
                $data['job_class'] = $data['job_class'] ?? $pos->job_class;
                if (empty($data['bup_age'])) {
                    $data['bup_age'] = $pos->bup_age;
                }
            }
        }

        $category = $data['category'] ?? SimpegEmployee::CATEGORY_PNS;

        if ($category === SimpegEmployee::CATEGORY_PNS) {
            $bup = (int) ($data['bup_age'] ?? 58);
            $data['bup_age'] = $bup;
            $data['retirement_date'] = $this->computeRetirementDate($data['birth_date'] ?? null, $bup);
            $data['funding_source'] = 'apbd';
            $data['service_incentive'] = 0;
            $data['work_hours_per_week'] = null;
            $data['blud_employment_type'] = null;
            $data['transition_status'] = null;
        } elseif ($category === SimpegEmployee::CATEGORY_PPPK) {
            $data['funding_source'] = 'apbd';
            $data['service_incentive'] = 0;
            $data['work_hours_per_week'] = null;
            $data['blud_employment_type'] = null;
            $data['pns_status'] = null;
            $data['retirement_date'] = null;
        } elseif ($category === SimpegEmployee::CATEGORY_PPPK_PARUH_WAKTU) {
            $data['funding_source'] = 'apbd';
            $data['rank_id'] = null;
            $data['service_incentive'] = 0;
            $data['blud_employment_type'] = null;
            $data['pns_status'] = null;
            $data['retirement_date'] = null;
            $data['transition_status'] = $data['transition_status'] ?? 'none';
        } elseif ($category === SimpegEmployee::CATEGORY_BLUD) {
            $data['funding_source'] = 'pendapatan_blud';
            $data['nip'] = null;
            $data['rank_id'] = null;
            $data['pns_status'] = null;
            $data['retirement_date'] = null;
            $data['work_hours_per_week'] = null;
            $data['transition_status'] = null;
            if (($data['blud_employment_type'] ?? null) === 'tetap_blud') {
                $data['contract_end_date'] = null;
            }
        }

        return $data;
    }

    /**
     * @return array<string, mixed>
     */
    public function serializeSummary(SimpegEmployee $emp): array
    {
        $tenure = $this->computeTenure($emp);
        $contractStatus = $this->computeContractStatus($emp);

        return [
            'id' => $emp->id,
            'user_id' => $emp->user_id,
            'category' => $emp->category,
            'nip' => $emp->nip,
            'employee_number' => $emp->employee_number,
            'identifier' => $emp->nip ?: ($emp->employee_number ?: '-'),
            'nik' => $emp->nik,
            'full_name' => $emp->full_name,
            'front_title' => $emp->front_title,
            'back_title' => $emp->back_title,
            'display_name' => $emp->display_name,
            'gender' => $emp->gender,
            'birth_place' => $emp->birth_place,
            'birth_date' => $emp->birth_date?->format('Y-m-d'),
            'email' => $emp->email,
            'phone' => $emp->phone,
            'address' => $emp->address,
            'avatar_url' => $emp->avatar_url ?: '/media/avatars/300-2.png',
            'employment_status' => $emp->employment_status,
            'join_date' => $emp->join_date?->format('Y-m-d'),
            'org_unit_id' => $emp->org_unit_id,
            'org_unit' => $emp->orgUnit ? [
                'id' => $emp->orgUnit->id,
                'code' => $emp->orgUnit->code,
                'name' => $emp->orgUnit->name,
                'short_name' => $emp->orgUnit->short_name,
            ] : null,
            'rank_id' => $emp->rank_id,
            'rank' => $emp->rank ? [
                'id' => $emp->rank->id,
                'category' => $emp->rank->category,
                'code' => $emp->rank->code,
                'name' => $emp->rank->name,
                'label' => $emp->rank->category === 'pns'
                    ? "{$emp->rank->name} ({$emp->rank->code})"
                    : "Golongan {$emp->rank->code}",
            ] : null,
            'position_id' => $emp->position_id,
            'position_title' => $emp->position_title,
            'position_type' => $emp->position_type,
            'echelon' => $emp->echelon,
            'job_class' => $emp->job_class,
            'work_unit_detail' => $emp->work_unit_detail,
            'pns_status' => $emp->pns_status,
            'tmt_cpns' => $emp->tmt_cpns?->format('Y-m-d'),
            'tmt_pns' => $emp->tmt_pns?->format('Y-m-d'),
            'tmt_rank' => $emp->tmt_rank?->format('Y-m-d'),
            'tmt_position' => $emp->tmt_position?->format('Y-m-d'),
            'mkg_years' => $emp->mkg_years,
            'mkg_months' => $emp->mkg_months,
            'next_kgb_date' => $emp->next_kgb_date?->format('Y-m-d'),
            'next_promotion_date' => $emp->next_promotion_date?->format('Y-m-d'),
            'bup_age' => $emp->bup_age,
            'retirement_date' => $emp->retirement_date?->format('Y-m-d'),
            'karpeg_number' => $emp->karpeg_number,
            'contract_number' => $emp->contract_number,
            'contract_start_date' => $emp->contract_start_date?->format('Y-m-d'),
            'contract_end_date' => $emp->contract_end_date?->format('Y-m-d'),
            'work_hours_per_week' => $emp->work_hours_per_week,
            'work_schedule_note' => $emp->work_schedule_note,
            'transition_status' => $emp->transition_status,
            'blud_employment_type' => $emp->blud_employment_type,
            'funding_source' => $emp->funding_source,
            'credential_number' => $emp->credential_number,
            'credential_expires_at' => $emp->credential_expires_at?->format('Y-m-d'),
            'base_salary' => (float) $emp->base_salary,
            'allowance_amount' => (float) $emp->allowance_amount,
            'service_incentive' => (float) $emp->service_incentive,
            'total_remuneration' => $emp->total_remuneration,
            'annual_leave_quota' => $emp->annual_leave_quota,
            'annual_leave_used' => $emp->annual_leave_used,
            'annual_leave_remaining' => max(0, $emp->annual_leave_quota - $emp->annual_leave_used),
            'tenure' => $tenure,
            'contract_status' => $contractStatus,
            'profile_completeness' => $this->computeProfileCompleteness($emp),
            'user_account' => $emp->user ? [
                'id' => $emp->user->id,
                'email' => $emp->user->email,
                'is_active' => (bool) $emp->user->is_active,
                'last_login_at' => $emp->user->last_login_at?->toISOString(),
                'roles' => $emp->user->relationLoaded('roleAssignments')
                    ? $emp->user->roleAssignments
                        ->map(fn ($a) => $a->role?->name)
                        ->filter()
                        ->unique()
                        ->values()
                        ->all()
                    : [],
            ] : null,
            'notes' => $emp->notes,
            'created_at' => $emp->created_at?->toISOString(),
            'updated_at' => $emp->updated_at?->toISOString(),
        ];
    }

    /**
     * Full 360° profile payload for EmployeeDetailSheet.
     *
     * @return array<string, mixed>
     */
    public function serializeDetail(SimpegEmployee $emp): array
    {
        $emp->loadMissing([
            'orgUnit',
            'rank',
            'position',
            'user.roleAssignments.role',
            'careers.rank',
            'careers.orgUnit',
            'careers.approver',
            'contracts.creator',
            'educations',
        ]);

        $recentAudits = AuditLog::query()
            ->with('user:id,name,email')
            ->where('auditable_type', SimpegEmployee::class)
            ->where('auditable_id', (string) $emp->id)
            ->orderByDesc('created_at')
            ->limit(15)
            ->get()
            ->map(fn (AuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'actor_name' => $log->user?->name ?? 'Sistem',
                'ip_address' => $log->ip_address,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
                'created_at' => $log->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        return array_merge($this->serializeSummary($emp), [
            'careers' => $emp->careers->map(fn (SimpegEmployeeCareer $c) => [
                'id' => $c->id,
                'record_type' => $c->record_type,
                'sk_number' => $c->sk_number,
                'sk_date' => $c->sk_date?->format('Y-m-d'),
                'tmt_date' => $c->tmt_date?->format('Y-m-d'),
                'rank' => $c->rank ? [
                    'id' => $c->rank->id,
                    'code' => $c->rank->code,
                    'name' => $c->rank->name,
                ] : null,
                'position_title' => $c->position_title,
                'org_unit' => $c->orgUnit ? [
                    'id' => $c->orgUnit->id,
                    'code' => $c->orgUnit->code,
                    'name' => $c->orgUnit->name,
                    'short_name' => $c->orgUnit->short_name,
                ] : null,
                'previous_category' => $c->previous_category,
                'new_category' => $c->new_category,
                'base_salary' => $c->base_salary !== null ? (float) $c->base_salary : null,
                'status' => $c->status,
                'notes' => $c->notes,
                'approved_by_name' => $c->approver?->name,
                'approved_at' => $c->approved_at?->toISOString(),
            ])->values()->all(),
            'contracts' => $emp->contracts->map(fn (SimpegEmployeeContract $ct) => [
                'id' => $ct->id,
                'contract_number' => $ct->contract_number,
                'contract_type' => $ct->contract_type,
                'start_date' => $ct->start_date?->format('Y-m-d'),
                'end_date' => $ct->end_date?->format('Y-m-d'),
                'work_hours_per_week' => $ct->work_hours_per_week,
                'remuneration_amount' => (float) $ct->remuneration_amount,
                'funding_source' => $ct->funding_source,
                'evaluation_score' => $ct->evaluation_score !== null ? (float) $ct->evaluation_score : null,
                'evaluation_grade' => $ct->evaluation_grade,
                'status' => $ct->status,
                'notes' => $ct->notes,
                'created_by_name' => $ct->creator?->name,
            ])->values()->all(),
            'educations' => $emp->educations->map(fn (SimpegEmployeeEducation $ed) => [
                'id' => $ed->id,
                'entry_type' => $ed->entry_type,
                'level' => $ed->level,
                'institution' => $ed->institution,
                'major' => $ed->major,
                'graduation_year' => $ed->graduation_year,
                'certificate_number' => $ed->certificate_number,
                'expires_at' => $ed->expires_at?->format('Y-m-d'),
                'is_highest' => (bool) $ed->is_highest,
            ])->values()->all(),
            'activity_logs' => $recentAudits,
        ]);
    }
}
