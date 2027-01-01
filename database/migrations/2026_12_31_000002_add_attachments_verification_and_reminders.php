<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('goods_receipts', function (Blueprint $table) {
            $table->string('attachment_path')->nullable()->after('attachment_name');
            $table->string('attachment_mime', 80)->nullable()->after('attachment_path');
            $table->unsignedBigInteger('attachment_size')->nullable()->after('attachment_mime');
            $table->timestamp('captured_at')->nullable()->after('attachment_size');
            $table->string('location_note', 120)->nullable()->after('captured_at');
        });

        Schema::table('daily_logs', function (Blueprint $table) {
            $table->string('attachment_name')->nullable()->after('output_note');
            $table->string('attachment_path')->nullable()->after('attachment_name');
            $table->string('attachment_mime', 80)->nullable()->after('attachment_path');
            $table->unsignedBigInteger('attachment_size')->nullable()->after('attachment_mime');
        });

        Schema::table('cash_advances', function (Blueprint $table) {
            $table->string('receipt_name')->nullable()->after('description');
            $table->string('receipt_path')->nullable()->after('receipt_name');
            $table->string('receipt_mime', 80)->nullable()->after('receipt_path');
        });

        Schema::table('vendor_invoices', function (Blueprint $table) {
            $table->date('due_date')->nullable()->after('inv_date');
            $table->string('attachment_name')->nullable()->after('nsfp_number');
            $table->string('attachment_path')->nullable()->after('attachment_name');
        });

        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->string('verification_code', 32)->nullable()->unique()->after('po_number');
        });

        Schema::create('reminder_logs', function (Blueprint $table) {
            $table->id();
            $table->string('channel', 16)->default('WHATSAPP');
            $table->string('entity_type', 40);
            $table->string('entity_ref', 64);
            $table->string('recipient');
            $table->text('message');
            $table->string('status', 20)->default('LOGGED');
            $table->foreignId('sent_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reminder_logs');

        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->dropColumn('verification_code');
        });

        Schema::table('vendor_invoices', function (Blueprint $table) {
            $table->dropColumn(['due_date', 'attachment_name', 'attachment_path']);
        });

        Schema::table('cash_advances', function (Blueprint $table) {
            $table->dropColumn(['receipt_name', 'receipt_path', 'receipt_mime']);
        });

        Schema::table('daily_logs', function (Blueprint $table) {
            $table->dropColumn(['attachment_name', 'attachment_path', 'attachment_mime', 'attachment_size']);
        });

        Schema::table('goods_receipts', function (Blueprint $table) {
            $table->dropColumn(['attachment_path', 'attachment_mime', 'attachment_size', 'captured_at', 'location_note']);
        });
    }
};
