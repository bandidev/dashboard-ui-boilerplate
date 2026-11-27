<?php

namespace App\Http\Requests\AppInfo;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UploadAppAssetRequest extends FormRequest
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
            'slot' => ['required', Rule::in(['logo_light', 'logo_dark', 'logo_mini', 'favicon'])],
            'file' => ['required', 'file', 'extensions:png,jpg,jpeg,webp,svg,ico', 'max:2048'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'slot.required' => 'Slot aset branding wajib ditentukan.',
            'slot.in' => 'Slot aset harus salah satu dari logo_light, logo_dark, logo_mini, atau favicon.',
            'file.required' => 'File logo / ikon wajib dipilih.',
            'file.extensions' => 'Format file harus PNG, JPG, WEBP, SVG, atau ICO.',
            'file.max' => 'Ukuran file maksimal 2 MB.',
        ];
    }
}
