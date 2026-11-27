<?php

namespace App\Http\Requests\Simpeg;

use App\Models\Simpeg\SimpegEmployee;
use App\Models\Simpeg\SimpegRank;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class TransitionEmployeeCategoryRequest extends FormRequest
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
        $target = (string) $this->input('target_category', 'pppk');

        return [
            'target_category' => ['required', Rule::in(['pppk', 'blud_tetap'])],
            'sk_number' => ['required', 'string', 'max:100'],
            'sk_date' => ['required', 'date'],
            'tmt_date' => ['required', 'date'],
            'rank_id' => [Rule::requiredIf($target === 'pppk'), 'nullable', 'integer', 'exists:simpeg_ranks,id'],
            'contract_start_date' => ['nullable', 'date'],
            'contract_end_date' => [Rule::requiredIf($target === 'pppk'), 'nullable', 'date', 'after:tmt_date'],
            'base_salary' => ['required', 'numeric', 'min:0'],
            'allowance_amount' => ['nullable', 'numeric', 'min:0'],
            'service_incentive' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            /** @var SimpegEmployee|null $employee */
            $employee = $this->route('employee');
            $target = (string) $this->input('target_category');

            if (! $employee) {
                return;
            }

            if ($target === 'pppk' && $employee->category !== SimpegEmployee::CATEGORY_PPPK_PARUH_WAKTU) {
                $v->errors()->add('target_category', 'Transisi ke PPPK Penuh Waktu hanya berlaku untuk pegawai PPPK Paruh Waktu.');
            }

            if ($target === 'blud_tetap' && ($employee->category !== SimpegEmployee::CATEGORY_BLUD || $employee->blud_employment_type !== 'kontrak_blud')) {
                $v->errors()->add('target_category', 'Pengangkatan menjadi Pegawai Tetap BLUD hanya berlaku untuk Pegawai Kontrak/PKWT BLUD.');
            }

            if ($target === 'pppk' && $this->input('rank_id')) {
                $rank = SimpegRank::query()->find($this->input('rank_id'));
                if ($rank && $rank->category !== 'pppk') {
                    $v->errors()->add('rank_id', 'Pilih Golongan PPPK (I–XVII) yang valid.');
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
            'sk_number.required' => 'Nomor SK pengangkatan wajib diisi.',
            'sk_date.required' => 'Tanggal SK wajib diisi.',
            'tmt_date.required' => 'Tanggal TMT pengangkatan wajib diisi.',
            'rank_id.required' => 'Golongan PPPK (I–XVII) wajib dipilih.',
            'contract_end_date.required' => 'Tanggal berakhir perjanjian kerja PPPK wajib diisi.',
            'contract_end_date.after' => 'Tanggal berakhir kontrak harus setelah TMT pengangkatan.',
            'base_salary.required' => 'Gaji pokok baru wajib diisi.',
        ];
    }
}
