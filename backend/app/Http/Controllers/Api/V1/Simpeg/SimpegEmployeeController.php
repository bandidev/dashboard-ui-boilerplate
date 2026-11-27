<?php

namespace App\Http\Controllers\Api\V1\Simpeg;

use App\Http\Controllers\Controller;
use App\Http\Requests\Simpeg\StoreEmployeeCareerRequest;
use App\Http\Requests\Simpeg\StoreEmployeeContractRequest;
use App\Http\Requests\Simpeg\StoreEmployeeEducationRequest;
use App\Http\Requests\Simpeg\StoreEmployeeRequest;
use App\Http\Requests\Simpeg\TransitionEmployeeCategoryRequest;
use App\Http\Requests\Simpeg\UpdateEmployeeRequest;
use App\Models\Simpeg\SimpegEmployee;
use App\Models\Simpeg\SimpegEmployeeCareer;
use App\Models\Simpeg\SimpegEmployeeContract;
use App\Models\Simpeg\SimpegEmployeeEducation;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\RbacService;
use App\Services\SimpegService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SimpegEmployeeController extends Controller
{
    private const SORTABLE_COLUMNS = [
        'full_name',
        'category',
        'nip',
        'employee_number',
        'position_title',
        'employment_status',
        'join_date',
        'contract_end_date',
        'base_salary',
        'created_at',
    ];

    public function __construct(
        private readonly SimpegService $simpeg,
        private readonly RbacService $rbac,
    ) {}

    public function index(Request $request): JsonResponse
    {
        // Facet counts BEFORE category filter so Metronic Category Tabs always reflect DB totals
        $baseWithoutCategory = $this->buildFilteredQuery($request, includeCategory: false);
        $catCountsRaw = (clone $baseWithoutCategory)
            ->selectRaw('category, COUNT(*) as total')
            ->groupBy('category')
            ->pluck('total', 'category')
            ->all();

        $byCategory = [
            'all' => array_sum($catCountsRaw),
            'pns' => (int) ($catCountsRaw['pns'] ?? 0),
            'pppk' => (int) ($catCountsRaw['pppk'] ?? 0),
            'pppk_paruh_waktu' => (int) ($catCountsRaw['pppk_paruh_waktu'] ?? 0),
            'blud' => (int) ($catCountsRaw['blud'] ?? 0),
        ];

        $baseWithoutStatus = $this->buildFilteredQuery($request, includeStatus: false);
        $byStatus = (clone $baseWithoutStatus)
            ->selectRaw('employment_status, COUNT(*) as total')
            ->groupBy('employment_status')
            ->pluck('total', 'employment_status')
            ->map(fn ($v) => (int) $v)
            ->all();

        $baseWithoutUnit = $this->buildFilteredQuery($request, includeOrgUnit: false);
        $byOrgUnit = (clone $baseWithoutUnit)
            ->selectRaw('org_unit_id, COUNT(*) as total')
            ->groupBy('org_unit_id')
            ->pluck('total', 'org_unit_id')
            ->map(fn ($v) => (int) $v)
            ->all();

        $baseWithoutPosType = $this->buildFilteredQuery($request, includePositionType: false);
        $byPositionType = (clone $baseWithoutPosType)
            ->selectRaw('position_type, COUNT(*) as total')
            ->groupBy('position_type')
            ->pluck('total', 'position_type')
            ->map(fn ($v) => (int) $v)
            ->all();

        // Summary KPI totals across all 4 categories (before category tab filter)
        $summaryRows = (clone $baseWithoutCategory)
            ->select(['category', 'employment_status', 'base_salary', 'allowance_amount', 'service_incentive', 'contract_end_date', 'blud_employment_type'])
            ->get();

        $today = Carbon::today();
        $expiring90d = $summaryRows->filter(function (SimpegEmployee $e) use ($today) {
            if (! $e->contract_end_date || ($e->category === 'blud' && $e->blud_employment_type === 'tetap_blud')) {
                return false;
            }

            return $today->diffInDays(Carbon::parse($e->contract_end_date), false) <= 90;
        })->count();

        $totalMonthlyRemuneration = round(
            (float) $summaryRows->sum(fn (SimpegEmployee $e) => (float) $e->base_salary + (float) $e->allowance_amount + (float) $e->service_incentive),
            2,
        );

        $query = $this->buildFilteredQuery($request);

        $sortBy = $request->string('sort_by')->toString();
        $sortDir = strtolower($request->string('sort_dir', 'asc')->toString()) === 'desc' ? 'desc' : 'asc';

        if (in_array($sortBy, self::SORTABLE_COLUMNS, true)) {
            $query->orderBy($sortBy, $sortDir);
        } else {
            $query->orderBy('full_name', 'asc');
        }

        $perPage = min(100, max(1, (int) $request->integer('per_page', 10)));
        $paginator = $query
            ->with(['orgUnit:id,code,name,short_name', 'rank:id,category,code,name', 'user.roleAssignments.role:id,slug,name'])
            ->withCount('educations')
            ->paginate($perPage);

        return ApiResponse::paginated(
            $paginator,
            fn (SimpegEmployee $emp) => $this->simpeg->serializeSummary($emp),
            [
                'summary' => [
                    'totalCount' => $summaryRows->count(),
                    'activeCount' => $summaryRows->whereIn('employment_status', SimpegEmployee::ACTIVE_STATUSES)->count(),
                    'expiringContractsCount' => $expiring90d,
                    'totalMonthlyRemuneration' => $totalMonthlyRemuneration,
                    'byCategory' => $byCategory,
                    'byStatus' => $byStatus,
                    'byOrgUnit' => $byOrgUnit,
                    'byPositionType' => $byPositionType,
                ],
            ],
        );
    }

    public function store(StoreEmployeeRequest $request): JsonResponse
    {
        $validated = $request->validated();
        /** @var User $actor */
        $actor = $request->user();

        $accountOptions = [
            'account_role_id' => $validated['account_role_id'] ?? null,
            'account_password' => $validated['account_password'] ?? null,
        ];
        unset($validated['account_role_id'], $validated['account_password']);

        $prepared = $this->simpeg->enrichFromPositionAndRules($validated);

        [$employee, $provisioned] = DB::transaction(function () use ($prepared, $accountOptions, $actor, $request) {
            $employee = SimpegEmployee::create([
                ...$prepared,
                'avatar_url' => $prepared['avatar_url'] ?? '/media/avatars/300-2.png',
                'created_by' => $actor->id,
                'updated_by' => $actor->id,
            ]);

            // Auto-provision linked `users` login account (Keputusan #3)
            $provisioned = $this->simpeg->provisionUserAccount($employee, $accountOptions, $actor->id);

            // Create initial career & contract history records
            SimpegEmployeeCareer::create([
                'employee_id' => $employee->id,
                'record_type' => $employee->category === 'pns' ? 'pangkat' : 'jabatan',
                'sk_number' => $employee->contract_number ?: 'SK-PENGANGKATAN/'.now()->format('Y').'/'.str_pad((string) $employee->id, 4, '0', STR_PAD_LEFT),
                'sk_date' => $employee->tmt_rank ?? $employee->contract_start_date ?? $employee->join_date,
                'tmt_date' => $employee->tmt_rank ?? $employee->contract_start_date ?? $employee->join_date,
                'rank_id' => $employee->rank_id,
                'position_id' => $employee->position_id,
                'position_title' => $employee->position_title,
                'org_unit_id' => $employee->org_unit_id,
                'base_salary' => $employee->base_salary,
                'status' => 'approved',
                'notes' => 'Registrasi awal kepegawaian dan pembuatan akun login otomatis.',
                'approved_by' => $actor->id,
                'approved_at' => now(),
            ]);

            if ($employee->category !== SimpegEmployee::CATEGORY_PNS) {
                $contractType = match ($employee->category) {
                    SimpegEmployee::CATEGORY_PPPK => 'pppk',
                    SimpegEmployee::CATEGORY_PPPK_PARUH_WAKTU => 'pppk_paruh_waktu',
                    SimpegEmployee::CATEGORY_BLUD => $employee->blud_employment_type === 'tetap_blud' ? 'blud_tetap' : 'blud_kontrak',
                    default => 'pppk',
                };

                SimpegEmployeeContract::create([
                    'employee_id' => $employee->id,
                    'contract_number' => $employee->contract_number ?: 'PK/'.now()->format('Y').'/'.str_pad((string) $employee->id, 4, '0', STR_PAD_LEFT),
                    'contract_type' => $contractType,
                    'start_date' => $employee->contract_start_date ?? $employee->join_date,
                    'end_date' => $employee->contract_end_date,
                    'work_hours_per_week' => $employee->work_hours_per_week,
                    'remuneration_amount' => $employee->total_remuneration,
                    'funding_source' => $employee->funding_source,
                    'status' => 'aktif',
                    'notes' => 'Perjanjian kerja awal saat pendaftaran pegawai.',
                    'created_by' => $actor->id,
                ]);
            }

            AuditLogger::record(
                $request,
                'simpeg.employee.created',
                $employee,
                null,
                [
                    'category' => $employee->category,
                    'display_name' => $employee->display_name,
                    'identifier' => $employee->nip ?: $employee->employee_number,
                    'email' => $employee->email,
                    'user_id' => $provisioned['user']->id,
                    'role' => $provisioned['role_name'],
                ],
            );

            return [$employee, $provisioned];
        });

        return ApiResponse::created(
            $this->simpeg->serializeDetail($employee),
            'Pegawai baru berhasil didaftarkan sekaligus akun login otomatis telah dibuat.',
            [
                'provisioned_account' => [
                    'user_id' => $provisioned['user']->id,
                    'email' => $provisioned['user']->email,
                    'role_name' => $provisioned['role_name'],
                    'plain_password' => $provisioned['plain_password'],
                    'password_generated' => $provisioned['password_generated'],
                ],
            ],
        );
    }

    public function show(SimpegEmployee $employee): JsonResponse
    {
        return ApiResponse::success($this->simpeg->serializeDetail($employee));
    }

    public function update(UpdateEmployeeRequest $request, SimpegEmployee $employee): JsonResponse
    {
        $validated = $request->validated();
        /** @var User $actor */
        $actor = $request->user();

        $prepared = $this->simpeg->enrichFromPositionAndRules($validated);
        $oldValues = $employee->only(['category', 'full_name', 'email', 'org_unit_id', 'employment_status', 'rank_id', 'position_title', 'base_salary', 'contract_end_date']);

        $revokedTokens = DB::transaction(function () use ($employee, $prepared, $actor, $oldValues, $request) {
            $employee->fill($prepared);
            $employee->updated_by = $actor->id;
            $employee->save();

            $revoked = $this->simpeg->syncLinkedUserAccount($employee, $actor);

            AuditLogger::record(
                $request,
                'simpeg.employee.updated',
                $employee,
                $oldValues,
                array_merge(
                    $employee->only(array_keys($oldValues)),
                    $revoked > 0 ? ['tokens_revoked' => $revoked] : [],
                ),
            );

            return $revoked;
        });

        $employee->refresh();

        return ApiResponse::success(
            $this->simpeg->serializeDetail($employee),
            $revokedTokens > 0
                ? "Data pegawai diperbarui dan {$revokedTokens} sesi login aktif telah dicabut."
                : 'Data kepegawaian dan sinkronisasi akun berhasil diperbarui.',
        );
    }

    public function destroy(Request $request, SimpegEmployee $employee): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $linkedUser = $employee->user;

        if ($linkedUser) {
            $this->rbac->assertNotSelfDestructiveAction($actor, $linkedUser, 'menghapus data pegawai dan menonaktifkan akun');
            $this->rbac->assertNotLastSuperAdmin($linkedUser, false);
        }

        $snapshot = [
            'display_name' => $employee->display_name,
            'category' => $employee->category,
            'identifier' => $employee->nip ?: $employee->employee_number,
            'email' => $employee->email,
        ];

        DB::transaction(function () use ($employee, $linkedUser, $request, $snapshot) {
            $revoked = 0;
            if ($linkedUser) {
                $linkedUser->update(['is_active' => false]);
                $revoked = $this->rbac->revokeAllTokens($linkedUser);
            }

            AuditLogger::record(
                $request,
                'simpeg.employee.deleted',
                $employee,
                $snapshot,
                ['archived' => true, 'user_deactivated' => (bool) $linkedUser, 'tokens_revoked' => $revoked],
            );

            $employee->delete();
        });

        return ApiResponse::success(null, 'Data pegawai berhasil diarsipkan dan akun login terkait telah dinonaktifkan.');
    }

    public function storeCareer(StoreEmployeeCareerRequest $request, SimpegEmployee $employee): JsonResponse
    {
        $validated = $request->validated();
        /** @var User $actor */
        $actor = $request->user();

        $career = DB::transaction(function () use ($employee, $validated, $actor, $request) {
            $career = SimpegEmployeeCareer::create([
                'employee_id' => $employee->id,
                'record_type' => $validated['record_type'],
                'sk_number' => $validated['sk_number'],
                'sk_date' => $validated['sk_date'],
                'tmt_date' => $validated['tmt_date'],
                'rank_id' => $validated['rank_id'] ?? $employee->rank_id,
                'position_id' => $validated['position_id'] ?? $employee->position_id,
                'position_title' => $validated['position_title'] ?? $employee->position_title,
                'org_unit_id' => $validated['org_unit_id'] ?? $employee->org_unit_id,
                'base_salary' => $validated['base_salary'] ?? $employee->base_salary,
                'status' => 'approved',
                'notes' => $validated['notes'] ?? null,
                'approved_by' => $actor->id,
                'approved_at' => now(),
            ]);

            if (! empty($validated['apply_to_profile'])) {
                $updates = ['updated_by' => $actor->id];
                if (! empty($validated['rank_id'])) {
                    $updates['rank_id'] = $validated['rank_id'];
                    $updates['tmt_rank'] = $validated['tmt_date'];
                    if ($employee->category === SimpegEmployee::CATEGORY_PNS) {
                        $updates['next_promotion_date'] = Carbon::parse($validated['tmt_date'])->addYears(4)->toDateString();
                    }
                }
                if (! empty($validated['position_title'])) {
                    $updates['position_title'] = $validated['position_title'];
                    $updates['tmt_position'] = $validated['tmt_date'];
                }
                if (! empty($validated['org_unit_id'])) {
                    $updates['org_unit_id'] = $validated['org_unit_id'];
                }
                if (isset($validated['base_salary'])) {
                    $updates['base_salary'] = $validated['base_salary'];
                }
                if ($validated['record_type'] === 'kgb') {
                    $updates['next_kgb_date'] = Carbon::parse($validated['tmt_date'])->addYears(2)->toDateString();
                }

                $employee->forceFill($updates)->save();
                $this->simpeg->syncLinkedUserAccount($employee, $actor);
            }

            AuditLogger::record(
                $request,
                'simpeg.career.recorded',
                $employee,
                null,
                [
                    'record_type' => $career->record_type,
                    'sk_number' => $career->sk_number,
                    'tmt_date' => $career->tmt_date?->format('Y-m-d'),
                    'applied_to_profile' => (bool) ($validated['apply_to_profile'] ?? false),
                ],
            );

            return $career;
        });

        return ApiResponse::created(
            $this->simpeg->serializeDetail($employee->refresh()),
            'Riwayat SK karier berhasil dicatat.',
            ['career_id' => $career->id],
        );
    }

    public function storeContract(StoreEmployeeContractRequest $request, SimpegEmployee $employee): JsonResponse
    {
        if ($employee->category === SimpegEmployee::CATEGORY_PNS) {
            return ApiResponse::error('Perpanjangan kontrak hanya berlaku untuk pegawai PPPK, PPPK Paruh Waktu, atau BLUD.', 422);
        }

        $validated = $request->validated();
        /** @var User $actor */
        $actor = $request->user();
        $oldEndDate = $employee->contract_end_date?->format('Y-m-d');

        $contract = DB::transaction(function () use ($employee, $validated, $actor, $oldEndDate, $request) {
            $contract = $this->simpeg->renewContract($employee, $validated, $actor->id);

            AuditLogger::record(
                $request,
                'simpeg.contract.renewed',
                $employee,
                ['contract_end_date' => $oldEndDate],
                [
                    'contract_number' => $contract->contract_number,
                    'start_date' => $contract->start_date?->format('Y-m-d'),
                    'end_date' => $contract->end_date?->format('Y-m-d'),
                    'evaluation_grade' => $contract->evaluation_grade,
                ],
            );

            return $contract;
        });

        return ApiResponse::created(
            $this->simpeg->serializeDetail($employee->refresh()),
            'Perpanjangan perjanjian kerja berhasil diproses.',
            ['contract_id' => $contract->id],
        );
    }

    public function storeEducation(StoreEmployeeEducationRequest $request, SimpegEmployee $employee): JsonResponse
    {
        $validated = $request->validated();

        $edu = DB::transaction(function () use ($employee, $validated, $request) {
            if (! empty($validated['is_highest'])) {
                $employee->educations()->where('entry_type', 'pendidikan')->update(['is_highest' => false]);
            }

            $edu = SimpegEmployeeEducation::create([
                'employee_id' => $employee->id,
                ...$validated,
                'is_highest' => (bool) ($validated['is_highest'] ?? false),
            ]);

            if ($edu->entry_type === 'sertifikasi_str' && $edu->certificate_number) {
                $employee->forceFill([
                    'credential_number' => $edu->certificate_number,
                    'credential_expires_at' => $edu->expires_at,
                ])->save();
            }

            AuditLogger::record(
                $request,
                'simpeg.education.added',
                $employee,
                null,
                [
                    'entry_type' => $edu->entry_type,
                    'level' => $edu->level,
                    'institution' => $edu->institution,
                ],
            );

            return $edu;
        });

        return ApiResponse::created(
            $this->simpeg->serializeDetail($employee->refresh()),
            'Riwayat pendidikan / sertifikasi berhasil ditambahkan.',
            ['education_id' => $edu->id],
        );
    }

    public function destroyEducation(Request $request, SimpegEmployee $employee, SimpegEmployeeEducation $education): JsonResponse
    {
        if ((int) $education->employee_id !== (int) $employee->id) {
            return ApiResponse::error('Riwayat tidak ditemukan pada pegawai ini.', 404);
        }

        AuditLogger::record(
            $request,
            'simpeg.education.deleted',
            $employee,
            ['level' => $education->level, 'institution' => $education->institution],
            null,
        );

        $education->delete();

        return ApiResponse::success(
            $this->simpeg->serializeDetail($employee->refresh()),
            'Riwayat pendidikan / sertifikasi berhasil dihapus.',
        );
    }

    public function transitionCategory(TransitionEmployeeCategoryRequest $request, SimpegEmployee $employee): JsonResponse
    {
        $validated = $request->validated();
        /** @var User $actor */
        $actor = $request->user();
        $oldCategory = $employee->category;

        $career = DB::transaction(function () use ($employee, $validated, $actor, $oldCategory, $request) {
            $career = $this->simpeg->transitionCategory($employee, $validated, $actor->id);

            AuditLogger::record(
                $request,
                'simpeg.employee.category_transitioned',
                $employee,
                ['category' => $oldCategory, 'blud_employment_type' => $employee->getOriginal('blud_employment_type')],
                [
                    'category' => $employee->category,
                    'blud_employment_type' => $employee->blud_employment_type,
                    'sk_number' => $career->sk_number,
                    'tmt_date' => $career->tmt_date?->format('Y-m-d'),
                ],
            );

            return $career;
        });

        return ApiResponse::success(
            $this->simpeg->serializeDetail($employee->refresh()),
            $validated['target_category'] === 'pppk'
                ? 'Pegawai berhasil diangkat dari PPPK Paruh Waktu menjadi PPPK Penuh Waktu.'
                : 'Pegawai berhasil diangkat dari Kontrak BLUD menjadi Pegawai Tetap BLUD.',
            200,
            ['career_id' => $career->id],
        );
    }

    public function export(Request $request): StreamedResponse
    {
        $rows = $this->buildFilteredQuery($request)
            ->with(['orgUnit', 'rank'])
            ->orderBy('category')
            ->orderBy('full_name')
            ->get();

        $filename = 'duk-pegawai-simpeg-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($rows) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Kategori',
                'NIP / No. Induk BLUD',
                'Nama Lengkap',
                'OPD / Unit Kerja',
                'Jabatan',
                'Pangkat / Golongan / Status BLUD',
                'Status Kepegawaian',
                'TMT Masuk',
                'Berakhir Kontrak / BUP',
                'Jam Kerja/Minggu',
                'Sumber Dana',
                'Gaji Pokok (Rp)',
                'TPP / Tunjangan (Rp)',
                'Jasa Pelayanan BLUD (Rp)',
                'Total Remunerasi (Rp)',
                'Email Akun Login',
            ]);

            foreach ($rows as $emp) {
                $catLabel = match ($emp->category) {
                    'pns' => 'ASN PNS',
                    'pppk' => 'ASN PPPK',
                    'pppk_paruh_waktu' => 'PPPK Paruh Waktu',
                    'blud' => 'Pegawai BLUD',
                    default => strtoupper($emp->category),
                };

                $gradeLabel = $emp->rank
                    ? ($emp->rank->category === 'pns' ? "{$emp->rank->name} ({$emp->rank->code})" : "Golongan {$emp->rank->code}")
                    : ($emp->category === 'blud'
                        ? ($emp->blud_employment_type === 'tetap_blud' ? 'Tetap BLUD' : 'Kontrak BLUD')
                        : 'Paruh Waktu');

                fputcsv($handle, [
                    $catLabel,
                    $emp->nip ?: ($emp->employee_number ?: '-'),
                    $emp->display_name,
                    $emp->orgUnit?->name ?? '-',
                    $emp->position_title,
                    $gradeLabel,
                    strtoupper($emp->employment_status),
                    $emp->join_date?->format('Y-m-d') ?? '-',
                    $emp->category === 'pns'
                        ? ($emp->retirement_date?->format('Y-m-d') ?? '-')
                        : ($emp->contract_end_date?->format('Y-m-d') ?? 'Tetap'),
                    $emp->work_hours_per_week ? "{$emp->work_hours_per_week} jam" : 'Penuh Waktu',
                    $emp->funding_source === 'pendapatan_blud' ? 'Pendapatan BLUD' : 'APBD',
                    number_format((float) $emp->base_salary, 2, '.', ''),
                    number_format((float) $emp->allowance_amount, 2, '.', ''),
                    number_format((float) $emp->service_incentive, 2, '.', ''),
                    number_format($emp->total_remuneration, 2, '.', ''),
                    $emp->email,
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function buildFilteredQuery(
        Request $request,
        bool $includeCategory = true,
        bool $includeStatus = true,
        bool $includeOrgUnit = true,
        bool $includePositionType = true,
    ): Builder {
        $query = SimpegEmployee::query();

        if ($includeOrgUnit) {
            $rawUnits = $request->filled('org_unit_id') && $request->input('org_unit_id') !== 'all'
                ? $request->input('org_unit_id')
                : $request->attributes->get('org_unit_id');

            if ($rawUnits) {
                $unitIds = is_array($rawUnits)
                    ? array_filter(array_map('intval', $rawUnits))
                    : array_filter(array_map('intval', explode(',', (string) $rawUnits)));
                if ($unitIds !== []) {
                    $query->whereIn('org_unit_id', $unitIds);
                }
            }
        }

        if ($includeCategory && ($cat = $request->string('category')->trim()->toString()) && $cat !== 'all') {
            $query->where('category', $cat);
        }

        if ($includeStatus && $request->filled('employment_status')) {
            $raw = $request->input('employment_status');
            $statuses = is_array($raw)
                ? $raw
                : array_filter(array_map('trim', explode(',', (string) $raw)));
            if ($statuses !== []) {
                $query->whereIn('employment_status', $statuses);
            }
        }

        if ($includePositionType && $request->filled('position_type')) {
            $raw = $request->input('position_type');
            $types = is_array($raw)
                ? $raw
                : array_filter(array_map('trim', explode(',', (string) $raw)));
            if ($types !== []) {
                $query->whereIn('position_type', $types);
            }
        }

        if ($search = $request->string('search')->trim()->toString()) {
            $operator = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function (Builder $q) use ($search, $operator) {
                $q->where('full_name', $operator, "%{$search}%")
                    ->orWhere('nip', $operator, "%{$search}%")
                    ->orWhere('employee_number', $operator, "%{$search}%")
                    ->orWhere('email', $operator, "%{$search}%")
                    ->orWhere('position_title', $operator, "%{$search}%")
                    ->orWhere('work_unit_detail', $operator, "%{$search}%");
            });
        }

        return $query;
    }
}
