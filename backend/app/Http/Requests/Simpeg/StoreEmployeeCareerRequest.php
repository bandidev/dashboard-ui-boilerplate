<?php

namespace App\Http\Requests\Simpeg;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEmployeeCareerRequest extends FormRequest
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
        return [
            'record_type' => ['required', Rule::in(['pangkat', 'jabatan', 'mutasi', 'kgb'])],
            'sk_number' => ['required', 'string', 'max:100'],
            'sk_date' => ['required', 'date'],
            'tmt_date' => ['required', 'date'],
            'rank_id' => ['nullable', 'integer', 'exists:simpeg_ranks,id'],
            'position_id' => ['nullable', 'integer', 'exists:simpeg_positions,id'],
            'position_title' => ['nullable', 'string', 'max:160'],
            'org_unit_id' => ['nullable', 'integer', 'exists:org_units,id'],
            'base_salary' => ['nullable', 'numeric', 'min:0'],
            'apply_to_profile' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'record_type.required' => 'Jenis riwayat karier wajib dipilih.',
            'sk_number.required' => 'Nomor SK wajib diisi.',
            'sk_date.required' => 'Tanggal SK wajib diisi.',
            'tmt_date.required' => 'Tanggal TMT wajib diisi.',
        ];
    }
}
