<?php

namespace App\Http\Requests\Rbac;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePermissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'slug' => [
                'required',
                'string',
                'min:3',
                'max:120',
                'regex:/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,2}$/',
                'unique:permissions,slug',
            ],
            'module' => ['required', 'string', 'min:2', 'max:64', 'regex:/^[a-z][a-z0-9_-]*$/'],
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
            'slug.required' => 'Slug izin wajib diisi.',
            'slug.regex' => 'Format slug izin harus modul.aksi atau modul.resource.aksi (huruf kecil, contoh: simpeg.cuti.approve).',
            'slug.unique' => 'Slug izin sudah terdaftar.',
            'module.required' => 'Modul wajib diisi.',
            'display_name.required' => 'Nama tampilan izin wajib diisi.',
            'action.in' => 'Jenis aksi tidak valid.',
        ];
    }
}
