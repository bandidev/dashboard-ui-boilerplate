<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('roles', function (Blueprint $table) {
            $table->string('scope', 20)->default('org_unit')->after('description');
            $table->string('color', 24)->default('slate')->after('scope');
            $table->string('icon', 40)->default('shield-check')->after('color');
            $table->unsignedSmallInteger('level')->default(50)->after('icon');
            $table->boolean('is_system')->default(false)->after('level');
        });

        Schema::table('permissions', function (Blueprint $table) {
            $table->string('display_name', 120)->nullable()->after('module');
            $table->string('action', 40)->default('view')->index()->after('display_name');
            $table->boolean('is_system')->default(false)->after('description');
        });

        // Upgrade user_role pivot to support scoped OPD assignments & Plt./Plh. expiry
        // Recreate cleanly so it works identically on PostgreSQL 17 and SQLite (PHPUnit).
        $existingAssignments = Schema::hasTable('user_role')
            ? DB::table('user_role')->select('user_id', 'role_id')->get()->all()
            : [];

        Schema::dropIfExists('user_role');

        Schema::create('user_role', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
            $table->foreignId('org_unit_id')->nullable()->constrained('org_units')->nullOnDelete();
            $table->timestamp('expires_at')->nullable()->index();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'role_id']);
            $table->unique(['user_id', 'role_id', 'org_unit_id'], 'user_role_unique_scoped');
        });

        // Partial unique index prevents duplicate global (org_unit_id IS NULL) assignments
        // Supported natively by both PostgreSQL and SQLite 3.8+.
        DB::statement(
            'CREATE UNIQUE INDEX user_role_unique_global ON user_role (user_id, role_id) WHERE org_unit_id IS NULL'
        );

        $now = now();
        foreach ($existingAssignments as $row) {
            DB::table('user_role')->insert([
                'user_id' => $row->user_id,
                'role_id' => $row->role_id,
                'org_unit_id' => null,
                'expires_at' => null,
                'assigned_by' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // Direct user permission overrides (allow / deny)
        Schema::create('user_permission', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('permissions')->cascadeOnDelete();
            $table->string('effect', 10)->default('allow'); // allow | deny
            $table->string('reason')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'permission_id'], 'user_permission_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_permission');

        $existingAssignments = Schema::hasTable('user_role')
            ? DB::table('user_role')->select('user_id', 'role_id')->distinct()->get()->all()
            : [];

        Schema::dropIfExists('user_role');

        Schema::create('user_role', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
            $table->primary(['user_id', 'role_id']);
        });

        foreach ($existingAssignments as $row) {
            DB::table('user_role')->insert([
                'user_id' => $row->user_id,
                'role_id' => $row->role_id,
            ]);
        }

        Schema::table('permissions', function (Blueprint $table) {
            $table->dropColumn(['display_name', 'action', 'is_system']);
        });

        Schema::table('roles', function (Blueprint $table) {
            $table->dropColumn(['scope', 'color', 'icon', 'level', 'is_system']);
        });
    }
};
