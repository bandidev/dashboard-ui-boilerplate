<?php

namespace App\Http\Requests\Api\V1;

use App\Models\EnterpriseDocument;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:64', 'unique:enterprise_documents,code'],
            'title' => ['required', 'string', 'min:5', 'max:255'],
            'module' => ['required', 'string', Rule::in(EnterpriseDocument::MODULES)],
            'fiscal_year' => ['required', 'integer', 'min:2020', 'max:2050'],
            'org_unit_id' => ['required', 'integer', 'exists:org_units,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'document_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'attachment_name' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => 'Nomor/kode dokumen wajib diisi.',
            'code.unique' => 'Nomor/kode dokumen sudah terdaftar.',
            'title.required' => 'Judul dokumen wajib diisi.',
            'title.min' => 'Judul dokumen minimal 5 karakter.',
            'module.in' => 'Modul harus salah satu dari: simpeg, perencanaan, keuangan, sekretariat.',
            'org_unit_id.exists' => 'Unit kerja / OPD tidak ditemukan.',
            'amount.min' => 'Nilai nominal tidak boleh negatif.',
            'document_date.required' => 'Tanggal dokumen wajib diisi.',
        ];
    }
}
