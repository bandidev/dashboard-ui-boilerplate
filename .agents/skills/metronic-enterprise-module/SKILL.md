---
name: metronic-enterprise-module
description: >-
  End-to-end runbook for building or extending full-stack enterprise modules
  (SIMPEG/HRIS, Perencanaan, Keuangan, Sekretariat, RBAC, or Blueprint features)
  in this Metronic 9.5.0 + React 19 + Laravel 13 + PostgreSQL 17 boilerplate.
  Use this skill whenever the user asks to create, redesign, or extend a domain
  module, CRUD screen, approval workflow, or API endpoint in this workspace.
---

# Metronic Enterprise Module Runbook

Use this procedure whenever implementing or extending any enterprise domain module (`simpeg`, `perencanaan`, `keuangan`, `sekretariat`, `blueprint`, or RBAC) so the result strictly matches the boilerplate's design system and backend architecture.

## Step 1 — Ground in Canonical References First

Before writing any UI or API code:
1. Read `DESIGN.md` at the repository root and strictly follow its typography matrix, card/table/form/sheet blueprints, and forbidden anti-patterns checklist.
2. Inspect the closest canonical Metronic reference in `src/features/store-inventory/` (and `src/features/blueprint/` or `metronic-950/vite/src/` if needed) to copy exact component structures, spacing, and visual hierarchy.

## Step 2 — Database & Seeders (PostgreSQL 17 + SQLite Test Safe)

1. Add an additive Laravel migration in `backend/database/migrations/` that works cleanly on both **PostgreSQL 17** (runtime, port `5433`) and **SQLite `:memory:`** (`phpunit.xml`).
2. Add module permissions to `backend/database/seeders/EnterpriseBoilerplateSeeder.php` using `module.resource.action` slugs with `display_name`, `action`, `description`, and `is_system => true`.
3. Assign default permissions to the seeded roles (`superadmin`, `operator`, `verifikator`, `approver`, `auditor`) idempotently via `updateOrCreate`.

## Step 3 — Laravel 13 API Layer

1. Create dedicated `FormRequest` classes with Indonesian validation messages so HTTP `422` field errors map seamlessly to React Hook Form via `applyServerErrorsToForm`.
2. Implement controller actions under `backend/app/Http/Controllers/Api/V1/` returning standardized `App\Support\ApiResponse` envelopes (`success`, `created`, `paginated`, `error`).
   - Use driver-aware search (`ilike` for `pgsql`, `like` for `sqlite`).
   - Return `meta.summary` facet counts (`byStatus`, category/module counts, totals) when powering Status Tabs and Horizontal Summary Cards.
   - Respect workspace headers (`X-Fiscal-Year`, `X-Org-Unit-Id`) injected by `EnterpriseContextMiddleware`.
3. Record every create/update/delete/workflow/security mutation via `AuditLogger::record($request, '<domain>.<action>', $model, $oldValues, $newValues)`.
4. Register routes in `backend/routes/api.php` behind `auth:sanctum` and `permission:<slug>` middleware.
5. Add PHPUnit feature tests in `backend/tests/Feature/` covering CRUD, HTTP `422` validation, HTTP `403` RBAC enforcement, workflow transitions, and `audit_logs` entries.

## Step 4 — Frontend API, Validation & Metronic 9.5.0 UI

1. Register TanStack Query key factories in `src/lib/query-keys.js` via `createResourceKeys`.
2. Build pure API clients (`apiClient` + `normalizeLaravelPagination`), Zod schemas, and TanStack Query hooks (invalidating related keys and `queryKeys.auditLogs.all` on mutation success). Never hardcode mock data arrays.
3. Build UI screens strictly per `DESIGN.md`:
   - Page container `container-fluid space-y-5 lg:space-y-7.5`, header `h1.text-xl.font-bold`, subtitle `text-sm text-muted-foreground`, actions `gap-3` (`variant="outline"` + `variant="mono"`).
   - Summary Card: exact `all-stock/total-asset.jsx` / `BudgetSummaryCard` layout.
   - DataGrid Card: single-row `CardHeader py-3`, inline Status Tabs with rounded-full badges, `<InputWrapper>` search, `<Popover><Command>` faceted filters, `text-sm` body cells, default `size="md"` `Badge` (`appearance="light"`).
   - Forms & Split Sheets: `<FormField>` (`text-xs` labels, `gap-2`), `w-[min(1080px,calc(100vw-2.5rem))]`, `CustomerDetailsSheet` Hero Strip, boxed `TabsList`, inner `Card className="rounded-md"` with `CardHeader min-h-[38px] bg-accent/50`, right sidebar key-value `text-2sm` summary card, `SheetFooter p-5`.
   - Protect routes with `<RequirePermission permissions={[...]}>` and buttons with `<Can permission="...">`.

## Step 5 — Mandatory Verification Gate

Run all checks in PowerShell (do not use `&&`):
1. **Backend**:
   ```powershell
   Set-Location D:\metronic-clone\backend
   & "C:\laragon-8.8\bin\php\php-8.4.27-1-Win32-vs17-x64\php.exe" artisan migrate:fresh --seed
   if ($LASTEXITCODE -eq 0) { & "C:\laragon-8.8\bin\php\php-8.4.27-1-Win32-vs17-x64\php.exe" artisan test }
   ```
2. **Frontend**:
   ```powershell
   Set-Location D:\metronic-clone
   npm run lint; $l = $LASTEXITCODE
   npx vitest run; $t = $LASTEXITCODE
   npm run build; $b = $LASTEXITCODE
   if ($l -ne 0 -or $t -ne 0 -or $b -ne 0) { exit 1 }
   ```
3. **Live Browser QA (`1440×900`)**:
   - Inspect rendered screenshots directly with `read_file` to verify zero console errors, zero failed network requests, zero horizontal clipping on rightmost table actions, exact typography/card parity against `DESIGN.md`, and zero regression on `/store-inventory/dashboard`.
