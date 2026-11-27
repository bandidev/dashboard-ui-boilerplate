<?php

namespace Database\Seeders;

use App\Models\AppProfile;
use App\Models\AppRelease;
use App\Models\User;
use Illuminate\Database\Seeder;

class AppInfoSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->where('email', 'admin@instansi.go.id')->first();

        AppProfile::query()->updateOrCreate(
            ['id' => 1],
            [
                'app_name' => 'Enterprise Instansi Boilerplate',
                'app_short_name' => 'E-INSTANSI',
                'browser_title' => 'Enterprise Instansi Boilerplate',
                'app_tagline' => 'Sistem Informasi Terpadu Kepegawaian, Dokumen & Tata Kelola Instansi',
                'app_description' => 'Platform aplikasi enterprise instansi pemerintah berbasis React 19, Metronic 9.5.0, Laravel 13, dan PostgreSQL 17 untuk pengelolaan SIMPEG (PNS, PPPK, PPPK Paruh Waktu, BLUD), persetujuan dokumen, RBAC multi-OPD, serta jejak audit.',
                'app_version' => '1.3.0',
                'build_number' => '2026.11.27',
                'release_date' => '2026-11-27',
                'environment_badge' => 'production',
                'logo_light_url' => AppProfile::DEFAULT_ASSETS['logo_light'],
                'logo_dark_url' => AppProfile::DEFAULT_ASSETS['logo_dark'],
                'logo_mini_url' => AppProfile::DEFAULT_ASSETS['logo_mini'],
                'favicon_url' => AppProfile::DEFAULT_ASSETS['favicon'],
                'default_sidebar_theme' => 'light',
                'auth_headline' => 'Portal Layanan Enterprise Instansi',
                'auth_description' => 'Akses terpusat dan terverifikasi untuk pengelolaan SIMPEG, dokumen instansi, tata kelola RBAC, serta jejak audit lintas perangkat daerah.',
                'organization_name' => 'Pemerintah Provinsi Jawa Barat — Sekretariat Daerah',
                'organization_short_name' => 'Setda Pemprov',
                'organization_code' => 'PEMDA-3200',
                'organization_npwp' => '00.123.456.7-423.000',
                'organization_address' => 'Jl. Diponegoro No. 22, Citarum, Kec. Bandung Wetan, Kota Bandung 40115',
                'organization_website' => 'https://instansi.go.id',
                'support_email' => 'helpdesk@instansi.go.id',
                'support_phone' => '+62 22 4232448',
                'support_whatsapp' => '+62 812 2000 4248',
                'support_hours' => 'Senin–Jumat, 07:30–16:00 WIB',
                'footer_copyright_owner' => 'Pemerintah Daerah — Diskominfo & BKPSDM',
                'footer_copyright_url' => 'https://instansi.go.id',
                'footer_note' => 'Dikelola sesuai standar SPBE & keamanan informasi.',
                'footer_links' => [
                    ['label' => 'Panduan Pengguna', 'href' => 'https://instansi.go.id/docs'],
                    ['label' => 'Kebijakan Privasi', 'href' => 'https://instansi.go.id/privacy'],
                    ['label' => 'Helpdesk SPBE', 'href' => 'mailto:helpdesk@instansi.go.id'],
                ],
                'timezone' => 'Asia/Jakarta',
                'locale' => 'id-ID',
                'date_format' => 'dd MMM yyyy',
                'currency_code' => 'IDR',
                'announcement_enabled' => false,
                'announcement_variant' => 'info',
                'announcement_text' => 'Pemutakhiran data kepegawaian ASN & BLUD semester berjalan dibuka hingga akhir bulan ini.',
                'maintenance_mode' => false,
                'maintenance_message' => 'Sistem sedang dalam pemeliharaan terjadwal. Hanya Super Administrator yang dapat melakukan perubahan data.',
                'allow_self_registration' => true,
                'session_timeout_minutes' => 120,
                'audit_retention_days' => 365,
                'feature_flags' => [
                    'module_simpeg' => true,
                    'module_documents' => true,
                    'module_rbac' => true,
                    'module_audit_logs' => true,
                    'module_perencanaan' => false,
                    'module_keuangan' => false,
                    'module_sekretariat' => false,
                    'feature_auto_provision_user' => true,
                    'feature_csv_export' => true,
                    'feature_dark_sidebar' => true,
                ],
                'updated_by' => $admin?->id,
            ],
        );

        $releases = [
            [
                'version' => '1.0.0',
                'title' => 'Fondasi Enterprise Boilerplate & Dokumen Instansi',
                'release_type' => 'major',
                'released_at' => '2026-09-15',
                'summary' => 'Inisialisasi arsitektur full-stack React 19 + Metronic 9.5.0 + Laravel 13 + PostgreSQL 17 beserta modul Dokumen Instansi dan alur persetujuan 4 tahap.',
                'highlights' => [
                    'Autentikasi Laravel Sanctum dengan konteks Tahun Anggaran & OPD',
                    'CRUD Dokumen Instansi dengan Stepper Persetujuan 4 tahap dan ekspor CSV',
                    'Design System Metronic 9.5.0 dengan 26 rute referensi Store Inventory',
                ],
                'is_current' => false,
            ],
            [
                'version' => '1.1.0',
                'title' => 'Modul Enterprise RBAC & Audit Log Diff Viewer',
                'release_type' => 'minor',
                'released_at' => '2026-10-12',
                'summary' => 'Penambahan tata kelola hak akses native multi-OPD, dukungan penugasan Plt./Plh. berbatas waktu, override izin allow/deny, dan Audit Log diff viewer JSONB.',
                'highlights' => [
                    'Manajemen Role & Matriks Izin lintas 7 modul instansi',
                    'Penugasan role berlingkup OPD & kedaluwarsa Plt./Plh.',
                    'Guard anti-lockout Super Administrator & cabut sesi Sanctum otomatis',
                ],
                'is_current' => false,
            ],
            [
                'version' => '1.2.0',
                'title' => 'Modul Kepegawaian (SIMPEG) 4 Kategori ASN & BLUD',
                'release_type' => 'minor',
                'released_at' => '2026-11-10',
                'summary' => 'Peluncuran Dashboard Analitik SIMPEG, Direktori Master, Profil 360°, serta pengelolaan 4 kategori pegawai (PNS, PPPK, PPPK Paruh Waktu, BLUD) dengan auto-provisioning akun login.',
                'highlights' => [
                    'Dukungan penuh PNS (PP 5/2024), PPPK (Perpres 11/2024), PPPK Paruh Waktu (KepmenPANRB 16/2025), dan BLUD (Permendagri 79/2018)',
                    'Auto-provisioning akun login users dan sinkronisasi status otomatis',
                    'Riwayat SK karier, perpanjangan kontrak, transisi kategori, dan sertifikasi STR/SIP',
                ],
                'is_current' => false,
            ],
            [
                'version' => '1.3.0',
                'title' => 'Modul Info & Pengaturan Aplikasi Enterprise',
                'release_type' => 'minor',
                'released_at' => '2026-11-27',
                'summary' => 'Pusat kendali identitas, branding logo/favicon real-time, profil instansi, manajemen rilis versi, feature flags modul, dan diagnostik infrastruktur live.',
                'highlights' => [
                    'Upload & pratinjau langsung Logo Light/Dark/Mini serta Favicon browser',
                    'Sinkronisasi real-time judul tab, sidebar, halaman login, footer, dan banner pengumuman',
                    'Diagnostik live runtime PHP 8.4, Laravel 13, PostgreSQL 17, dan kontrol cache',
                ],
                'is_current' => true,
            ],
        ];

        foreach ($releases as $rel) {
            AppRelease::query()->updateOrCreate(
                ['version' => $rel['version']],
                [
                    ...$rel,
                    'created_by' => $admin?->id,
                ],
            );
        }
    }
}
