<?php

namespace App\Http\Requests\Rbac;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UpdateUserAccessRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var User|null $target */
        $target = $this->route('user');

        return [
            'name' => ['required', 'string', 'min:3', 'max:255'],
            'nip' => ['nullable', 'string', 'max:30', Rule::unique('users', 'nip')->ignore($target?->id)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($target?->id)],
            'org_unit_id' => ['required', 'integer', 'exists:org_units,id'],
            'password' => ['nullable', 'string', Password::min(8)],
            'is_active' => ['required', 'boolean'],
            'avatar_url' => ['nullable', 'string', 'max:255'],
            'role_assignments' => ['required', 'array', 'min:1'],
            'role_assignments.*.role_id' => ['required', 'integer', 'exists:roles,id'],
            'role_assignments.*.org_unit_id' => ['nullable', 'integer', 'exists:org_units,id'],
            'role_assignments.*.expires_at' => ['nullable', 'date'],
            'permission_overrides' => ['nullable', 'array'],
            'permission_overrides.*.permission_id' => ['required', 'integer', 'exists:permissions,id'],
            'permission_overrides.*.effect' => ['required', Rule::in(['allow', 'deny'])],
            'permission_overrides.*.reason' => ['nullable', 'string', 'max:255'],
            'permission_overrides.*.expires_at' => ['nullable', 'date'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap pengguna wajib diisi.',
            'email.required' => 'Email instansi wajib diisi.',
            'email.unique' => 'Email tersebut sudah terdaftar.',
            'nip.unique' => 'NIP tersebut sudah terdaftar.',
            'org_unit_id.required' => 'Unit kerja (OPD) induk wajib dipilih.',
            'role_assignments.required' => 'Minimal satu penugasan role wajib dipilih.',
            'role_assignments.min' => 'Minimal satu penugasan role wajib dipilih.',
        ];
    }
}
