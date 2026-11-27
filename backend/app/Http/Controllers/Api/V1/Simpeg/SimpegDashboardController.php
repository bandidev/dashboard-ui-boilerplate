<?php

namespace App\Http\Controllers\Api\V1\Simpeg;

use App\Http\Controllers\Controller;
use App\Models\OrgUnit;
use App\Models\Simpeg\SimpegEmployee;
use App\Models\Simpeg\SimpegEmployeeCareer;
use App\Services\SimpegService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class SimpegDashboardController extends Controller
{
    public function __construct(
        private readonly SimpegService $simpeg,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $orgUnitId = $request->filled('org_unit_id') && $request->input('org_unit_id') !== 'all'
            ? (int) $request->integer('org_unit_id')
            : $request->attributes->get('org_unit_id');

        $query = SimpegEmployee::query()
            ->with(['orgUnit:id,code,name,short_name', 'rank:id,category,code,name'])
            ->withCount('educations');

        if ($orgUnitId) {
            $query->where('org_unit_id', $orgUnitId);
        }

        $employees = $query->get();
        $total = $employees->count();
        $today = Carbon::today();

        // 1. Composition by 4 categories
        $categoryLabels = [
            'pns' => 'ASN — PNS',
            'pppk' => 'ASN — PPPK',
            'pppk_paruh_waktu' => 'PPPK Paruh Waktu',
            'blud' => 'Pegawai BLUD',
        ];

        $byCategory = [];
        foreach (SimpegEmployee::CATEGORIES as $cat) {
            $group = $employees->where('category', $cat);
            $count = $group->count();
            $byCategory[] = [
                'category' => $cat,
                'label' => $categoryLabels[$cat],
                'count' => $count,
                'percentage' => $total > 0 ? round(($count / $total) * 100, 1) : 0,
                'monthly_remuneration' => round((float) $group->sum(fn (SimpegEmployee $e) => $e->total_remuneration), 2),
            ];
        }

        $pnsCount = $employees->where('category', 'pns')->count();
        $pppkCount = $employees->where('category', 'pppk')->count();
        $pwCount = $employees->where('category', 'pppk_paruh_waktu')->count();
        $bludCount = $employees->where('category', 'blud')->count();
        $activeCount = $employees->whereIn('employment_status', SimpegEmployee::ACTIVE_STATUSES)->count();
        $linkedAccounts = $employees->whereNotNull('user_id')->count();

        $monthlyRemuneration = round((float) $employees->sum(fn (SimpegEmployee $e) => $e->total_remuneration), 2);
        $apbdRemuneration = round((float) $employees->where('funding_source', 'apbd')->sum(fn (SimpegEmployee $e) => $e->total_remuneration), 2);
        $bludRemuneration = round((float) $employees->where('funding_source', 'pendapatan_blud')->sum(fn (SimpegEmployee $e) => $e->total_remuneration), 2);

        $avgCompleteness = $total > 0
            ? (int) round($employees->avg(fn (SimpegEmployee $e) => $this->simpeg->computeProfileCompleteness($e)))
            : 0;

        $transitionCandidates = $employees
            ->where('category', 'pppk_paruh_waktu')
            ->whereIn('transition_status', ['eligible', 'proposed'])
            ->count();

        // 2. Priority due alerts (Contracts <= 90d, KGB <= 90d, BUP Retirement <= 180d, STR/SIP <= 90d)
        $priorityDue = [];
        $expiringContracts90d = 0;
        $upcomingKgb90d = 0;
        $upcomingBup180d = 0;

        foreach ($employees as $emp) {
            if ($emp->contract_end_date && ! ($emp->category === 'blud' && $emp->blud_employment_type === 'tetap_blud')) {
                $days = (int) $today->diffInDays(Carbon::parse($emp->contract_end_date), false);
                if ($days <= 90) {
                    $expiringContracts90d++;
                    $priorityDue[] = [
                        'key' => "contract-{$emp->id}",
                        'employee_id' => $emp->id,
                        'employee_name' => $emp->display_name,
                        'avatar_url' => $emp->avatar_url ?: '/media/avatars/300-2.png',
                        'identifier' => $emp->nip ?: ($emp->employee_number ?: '-'),
                        'category' => $emp->category,
                        'org_unit_short' => $emp->orgUnit?->short_name ?? $emp->orgUnit?->code ?? '-',
                        'due_type' => 'kontrak',
                        'due_label' => 'Berakhir Kontrak',
                        'due_date' => $emp->contract_end_date->format('Y-m-d'),
                        'days_remaining' => $days,
                        'urgency' => $days < 0 ? 'expired' : ($days <= 30 ? 'critical' : 'warning'),
                        'detail' => $emp->contract_number ?: 'Perjanjian Kerja Aktif',
                    ];
                }
            }

            if ($emp->next_kgb_date && in_array($emp->category, ['pns', 'pppk'], true)) {
                $days = (int) $today->diffInDays(Carbon::parse($emp->next_kgb_date), false);
                if ($days <= 90 && $days >= -30) {
                    $upcomingKgb90d++;
                    $priorityDue[] = [
                        'key' => "kgb-{$emp->id}",
                        'employee_id' => $emp->id,
                        'employee_name' => $emp->display_name,
                        'avatar_url' => $emp->avatar_url ?: '/media/avatars/300-2.png',
                        'identifier' => $emp->nip ?: '-',
                        'category' => $emp->category,
                        'org_unit_short' => $emp->orgUnit?->short_name ?? $emp->orgUnit?->code ?? '-',
                        'due_type' => 'kgb',
                        'due_label' => 'Jadwal KGB',
                        'due_date' => $emp->next_kgb_date->format('Y-m-d'),
                        'days_remaining' => $days,
                        'urgency' => $days <= 30 ? 'critical' : 'warning',
                        'detail' => $emp->rank ? "Gol. {$emp->rank->code} • MKG {$emp->mkg_years} thn" : 'Kenaikan Gaji Berkala',
                    ];
                }
            }

            if ($emp->category === 'pns' && $emp->retirement_date) {
                $days = (int) $today->diffInDays(Carbon::parse($emp->retirement_date), false);
                if ($days <= 180 && $days >= -30) {
                    $upcomingBup180d++;
                    $priorityDue[] = [
                        'key' => "bup-{$emp->id}",
                        'employee_id' => $emp->id,
                        'employee_name' => $emp->display_name,
                        'avatar_url' => $emp->avatar_url ?: '/media/avatars/300-2.png',
                        'identifier' => $emp->nip ?: '-',
                        'category' => $emp->category,
                        'org_unit_short' => $emp->orgUnit?->short_name ?? $emp->orgUnit?->code ?? '-',
                        'due_type' => 'pensiun',
                        'due_label' => "Pensiun BUP {$emp->bup_age} Thn",
                        'due_date' => $emp->retirement_date->format('Y-m-d'),
                        'days_remaining' => $days,
                        'urgency' => $days <= 60 ? 'critical' : 'warning',
                        'detail' => $emp->position_title,
                    ];
                }
            }

            if ($emp->credential_expires_at) {
                $days = (int) $today->diffInDays(Carbon::parse($emp->credential_expires_at), false);
                if ($days <= 90) {
                    $priorityDue[] = [
                        'key' => "str-{$emp->id}",
                        'employee_id' => $emp->id,
                        'employee_name' => $emp->display_name,
                        'avatar_url' => $emp->avatar_url ?: '/media/avatars/300-2.png',
                        'identifier' => $emp->nip ?: ($emp->employee_number ?: '-'),
                        'category' => $emp->category,
                        'org_unit_short' => $emp->orgUnit?->short_name ?? $emp->orgUnit?->code ?? '-',
                        'due_type' => 'str',
                        'due_label' => 'Masa Berlaku STR/SIP',
                        'due_date' => $emp->credential_expires_at->format('Y-m-d'),
                        'days_remaining' => $days,
                        'urgency' => $days <= 30 ? 'critical' : 'warning',
                        'detail' => $emp->credential_number ?: 'Sertifikat Kredensial',
                    ];
                }
            }
        }

        usort($priorityDue, fn (array $a, array $b) => $a['days_remaining'] <=> $b['days_remaining']);

        // 3. Top OPD breakdown
        $units = OrgUnit::query()->orderBy('name')->get();
        $topOrgUnits = $units->map(function (OrgUnit $u) use ($employees) {
            $group = $employees->where('org_unit_id', $u->id);
            $count = $group->count();

            return [
                'id' => $u->id,
                'code' => $u->code,
                'name' => $u->name,
                'short_name' => $u->short_name ?: $u->code,
                'total' => $count,
                'pns' => $group->where('category', 'pns')->count(),
                'pppk' => $group->where('category', 'pppk')->count(),
                'pppk_paruh_waktu' => $group->where('category', 'pppk_paruh_waktu')->count(),
                'blud' => $group->where('category', 'blud')->count(),
                'asn' => $group->whereIn('category', ['pns', 'pppk', 'pppk_paruh_waktu'])->count(),
                'apbd_remuneration' => round((float) $group->where('funding_source', 'apbd')->sum(fn (SimpegEmployee $e) => $e->total_remuneration), 2),
                'blud_remuneration' => round((float) $group->where('funding_source', 'pendapatan_blud')->sum(fn (SimpegEmployee $e) => $e->total_remuneration), 2),
                'monthly_remuneration' => round((float) $group->sum(fn (SimpegEmployee $e) => $e->total_remuneration), 2),
            ];
        })->sortByDesc('total')->values()->all();

        // 4. Headcount Growth Trends for AreaChart (`orders.jsx` pattern)
        $trends = [
            '6M' => $this->buildMonthlyHeadcountSeries($employees, 6),
            '1Y' => $this->buildMonthlyHeadcountSeries($employees, 12),
            '3Y' => $this->buildYearlyHeadcountSeries($employees, 3),
            'All' => $this->buildYearlyHeadcountSeries($employees, 6),
        ];

        // 5. Recent career & contract events (`sales-activity.jsx` pattern)
        $recentCareers = SimpegEmployeeCareer::query()
            ->with('employee:id,full_name,front_title,back_title,category')
            ->when($orgUnitId, fn ($q) => $q->where('org_unit_id', $orgUnitId))
            ->orderByDesc('tmt_date')
            ->orderByDesc('id')
            ->limit(4)
            ->get()
            ->map(fn (SimpegEmployeeCareer $c) => [
                'id' => $c->id,
                'employee_id' => $c->employee_id,
                'text' => sprintf(
                    '%s — %s (%s)',
                    strtoupper(str_replace('_', ' ', $c->record_type)),
                    $c->employee?->display_name ?? 'Pegawai',
                    $c->sk_number
                ),
                'date' => $c->tmt_date?->format('d M Y') ?? '-',
                'type' => $c->record_type,
            ])
            ->values()
            ->all();

        return ApiResponse::success([
            'totals' => [
                'total' => $total,
                'active' => $activeCount,
                'asn' => $pnsCount + $pppkCount + $pwCount,
                'pns' => $pnsCount,
                'pppk' => $pppkCount,
                'pppk_paruh_waktu' => $pwCount,
                'blud' => $bludCount,
                'blud_tetap' => $employees->where('category', 'blud')->where('blud_employment_type', 'tetap_blud')->count(),
                'blud_kontrak' => $employees->where('category', 'blud')->where('blud_employment_type', 'kontrak_blud')->count(),
                'linked_accounts' => $linkedAccounts,
                'linked_rate' => $total > 0 ? (int) round(($linkedAccounts / $total) * 100) : 0,
                'avg_completeness' => $avgCompleteness,
                'monthly_remuneration' => $monthlyRemuneration,
                'apbd_remuneration' => $apbdRemuneration,
                'blud_remuneration' => $bludRemuneration,
                'expiring_contracts_90d' => $expiringContracts90d,
                'upcoming_kgb_90d' => $upcomingKgb90d,
                'upcoming_bup_180d' => $upcomingBup180d,
                'transition_candidates' => $transitionCandidates,
            ],
            'by_category' => $byCategory,
            'top_org_units' => $topOrgUnits,
            'trends' => $trends,
            'remuneration_chart' => [
                'by_opd' => collect($topOrgUnits)->map(fn (array $u) => [
                    'period' => $u['short_name'],
                    'apbd' => $u['apbd_remuneration'],
                    'blud' => $u['blud_remuneration'],
                    'headcount' => $u['total'],
                ])->values()->all(),
                'by_category' => collect($byCategory)->map(fn (array $c) => [
                    'period' => $c['label'],
                    'apbd' => $c['category'] === 'blud' ? 0 : $c['monthly_remuneration'],
                    'blud' => $c['category'] === 'blud' ? $c['monthly_remuneration'] : 0,
                    'headcount' => $c['count'],
                ])->values()->all(),
            ],
            'service_metrics' => [
                'completeness_rate' => $avgCompleteness,
                'linked_account_rate' => $total > 0 ? (int) round(($linkedAccounts / $total) * 100) : 0,
                'transition_candidates' => $transitionCandidates,
                'total_careers_recorded' => SimpegEmployeeCareer::query()
                    ->when($orgUnitId, fn ($q) => $q->where('org_unit_id', $orgUnitId))
                    ->count(),
                'recent_activities' => $recentCareers,
            ],
            'priority_due' => $priorityDue,
        ]);
    }

    /**
     * @param  \Illuminate\Support\Collection<int, SimpegEmployee>  $employees
     * @return list<array{name: string, value: int, asn: int, blud: int}>
     */
    private function buildMonthlyHeadcountSeries($employees, int $months): array
    {
        $series = [];
        $now = Carbon::today()->endOfMonth();

        for ($i = $months - 1; $i >= 0; $i--) {
            $cutoff = $now->copy()->subMonthsNoOverflow($i)->endOfMonth();
            $subset = $employees->filter(fn (SimpegEmployee $e) => $e->join_date && $e->join_date->lte($cutoff));
            $series[] = [
                'name' => $cutoff->translatedFormat('M y'),
                'value' => $subset->count(),
                'asn' => $subset->whereIn('category', ['pns', 'pppk', 'pppk_paruh_waktu'])->count(),
                'blud' => $subset->where('category', 'blud')->count(),
            ];
        }

        return $series;
    }

    /**
     * @param  \Illuminate\Support\Collection<int, SimpegEmployee>  $employees
     * @return list<array{name: string, value: int, asn: int, blud: int}>
     */
    private function buildYearlyHeadcountSeries($employees, int $years): array
    {
        $series = [];
        $currentYear = Carbon::today()->year;

        for ($i = $years - 1; $i >= 0; $i--) {
            $year = $currentYear - $i;
            $cutoff = Carbon::create($year, 12, 31)->endOfDay();
            $subset = $employees->filter(fn (SimpegEmployee $e) => $e->join_date && $e->join_date->lte($cutoff));
            $series[] = [
                'name' => (string) $year,
                'value' => $subset->count(),
                'asn' => $subset->whereIn('category', ['pns', 'pppk', 'pppk_paruh_waktu'])->count(),
                'blud' => $subset->where('category', 'blud')->count(),
            ];
        }

        return $series;
    }
}
