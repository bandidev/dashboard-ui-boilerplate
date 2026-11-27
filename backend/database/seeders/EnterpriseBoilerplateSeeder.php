<?php

namespace Database\Seeders;

use App\Models\EnterpriseDocument;
use App\Models\EnterpriseDocumentHistory;
use App\Models\FiscalYear;
use App\Models\OrgUnit;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\UserPermissionOverride;
use App\Models\UserRoleAssignment;
use Illuminate\Database\Seeder;

class EnterpriseBoilerplateSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Perangkat Daerah / Unit Kerja (OPD)
        $units = [
            ['code' => 'SETDA', 'name' => 'Sekretariat Daerah', 'short_name' => 'Setda'],
            ['code' => 'BKPSDM', 'name' => 'Badan Kepegawaian & PSDM', 'short_name' => 'BKPSDM'],
            ['code' => 'BAPPEDA', 'name' => 'Badan Perencanaan Pembangunan Daerah', 'short_name' => 'Bappeda'],
            ['code' => 'BPKAD', 'name' => 'Badan Pengelola Keuangan & Aset Daerah', 'short_name' => 'BPKAD'],
            ['code' => 'RSUD', 'name' => 'Rumah Sakit Umum Daerah (BLUD)', 'short_name' => 'RSUD BLUD'],
        ];

        $unitMap = [];
        foreach ($units as $u) {
            $unitMap[$u['code']] = OrgUnit::updateOrCreate(['code' => $u['code']], $u);
        }

        // 2. Tahun Anggaran
        foreach ([
            ['year' => 2024, 'label' => 'TA 2024', 'is_active' => false, 'is_locked' => true],
            ['year' => 2025, 'label' => 'TA 2025', 'is_active' => false, 'is_locked' => false],
            ['year' => 2026, 'label' => 'TA 2026', 'is_active' => true, 'is_locked' => false],
        ] as $fy) {
            FiscalYear::updateOrCreate(['year' => $fy['year']], $fy);
        }

        // 3. Permissions lintas domain (Dokumen, SIMPEG, Perencanaan, Keuangan, Sekretariat, RBAC, Audit)
        $permissionDefs = [
            // Blueprint Dokumen
            ['slug' => 'documents.view', 'module' => 'documents', 'action' => 'view', 'display_name' => 'Lihat Dokumen', 'description' => 'Melihat daftar & detail dokumen instansi', 'is_system' => true],
            ['slug' => 'documents.create', 'module' => 'documents', 'action' => 'create', 'display_name' => 'Buat Dokumen', 'description' => 'Membuat dokumen draft baru', 'is_system' => true],
            ['slug' => 'documents.update', 'module' => 'documents', 'action' => 'update', 'display_name' => 'Ubah Dokumen', 'description' => 'Mengubah dokumen draft atau revisi', 'is_system' => true],
            ['slug' => 'documents.delete', 'module' => 'documents', 'action' => 'delete', 'display_name' => 'Hapus Dokumen', 'description' => 'Menghapus dokumen sebelum disetujui', 'is_system' => true],
            ['slug' => 'documents.submit', 'module' => 'documents', 'action' => 'submit', 'display_name' => 'Ajukan Dokumen', 'description' => 'Mengajukan dokumen ke verifikator', 'is_system' => true],
            ['slug' => 'documents.verify', 'module' => 'documents', 'action' => 'verify', 'display_name' => 'Verifikasi Dokumen', 'description' => 'Memverifikasi kelengkapan berkas & nominal', 'is_system' => true],
            ['slug' => 'documents.approve', 'module' => 'documents', 'action' => 'approve', 'display_name' => 'Setujui Dokumen', 'description' => 'Memberikan persetujuan final dokumen', 'is_system' => true],
            ['slug' => 'documents.reject', 'module' => 'documents', 'action' => 'reject', 'display_name' => 'Tolak Dokumen', 'description' => 'Menolak atau mengembalikan dokumen untuk revisi', 'is_system' => true],
            ['slug' => 'documents.export', 'module' => 'documents', 'action' => 'export', 'display_name' => 'Ekspor Dokumen', 'description' => 'Mengekspor rekap dokumen ke CSV/Excel', 'is_system' => true],

            // Modul Kepegawaian (SIMPEG — PNS, PPPK, PPPK Paruh Waktu, BLUD)
            ['slug' => 'simpeg.dashboard.view', 'module' => 'simpeg', 'action' => 'view', 'display_name' => 'Lihat Dashboard SIMPEG', 'description' => 'Melihat ringkasan eksekutif & statistik kepegawaian lintas kategori', 'is_system' => true],
            ['slug' => 'simpeg.employees.view', 'module' => 'simpeg', 'action' => 'view', 'display_name' => 'Lihat Data Pegawai', 'description' => 'Melihat direktori & profil 360° PNS, PPPK, PPPK Paruh Waktu & BLUD', 'is_system' => true],
            ['slug' => 'simpeg.employees.create', 'module' => 'simpeg', 'action' => 'create', 'display_name' => 'Tambah Pegawai & Akun', 'description' => 'Mendaftarkan pegawai baru sekaligus membuat akun login otomatis', 'is_system' => true],
            ['slug' => 'simpeg.employees.update', 'module' => 'simpeg', 'action' => 'update', 'display_name' => 'Ubah Data Pegawai', 'description' => 'Memperbarui profil, riwayat karier, kontrak, pendidikan & transisi kategori', 'is_system' => true],
            ['slug' => 'simpeg.employees.delete', 'module' => 'simpeg', 'action' => 'delete', 'display_name' => 'Hapus / Arsipkan Pegawai', 'description' => 'Mengarsipkan data pegawai dan menonaktifkan akun login terkait', 'is_system' => true],
            ['slug' => 'simpeg.employees.export', 'module' => 'simpeg', 'action' => 'export', 'display_name' => 'Ekspor Data Pegawai', 'description' => 'Mengekspor DUK & daftar kepegawaian ke format CSV', 'is_system' => true],
            ['slug' => 'simpeg.employees.manage', 'module' => 'simpeg', 'action' => 'manage', 'display_name' => 'Kelola Penuh SIMPEG', 'description' => 'Mengelola data pegawai, perpanjangan kontrak & transisi kategori ASN/BLUD', 'is_system' => true],
            ['slug' => 'perencanaan.rkpd.view', 'module' => 'perencanaan', 'action' => 'view', 'display_name' => 'Lihat Renstra & RKPD', 'description' => 'Melihat dokumen Renstra, RKPD & RKA', 'is_system' => true],
            ['slug' => 'perencanaan.rkpd.manage', 'module' => 'perencanaan', 'action' => 'manage', 'display_name' => 'Kelola Renstra & RKPD', 'description' => 'Menyusun & mengubah Renstra, RKPD & RKA', 'is_system' => true],
            ['slug' => 'keuangan.spj.view', 'module' => 'keuangan', 'action' => 'view', 'display_name' => 'Lihat Anggaran & SPJ', 'description' => 'Melihat Anggaran, DPA, SPP/SPM & SPJ', 'is_system' => true],
            ['slug' => 'keuangan.spj.verify', 'module' => 'keuangan', 'action' => 'verify', 'display_name' => 'Verifikasi SPJ & SPM', 'description' => 'Memverifikasi SPJ & pengajuan SPP/SPM', 'is_system' => true],
            ['slug' => 'sekretariat.sppd.view', 'module' => 'sekretariat', 'action' => 'view', 'display_name' => 'Lihat Notulen & SPPD', 'description' => 'Melihat Notulen Rapat, SPPD & Agenda Pimpinan', 'is_system' => true],
            ['slug' => 'sekretariat.sppd.manage', 'module' => 'sekretariat', 'action' => 'manage', 'display_name' => 'Kelola Notulen & SPPD', 'description' => 'Mengelola Notulen Rapat, SPPD & Agenda Pimpinan', 'is_system' => true],

            // Tata Kelola RBAC & Audit
            ['slug' => 'rbac.roles.view', 'module' => 'rbac', 'action' => 'view', 'display_name' => 'Lihat Role & Hak Akses', 'description' => 'Melihat daftar role dan distribusi hak akses', 'is_system' => true],
            ['slug' => 'rbac.roles.manage', 'module' => 'rbac', 'action' => 'manage', 'display_name' => 'Kelola Role', 'description' => 'Membuat, mengubah, menduplikasi & menghapus role', 'is_system' => true],
            ['slug' => 'rbac.permissions.view', 'module' => 'rbac', 'action' => 'view', 'display_name' => 'Lihat Matriks Izin', 'description' => 'Melihat matriks izin per role & katalog izin', 'is_system' => true],
            ['slug' => 'rbac.permissions.manage', 'module' => 'rbac', 'action' => 'manage', 'display_name' => 'Kelola Katalog Izin', 'description' => 'Menyinkronkan matriks izin & mendaftarkan izin kustom', 'is_system' => true],
            ['slug' => 'rbac.users.view', 'module' => 'rbac', 'action' => 'view', 'display_name' => 'Lihat Pengguna & Penugasan', 'description' => 'Melihat daftar pengguna ASN, role & sesi aktif', 'is_system' => true],
            ['slug' => 'rbac.users.manage', 'module' => 'rbac', 'action' => 'manage', 'display_name' => 'Kelola Pengguna & Akses', 'description' => 'Membuat pengguna, menugaskan role/Plt., override izin & cabut sesi', 'is_system' => true],
            ['slug' => 'audit.logs.view', 'module' => 'audit', 'action' => 'view', 'display_name' => 'Lihat Audit Log', 'description' => 'Memeriksa jejak audit keamanan & diff perubahan', 'is_system' => true],
            ['slug' => 'audit.logs.export', 'module' => 'audit', 'action' => 'export', 'display_name' => 'Ekspor Audit Log', 'description' => 'Mengekspor jejak audit aktivitas untuk pemeriksaan', 'is_system' => true],

            // Info & Pengaturan Aplikasi Enterprise
            ['slug' => 'settings.app.view', 'module' => 'settings', 'action' => 'view', 'display_name' => 'Lihat Info Aplikasi', 'description' => 'Melihat identitas, versi, branding, feature flags & diagnostik sistem', 'is_system' => true],
            ['slug' => 'settings.app.manage', 'module' => 'settings', 'action' => 'manage', 'display_name' => 'Kelola Info & Pengaturan Aplikasi', 'description' => 'Mengubah nama, versi, logo/favicon, pengumuman, maintenance mode & cache sistem', 'is_system' => true],
        ];

        $permMap = [];
        foreach ($permissionDefs as $p) {
            $permMap[$p['slug']] = Permission::updateOrCreate(['slug' => $p['slug']], $p);
        }

        // 4. Roles
        $roleMatrix = [
            'superadmin' => [
                'name' => 'Super Administrator',
                'description' => 'Akses penuh seluruh modul, manajemen RBAC, dan pengaturan instansi',
                'scope' => 'global',
                'color' => 'blue',
                'icon' => 'settings',
                'level' => 10,
                'is_system' => true,
                'permissions' => array_keys($permMap),
            ],
            'operator' => [
                'name' => 'Operator Unit Kerja',
                'description' => 'Input draft, ubah, dan ajukan dokumen operasional unit kerja',
                'scope' => 'org_unit',
                'color' => 'green',
                'icon' => 'file-edit',
                'level' => 40,
                'is_system' => true,
                'permissions' => [
                    'documents.view', 'documents.create', 'documents.update', 'documents.submit', 'documents.export',
                    'simpeg.dashboard.view', 'simpeg.employees.view', 'simpeg.employees.create', 'simpeg.employees.update', 'simpeg.employees.export',
                    'perencanaan.rkpd.view', 'keuangan.spj.view',
                    'sekretariat.sppd.view', 'sekretariat.sppd.manage',
                ],
            ],
            'verifikator' => [
                'name' => 'Verifikator / PPK',
                'description' => 'Memeriksa kelengkapan berkas, verifikasi nominal, dan mengembalikan revisi',
                'scope' => 'org_unit',
                'color' => 'violet',
                'icon' => 'shield-check',
                'level' => 30,
                'is_system' => true,
                'permissions' => [
                    'documents.view', 'documents.verify', 'documents.reject', 'documents.export',
                    'simpeg.dashboard.view', 'simpeg.employees.view', 'simpeg.employees.update',
                    'perencanaan.rkpd.view', 'keuangan.spj.view', 'keuangan.spj.verify',
                ],
            ],
            'approver' => [
                'name' => 'Pejabat Penyetuju (Kepala OPD)',
                'description' => 'Memberikan persetujuan final atas dokumen terverifikasi di unit kerjanya',
                'scope' => 'org_unit',
                'color' => 'orange',
                'icon' => 'user-check',
                'level' => 20,
                'is_system' => true,
                'permissions' => [
                    'documents.view', 'documents.approve', 'documents.reject', 'documents.export',
                    'simpeg.dashboard.view', 'simpeg.employees.view', 'simpeg.employees.manage', 'simpeg.employees.export',
                    'perencanaan.rkpd.view', 'keuangan.spj.view', 'sekretariat.sppd.view',
                    'settings.app.view',
                ],
            ],
            'auditor' => [
                'name' => 'Auditor / Inspektorat',
                'description' => 'Akses baca lintas OPD, tinjauan konfigurasi RBAC, dan audit log pengawasan',
                'scope' => 'global',
                'color' => 'slate',
                'icon' => 'eye',
                'level' => 50,
                'is_system' => true,
                'permissions' => [
                    'documents.view', 'documents.export',
                    'simpeg.dashboard.view', 'simpeg.employees.view', 'simpeg.employees.export',
                    'perencanaan.rkpd.view', 'keuangan.spj.view', 'sekretariat.sppd.view',
                    'rbac.roles.view', 'rbac.permissions.view', 'rbac.users.view', 'audit.logs.view',
                    'settings.app.view',
                ],
            ],
        ];

        $roleMap = [];
        foreach ($roleMatrix as $slug => $cfg) {
            $role = Role::updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $cfg['name'],
                    'description' => $cfg['description'],
                    'scope' => $cfg['scope'],
                    'color' => $cfg['color'],
                    'icon' => $cfg['icon'],
                    'level' => $cfg['level'],
                    'is_system' => $cfg['is_system'],
                ],
            );
            $role->permissions()->sync(
                collect($cfg['permissions'])->map(fn ($p) => $permMap[$p]->id)->all(),
            );
            $roleMap[$slug] = $role;
        }

        // 5. Demo Users per Role (password: password123)
        $usersDef = [
            ['email' => 'admin@instansi.go.id', 'name' => 'Budi Santoso, S.Kom', 'nip' => '198504122010011001', 'unit' => 'SETDA', 'role' => 'superadmin', 'avatar' => '/media/avatars/300-2.png'],
            ['email' => 'operator@instansi.go.id', 'name' => 'Siti Rahmawati, S.E', 'nip' => '199207182018032004', 'unit' => 'BPKAD', 'role' => 'operator', 'avatar' => '/media/avatars/300-1.png'],
            ['email' => 'verifikator@instansi.go.id', 'name' => 'Hendra Wijaya, M.Si', 'nip' => '198311052008011009', 'unit' => 'BAPPEDA', 'role' => 'verifikator', 'avatar' => '/media/avatars/300-3.png'],
            ['email' => 'approver@instansi.go.id', 'name' => 'Dr. Ratna Dewi, M.M', 'nip' => '197602202001122002', 'unit' => 'BKPSDM', 'role' => 'approver', 'avatar' => '/media/avatars/300-5.png'],
            ['email' => 'auditor@instansi.go.id', 'name' => 'Arif Nugroho, Ak', 'nip' => '198809302014021003', 'unit' => 'SETDA', 'role' => 'auditor', 'avatar' => '/media/avatars/300-6.png'],
        ];

        $userMap = [];
        foreach ($usersDef as $u) {
            $user = User::updateOrCreate(
                ['email' => $u['email']],
                [
                    'name' => $u['name'],
                    'nip' => $u['nip'],
                    'org_unit_id' => $unitMap[$u['unit']]->id,
                    'avatar_url' => $u['avatar'],
                    'password' => 'password123',
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );

            // Global primary assignment (org_unit_id = null)
            UserRoleAssignment::query()->updateOrCreate(
                [
                    'user_id' => $user->id,
                    'role_id' => $roleMap[$u['role']]->id,
                    'org_unit_id' => null,
                ],
                [
                    'expires_at' => null,
                ],
            );

            $userMap[$u['role']] = $user;
        }

        // Enterprise sample: Approver also acts as temporary Plt. Verifikator at SETDA (+30 days)
        UserRoleAssignment::query()->updateOrCreate(
            [
                'user_id' => $userMap['approver']->id,
                'role_id' => $roleMap['verifikator']->id,
                'org_unit_id' => $unitMap['SETDA']->id,
            ],
            [
                'expires_at' => now()->addDays(30),
                'assigned_by' => $userMap['superadmin']->id,
            ],
        );

        // Enterprise sample: Auditor granted direct `allow` override for `audit.logs.export`
        UserPermissionOverride::query()->updateOrCreate(
            [
                'user_id' => $userMap['auditor']->id,
                'permission_id' => $permMap['audit.logs.export']->id,
            ],
            [
                'effect' => 'allow',
                'reason' => 'Penugasan khusus audit semester I Inspektorat.',
                'expires_at' => now()->addDays(60),
                'assigned_by' => $userMap['superadmin']->id,
            ],
        );

        // 6. Seed Sample Enterprise Documents across all 4 instansi domains
        $docs = [
            ['code' => 'KEU/SPJ/2026/001', 'title' => 'SPJ Belanja Operasional Triwulan I BPKAD', 'module' => 'keuangan', 'fiscal_year' => 2026, 'unit' => 'BPKAD', 'amount' => 485000000, 'status' => 'approved', 'date' => '2026-03-25', 'notes' => 'Kelengkapan kuitansi & bukti setor pajak telah diverifikasi PPK.'],
            ['code' => 'REN/RKA/2026/014', 'title' => 'Usulan RKA Infrastruktur Digital & Data Center', 'module' => 'perencanaan', 'fiscal_year' => 2026, 'unit' => 'BAPPEDA', 'amount' => 1250000000, 'status' => 'verified', 'date' => '2026-04-12', 'notes' => 'Menunggu persetujuan final Kepala Bappeda untuk masuk RKPD Perubahan.'],
            ['code' => 'PEG/SK/2026/089', 'title' => 'Usulan Kenaikan Pangkat Reguler Periode Oktober', 'module' => 'simpeg', 'fiscal_year' => 2026, 'unit' => 'BKPSDM', 'amount' => 0, 'status' => 'submitted', 'date' => '2026-05-04', 'notes' => 'Mencakup 24 berkas ASN golongan III/c ke III/d yang memenuhi syarat masa kerja.'],
            ['code' => 'SEK/SPPD/2026/042', 'title' => 'SPPD Koordinasi Evaluasi SAKIP ke Kementerian PANRB', 'module' => 'sekretariat', 'fiscal_year' => 2026, 'unit' => 'SETDA', 'amount' => 18750000, 'status' => 'approved', 'date' => '2026-05-19', 'notes' => 'Perjalanan dinas 3 hari kerja untuk 4 peserta tim evaluator.'],
            ['code' => 'KEU/SPP/2026/112', 'title' => 'SPP-LS Pembayaran Tambahan Penghasilan Pegawai (TPP) Mei', 'module' => 'keuangan', 'fiscal_year' => 2026, 'unit' => 'BPKAD', 'amount' => 2340500000, 'status' => 'submitted', 'date' => '2026-06-02', 'notes' => 'Rekap presensi SIMPEG sudah sinkron per 31 Mei 2026.'],
            ['code' => 'REN/RENSTRA/2026/003', 'title' => 'Reviu Indikator Kinerja Utama Renstra 2025-2029', 'module' => 'perencanaan', 'fiscal_year' => 2026, 'unit' => 'BAPPEDA', 'amount' => 145000000, 'status' => 'draft', 'date' => '2026-06-15', 'notes' => 'Draft penyesuaian target IKU pasca rapat forum perangkat daerah.'],
            ['code' => 'SEK/NOT/2026/027', 'title' => 'Notulen Rapat Pimpinan Evaluasi Serapan Anggaran Semester I', 'module' => 'sekretariat', 'fiscal_year' => 2026, 'unit' => 'SETDA', 'amount' => 0, 'status' => 'approved', 'date' => '2026-07-08', 'notes' => 'Arahan percepatan pengadaan barang/jasa sebelum Agustus.'],
            ['code' => 'PEG/MUT/2026/019', 'title' => 'Permohonan Mutasi Internal Fungsional Analis Anggaran', 'module' => 'simpeg', 'fiscal_year' => 2026, 'unit' => 'BKPSDM', 'amount' => 0, 'status' => 'rejected', 'date' => '2026-07-14', 'notes' => 'Surat rekomendasi kepala unit asal belum terlampir.'],
            ['code' => 'KEU/SPJ/2026/158', 'title' => 'SPJ Pemeliharaan Jaringan Fiber Optik Gedung Utama', 'module' => 'keuangan', 'fiscal_year' => 2026, 'unit' => 'SETDA', 'amount' => 92400000, 'status' => 'verified', 'date' => '2026-08-03', 'notes' => 'BAST pekerjaan telah ditandatangani PPK dan penyedia.'],
            ['code' => 'SEK/AGD/2026/061', 'title' => 'Agenda Rapat Paripurna Pembahasan KUA-PPAS 2027', 'module' => 'sekretariat', 'fiscal_year' => 2026, 'unit' => 'SETDA', 'amount' => 34200000, 'status' => 'draft', 'date' => '2026-08-21', 'notes' => 'Menunggu konfirmasi jadwal pimpinan DPRD dan seluruh kepala OPD.'],
            ['code' => 'REN/RKPD/2025/091', 'title' => 'Laporan Evaluasi Realisasi RKPD Triwulan IV TA 2025', 'module' => 'perencanaan', 'fiscal_year' => 2025, 'unit' => 'BAPPEDA', 'amount' => 860000000, 'status' => 'approved', 'date' => '2025-12-20', 'notes' => 'Capaian kinerja fisik 94.6% dan serapan keuangan 92.8%.'],
            ['code' => 'KEU/LRA/2025/204', 'title' => 'Laporan Realisasi Anggaran (LRA) Audited TA 2025', 'module' => 'keuangan', 'fiscal_year' => 2025, 'unit' => 'BPKAD', 'amount' => 14850000000, 'status' => 'approved', 'date' => '2025-12-30', 'notes' => 'Opini WTP BPK RI.'],
        ];

        foreach ($docs as $item) {
            $doc = EnterpriseDocument::updateOrCreate(
                ['code' => $item['code']],
                [
                    'title' => $item['title'],
                    'module' => $item['module'],
                    'fiscal_year' => $item['fiscal_year'],
                    'org_unit_id' => $unitMap[$item['unit']]->id,
                    'amount' => $item['amount'],
                    'status' => $item['status'],
                    'document_date' => $item['date'],
                    'notes' => $item['notes'],
                    'created_by' => $userMap['operator']->id,
                    'updated_by' => $userMap['superadmin']->id,
                ],
            );

            if ($doc->histories()->count() === 0) {
                EnterpriseDocumentHistory::create([
                    'document_id' => $doc->id,
                    'action' => 'created',
                    'from_status' => null,
                    'to_status' => 'draft',
                    'note' => 'Dokumen diinput oleh Operator Unit Kerja.',
                    'actor_id' => $userMap['operator']->id,
                    'actor_role' => 'operator',
                    'created_at' => now()->subDays(5),
                ]);

                if (in_array($doc->status, ['submitted', 'verified', 'approved', 'rejected'], true)) {
                    EnterpriseDocumentHistory::create([
                        'document_id' => $doc->id,
                        'action' => 'submitted',
                        'from_status' => 'draft',
                        'to_status' => 'submitted',
                        'note' => 'Diajukan untuk proses verifikasi kelengkapan.',
                        'actor_id' => $userMap['operator']->id,
                        'actor_role' => 'operator',
                        'created_at' => now()->subDays(3),
                    ]);
                }

                if (in_array($doc->status, ['verified', 'approved'], true)) {
                    EnterpriseDocumentHistory::create([
                        'document_id' => $doc->id,
                        'action' => 'verified',
                        'from_status' => 'submitted',
                        'to_status' => 'verified',
                        'note' => 'Berkas dan nominal telah diverifikasi sesuai ketentuan.',
                        'actor_id' => $userMap['verifikator']->id,
                        'actor_role' => 'verifikator',
                        'created_at' => now()->subDays(2),
                    ]);
                }

                if ($doc->status === 'approved') {
                    EnterpriseDocumentHistory::create([
                        'document_id' => $doc->id,
                        'action' => 'approved',
                        'from_status' => 'verified',
                        'to_status' => 'approved',
                        'note' => 'Disetujui untuk pelaksanaan / pencairan.',
                        'actor_id' => $userMap['approver']->id,
                        'actor_role' => 'approver',
                        'created_at' => now()->subDay(),
                    ]);
                }

                if ($doc->status === 'rejected') {
                    EnterpriseDocumentHistory::create([
                        'document_id' => $doc->id,
                        'action' => 'rejected',
                        'from_status' => 'submitted',
                        'to_status' => 'rejected',
                        'note' => $item['notes'],
                        'actor_id' => $userMap['verifikator']->id,
                        'actor_role' => 'verifikator',
                        'created_at' => now()->subDay(),
                    ]);
                }
            }
        }

        // 7. Seed Modul Kepegawaian (SIMPEG — PNS, PPPK, PPPK Paruh Waktu, BLUD)
        $this->call(SimpegSeeder::class);

        // 8. Seed Modul Info & Pengaturan Aplikasi Enterprise
        $this->call(AppInfoSeeder::class);
    }
}
