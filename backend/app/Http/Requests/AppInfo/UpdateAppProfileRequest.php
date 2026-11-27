<?php

namespace App\Http\Requests\AppInfo;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAppProfileRequest extends FormRequest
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
            // 1. Identitas & Versi
            'app_name' => ['required', 'string', 'min:2', 'max:160'],
            'app_short_name' => ['required', 'string', 'min:2', 'max:60'],
            'browser_title' => ['required', 'string', 'min:2', 'max:160'],
            'app_tagline' => ['nullable', 'string', 'max:200'],
            'app_description' => ['nullable', 'string', 'max:1500'],
            'app_version' => ['required', 'string', 'regex:/^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/'],
            'build_number' => ['nullable', 'string', 'max:60'],
            'release_date' => ['nullable', 'date'],
            'environment_badge' => ['required', Rule::in(['production', 'staging', 'development', 'training'])],

            // 2. Branding & Ikon
            'logo_light_url' => ['nullable', 'string', 'max:255'],
            'logo_dark_url' => ['nullable', 'string', 'max:255'],
            'logo_mini_url' => ['nullable', 'string', 'max:255'],
            'favicon_url' => ['nullable', 'string', 'max:255'],
            'default_sidebar_theme' => ['required', Rule::in(['light', 'dark'])],
            'auth_headline' => ['nullable', 'string', 'max:160'],
            'auth_description' => ['nullable', 'string', 'max:600'],

            // 3. Profil Instansi & Helpdesk
            'organization_name' => ['required', 'string', 'min:2', 'max:200'],
            'organization_short_name' => ['nullable', 'string', 'max:80'],
            'organization_code' => ['nullable', 'string', 'max:40'],
            'organization_npwp' => ['nullable', 'string', 'max:40'],
            'organization_address' => ['nullable', 'string', 'max:500'],
            'organization_website' => ['nullable', 'url', 'max:200'],
            'support_email' => ['nullable', 'email', 'max:160'],
            'support_phone' => ['nullable', 'string', 'max:40'],
            'support_whatsapp' => ['nullable', 'string', 'max:40'],
            'support_hours' => ['nullable', 'string', 'max:120'],

            // 4. Footer
            'footer_copyright_owner' => ['required', 'string', 'max:160'],
            'footer_copyright_url' => ['nullable', 'url', 'max:200'],
            'footer_note' => ['nullable', 'string', 'max:200'],
            'footer_links' => ['nullable', 'array', 'max:8'],
            'footer_links.*.label' => ['required_with:footer_links', 'string', 'max:60'],
            'footer_links.*.href' => ['required_with:footer_links', 'string', 'max:255'],

            // 5. Lokalisasi & Operasional
            'timezone' => ['required', Rule::in(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'UTC'])],
            'locale' => ['required', Rule::in(['id-ID', 'en-US'])],
            'date_format' => ['required', Rule::in(['dd MMM yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd'])],
            'currency_code' => ['required', Rule::in(['IDR', 'USD'])],
            'announcement_enabled' => ['required', 'boolean'],
            'announcement_variant' => ['required', Rule::in(['info', 'warning', 'success'])],
            'announcement_text' => ['nullable', 'string', 'max:500'],
            'maintenance_mode' => ['required', 'boolean'],
            'maintenance_message' => ['nullable', 'string', 'max:500'],
            'allow_self_registration' => ['required', 'boolean'],
            'session_timeout_minutes' => ['required', 'integer', 'min:15', 'max:1440'],
            'audit_retention_days' => ['required', 'integer', 'min:30', 'max:3650'],

            // 6. Feature Flags
            'feature_flags' => ['nullable', 'array'],
            'feature_flags.*' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'app_name.required' => 'Nama aplikasi wajib diisi.',
            'app_short_name.required' => 'Nama singkat / akronim aplikasi wajib diisi.',
            'browser_title.required' => 'Judul tab browser wajib diisi.',
            'app_version.required' => 'Versi aplikasi wajib diisi.',
            'app_version.regex' => 'Format versi harus mengikuti SemVer (contoh: 1.3.0 atau 2.0.0-rc.1).',
            'organization_name.required' => 'Nama instansi induk wajib diisi.',
            'organization_website.url' => 'Format URL website resmi tidak valid (gunakan https://...).',
            'support_email.email' => 'Format email helpdesk tidak valid.',
            'footer_copyright_owner.required' => 'Pemilik hak cipta footer wajib diisi.',
            'footer_copyright_url.url' => 'Format URL hak cipta tidak valid.',
            'session_timeout_minutes.min' => 'Batas waktu sesi minimal 15 menit.',
            'audit_retention_days.min' => 'Retensi audit log minimal 30 hari.',
        ];
    }
}
