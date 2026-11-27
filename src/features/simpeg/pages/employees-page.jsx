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
import { simpegApi } from '../api/simpeg.api';
import { EmployeeDetailSheet } from '../components/employees/employee-detail-sheet';
import { EmployeeFormSheet } from '../components/employees/employee-form-sheet';
import { EmployeeSummaryCard } from '../components/employees/employee-summary-card';
import { EmployeesTable } from '../components/employees/employees-table';
import {
  useDeleteEmployeeMutation,
  useEmployeesQuery,
} from '../hooks/use-simpeg';

const FILTER_KEYS = ['category', 'org_unit_id', 'employment_status'];

/**
 * Authentic Metronic Employee Directory modeled verbatim after
 * `store-inventory/pages/product-list/page.jsx` & `blueprint/pages/documents-page.jsx`.
 */
export function SimpegEmployeesPage() {
  useDocumentTitle('Direktori & Profil Pegawai (SIMPEG)');
  const { orgUnitId, orgUnits } = useWorkspace();

  const urlState = useTableUrlState({
    defaultPageSize: 10,
    defaultSortBy: 'full_name',
    defaultSortDir: 'asc',
    filterKeys: FILTER_KEYS,
  });

  const [searchDraft, setSearchDraft] = useState(urlState.search);
  const debouncedSearch = useDebounce(searchDraft, 250);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [detailEmployeeId, setDetailEmployeeId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exporting, setExporting] = useState(false);

  const selectedOrgUnits = useMemo(
    () =>
      urlState.filters.org_unit_id
        ? urlState.filters.org_unit_id.split(',').filter(Boolean)
        : [],
    [urlState.filters.org_unit_id],
  );

  const selectedStatuses = useMemo(
    () =>
      urlState.filters.employment_status
        ? urlState.filters.employment_status.split(',').filter(Boolean)
        : [],
    [urlState.filters.employment_status],
  );

  const queryParams = useMemo(() => {
    const unitFilter =
      selectedOrgUnits.length > 0
        ? selectedOrgUnits.join(',')
        : orgUnitId !== 'all'
          ? orgUnitId
          : undefined;

    return {
      ...urlState.queryParams,
      search: debouncedSearch || undefined,
      category:
        urlState.filters.category && urlState.filters.category !== 'all'
          ? urlState.filters.category
          : undefined,
      org_unit_id: unitFilter,
      employment_status:
        selectedStatuses.length > 0 ? selectedStatuses.join(',') : undefined,
    };
  }, [
    urlState.queryParams,
    urlState.filters.category,
    selectedOrgUnits,
    selectedStatuses,
    debouncedSearch,
    orgUnitId,
  ]);

  const { data: response, isLoading, isFetching, error, refetch } =
    useEmployeesQuery(queryParams);
  const deleteMutation = useDeleteEmployeeMutation();

  const rows = response?.data || [];
  const meta = response?.meta || { total: 0 };
  const summary = response?.summary;

  const handleExport = async () => {
    setExporting(true);
    try {
      await simpegApi.exportEmployeesCsv(queryParams);
      toast.success('Ekspor DUK / Data Pegawai CSV berhasil diunduh.');
    } catch (err) {
      toast.error(err?.message || 'Gagal mengekspor data pegawai.');
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    if (detailEmployeeId === deleteTarget.id) {
      setDetailEmployeeId(null);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="container-fluid space-y-5 lg:space-y-7.5">
      <div className="flex items-center flex-wrap gap-2.5 justify-between no-print">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            Direktori Pegawai (ASN &amp; BLUD)
          </h1>
          <span className="text-sm text-muted-foreground">
            {formatNumber(summary?.totalCount || 0)} pegawai lintas kategori
            PNS, PPPK, PPPK Paruh Waktu, dan BLUD.{' '}
            {summary?.expiringContractsCount ?? 0} kontrak berakhir dalam 90
            hari.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Can
            permission={['simpeg.employees.export', 'simpeg.employees.view']}
            mode="any"
          >
            <Button
              variant="outline"
              className="gap-2"
              disabled={exporting}
              onClick={handleExport}
            >
              <Download className="h-4 w-4" />
              Ekspor DUK CSV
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

          <Can
            permission={['simpeg.employees.create', 'simpeg.employees.manage']}
            mode="any"
          >
            <Button
              variant="mono"
              className="gap-2"
              onClick={() => {
                setEditingEmployee(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon className="h-4 w-4" />
              Tambah Pegawai
            </Button>
          </Can>
        </div>
      </div>

      <EmployeeSummaryCard summary={summary} isLoading={isLoading} />

      <EmployeesTable
        rows={rows}
        totalCount={meta.total}
        summary={summary}
        orgUnits={orgUnits}
        pagination={urlState.pagination}
        onPaginationChange={urlState.setPagination}
        sorting={urlState.sorting}
        onSortingChange={urlState.setSorting}
        activeCategory={urlState.filters.category || 'all'}
        onCategoryChange={(nextCat) =>
          urlState.setFilter('category', nextCat === 'all' ? '' : nextCat)
        }
        selectedOrgUnits={selectedOrgUnits}
        onOrgUnitsChange={(vals) =>
          urlState.setFilter('org_unit_id', vals.join(','))
        }
        selectedStatuses={selectedStatuses}
        onStatusesChange={(vals) =>
          urlState.setFilter('employment_status', vals.join(','))
        }
        searchValue={searchDraft}
        onSearchChange={(val) => {
          setSearchDraft(val);
          urlState.setSearch(val);
        }}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRetry={refetch}
        onViewDetail={setDetailEmployeeId}
        onEdit={(emp) => {
          setEditingEmployee(emp);
          setFormOpen(true);
        }}
        onDelete={setDeleteTarget}
      />

      <EmployeeFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        employee={editingEmployee}
      />

      <EmployeeDetailSheet
        open={Boolean(detailEmployeeId)}
        onOpenChange={(open) => !open && setDetailEmployeeId(null)}
        employeeId={detailEmployeeId}
        onEdit={(emp) => {
          setEditingEmployee(emp);
          setFormOpen(true);
        }}
        onDelete={setDeleteTarget}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Arsipkan pegawai ${deleteTarget?.display_name || ''}?`}
        description="Data pegawai akan diarsipkan (soft delete), akun login terkait akan otomatis dinonaktifkan, dan seluruh sesi aktifnya dicabut."
        confirmLabel="Ya, Arsipkan"
        cancelLabel="Batal"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
