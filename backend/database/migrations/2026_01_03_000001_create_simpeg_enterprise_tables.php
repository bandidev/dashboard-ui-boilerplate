<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('simpeg_ranks', function (Blueprint $table) {
            $table->id();
            $table->string('category', 20)->index(); // pns | pppk
            $table->string('code', 20); // I/a..IV/e | I..XVII
            $table->string('name', 120);
            $table->unsignedSmallInteger('sort_order')->default(1);
            $table->decimal('base_salary_min', 15, 2)->default(0);
            $table->decimal('base_salary_max', 15, 2)->default(0);
            $table->timestamps();

            $table->unique(['category', 'code']);
        });

        Schema::create('simpeg_positions', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name', 160);
            $table->string('position_type', 30)->index(); // struktural | fungsional | pelaksana | operasional_pw | profesional_blud
            $table->string('echelon', 20)->nullable();
            $table->unsignedTinyInteger('job_class')->default(7);
            $table->unsignedTinyInteger('bup_age')->default(58);
            $table->decimal('default_tpp', 15, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('simpeg_employees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->unique()->constrained('users')->nullOnDelete();
            $table->foreignId('org_unit_id')->constrained('org_units')->cascadeOnDelete();

            // Diskriminator 4 kategori kepegawaian
            $table->string('category', 30)->index(); // pns | pppk | pppk_paruh_waktu | blud

            // Identitas utama
            $table->string('nip', 25)->nullable()->unique();
            $table->string('employee_number', 40)->nullable()->unique();
            $table->string('nik', 20)->nullable();
            $table->string('full_name', 160);
            $table->string('front_title', 40)->nullable();
            $table->string('back_title', 60)->nullable();
            $table->string('gender', 1)->default('L'); // L | P
            $table->string('birth_place', 80)->nullable();
            $table->date('birth_date')->nullable();
            $table->string('email', 160)->unique();
            $table->string('phone', 30)->nullable();
            $table->text('address')->nullable();
            $table->string('avatar_url', 255)->nullable();

            // Status & Penempatan
            $table->string('employment_status', 30)->default('aktif')->index(); // aktif | cuti | tugas_belajar | pensiun | diberhentikan | nonaktif
            $table->date('join_date');
            $table->foreignId('rank_id')->nullable()->constrained('simpeg_ranks')->nullOnDelete();
            $table->foreignId('position_id')->nullable()->constrained('simpeg_positions')->nullOnDelete();
            $table->string('position_title', 160);
            $table->string('position_type', 30)->default('pelaksana');
            $table->string('echelon', 20)->nullable();
            $table->unsignedTinyInteger('job_class')->nullable();
            $table->string('work_unit_detail', 160)->nullable();

            // Atribut khusus ASN PNS
            $table->string('pns_status', 20)->nullable(); // pns | cpns
            $table->date('tmt_cpns')->nullable();
            $table->date('tmt_pns')->nullable();
            $table->date('tmt_rank')->nullable();
            $table->date('tmt_position')->nullable();
            $table->unsignedSmallInteger('mkg_years')->default(0);
            $table->unsignedTinyInteger('mkg_months')->default(0);
            $table->date('next_kgb_date')->nullable()->index();
            $table->date('next_promotion_date')->nullable();
            $table->unsignedTinyInteger('bup_age')->default(58);
            $table->date('retirement_date')->nullable()->index();
            $table->string('karpeg_number', 60)->nullable();

            // Atribut khusus PPPK, PPPK Paruh Waktu & BLUD
            $table->string('contract_number', 100)->nullable();
            $table->date('contract_start_date')->nullable();
            $table->date('contract_end_date')->nullable()->index();
            $table->unsignedTinyInteger('work_hours_per_week')->nullable();
            $table->string('work_schedule_note', 160)->nullable();
            $table->string('transition_status', 30)->nullable(); // none | eligible | proposed | approved
            $table->string('blud_employment_type', 30)->nullable(); // tetap_blud | kontrak_blud
            $table->string('funding_source', 30)->default('apbd'); // apbd | pendapatan_blud
            $table->string('credential_number', 100)->nullable();
            $table->date('credential_expires_at')->nullable();

            // Remunerasi & Hak Cuti
            $table->decimal('base_salary', 15, 2)->default(0);
            $table->decimal('allowance_amount', 15, 2)->default(0);
            $table->decimal('service_incentive', 15, 2)->default(0);
            $table->unsignedTinyInteger('annual_leave_quota')->default(12);
            $table->unsignedTinyInteger('annual_leave_used')->default(0);

            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['category', 'employment_status']);
            $table->index(['org_unit_id', 'category']);
        });

        Schema::create('simpeg_employee_careers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained('simpeg_employees')->cascadeOnDelete();
            $table->string('record_type', 30)->index(); // pangkat | jabatan | mutasi | kgb | transisi_kategori
            $table->string('sk_number', 100);
            $table->date('sk_date');
            $table->date('tmt_date')->index();
            $table->foreignId('rank_id')->nullable()->constrained('simpeg_ranks')->nullOnDelete();
            $table->foreignId('position_id')->nullable()->constrained('simpeg_positions')->nullOnDelete();
            $table->string('position_title', 160)->nullable();
            $table->foreignId('org_unit_id')->nullable()->constrained('org_units')->nullOnDelete();
            $table->string('previous_category', 30)->nullable();
            $table->string('new_category', 30)->nullable();
            $table->decimal('base_salary', 15, 2)->nullable();
            $table->string('status', 30)->default('approved'); // draft | submitted | verified | approved | rejected
            $table->text('notes')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('simpeg_employee_contracts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained('simpeg_employees')->cascadeOnDelete();
            $table->string('contract_number', 100);
            $table->string('contract_type', 30)->index(); // pppk | pppk_paruh_waktu | blud_kontrak | blud_tetap
            $table->date('start_date');
            $table->date('end_date')->nullable()->index();
            $table->unsignedTinyInteger('work_hours_per_week')->nullable();
            $table->decimal('remuneration_amount', 15, 2)->default(0);
            $table->string('funding_source', 30)->default('apbd'); // apbd | pendapatan_blud
            $table->decimal('evaluation_score', 5, 2)->nullable();
            $table->string('evaluation_grade', 40)->nullable();
            $table->string('status', 30)->default('aktif'); // aktif | diperpanjang | berakhir | ditingkatkan_pppk | dibatalkan
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('simpeg_employee_educations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained('simpeg_employees')->cascadeOnDelete();
            $table->string('entry_type', 30)->default('pendidikan')->index(); // pendidikan | diklat | sertifikasi_str
            $table->string('level', 30); // SMA | D3 | D4 | S1 | S2 | S3 | Profesi | Diklat | STR/SIP
            $table->string('institution', 160);
            $table->string('major', 160)->nullable();
            $table->unsignedSmallInteger('graduation_year')->nullable();
            $table->string('certificate_number', 100)->nullable();
            $table->date('expires_at')->nullable();
            $table->boolean('is_highest')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('simpeg_employee_educations');
        Schema::dropIfExists('simpeg_employee_contracts');
        Schema::dropIfExists('simpeg_employee_careers');
        Schema::dropIfExists('simpeg_employees');
        Schema::dropIfExists('simpeg_positions');
        Schema::dropIfExists('simpeg_ranks');
    }
};
