<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel purchase_orders dan purchase_order_lines (Tugas 7 dan 8).
 * state          : RFQ → RFQ Sent → Purchase Order
 * receipt_status : Not Received → Fully Received (tombol Receive)
 * billing_status : Nothing to Bill → Waiting Bills (setelah Receive) → Fully Billed (setelah Bill dibuat)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 50)->unique(); // P00001
            $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
            $table->string('vendor_reference')->nullable();
            $table->date('order_date')->nullable();
            $table->string('state', 20)->default('RFQ');
            $table->string('billing_status', 30)->default('Nothing to Bill');
            $table->string('receipt_status', 30)->nullable();
            $table->date('receipt_date')->nullable();
            $table->date('confirmation_date')->nullable();
            $table->decimal('untaxed_amount', 15, 2)->default(0);
            $table->decimal('tax_amount', 15, 2)->default(0);
            $table->decimal('total_amount', 15, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('purchase_order_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->cascadeOnDelete();
            $table->foreignId('material_id')->constrained('materials')->restrictOnDelete();
            $table->decimal('quantity', 12, 4);
            $table->decimal('unit_price', 15, 2);
            $table->string('tax', 100)->nullable(); // contoh: 12% (Non-Luxury Good). Kosong = tanpa pajak
            $table->decimal('subtotal', 15, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('purchase_order_lines');
        Schema::dropIfExists('purchase_orders');
    }
};
