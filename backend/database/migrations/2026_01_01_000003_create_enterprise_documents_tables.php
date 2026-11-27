<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enterprise_documents', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('title');
            $table->string('module', 32)->index(); // simpeg, perencanaan, keuangan, sekretariat
            $table->unsignedSmallInteger('fiscal_year')->index();
            $table->foreignId('org_unit_id')->constrained('org_units')->restrictOnDelete();
            $table->decimal('amount', 18, 2)->default(0);
            $table->string('status', 32)->default('draft')->index(); // draft, submitted, verified, approved, rejected
            $table->date('document_date')->index();
            $table->text('notes')->nullable();
            $table->string('attachment_name')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('enterprise_document_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('document_id')->constrained('enterprise_documents')->cascadeOnDelete();
            $table->string('action', 32); // created, updated, submitted, verified, approved, rejected
            $table->string('from_status', 32)->nullable();
            $table->string('to_status', 32);
            $table->text('note')->nullable();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_role', 64)->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enterprise_document_histories');
        Schema::dropIfExists('enterprise_documents');
    }
};
