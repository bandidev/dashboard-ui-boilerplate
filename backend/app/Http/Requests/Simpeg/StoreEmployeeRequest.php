<?php

namespace App\Http\Requests\Simpeg;

use App\Models\Simpeg\SimpegEmployee;
use App\Models\Simpeg\SimpegRank;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreEmployeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $category = (string) $this->input('category', SimpegEmployee::CATEGORY_PNS);

        return [
            'category' => ['required', Rule::in(SimpegEmployee::CATEGORIES)],
            'org_unit_id' => ['required', 'integer', 'exists:org_units,id'],

            // Identitas
            'nip' => [
                Rule::requiredIf(in_array($category, ['pns', 'pppk', 'pppk_paruh_waktu'], true)),
                'nullable',
                'regex:/^\d{18}$/',
                Rule::unique('simpeg_employees', 'nip'),
                Rule::unique('users', 'nip'),
            ],
            'employee_number' => [
                Rule::requiredIf($category === 'blud'),
                'nullable',
                'string',
                'max:30',
                Rule::unique('simpeg_employees', 'employee_number'),
                Rule::unique('users', 'nip'),
            ],
            'nik' => ['nullable', 'regex:/^\d{16}$/'],
            'full_name' => ['required', 'string', 'min:2', 'max:160'],
            'front_title' => ['nullable', 'string', 'max:40'],
            'back_title' => ['nullable', 'string', 'max:60'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'birth_place' => ['nullable', 'string', 'max:80'],
            'birth_date' => [Rule::requiredIf($category === 'pns'), 'nullable', 'date'],
            'email' => [
                'required',
                'email',
                'max:160',
                Rule::unique('simpeg_employees', 'email'),
                Rule::unique('users', 'email'),
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'avatar_url' => ['nullable', 'string', 'max:255'],

            // Penempatan & Jabatan
            'employment_status' => ['required', Rule::in(['aktif', 'cuti', 'tugas_belajar', 'pensiun', 'diberhentikan', 'nonaktif'])],
            'join_date' => ['required', 'date'],
            'rank_id' => [
                Rule::requiredIf(in_array($category, ['pns', 'pppk'], true)),
                'nullable',
                'integer',
                'exists:simpeg_ranks,id',
            ],
            'position_id' => ['nullable', 'integer', 'exists:simpeg_positions,id'],
            'position_title' => ['required', 'string', 'min:2', 'max:160'],
            'position_type' => ['required', Rule::in(['struktural', 'fungsional', 'pelaksana', 'operasional_pw', 'profesional_blud'])],
            'echelon' => ['nullable', 'string', 'max:20'],
            'job_class' => ['nullable', 'integer', 'min:1', 'max:17'],
            'work_unit_detail' => ['nullable', 'string', 'max:160'],

            // Atribut khusus PNS
            'pns_status' => [Rule::requiredIf($category === 'pns'), 'nullable', Rule::in(['pns', 'cpns'])],
            'tmt_cpns' => ['nullable', 'date'],
            'tmt_pns' => ['nullable', 'date'],
            'tmt_rank' => ['nullable', 'date'],
            'tmt_position' => ['nullable', 'date'],
            'mkg_years' => ['nullable', 'integer', 'min:0', 'max:50'],
            'mkg_months' => ['nullable', 'integer', 'min:0', 'max:11'],
            'next_kgb_date' => ['nullable', 'date'],
            'next_promotion_date' => ['nullable', 'date'],
            'bup_age' => ['nullable', Rule::in([58, 60, 65])],
            'karpeg_number' => ['nullable', 'string', 'max:60'],

            // Atribut khusus PPPK, PPPK Paruh Waktu & BLUD
            'contract_number' => ['nullable', 'string', 'max:100'],
            'contract_start_date' => [
                Rule::requiredIf(
                    in_array($category, ['pppk', 'pppk_paruh_waktu'], true)
                    || ($category === 'blud' && $this->input('blud_employment_type') === 'kontrak_blud')
                ),
                'nullable',
                'date',
            ],
            'contract_end_date' => [
                Rule::requiredIf(
                    in_array($category, ['pppk', 'pppk_paruh_waktu'], true)
                    || ($category === 'blud' && $this->input('blud_employment_type') === 'kontrak_blud')
                ),
                'nullable',
                'date',
                'after:contract_start_date',
            ],
            'work_hours_per_week' => [
                Rule::requiredIf($category === 'pppk_paruh_waktu'),
                'nullable',
                'integer',
                'min:4',
                'max:37',
            ],
            'work_schedule_note' => ['nullable', 'string', 'max:160'],
            'transition_status' => ['nullable', Rule::in(['none', 'eligible', 'proposed', 'approved'])],
            'blud_employment_type' => [
                Rule::requiredIf($category === 'blud'),
                'nullable',
                Rule::in(['tetap_blud', 'kontrak_blud']),
            ],
            'funding_source' => ['nullable', Rule::in(['apbd', 'pendapatan_blud'])],
            'credential_number' => ['nullable', 'string', 'max:100'],
            'credential_expires_at' => ['nullable', 'date'],

            // Remunerasi & Cuti
            'base_salary' => ['required', 'numeric', 'min:0'],
            'allowance_amount' => ['nullable', 'numeric', 'min:0'],
            'service_incentive' => ['nullable', 'numeric', 'min:0'],
            'annual_leave_quota' => ['nullable', 'integer', 'min:0', 'max:30'],
            'notes' => ['nullable', 'string', 'max:1000'],

            // Konfigurasi Auto-Provisioning Akun Login `users` (Keputusan #3)
            'account_role_id' => ['nullable', 'integer', 'exists:roles,id'],
            'account_password' => ['nullable', 'string', 'min:8', 'max:64'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $category = (string) $this->input('category');
            $rankId = $this->input('rank_id');

            if ($rankId && in_array($category, ['pns', 'pppk'], true)) {
                $rank = SimpegRank::query()->find($rankId);
                if ($rank && $rank->category !== $category) {
                    $label = $category === 'pns' ? 'PNS (I/a–IV/e)' : 'PPPK (I–XVII)';
                    $v->errors()->add('rank_id', "Golongan yang dipilih tidak sesuai dengan kategori {$label}.");
                }
            }
        });
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'category.required' => 'Kategori kepegawaian wajib dipilih.',
            'nip.required' => 'NIP / NI PPPK 18 digit wajib diisi untuk kategori ASN.',
            'nip.regex' => 'NIP / NI PPPK harus terdiri dari tepat 18 digit angka.',
            'nip.unique' => 'NIP / NI PPPK ini sudah terdaftar pada data pegawai atau akun pengguna.',
            'employee_number.required' => 'Nomor Induk Pegawai BLUD wajib diisi.',
            'employee_number.unique' => 'Nomor Induk Pegawai BLUD ini sudah terdaftar.',
            'nik.regex' => 'NIK harus terdiri dari tepat 16 digit angka.',
            'full_name.required' => 'Nama lengkap pegawai wajib diisi.',
            'email.required' => 'Email dinas wajib diisi untuk pembuatan akun login otomatis.',
            'email.email' => 'Format email dinas tidak valid.',
            'email.unique' => 'Email ini sudah digunakan oleh pegawai atau akun pengguna lain.',
            'birth_date.required' => 'Tanggal lahir wajib diisi untuk perhitungan otomatis BUP pensiun PNS.',
            'rank_id.required' => 'Pangkat / Golongan wajib dipilih untuk kategori PNS dan PPPK.',
            'pns_status.required' => 'Status CPNS / PNS wajib dipilih.',
            'contract_start_date.required' => 'Tanggal mulai kontrak wajib diisi.',
            'contract_end_date.required' => 'Tanggal berakhir kontrak wajib diisi.',
            'contract_end_date.after' => 'Tanggal berakhir kontrak harus setelah tanggal mulai kontrak.',
            'work_hours_per_week.required' => 'Jam kerja per minggu wajib diisi untuk PPPK Paruh Waktu.',
            'work_hours_per_week.min' => 'Jam kerja paruh waktu minimal 4 jam per minggu.',
            'work_hours_per_week.max' => 'Jam kerja paruh waktu maksimal 37 jam per minggu (di bawah jam kerja penuh).',
            'blud_employment_type.required' => 'Jenis kepegawaian BLUD (Tetap / Kontrak) wajib dipilih.',
            'base_salary.required' => 'Gaji pokok / upah dasar wajib diisi.',
            'account_password.min' => 'Kata sandi awal akun minimal 8 karakter.',
        ];
    }
}
