<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel bills (Tugas 8): tagihan dari vendor atas sebuah Purchase Order.
 * state         : Draft → Posted (nomor BILL/2026/11/0001 dibuat saat Post)
 * payment_state : Not Paid → Paid (Register Payment)
 * 1 PO hanya punya 1 Bill (purchase_order_id unique).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bills', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->nullable()->unique();
            $table->foreignId('purchase_order_id')->unique()->constrained('purchase_orders')->restrictOnDelete();
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->string('bill_reference')->nullable(); // nomor dari vendor, contoh Bayar-P00001
            $table->date('bill_date')->nullable();
            $table->date('accounting_date')->nullable();
            $table->string('payment_terms')->nullable();
            $table->string('state', 20)->default('Draft');
            $table->string('payment_state', 20)->default('Not Paid');
            $table->decimal('untaxed_amount', 15, 2)->default(0);
            $table->decimal('tax_amount', 15, 2)->default(0);
            $table->decimal('total_amount', 15, 2)->default(0);
            $table->decimal('amount_due', 15, 2)->default(0);
            $table->string('payment_journal')->nullable();
            $table->date('payment_date')->nullable();
            $table->string('payment_memo')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bills');
    }
};
