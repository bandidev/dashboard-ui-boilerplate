<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AppProfile extends Model
{
    protected $table = 'app_profiles';

    public const DEFAULT_ASSETS = [
        'logo_light' => '/media/app/default-logo.svg',
        'logo_dark' => '/media/app/default-logo-dark.svg',
        'logo_mini' => '/media/app/mini-logo.svg',
        'favicon' => '/media/app/favicon.ico',
    ];

    protected $fillable = [
        'app_name',
        'app_short_name',
        'browser_title',
        'app_tagline',
        'app_description',
        'app_version',
        'build_number',
        'release_date',
        'environment_badge',
        'logo_light_url',
        'logo_dark_url',
        'logo_mini_url',
        'favicon_url',
        'default_sidebar_theme',
        'auth_headline',
        'auth_description',
        'organization_name',
        'organization_short_name',
        'organization_code',
        'organization_npwp',
        'organization_address',
        'organization_website',
        'support_email',
        'support_phone',
        'support_whatsapp',
        'support_hours',
        'footer_copyright_owner',
        'footer_copyright_url',
        'footer_note',
        'footer_links',
        'timezone',
        'locale',
        'date_format',
        'currency_code',
        'announcement_enabled',
        'announcement_variant',
        'announcement_text',
        'maintenance_mode',
        'maintenance_message',
        'allow_self_registration',
        'session_timeout_minutes',
        'audit_retention_days',
        'feature_flags',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'release_date' => 'date',
            'footer_links' => 'array',
            'feature_flags' => 'array',
            'announcement_enabled' => 'boolean',
            'maintenance_mode' => 'boolean',
            'allow_self_registration' => 'boolean',
            'session_timeout_minutes' => 'integer',
            'audit_retention_days' => 'integer',
        ];
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
