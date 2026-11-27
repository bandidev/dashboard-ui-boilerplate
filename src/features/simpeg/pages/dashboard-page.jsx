import { useMemo, useState } from 'react';
import { PlusIcon, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Can } from '@/components/common';
import { Button } from '@/components/ui/button';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { formatNumber } from '@/lib/format';
import { useWorkspace } from '@/providers/workspace-context';
import { CategoryCompositionCard } from '../components/dashboard/category-composition-card';
import { HeadcountTrendsCard } from '../components/dashboard/headcount-trends-card';
import { PriorityDueTable } from '../components/dashboard/priority-due-table';
import { RemunerationChartCard } from '../components/dashboard/remuneration-chart-card';
import { ServiceMetricsCard } from '../components/dashboard/service-metrics-card';
import { TopOrgUnitsCard } from '../components/dashboard/top-org-units-card';
import { EmployeeDetailSheet } from '../components/employees/employee-detail-sheet';
import { EmployeeFormSheet } from '../components/employees/employee-form-sheet';
import { useSimpegDashboardQuery } from '../hooks/use-simpeg';

/**
 * Authentic Metronic Dashboard Page modeled verbatim after
 * `store-inventory/pages/dashboard/page.jsx` & `DESIGN.md`.
 */
export function SimpegDashboardPage() {
  useDocumentTitle('Dashboard Kepegawaian (SIMPEG)');
  const { orgUnitId } = useWorkspace();

  const [detailEmployeeId, setDetailEmployeeId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const queryParams = useMemo(
    () => ({
      org_unit_id: orgUnitId !== 'all' ? orgUnitId : undefined,
    }),
    [orgUnitId],
  );

  const { data: dashboard, isLoading } = useSimpegDashboardQuery(queryParams);

  const totals = dashboard?.totals;

  return (
    <div className="container-fluid space-y-5 lg:space-y-7.5">
      {/* Page Header per DESIGN.md Section 3.1 */}
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            Dashboard Kepegawaian (SIMPEG)
          </h1>
          <span className="text-sm text-muted-foreground">
            {formatNumber(totals?.total ?? 0)} pegawai terdaftar (
            {formatNumber(totals?.asn ?? 0)} ASN &amp;{' '}
            {formatNumber(totals?.blud ?? 0)} BLUD).{' '}
            {totals?.linked_rate ?? 0}% terhubung otomatis dengan akun login sistem.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2" asChild>
            <Link to="/simpeg/employees">
              <Users className="h-4 w-4" />
              Direktori Pegawai
            </Link>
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

      {/* Exact Metronic 3-col top + 1:2 middle + bottom DataGrid layout */}
      <div className="grid gap-5 lg:gap-7.5">
        <div className="grid xl:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
          <HeadcountTrendsCard
            totals={totals}
            trends={dashboard?.trends}
            isLoading={isLoading}
          />
          <CategoryCompositionCard
            totals={totals}
            priorityDue={dashboard?.priority_due}
            isLoading={isLoading}
            onSelectEmployee={setDetailEmployeeId}
          />
          <TopOrgUnitsCard
            topOrgUnits={dashboard?.top_org_units}
            isLoading={isLoading}
          />
        </div>

        <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
          <div className="lg:col-span-1">
            <ServiceMetricsCard
              totals={totals}
              serviceMetrics={dashboard?.service_metrics}
              isLoading={isLoading}
              onSelectEmployee={setDetailEmployeeId}
            />
          </div>
          <div className="lg:col-span-2">
            <RemunerationChartCard
              totals={totals}
              remunerationChart={dashboard?.remuneration_chart}
              isLoading={isLoading}
            />
          </div>
        </div>

        <PriorityDueTable
          items={dashboard?.priority_due}
          isLoading={isLoading}
          onSelectEmployee={setDetailEmployeeId}
        />
      </div>

      <EmployeeDetailSheet
        open={Boolean(detailEmployeeId)}
        onOpenChange={(open) => !open && setDetailEmployeeId(null)}
        employeeId={detailEmployeeId}
        onEdit={(emp) => {
          setEditingEmployee(emp);
          setFormOpen(true);
        }}
      />

      <EmployeeFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        employee={editingEmployee}
      />
    </div>
  );
}
