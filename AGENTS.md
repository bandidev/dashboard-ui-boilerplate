# Project Rules — Enterprise Instansi Metronic Boilerplate

Aturan permanen proyek ini berlaku untuk **seluruh percakapan dan sub-direktori** pada workspace `D:\metronic-clone` (Frontend React 19 + Vite 8 + Tailwind CSS v4 + Metronic 9.5.0; Backend Laravel 13 + Sanctum; Database PostgreSQL 17 Docker).

---

## 1. Aturan Wajib Design System & Zero AI Slop

1. **Baca [DESIGN.md](./DESIGN.md) sebelum membuat atau mengubah halaman/komponen UI apa pun.**
2. **Dilarang keras membuat UI generik (*AI slop*)** — setiap halaman, kartu, tabel, form, dialog, dan split sheet **wajib meniru 100%** pola komponen yang sudah ada di:
   - `src/features/store-inventory/**` (canonical Metronic baseline — terutama `product-list`, `customer-list`, `all-stock/total-asset`, `product-form-sheet`, `customer-details-sheet`, `category-form-sheet`, `order-details-sheet`, `settings-sheet`)
   - `src/features/blueprint/**` (golden enterprise reference connected to Laravel API)
   - `metronic-950/vite/src/**` (arsip referensi resmi Metronic 9.5.0 di disk; gitignored, jangan dihapus)
3. **Konvensi UI Baku (Ringkasan Kritis dari `DESIGN.md`)**:
   - **Form Label**: selalu pakai `<FormField>` (otomatis `<Label className="text-xs">` = `12px font-medium`, `gap-2`) dan `CardContent className="pt-4 space-y-3"`. Jangan pakai `text-sm` (`14px`) untuk label input.
   - **DataGrid Card Header**: selalu 1 baris `<CardHeader className="py-3 flex-wrap gap-3">`. Status tabs inline (pola `product-list.jsx`) atau `<h3 className="text-base font-semibold text-foreground leading-none">` di kiri; `<CardToolbar>` di kanan.
   - **Search Input**: wajib pakai `<InputWrapper>` dari `@/components/ui/input` — jangan pakai `<div className="relative"><Search className="absolute..." /><Input className="ps-9" />`.
   - **Faceted Filter**: wajib pakai `<Popover>` + `<Command>` (`CommandInput`, `CommandList`, `CommandGroup`, `CommandItem` + `<Checkbox size="sm" />`) dengan trigger `<Button variant="outline">Label <ChevronDown className="size-4 opacity-70" /></Button>`.
   - **Sel Tabel & Badge**: nilai kolom standar selalu `text-sm` (`14px`), sub-baris `text-xs` (`12px`) — jangan pakai `text-2xs` acak. Badge status/role di tabel selalu ukuran default (`size="md"`, `h-6`, `appearance="light"`).
   - **Split Sheet (`1080px`)**: `w-[min(1080px,calc(100vw-2.5rem))] sm:max-w-none inset-5 border start-auto h-auto rounded-lg p-0`, Hero Strip (`lg:text-[22px] font-semibold` + `text-2sm` metadata + `<BadgeDot />`), boxed `<TabsList className="inline-flex w-auto grow-0 border border-border/80 bg-muted/80">`, inner `<Card className="rounded-md">` dengan `<CardHeader className="min-h-[38px] bg-accent/50"><CardTitle className="text-2sm">`, kolom kanan `md:w-[320px] lg:w-[340px]` memakai baris key-value `text-2sm` + `<Separator />` (bukan 3 kotak stat mini), dan `<SheetFooter className="flex-row border-t not-only-of-type:justify-between items-center p-5 border-border gap-2">`.
   - **CTA Utama**: gunakan `variant="mono"` untuk tombol aksi utama halaman & tombol simpan, `variant="outline"` untuk aksi sekunder.

---

## 2. Invarian CSS, Library & Zero-Regression

1. **Jangan pernah menimpa `--font-sans` di `src/styles/globals.css`** — pertahankan system UI font stack bawaan Tailwind v4 agar seluruh 26 route `/store-inventory/*` tetap 100% identik dengan live demo Metronic.
2. **Jangan pernah menghapus `extendTailwindMerge` di `src/lib/utils.js`** (`conflictingClassGroups: { 'font-size': ['leading'] }`).
3. **Import Internal yang Benar**:
   - Tema gelap/terang: `import { useTheme } from '@/providers/theme-provider'` (ambil `resolvedTheme`) — proyek ini **tidak** menggunakan `next-themes`.
   - Ekspor CSV client-side: `import { exportToCsv } from '@/lib/format'` (bukan `downloadCsv`).
   - Routing: selalu impor dari `'react-router-dom'` (konsisten di seluruh codebase).
   - Di dalam `<SelectTrigger>`, jangan bungkus ikon+teks dengan `<span>` langsung karena `[&>span]:line-clamp-1` akan merusak flex — gunakan `<div>`.
4. **Dilarang memakai mock array hardcode** pada modul enterprise (`/blueprint/*`, SIMPEG, Perencanaan, Keuangan, Sekretariat) — seluruh data harus tersambung live ke API Laravel 13 (`/api/v1/*`) melalui `apiClient` dan TanStack Query (`src/lib/query-keys.js`).

---

## 3. Arsitektur Backend Laravel 13, RBAC & PostgreSQL 17

1. **Native Enterprise RBAC**: jangan ganti ke `spatie/laravel-permission`. Gunakan skema native (`roles`, `permissions`, `role_permission`, `user_role` dengan `org_unit_id` + `expires_at` Plt./Plh., `user_permission` dengan `effect: allow|deny`) melalui `App\Services\RbacService`.
2. **Aturan Prioritas Izin**: `Superadmin (*) > Deny > Allow > Active Non-Expired Scoped Role` (menghormati header `X-Org-Unit-Id` dari `EnterpriseContextMiddleware`).
3. **Safety Guards & Audit**:
   - Lindungi role/izin `is_system = true`, cegah penghapusan/penonaktifan diri sendiri atau Super Administrator aktif terakhir, dan cabut seluruh token Sanctum saat `is_active` menjadi `false`.
   - Setiap mutasi data domain dan RBAC wajib dicatat lewat `AuditLogger::record(...)` lengkap dengan `old_values` & `new_values` (pada route publik seperti login/register, wajib kirim `actorId: $user->id` secara eksplisit).
   - Semua respons API wajib menggunakan `App\Support\ApiResponse` dan validasi `FormRequest` berbahasa Indonesia agar HTTP `422` otomatis terpetakan oleh `applyServerErrorsToForm` di React.
4. **Kompatibilitas Dual DB (PostgreSQL 17 Runtime + SQLite `:memory:` PHPUnit)**:
   - Setiap migrasi dan query (`ilike` di `pgsql`, `like` di `sqlite`) harus kompatibel dengan PostgreSQL 17 sekaligus SQLite in-memory yang dipakai `backend/phpunit.xml`.
   - Pada test Sanctum yang berpindah dari `actingAs()` ke pengujian raw bearer token `withToken()`, panggil `$this->app['auth']->forgetGuards()` terlebih dahulu.

---

## 4. Lingkungan Lokal & Perintah Verifikasi (Windows PowerShell)

- **PHP 8.4 (Laragon)**: `"C:\laragon-8.8\bin\php\php-8.4.27-1-Win32-vs17-x64\php.exe"`
- **Composer**: `& "C:\laragon-8.8\bin\php\php-8.4.27-1-Win32-vs17-x64\php.exe" "C:\laragon-8.8\bin\composer\composer.phar"`
- **Docker PostgreSQL 17**: host port **`5433`** (port `5432` sudah dipakai service lain di host — jangan ubah `docker-compose.yml` atau `backend/.env` ke `5432`); Mailpit SMTP `1025` / Web UI `8025`.
- **Sintaks PowerShell 5.1**: jangan gunakan `&&` di PowerShell; gunakan `; if ($LASTEXITCODE -eq 0) { ... }`.
- **Vitest**: untuk unit test `AuthProvider` tanpa mock HTTP Laravel, teruskan prop `adapter={null}` karena `.env` aktif menggunakan `VITE_AUTH_MODE=laravel`.
- **Gerbang Verifikasi Wajib Sebelum Selesai**:
  - Backend: `php artisan test`
  - Frontend: `npm run lint`, `npx vitest run`, `npm run build`
  - UI Live: verifikasi di browser `1440×900` (`0` console error, `0` failed network request, cek tanpa regresi pada `/store-inventory/dashboard`).
