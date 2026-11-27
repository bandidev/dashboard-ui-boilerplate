<?php

namespace App\Http\Requests\Rbac;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'slug' => [
                'required',
                'string',
                'min:2',
                'max:64',
                'regex:/^[a-z][a-z0-9_-]*$/',
                'unique:roles,slug',
            ],
            'description' => ['nullable', 'string', 'max:255'],
            'scope' => ['required', Rule::in(['global', 'org_unit'])],
            'color' => ['nullable', Rule::in(['blue', 'green', 'violet', 'orange', 'red', 'slate'])],
            'icon' => ['nullable', 'string', 'max:40'],
            'level' => ['nullable', 'integer', 'min:1', 'max:999'],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['string', 'exists:permissions,slug'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama role wajib diisi.',
            'slug.required' => 'Slug role wajib diisi.',
            'slug.regex' => 'Slug hanya boleh huruf kecil, angka, tanda hubung (-), atau garis bawah (_).',
            'slug.unique' => 'Slug role sudah digunakan.',
            'scope.in' => 'Lingkup role harus global atau org_unit.',
        ];
    }
}
