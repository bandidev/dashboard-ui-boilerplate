/**
 * Centralized TanStack Query key factory.
 * Standardizes cache keys and invalidation across enterprise domains:
 * - Blueprint / Documents
 * - SIMPEG / HRIS
 * - Perencanaan (Renstra, RKPD/RKA)
 * - Penatausahaan / Keuangan (Anggaran, Akuntansi, SPJ)
 * - Sekretariat (Notulen, SPPD, Agenda Rapat)
 */
export function createResourceKeys(scope) {
  return {
    all: [scope],
    lists: () => [scope, 'list'],
    list: (params = {}) => [scope, 'list', params],
    details: () => [scope, 'detail'],
    detail: (id) => [scope, 'detail', String(id)],
    options: (params = {}) => [scope, 'options', params],
  };
}

export const queryKeys = {
  auth: {
    me: ['auth', 'me'],
  },
  context: {
    orgUnits: ['context', 'org-units'],
    fiscalYears: ['context', 'fiscal-years'],
  },
  roles: createResourceKeys('roles'),
  permissions: createResourceKeys('permissions'),
  users: createResourceKeys('users'),
  auditLogs: createResourceKeys('audit-logs'),
  appInfo: {
    all: ['app-info'],
    public: ['app-info', 'public'],
    detail: ['app-info', 'detail'],
    diagnostics: ['app-info', 'diagnostics'],
  },
  documents: createResourceKeys('documents'),
  // Ready-to-use domain key factories for future modules
  simpeg: {
    dashboard: (params = {}) => ['simpeg', 'dashboard', params],
    references: ['simpeg', 'references'],
    employees: createResourceKeys('simpeg:employees'),
    leaves: createResourceKeys('simpeg:leaves'),
    promotions: createResourceKeys('simpeg:promotions'),
  },
  perencanaan: {
    renstra: createResourceKeys('perencanaan:renstra'),
    rkpd: createResourceKeys('perencanaan:rkpd'),
    rka: createResourceKeys('perencanaan:rka'),
  },
  keuangan: {
    budgets: createResourceKeys('keuangan:budgets'),
    spj: createResourceKeys('keuangan:spj'),
    journals: createResourceKeys('keuangan:journals'),
  },
  sekretariat: {
    minutes: createResourceKeys('sekretariat:minutes'),
    sppd: createResourceKeys('sekretariat:sppd'),
    agendas: createResourceKeys('sekretariat:agendas'),
  },
};
