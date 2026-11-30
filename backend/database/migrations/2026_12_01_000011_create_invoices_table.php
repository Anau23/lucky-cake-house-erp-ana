<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel invoices (Tugas 10 dan 11): tagihan ke customer dari Sales Order.
 * state         : Draft → Posted (nomor INV/2026/00001 dibuat saat Confirm)
 * payment_state : Not Paid → Paid (Pay / Register Payment, Tugas 11)
 * Bentuknya sengaja dibuat mirip tabel bills supaya mudah dibandingkan.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->nullable()->unique();
            $table->foreignId('sales_order_id')->constrained('sales_orders')->restrictOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->date('invoice_date')->nullable();
            $table->string('payment_terms', 50)->nullable();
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
        Schema::dropIfExists('invoices');
    }
};
