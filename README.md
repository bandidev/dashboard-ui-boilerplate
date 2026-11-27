# Enterprise Instansi Full-Stack Boilerplate (Metronic React + Laravel 13 + PostgreSQL)

Base template produksi untuk membangun aplikasi enterprise & pemerintahan lintas modul:
- **SIMPEG / HRIS** (Data Pegawai ASN, Cuti, Kenaikan Pangkat, Mutasi)
- **Perencanaan** (Renstra, RKPD, RKA, Indikator Kinerja)
- **Penatausahaan / Keuangan** (Anggaran, DPA, SPP/SPM/SP2D, SPJ, Akuntansi)
- **Sekretariat** (Notulen Rapat, SPPD, Agenda Pimpinan)

Sekaligus tetap mempertahankan 100% katalog UI referensi Metronic (`/store-inventory/*`).

---

## Arsitektur Utama

```text
├── docker-compose.yml            # PostgreSQL 17 (port 5433) + Mailpit (8025)
├── .github/workflows/ci.yml      # CI Frontend (Oxlint + Vitest + Build) & Backend (Laravel + PG17)
├── backend/                      # Laravel 13 API + Sanctum + RBAC + Audit Logs + PostgreSQL
│   ├── app/
│   │   ├── Http/Controllers/Api/V1/   # Auth, Context (OPD/TA), Blueprint Documents
│   │   ├── Http/Middleware/           # EnterpriseContextMiddleware, CheckPermissionMiddleware
│   │   ├── Http/Requests/Api/V1/      # FormRequest validasi 422
│   │   ├── Models/                    # User, OrgUnit, FiscalYear, Role, Permission, AuditLog, EnterpriseDocument
│   │   ├── Services/AuditLogger.php   # Pencatatan audit log (jsonb)
│   │   └── Support/ApiResponse.php    # Envelope JSON & paginator seragam
│   ├── database/migrations/           # Skema PostgreSQL (master, RBAC, audit_logs, documents)
│   ├── database/seeders/              # EnterpriseBoilerplateSeeder (OPD, TA, 5 role, 5 akun, 12 dokumen)
│   └── routes/api.php                 # /api/v1/auth, /context, /documents, + grup modul siap pakai
└── src/                          # React 19 + Vite 8 + Tailwind CSS v4 + Radix UI + TanStack Query v5
    ├── app/                      # App, AppProviders, AppRouter (lazy routes)
    ├── config/                   # env.js (validated), site.config.js, navigation.config.jsx
    ├── providers/                # AuthProvider (RBAC + cross-tab sync), WorkspaceProvider (TA & OPD), QueryProvider, ThemeProvider
    ├── services/                 # api-client.js (401 refresh queue, timeout, blob download, 422 parser), laravel-auth-adapter.js
    ├── lib/                      # format.js (Rupiah, NIP, NPWP, tanggal id-ID, CSV), query-client.jsx, query-keys.js, storage.js
    ├── hooks/                    # useDebounce, useTableUrlState, useDocumentTitle, useUnsavedChanges
    ├── components/common/        # DataTable (client & server), Can, CurrencyInput, DatePicker, AsyncCombobox,
    │                             # FileUploadField, FilterBar, DetailList, ApprovalTimeline, FormSheet, PageSkeleton, WorkspaceContextSwitcher
    ├── components/feedback/      # ErrorBoundary (telemetry hook + prod-safe), ScreenLoader
    ├── layouts/                  # AppLayout (RBAC-filtered SidebarMenu), AuthLayout (Branded/Classic), ErrorLayout
    └── features/
        ├── auth/                 # 8 flow auth Metronic + RequireAuth + RequirePermission
        ├── errors/               # 403 Forbidden, 404 Not Found, 500 Server Error
        ├── blueprint/            # Golden Reference CRUD + Approval Workflow (/blueprint/documents)
        └── store-inventory/      # Katalog lengkap 26 halaman referensi UI Metronic
```

---

## Quickstart Lokal (Windows + PHP 8.4 + Docker PostgreSQL)

### 1. Jalankan PostgreSQL 17 & Mailpit (Docker)
```powershell
docker compose up -d
```
- **PostgreSQL 17**: `127.0.0.1:5433` (`db: enterprise_app`, `user: postgres`, `pass: postgres`)
- **Mailpit UI**: `http://localhost:8025` (untuk melihat email reset password/notifikasi lokal)

### 2. Jalankan Backend Laravel 13 (PHP 8.4.27)
```powershell
cd backend
& "C:\laragon-8.8\bin\php\php-8.4.27-1-Win32-vs17-x64\php.exe" artisan migrate --seed
& "C:\laragon-8.8\bin\php\php-8.4.27-1-Win32-vs17-x64\php.exe" artisan serve --port=8000
```
- Health check PostgreSQL: `http://127.0.0.1:8000/api/v1/health`

### 3. Jalankan Frontend React Vite
```powershell
cp .env.example .env
npm install
npm run dev
```
- **Blueprint Enterprise CRUD & Workflow**: `http://localhost:5174/blueprint/documents`
- **Referensi UI Metronic (26 halaman)**: `http://localhost:5174/store-inventory/dashboard`
- **Uji Halaman 403**: `http://localhost:5174/error/403`

Untuk menghubungkan login & API langsung ke Laravel (bukan demo fallback), ubah di `.env`:
```env
VITE_AUTH_MODE=laravel
VITE_API_BASE_URL=/api/v1
VITE_API_PROXY_TARGET=http://127.0.0.1:8000
```

---

## Akun Demo RBAC (Laravel Seeder)

Password seluruh akun demo: **`password123`**

| Role | Email | Hak Akses Utama |
|---|---|---|
| `superadmin` | `admin@instansi.go.id` | Akses penuh seluruh modul (`*`) |
| `operator` | `operator@instansi.go.id` | Buat, ubah, ajukan dokumen unit kerja |
| `verifikator` | `verifikator@instansi.go.id` | Verifikasi kelengkapan & tolak/kembalikan dokumen |
| `approver` | `approver@instansi.go.id` | Persetujuan final (Kepala OPD) & tolak dokumen |
| `auditor` | `auditor@instansi.go.id` | Read-only & ekspor CSV/laporan |

---

## Cara Membuat Modul Baru (SIMPEG / Perencanaan / Keuangan / Sekretariat)

Ikuti pola pada **`src/features/blueprint/`** dan **`backend/app/Http/Controllers/Api/V1/DocumentController.php`**:

1. **Backend (`backend/`)**:
   - Buat migration + model + `FormRequest` + controller di `app/Http/Controllers/Api/V1/<Modul>/`.
   - Daftarkan endpoint di grup route yang sudah disiapkan di `backend/routes/api.php` (`/api/v1/simpeg`, `/perencanaan`, `/keuangan`, `/sekretariat`) dengan middleware `permission:...`.
   - Gunakan `ApiResponse::paginated(...)` dan `AuditLogger::record(...)` di setiap mutasi.
2. **Frontend (`src/features/<modul>/`)**:
   - Struktur folder: `api/`, `hooks/`, `schemas/`, `components/`, `pages/`, `index.jsx`.
   - Gunakan factory `queryKeys.<modul>` dari `src/lib/query-keys.js`.
   - Gunakan `DataTable` (`mode="server"`), `useTableUrlState`, `FilterBar`, `FormSheet` + `react-hook-form` + `zod` + `applyServerErrorsToForm`, `CurrencyInput`, `AsyncCombobox`, `DatePicker`, `ApprovalTimeline`, dan `<Can permission="...">`.
   - Daftarkan lazy route di `src/app/router.jsx` dengan `<RequireAuth />` & `<RequirePermission />`.

---

## Quality Checks & Testing

```powershell
# Frontend: Oxlint + Vitest + Vite Production Build
npm run check

# Backend: Laravel Feature Tests (Auth, RBAC 403, CRUD 422, Workflow, AuditLog, CSV Export)
cd backend
& "C:\laragon-8.8\bin\php\php-8.4.27-1-Win32-vs17-x64\php.exe" artisan test
```
