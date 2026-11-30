<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel products (Tugas 2 dan 3): produk jadi yang dijual, contoh FG-001 Chocolate Cake.
 * qty_on_hand = stok di gudang. Bertambah saat MO Done, berkurang saat Delivery Done.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 50)->unique();
            $table->string('name');
            $table->string('product_type', 50)->default('Goods');
            $table->boolean('track_inventory')->default(true);
            $table->string('category', 100)->nullable();
            $table->string('unit', 20)->default('Units');
            $table->decimal('qty_on_hand', 12, 4)->default(0);
            $table->decimal('sales_price', 15, 2)->default(0);
            $table->string('status', 20)->default('Active');
            $table->text('internal_notes')->nullable();
            $table->string('image_path')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
