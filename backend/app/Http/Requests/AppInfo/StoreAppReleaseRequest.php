<?php

namespace App\Http\Requests\AppInfo;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAppReleaseRequest extends FormRequest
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
            'version' => ['required', 'string', 'regex:/^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/', Rule::unique('app_releases', 'version')],
            'title' => ['required', 'string', 'min:3', 'max:160'],
            'release_type' => ['required', Rule::in(['major', 'minor', 'patch', 'hotfix'])],
            'released_at' => ['required', 'date'],
            'summary' => ['nullable', 'string', 'max:1000'],
            'highlights' => ['nullable', 'array', 'max:10'],
            'highlights.*' => ['string', 'max:255'],
            'is_current' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'version.required' => 'Nomor versi rilis wajib diisi.',
            'version.regex' => 'Format versi harus SemVer (contoh: 1.4.0).',
            'version.unique' => 'Versi rilis ini sudah tercatat.',
            'title.required' => 'Judul rilis wajib diisi.',
            'released_at.required' => 'Tanggal rilis wajib diisi.',
        ];
    }
}
