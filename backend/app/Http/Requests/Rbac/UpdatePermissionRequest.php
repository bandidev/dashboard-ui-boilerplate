<?php

namespace App\Http\Requests\Rbac;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePermissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'module' => ['sometimes', 'required', 'string', 'min:2', 'max:64', 'regex:/^[a-z][a-z0-9_-]*$/'],
            'display_name' => ['required', 'string', 'min:3', 'max:120'],
            'action' => [
                'required',
                Rule::in(['view', 'create', 'update', 'delete', 'submit', 'verify', 'approve', 'reject', 'export', 'manage']),
            ],
            'description' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'display_name.required' => 'Nama tampilan izin wajib diisi.',
            'action.in' => 'Jenis aksi tidak valid.',
        ];
    }
}
