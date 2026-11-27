import { Building2, CalendarRange } from 'lucide-react';
import { useWorkspace } from '@/providers/workspace-context';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

/**
 * Compact Enterprise Context Switcher (Tahun Anggaran + Unit Kerja / OPD).
 * Mount in `<Header extraActions={<WorkspaceContextSwitcher />} />` or page headers.
 */
export function WorkspaceContextSwitcher({
  showFiscalYear = true,
  showOrgUnit = true,
}) {
  const {
    fiscalYear,
    orgUnitId,
    fiscalYears,
    orgUnits,
    setFiscalYear,
    setOrgUnitId,
  } = useWorkspace();

  return (
    <div className="flex flex-wrap items-center gap-2 no-print">
      {showFiscalYear && (
        <Select
          value={String(fiscalYear)}
          onValueChange={(val) => setFiscalYear(Number(val))}
          indicatorPosition="right"
        >
          <SelectTrigger
            className="w-[126px] bg-background"
            aria-label="Pilih Tahun Anggaran"
          >
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <CalendarRange className="size-3.5 text-muted-foreground shrink-0" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent>
            {fiscalYears.map((fy) => (
              <SelectItem key={fy.year} value={String(fy.year)}>
                {fy.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showOrgUnit && (
        <Select
          value={String(orgUnitId)}
          onValueChange={setOrgUnitId}
          indicatorPosition="right"
        >
          <SelectTrigger
            className="w-[195px] bg-background"
            aria-label="Pilih Unit Kerja / OPD"
          >
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <Building2 className="size-3.5 text-muted-foreground shrink-0" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent>
            {orgUnits.map((unit) => (
              <SelectItem key={unit.id} value={String(unit.id)}>
                {unit.shortName || unit.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
