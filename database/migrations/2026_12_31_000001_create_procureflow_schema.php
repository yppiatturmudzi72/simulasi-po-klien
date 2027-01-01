<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 32)->default('PM')->after('password');
            $table->string('title', 80)->default('Project Manager')->after('role');
            $table->string('initials', 4)->default('PM')->after('title');
            $table->string('phone', 32)->nullable()->after('initials');
            $table->string('preferred_theme', 20)->default('emerald')->after('phone');
            $table->string('preferred_mode', 10)->default('light')->after('preferred_theme');
        });

        Schema::create('policy_settings', function (Blueprint $table) {
            $table->id();
            $table->string('preset', 24)->default('KONTRAKTOR');
            $table->boolean('hard_lock_rab')->default(true);
            $table->boolean('three_way_match')->default(true);
            $table->boolean('kyc_sbu_mandatory')->default(true);
            $table->boolean('retention_enabled')->default(true);
            $table->boolean('require_pr_before_po')->default(false);
            $table->bigInteger('opening_cash')->default(450000000);
            $table->string('nsfp_prefix', 32)->default('010.004-26.');
            $table->boolean('conn_coretax')->default(false);
            $table->boolean('conn_accurate')->default(false);
            $table->boolean('conn_mekari')->default(false);
            $table->timestamps();
        });

        Schema::create('vendors', function (Blueprint $table) {
            $table->id();
            $table->string('code', 24)->unique();
            $table->string('name');
            $table->string('category', 64);
            $table->string('npwp', 32)->nullable();
            $table->boolean('is_pkp')->default(true);
            $table->string('sbu_type', 24)->default('MENENGAH');
            $table->string('kyc_status', 24)->default('VERIFIED');
            $table->string('phone', 32)->nullable();
            $table->string('address')->nullable();
            $table->integer('payment_terms_days')->default(30);
            $table->timestamps();
        });

        Schema::create('catalog_items', function (Blueprint $table) {
            $table->id();
            $table->string('sku', 40)->unique();
            $table->string('name');
            $table->string('item_type', 20);
            $table->string('uom', 24);
            $table->bigInteger('standard_price')->default(0);
            $table->string('default_vat_code', 16)->default('PPN11');
            $table->string('default_wht_code', 24)->default('NONE');
            $table->foreignId('vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('code', 32)->unique();
            $table->string('client_name');
            $table->string('project_name');
            $table->string('client_po_number', 64)->nullable();
            $table->bigInteger('contract_value')->default(0);
            $table->bigInteger('rab_limit')->default(0);
            $table->decimal('target_margin_pct', 6, 2)->default(20.00);
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->string('status', 24)->default('ACTIVE');
            $table->timestamps();
        });

        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->id();
            $table->string('po_number', 40)->unique();
            $table->string('doc_kind', 8)->default('PO');
            $table->string('po_type', 16)->default('MIXED');
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->foreignId('parent_po_id')->nullable()->constrained('purchase_orders')->nullOnDelete();
            $table->string('status', 24)->default('PENDING_APPROVAL');
            $table->date('issue_date');
            $table->date('due_date')->nullable();
            $table->bigInteger('subtotal_material')->default(0);
            $table->bigInteger('subtotal_service')->default(0);
            $table->bigInteger('subtotal_labor')->default(0);
            $table->bigInteger('dpp_total')->default(0);
            $table->bigInteger('dpp_nilai_lain')->default(0);
            $table->bigInteger('vat_total')->default(0);
            $table->bigInteger('wht_total')->default(0);
            $table->bigInteger('materai_amount')->default(0);
            $table->bigInteger('retention_amount')->default(0);
            $table->bigInteger('grand_total')->default(0);
            $table->string('qc_status', 24)->default('PASSED');
            $table->string('qc_note')->nullable();
            $table->boolean('bast1_approved')->default(false);
            $table->boolean('bast2_approved')->default(false);
            $table->boolean('retention_released')->default(false);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['project_id', 'status']);
        });

        Schema::create('purchase_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->cascadeOnDelete();
            $table->foreignId('catalog_item_id')->nullable()->constrained('catalog_items')->nullOnDelete();
            $table->string('item_type', 20);
            $table->string('description');
            $table->decimal('qty', 12, 2)->default(1);
            $table->string('uom', 24)->default('pcs');
            $table->bigInteger('unit_price')->default(0);
            $table->string('vat_code', 16)->default('PPN11');
            $table->string('wht_code', 24)->default('NONE');
            $table->bigInteger('line_subtotal')->default(0);
            $table->bigInteger('line_vat')->default(0);
            $table->bigInteger('line_wht')->default(0);
            $table->decimal('received_qty', 12, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('approvals', function (Blueprint $table) {
            $table->id();
            $table->string('doc_type', 24);
            $table->string('doc_ref', 40);
            $table->foreignId('purchase_order_id')->nullable()->constrained('purchase_orders')->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained('projects')->cascadeOnDelete();
            $table->string('title');
            $table->bigInteger('amount')->default(0);
            $table->string('tier', 40)->default('Tier 1 · PM');
            $table->string('sla_label', 40)->default('24 jam');
            $table->boolean('sla_urgent')->default(false);
            $table->decimal('rab_impact_pct', 6, 2)->default(0);
            $table->boolean('rab_safe')->default(true);
            $table->string('status', 20)->default('PENDING');
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('decided_at')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('goods_receipts', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number', 40)->unique();
            $table->string('receipt_type', 16)->default('GRN');
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->cascadeOnDelete();
            $table->date('received_date');
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('qty_summary')->nullable();
            $table->text('notes')->nullable();
            $table->string('attachment_name')->nullable();
            $table->timestamps();
        });

        Schema::create('daily_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->cascadeOnDelete();
            $table->date('log_date');
            $table->string('worker_name');
            $table->integer('worker_count')->default(1);
            $table->decimal('hours_worked', 5, 2)->default(8);
            $table->string('output_note');
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cash_advances', function (Blueprint $table) {
            $table->id();
            $table->string('num', 40)->unique();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->date('tx_date');
            $table->string('category', 32)->default('KASBON');
            $table->string('merchant');
            $table->string('description');
            $table->bigInteger('amount')->default(0);
            $table->string('status', 20)->default('APPROVED');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('overheads', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->date('tx_date');
            $table->string('category', 40);
            $table->string('description');
            $table->bigInteger('amount')->default(0);
            $table->boolean('is_paid')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('vendor_invoices', function (Blueprint $table) {
            $table->id();
            $table->string('inv_number', 40)->unique();
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->cascadeOnDelete();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->date('inv_date');
            $table->bigInteger('amount')->default(0);
            $table->bigInteger('retention_deducted')->default(0);
            $table->bigInteger('net_payable')->default(0);
            $table->string('match_status', 20)->default('MATCHED');
            $table->string('payment_status', 20)->default('UNPAID');
            $table->timestamp('paid_at')->nullable();
            $table->string('nsfp_number', 40)->nullable();
            $table->timestamps();
        });

        Schema::create('client_payments', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number', 40)->unique();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->date('tx_date');
            $table->string('termin_label');
            $table->bigInteger('amount')->default(0);
            $table->string('bank_account', 64)->default('Bank Mandiri Operasional');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 64);
            $table->string('entity_type', 40);
            $table->string('entity_id', 40)->nullable();
            $table->string('description');
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->index(['entity_type', 'entity_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('client_payments');
        Schema::dropIfExists('vendor_invoices');
        Schema::dropIfExists('overheads');
        Schema::dropIfExists('cash_advances');
        Schema::dropIfExists('daily_logs');
        Schema::dropIfExists('goods_receipts');
        Schema::dropIfExists('approvals');
        Schema::dropIfExists('purchase_order_items');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('projects');
        Schema::dropIfExists('catalog_items');
        Schema::dropIfExists('vendors');
        Schema::dropIfExists('policy_settings');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'title', 'initials', 'phone', 'preferred_theme', 'preferred_mode']);
        });
    }
};
