<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreDocumentRequest;
use App\Http\Requests\Api\V1\TransitionDocumentRequest;
use App\Http\Requests\Api\V1\UpdateDocumentRequest;
use App\Models\EnterpriseDocument;
use App\Models\EnterpriseDocumentHistory;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentController extends Controller
{
    private const SORTABLE_COLUMNS = [
        'code',
        'title',
        'module',
        'fiscal_year',
        'amount',
        'status',
        'document_date',
        'created_at',
    ];

    /**
     * action => [allowedFromStatuses, targetStatus, requiredPermission, historyAction]
     */
    private const WORKFLOW_TRANSITIONS = [
        'submit' => [['draft', 'rejected'], 'submitted', 'documents.submit', 'submitted'],
        'verify' => [['submitted'], 'verified', 'documents.verify', 'verified'],
        'approve' => [['verified'], 'approved', 'documents.approve', 'approved'],
        'reject' => [['submitted', 'verified'], 'rejected', 'documents.reject', 'rejected'],
        'revise' => [['rejected'], 'draft', 'documents.update', 'updated'],
    ];

    public function index(Request $request): JsonResponse
    {
        // Scope before status filter so Metronic Status Tabs always display accurate database counts
        $baseWithoutStatus = $this->buildFilteredQuery($request, includeStatus: false);
        $statusCountsRaw = (clone $baseWithoutStatus)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->all();

        $byStatus = [
            'all' => array_sum($statusCountsRaw),
            'draft' => (int) ($statusCountsRaw['draft'] ?? 0),
            'submitted' => (int) ($statusCountsRaw['submitted'] ?? 0),
            'verified' => (int) ($statusCountsRaw['verified'] ?? 0),
            'approved' => (int) ($statusCountsRaw['approved'] ?? 0),
            'rejected' => (int) ($statusCountsRaw['rejected'] ?? 0),
        ];

        // Scope before module filter for Metronic Module Popover facet counts
        $baseWithoutModule = $this->buildFilteredQuery($request, includeModule: false);
        $moduleCountsRaw = (clone $baseWithoutModule)
            ->selectRaw('module, COUNT(*) as total')
            ->groupBy('module')
            ->pluck('total', 'module')
            ->all();

        $byModule = [
            'simpeg' => (int) ($moduleCountsRaw['simpeg'] ?? 0),
            'perencanaan' => (int) ($moduleCountsRaw['perencanaan'] ?? 0),
            'keuangan' => (int) ($moduleCountsRaw['keuangan'] ?? 0),
            'sekretariat' => (int) ($moduleCountsRaw['sekretariat'] ?? 0),
        ];

        // Active filtered query
        $query = $this->buildFilteredQuery($request);

        $summaryRow = (clone $baseWithoutStatus)
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('COALESCE(SUM(amount), 0) as total_amount')
            ->selectRaw("SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count")
            ->selectRaw("SUM(CASE WHEN status IN ('submitted', 'verified') THEN 1 ELSE 0 END) as pending_count")
            ->first();

        $totalCount = (int) ($summaryRow->total_count ?? 0);
        $approvedCount = (int) ($summaryRow->approved_count ?? 0);

        $sortBy = $request->string('sort_by')->toString();
        $sortDir = strtolower($request->string('sort_dir', 'desc')->toString()) === 'asc' ? 'asc' : 'desc';

        if (in_array($sortBy, self::SORTABLE_COLUMNS, true)) {
            $query->orderBy($sortBy, $sortDir);
        } else {
            $query->orderByDesc('document_date')->orderByDesc('id');
        }

        $perPage = min(100, max(1, (int) $request->integer('per_page', 10)));
        $paginator = $query->with(['orgUnit', 'creator'])->paginate($perPage);

        return ApiResponse::paginated(
            $paginator,
            fn (EnterpriseDocument $doc) => $this->serializeDocument($doc),
            [
                'summary' => [
                    'totalCount' => $totalCount,
                    'totalAmount' => (float) ($summaryRow->total_amount ?? 0),
                    'approvedCount' => $approvedCount,
                    'pendingCount' => (int) ($summaryRow->pending_count ?? 0),
                    'approvedRate' => $totalCount > 0 ? round(($approvedCount / $totalCount) * 100, 1) : 0,
                    'byStatus' => $byStatus,
                    'byModule' => $byModule,
                ],
            ],
        );
    }

    public function store(StoreDocumentRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = $request->user();

        $document = DB::transaction(function () use ($validated, $user, $request) {
            $doc = EnterpriseDocument::create([
                ...$validated,
                'status' => 'draft',
                'created_by' => $user->id,
                'updated_by' => $user->id,
            ]);

            EnterpriseDocumentHistory::create([
                'document_id' => $doc->id,
                'action' => 'created',
                'from_status' => null,
                'to_status' => 'draft',
                'note' => 'Dokumen dibuat sebagai draft.',
                'actor_id' => $user->id,
                'actor_role' => $user->roleSlugs()[0] ?? 'operator',
            ]);

            AuditLogger::record($request, 'documents.created', $doc, null, $doc->toArray());

            return $doc;
        });

        $document->load(['orgUnit', 'creator', 'histories.actor']);

        return ApiResponse::created($this->serializeDocument($document, true), 'Dokumen berhasil dibuat.');
    }

    public function show(EnterpriseDocument $document): JsonResponse
    {
        $document->load(['orgUnit', 'creator', 'histories.actor']);

        return ApiResponse::success($this->serializeDocument($document, true));
    }

    public function update(UpdateDocumentRequest $request, EnterpriseDocument $document): JsonResponse
    {
        if (! in_array($document->status, ['draft', 'rejected'], true)) {
            return ApiResponse::error(
                'Hanya dokumen berstatus Draft atau Ditolak yang dapat diubah.',
                422,
            );
        }

        $validated = $request->validated();
        $user = $request->user();
        $oldValues = $document->only(array_keys($validated));

        DB::transaction(function () use ($document, $validated, $user, $oldValues, $request) {
            $document->fill($validated);
            $document->updated_by = $user->id;
            $document->save();

            EnterpriseDocumentHistory::create([
                'document_id' => $document->id,
                'action' => 'updated',
                'from_status' => $document->status,
                'to_status' => $document->status,
                'note' => 'Data dokumen diperbarui.',
                'actor_id' => $user->id,
                'actor_role' => $user->roleSlugs()[0] ?? 'operator',
            ]);

            AuditLogger::record($request, 'documents.updated', $document, $oldValues, $validated);
        });

        $document->load(['orgUnit', 'creator', 'histories.actor']);

        return ApiResponse::success($this->serializeDocument($document, true), 'Dokumen berhasil diperbarui.');
    }

    public function destroy(Request $request, EnterpriseDocument $document): JsonResponse
    {
        if ($document->status === 'approved') {
            return ApiResponse::error('Dokumen yang sudah disetujui tidak dapat dihapus.', 422);
        }

        AuditLogger::record($request, 'documents.deleted', $document, $document->toArray(), null);
        $document->delete();

        return ApiResponse::success(null, 'Dokumen berhasil dihapus.');
    }

    public function transition(TransitionDocumentRequest $request, EnterpriseDocument $document): JsonResponse
    {
        $action = $request->validated('action');
        $note = $request->validated('note');
        $user = $request->user();

        [$allowedFrom, $targetStatus, $permission, $historyAction] = self::WORKFLOW_TRANSITIONS[$action];

        if (! $user->hasPermission($permission)) {
            return ApiResponse::error(
                "Anda tidak memiliki izin ({$permission}) untuk melakukan aksi ini.",
                403,
            );
        }

        if (! in_array($document->status, $allowedFrom, true)) {
            return ApiResponse::error(
                "Transisi '{$action}' tidak valid dari status '{$document->status}'.",
                422,
            );
        }

        $fromStatus = $document->status;

        DB::transaction(function () use ($document, $fromStatus, $targetStatus, $historyAction, $note, $user, $request) {
            $document->forceFill([
                'status' => $targetStatus,
                'updated_by' => $user->id,
            ])->save();

            EnterpriseDocumentHistory::create([
                'document_id' => $document->id,
                'action' => $historyAction,
                'from_status' => $fromStatus,
                'to_status' => $targetStatus,
                'note' => $note ?: "Status berubah dari {$fromStatus} menjadi {$targetStatus}.",
                'actor_id' => $user->id,
                'actor_role' => $user->roleSlugs()[0] ?? 'user',
            ]);

            AuditLogger::record(
                $request,
                "documents.{$historyAction}",
                $document,
                ['status' => $fromStatus],
                ['status' => $targetStatus, 'note' => $note],
            );
        });

        $document->load(['orgUnit', 'creator', 'histories.actor']);

        return ApiResponse::success(
            $this->serializeDocument($document, true),
            'Status dokumen berhasil diperbarui.',
        );
    }

    public function export(Request $request): StreamedResponse
    {
        $rows = $this->buildFilteredQuery($request)
            ->with(['orgUnit', 'creator'])
            ->orderByDesc('document_date')
            ->get();

        $filename = 'dokumen-instansi-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($rows) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Kode Dokumen',
                'Judul',
                'Modul',
                'Tahun Anggaran',
                'Unit Kerja / OPD',
                'Nominal (Rp)',
                'Status',
                'Tanggal Dokumen',
                'Dibuat Oleh',
            ]);

            foreach ($rows as $doc) {
                fputcsv($handle, [
                    $doc->code,
                    $doc->title,
                    strtoupper($doc->module),
                    $doc->fiscal_year,
                    $doc->orgUnit?->name ?? '-',
                    number_format((float) $doc->amount, 2, '.', ''),
                    strtoupper($doc->status),
                    $doc->document_date?->format('Y-m-d'),
                    $doc->creator?->name ?? '-',
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function buildFilteredQuery(
        Request $request,
        bool $includeStatus = true,
        bool $includeModule = true,
    ): Builder {
        $query = EnterpriseDocument::query();

        $fiscalYear = $request->filled('fiscal_year')
            ? (int) $request->integer('fiscal_year')
            : $request->attributes->get('fiscal_year');

        if ($fiscalYear) {
            $query->where('fiscal_year', $fiscalYear);
        }

        $orgUnitId = $request->filled('org_unit_id')
            ? (int) $request->integer('org_unit_id')
            : $request->attributes->get('org_unit_id');

        if ($orgUnitId) {
            $query->where('org_unit_id', $orgUnitId);
        }

        if ($includeModule && $request->filled('module')) {
            $rawModules = $request->input('module');
            $modules = is_array($rawModules)
                ? $rawModules
                : array_filter(array_map('trim', explode(',', (string) $rawModules)));
            if ($modules !== []) {
                $query->whereIn('module', $modules);
            }
        }

        if ($includeStatus && ($status = $request->string('status')->trim()->toString()) && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($dateFrom = $request->string('date_from')->trim()->toString()) {
            $query->whereDate('document_date', '>=', $dateFrom);
        }

        if ($dateTo = $request->string('date_to')->trim()->toString()) {
            $query->whereDate('document_date', '<=', $dateTo);
        }

        if ($search = $request->string('search')->trim()->toString()) {
            $operator = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function (Builder $q) use ($search, $operator) {
                $q->where('code', $operator, "%{$search}%")
                    ->orWhere('title', $operator, "%{$search}%")
                    ->orWhere('notes', $operator, "%{$search}%");
            });
        }

        return $query;
    }

    private function serializeDocument(EnterpriseDocument $doc, bool $includeHistories = false): array
    {
        $payload = [
            'id' => $doc->id,
            'code' => $doc->code,
            'title' => $doc->title,
            'module' => $doc->module,
            'fiscal_year' => $doc->fiscal_year,
            'org_unit_id' => $doc->org_unit_id,
            'org_unit' => $doc->orgUnit ? [
                'id' => $doc->orgUnit->id,
                'code' => $doc->orgUnit->code,
                'name' => $doc->orgUnit->name,
                'short_name' => $doc->orgUnit->short_name,
            ] : null,
            'amount' => (float) $doc->amount,
            'status' => $doc->status,
            'document_date' => $doc->document_date?->format('Y-m-d'),
            'notes' => $doc->notes,
            'attachment_name' => $doc->attachment_name,
            'creator' => $doc->creator ? [
                'id' => $doc->creator->id,
                'name' => $doc->creator->name,
                'nip' => $doc->creator->nip,
            ] : null,
            'created_at' => $doc->created_at?->toISOString(),
            'updated_at' => $doc->updated_at?->toISOString(),
        ];

        if ($includeHistories) {
            $payload['histories'] = $doc->histories->map(fn (EnterpriseDocumentHistory $h) => [
                'id' => $h->id,
                'action' => $h->action,
                'fromStatus' => $h->from_status,
                'toStatus' => $h->to_status,
                'note' => $h->note,
                'actorName' => $h->actor?->name ?? 'Sistem',
                'actorRole' => $h->actor_role,
                'createdAt' => $h->created_at?->toISOString(),
            ])->values()->all();
        }

        return $payload;
    }
}
