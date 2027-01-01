<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->unsignedInteger('version')->default(1)->after('po_number');
            $table->foreignId('revised_from_id')->nullable()->after('parent_po_id')->constrained('purchase_orders')->nullOnDelete();
            $table->string('revision_reason', 255)->nullable()->after('notes');
        });

        Schema::table('policy_settings', function (Blueprint $table) {
            $table->string('company_name')->default('PT ProcureFlow Konstruksi Nusantara')->after('preset');
            $table->string('company_npwp', 32)->default('01.999.888.7-412.000')->after('company_name');
            $table->string('company_address')->default('Jl. Asia Afrika No. 88, Bandung')->after('company_npwp');
            $table->string('company_phone', 32)->default('022-4208899')->after('company_address');
            $table->string('company_logo_path')->nullable()->after('company_phone');
            $table->boolean('onboarding_completed')->default(false)->after('company_logo_path');
        });
    }

    public function down(): void
    {
        Schema::table('policy_settings', function (Blueprint $table) {
            $table->dropColumn([
                'company_name',
                'company_npwp',
                'company_address',
                'company_phone',
                'company_logo_path',
                'onboarding_completed',
            ]);
        });

        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('revised_from_id');
            $table->dropColumn(['version', 'revision_reason']);
        });
    }
};
