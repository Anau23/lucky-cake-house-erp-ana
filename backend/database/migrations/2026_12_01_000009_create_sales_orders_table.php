<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel sales_orders dan sales_order_lines (Tugas 10).
 * Quotation dan Sales Order disimpan di tabel yang sama, dibedakan oleh state:
 *   state          : Quotation → Quotation Sent → Sales Order (tombol Confirm)
 *   invoice_status : Nothing to Invoice → To Invoice (setelah Confirm) → Fully Invoiced (setelah invoice dibuat)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales_orders', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 50)->unique(); // S00001
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->date('order_date')->nullable();
            $table->string('payment_terms', 50)->nullable();
            $table->string('state', 20)->default('Quotation');
            $table->string('invoice_status', 30)->default('Nothing to Invoice');
            $table->date('confirmation_date')->nullable();
            $table->decimal('untaxed_amount', 15, 2)->default(0);
            $table->decimal('tax_amount', 15, 2)->default(0);
            $table->decimal('total_amount', 15, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('sales_order_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_order_id')->constrained('sales_orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->decimal('quantity', 12, 4);
            $table->decimal('unit_price', 15, 2);
            $table->string('tax', 100)->nullable();
            $table->decimal('subtotal', 15, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales_order_lines');
        Schema::dropIfExists('sales_orders');
    }
};
