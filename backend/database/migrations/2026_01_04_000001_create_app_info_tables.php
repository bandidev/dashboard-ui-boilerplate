<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('app_profiles', function (Blueprint $table) {
            $table->id();

            // 1. Identitas & Versi
            $table->string('app_name', 160)->default('Enterprise Instansi Boilerplate');
            $table->string('app_short_name', 60)->default('E-INSTANSI');
            $table->string('browser_title', 160)->default('Enterprise Instansi Boilerplate');
            $table->string('app_tagline', 200)->nullable();
            $table->text('app_description')->nullable();
            $table->string('app_version', 40)->default('1.3.0');
            $table->string('build_number', 60)->nullable();
            $table->date('release_date')->nullable();
            $table->string('environment_badge', 30)->default('production'); // production | staging | development | training

            // 2. Branding & Ikon
            $table->string('logo_light_url', 255)->default('/media/app/default-logo.svg');
            $table->string('logo_dark_url', 255)->default('/media/app/default-logo-dark.svg');
            $table->string('logo_mini_url', 255)->default('/media/app/mini-logo.svg');
            $table->string('favicon_url', 255)->default('/media/app/favicon.ico');
            $table->string('default_sidebar_theme', 20)->default('light'); // light | dark
            $table->string('auth_headline', 160)->nullable();
            $table->text('auth_description')->nullable();

            // 3. Profil Instansi & Kontak Helpdesk
            $table->string('organization_name', 200)->default('Pemerintah Daerah — Sekretariat Daerah');
            $table->string('organization_short_name', 80)->nullable();
            $table->string('organization_code', 40)->nullable();
            $table->string('organization_npwp', 40)->nullable();
            $table->text('organization_address')->nullable();
            $table->string('organization_website', 200)->nullable();
            $table->string('support_email', 160)->nullable();
            $table->string('support_phone', 40)->nullable();
            $table->string('support_whatsapp', 40)->nullable();
            $table->string('support_hours', 120)->nullable();

            // 4. Footer & Legalitas
            $table->string('footer_copyright_owner', 160)->default('Pemerintah Daerah');
            $table->string('footer_copyright_url', 200)->nullable();
            $table->string('footer_note', 200)->nullable();
            $table->json('footer_links')->nullable();

            // 5. Lokalisasi & Operasional Global
            $table->string('timezone', 60)->default('Asia/Jakarta');
            $table->string('locale', 20)->default('id-ID');
            $table->string('date_format', 30)->default('dd MMM yyyy');
            $table->string('currency_code', 10)->default('IDR');
            $table->boolean('announcement_enabled')->default(false);
            $table->string('announcement_variant', 20)->default('info'); // info | warning | success
            $table->text('announcement_text')->nullable();
            $table->boolean('maintenance_mode')->default(false);
            $table->text('maintenance_message')->nullable();
            $table->boolean('allow_self_registration')->default(true);
            $table->unsignedSmallInteger('session_timeout_minutes')->default(120);
            $table->unsignedSmallInteger('audit_retention_days')->default(365);

            // 6. Registry Modul & Feature Flags
            $table->json('feature_flags')->nullable();

            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('app_releases', function (Blueprint $table) {
            $table->id();
            $table->string('version', 40)->unique();
            $table->string('title', 160);
            $table->string('release_type', 20)->default('minor'); // major | minor | patch | hotfix
            $table->date('released_at');
            $table->text('summary')->nullable();
            $table->json('highlights')->nullable();
            $table->boolean('is_current')->default(false)->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('app_releases');
        Schema::dropIfExists('app_profiles');
    }
};
