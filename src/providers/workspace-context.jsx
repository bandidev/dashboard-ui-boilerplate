import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/env';
import { getStorageItem, setStorageItem, STORAGE_KEYS } from '@/lib/storage';

export const DEFAULT_FISCAL_YEARS = [
  { year: 2024, label: 'TA 2024', isLocked: true },
  { year: 2025, label: 'TA 2025', isLocked: false },
  { year: 2026, label: 'TA 2026', isLocked: false },
];

export const DEFAULT_ORG_UNITS = [
  { id: 'all', code: 'ALL', name: 'Semua Perangkat Daerah', shortName: 'Semua OPD' },
  { id: '1', code: 'SETDA', name: 'Sekretariat Daerah', shortName: 'Setda' },
  { id: '2', code: 'BKPSDM', name: 'Badan Kepegawaian & PSDM', shortName: 'BKPSDM' },
  { id: '3', code: 'BAPPEDA', name: 'Badan Perencanaan Pembangunan Daerah', shortName: 'Bappeda' },
  { id: '4', code: 'BPKAD', name: 'Badan Pengelola Keuangan & Aset Daerah', shortName: 'BPKAD' },
];

const WorkspaceContext = createContext({
  fiscalYear: env.defaultFiscalYear,
  orgUnitId: 'all',
  orgUnit: DEFAULT_ORG_UNITS[0],
  fiscalYears: DEFAULT_FISCAL_YEARS,
  orgUnits: DEFAULT_ORG_UNITS,
  setFiscalYear: () => {},
  setOrgUnitId: () => {},
  setAvailableFiscalYears: () => {},
  setAvailableOrgUnits: () => {},
});

/**
 * Global Enterprise Workspace Context (Tahun Anggaran + Unit Kerja / OPD).
 * Persisted to localStorage so apiClient automatically injects:
 *   X-Fiscal-Year & X-Org-Unit-Id
 * into every Laravel API request, and invalidates active queries on switch.
 */
export function WorkspaceProvider({ children }) {
  const queryClient = useQueryClient();
  const [fiscalYears, setAvailableFiscalYears] = useState(DEFAULT_FISCAL_YEARS);
  const [orgUnits, setAvailableOrgUnits] = useState(DEFAULT_ORG_UNITS);

  const [state, setState] = useState(() => {
    const stored = getStorageItem(STORAGE_KEYS.WORKSPACE_CONTEXT);
    return {
      fiscalYear: Number(stored?.fiscalYear) || env.defaultFiscalYear,
      orgUnitId: stored?.orgUnitId ? String(stored.orgUnitId) : 'all',
    };
  });

  const updateContext = useCallback(
    (patch) => {
      setState((prev) => {
        const next = { ...prev, ...patch };
        setStorageItem(STORAGE_KEYS.WORKSPACE_CONTEXT, {
          fiscalYear: next.fiscalYear,
          orgUnitId: next.orgUnitId === 'all' ? null : next.orgUnitId,
        });
        return next;
      });
      // Refresh domain queries that depend on active Tahun Anggaran / OPD
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] !== 'auth' && query.queryKey[0] !== 'context',
      });
    },
    [queryClient],
  );

  const setFiscalYear = useCallback(
    (year) => updateContext({ fiscalYear: Number(year) }),
    [updateContext],
  );

  const setOrgUnitId = useCallback(
    (id) => updateContext({ orgUnitId: String(id || 'all') }),
    [updateContext],
  );

  const orgUnit = useMemo(
    () =>
      orgUnits.find((item) => String(item.id) === String(state.orgUnitId)) ||
      orgUnits[0],
    [orgUnits, state.orgUnitId],
  );

  const value = useMemo(
    () => ({
      fiscalYear: state.fiscalYear,
      orgUnitId: state.orgUnitId,
      orgUnit,
      fiscalYears,
      orgUnits,
      setFiscalYear,
      setOrgUnitId,
      setAvailableFiscalYears,
      setAvailableOrgUnits,
    }),
    [
      state.fiscalYear,
      state.orgUnitId,
      orgUnit,
      fiscalYears,
      orgUnits,
      setFiscalYear,
      setOrgUnitId,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
