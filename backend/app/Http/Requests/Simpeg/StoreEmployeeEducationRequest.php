<?php

namespace App\Http\Requests\Simpeg;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEmployeeEducationRequest extends FormRequest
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
            'entry_type' => ['required', Rule::in(['pendidikan', 'diklat', 'sertifikasi_str'])],
            'level' => ['required', 'string', 'max:30'],
            'institution' => ['required', 'string', 'max:160'],
            'major' => ['nullable', 'string', 'max:160'],
            'graduation_year' => ['nullable', 'integer', 'min:1960', 'max:2100'],
            'certificate_number' => ['nullable', 'string', 'max:100'],
            'expires_at' => ['nullable', 'date'],
            'is_highest' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'entry_type.required' => 'Jenis riwayat (Pendidikan / Diklat / STR-SIP) wajib dipilih.',
            'level.required' => 'Jenjang / kategori wajib diisi.',
            'institution.required' => 'Nama institusi / penerbit wajib diisi.',
        ];
    }
}
