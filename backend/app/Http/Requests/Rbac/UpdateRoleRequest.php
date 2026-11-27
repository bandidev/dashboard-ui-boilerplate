<?php

namespace App\Http\Requests\Rbac;

use App\Models\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var Role|null $role */
        $role = $this->route('role');

        return [
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'slug' => [
                'sometimes',
                'required',
                'string',
                'min:2',
                'max:64',
                'regex:/^[a-z][a-z0-9_-]*$/',
                Rule::unique('roles', 'slug')->ignore($role?->id),
            ],
            'description' => ['nullable', 'string', 'max:255'],
            'scope' => ['required', Rule::in(['global', 'org_unit'])],
            'color' => ['nullable', Rule::in(['blue', 'green', 'violet', 'orange', 'red', 'slate'])],
            'icon' => ['nullable', 'string', 'max:40'],
            'level' => ['nullable', 'integer', 'min:1', 'max:999'],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', 'exists:permissions,slug'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama role wajib diisi.',
            'slug.regex' => 'Slug hanya boleh huruf kecil, angka, tanda hubung (-), atau garis bawah (_).',
            'slug.unique' => 'Slug role sudah digunakan.',
        ];
    }
}
