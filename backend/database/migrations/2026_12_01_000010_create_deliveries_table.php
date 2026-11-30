<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel deliveries (Tugas 10 dan 11): pengiriman barang ke customer (WH/OUT/00001).
 * Dibuat otomatis saat Sales Order di-Confirm dengan status Ready.
 * Validate: status Done, stok produk berkurang.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deliveries', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 50)->unique();
            $table->foreignId('sales_order_id')->unique()->constrained('sales_orders')->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->date('scheduled_date')->nullable();
            $table->date('effective_date')->nullable(); // tanggal benar-benar dikirim
            $table->string('state', 20)->default('Ready'); // Ready | Done
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deliveries');
    }
};
