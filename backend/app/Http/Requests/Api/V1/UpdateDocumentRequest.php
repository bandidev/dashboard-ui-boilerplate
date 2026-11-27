<?php

namespace App\Http\Requests\Api\V1;

use App\Models\EnterpriseDocument;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $documentId = $this->route('document')?->id ?? $this->route('document');

        return [
            'code' => [
                'sometimes',
                'required',
                'string',
                'max:64',
                Rule::unique('enterprise_documents', 'code')->ignore($documentId),
            ],
            'title' => ['sometimes', 'required', 'string', 'min:5', 'max:255'],
            'module' => ['sometimes', 'required', 'string', Rule::in(EnterpriseDocument::MODULES)],
            'fiscal_year' => ['sometimes', 'required', 'integer', 'min:2020', 'max:2050'],
            'org_unit_id' => ['sometimes', 'required', 'integer', 'exists:org_units,id'],
            'amount' => ['sometimes', 'required', 'numeric', 'min:0'],
            'document_date' => ['sometimes', 'required', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'attachment_name' => ['nullable', 'string', 'max:255'],
        ];
    }
}
