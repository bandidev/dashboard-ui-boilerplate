import { useMemo, useState } from 'react';
import { Download, PlusIcon, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Can, ConfirmDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { useDebounce } from '@/hooks/use-debounce';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { useTableUrlState } from '@/hooks/use-table-url-state';
import { formatNumber } from '@/lib/format';
import { useWorkspace } from '@/providers/workspace-context';
import { documentsApi } from '../api/documents.api';
import { BudgetSummaryCard } from '../components/budget-summary-card';
import { DocumentDetailSheet } from '../components/document-detail-sheet';
import { DocumentFormSheet } from '../components/document-form-sheet';
import {
  useDeleteDocumentMutation,
  useDocumentsQuery,
} from '../hooks/use-documents';
import { DocumentsTable } from '../tables/documents-table';

const FILTER_KEYS = ['status', 'module', 'date_from', 'date_to'];

/**
 * Authentic Metronic Document Management Page modeled directly after
 * `store-inventory/pages/product-list/page.jsx` + `all-stock/page.jsx`.
 */
export function BlueprintDocumentsPage() {
  useDocumentTitle('Dokumen & Alur Persetujuan');

  const { fiscalYear, orgUnitId } = useWorkspace();

  const urlState = useTableUrlState({
    defaultPageSize: 10,
    defaultSortBy: 'document_date',
    defaultSortDir: 'desc',
    filterKeys: FILTER_KEYS,
  });

  const [searchDraft, setSearchDraft] = useState(urlState.search);
  const debouncedSearch = useDebounce(searchDraft, 250);

  const [formOpen, setFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [detailDocId, setDetailDocId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exporting, setExporting] = useState(false);

  const selectedModules = useMemo(
    () =>
      urlState.filters.module
        ? urlState.filters.module.split(',').filter(Boolean)
        : [],
    [urlState.filters.module],
  );

  const queryParams = useMemo(
    () => ({
      ...urlState.queryParams,
      search: debouncedSearch || undefined,
      fiscal_year: fiscalYear,
      org_unit_id: orgUnitId !== 'all' ? orgUnitId : undefined,
      status:
        urlState.filters.status && urlState.filters.status !== 'all'
          ? urlState.filters.status
          : undefined,
      module: selectedModules.length > 0 ? selectedModules.join(',') : undefined,
    }),
    [
      urlState.queryParams,
      urlState.filters.status,
      selectedModules,
      debouncedSearch,
      fiscalYear,
      orgUnitId,
    ],
  );

  const { data: response, isLoading, isFetching, error, refetch } =
    useDocumentsQuery(queryParams);
  const deleteMutation = useDeleteDocumentMutation();

  const rows = response?.data || [];
  const meta = response?.meta || { total: 0 };
  const summary = response?.summary;

  const handleExport = async () => {
    setExporting(true);
    try {
      await documentsApi.exportCsv(queryParams);
      toast.success('Ekspor CSV berhasil diunduh dari Laravel API.');
    } catch (err) {
      toast.error(err?.message || 'Gagal mengekspor CSV.');
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="container-fluid space-y-5 lg:space-y-7.5">
      {/* Header khusus saat cetak */}
      <div className="print-only border-b border-border pb-3 mb-4">
        <h1 className="text-lg font-bold">
          Daftar Dokumen Instansi — Tahun Anggaran {fiscalYear}
        </h1>
      </div>

      {/* Exact Metronic ProductList page header */}
      <div className="flex items-center flex-wrap gap-2.5 justify-between no-print">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            Dokumen Instansi
          </h1>
          <span className="text-sm text-muted-foreground">
            {formatNumber(summary?.totalCount || 0)} dokumen TA {fiscalYear}.{' '}
            {summary?.approvedRate ?? 0}% telah disetujui.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Can permission="documents.export">
            <Button
              variant="outline"
              className="gap-2"
              disabled={exporting}
              onClick={handleExport}
            >
              <Download className="h-4 w-4" />
              Ekspor CSV
            </Button>
          </Can>

          <Button
            variant="outline"
            className="gap-2"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Cetak
          </Button>

          <Can permission="documents.create">
            <Button
              variant="mono"
              className="gap-2"
              onClick={() => {
                setEditingDoc(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon className="h-4 w-4" />
              Tambah Dokumen
            </Button>
          </Can>
        </div>
      </div>

      {/* Authentic Metronic horizontal summary bar (all-stock/total-asset.jsx) */}
      <BudgetSummaryCard
        summary={summary}
        fiscalYear={fiscalYear}
        isLoading={isLoading}
      />

      {/* Authentic Metronic DataGrid card with Status Tabs & Popover Filters */}
      <DocumentsTable
        rows={rows}
        totalCount={meta.total}
        summary={summary}
        pagination={urlState.pagination}
        onPaginationChange={urlState.setPagination}
        sorting={urlState.sorting}
        onSortingChange={urlState.setSorting}
        activeStatus={urlState.filters.status || 'all'}
        onStatusChange={(nextStatus) =>
          urlState.setFilter('status', nextStatus === 'all' ? '' : nextStatus)
        }
        selectedModules={selectedModules}
        onModulesChange={(mods) => urlState.setFilter('module', mods.join(','))}
        dateRange={{
          from: urlState.filters.date_from,
          to: urlState.filters.date_to,
        }}
        onDateRangeChange={(range) => {
          urlState.setFilter('date_from', range?.from || '');
          urlState.setFilter('date_to', range?.to || '');
        }}
        searchValue={searchDraft}
        onSearchChange={(val) => {
          setSearchDraft(val);
          urlState.setSearch(val);
        }}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={refetch}
        onViewDetail={setDetailDocId}
        onEdit={(doc) => {
          setEditingDoc(doc);
          setFormOpen(true);
        }}
        onDelete={setDeleteTarget}
      />

      {/* Authentic Metronic 2-column Create/Edit Sheet */}
      <DocumentFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        document={editingDoc}
      />

      {/* Authentic Metronic 2-column Detail & Workflow Stepper Sheet */}
      <DocumentDetailSheet
        open={Boolean(detailDocId)}
        onOpenChange={(open) => !open && setDetailDocId(null)}
        documentId={detailDocId}
        onEdit={(doc) => {
          setEditingDoc(doc);
          setFormOpen(true);
        }}
        onDelete={setDeleteTarget}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Hapus dokumen ${deleteTarget?.code || ''}?`}
        description="Dokumen akan diarsipkan (soft delete) dan tercatat di audit log PostgreSQL."
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
