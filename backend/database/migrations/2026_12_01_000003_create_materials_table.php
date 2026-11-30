<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel materials (Tugas 3): bahan baku, contoh RM-001 Tepung Terigu.
 * vendor_id boleh kosong (contoh: Air dari sumber internal).
 * qty_on_hand bertambah saat Receive dari PO, berkurang saat MO Done.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('materials', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 50)->unique();
            $table->string('name');
            $table->string('product_type', 50)->default('Goods');
            $table->boolean('track_inventory')->default(true);
            $table->string('unit', 20)->default('pcs');
            $table->decimal('qty_on_hand', 12, 4)->default(0);
            $table->decimal('cost', 15, 2)->default(0);
            $table->foreignId('vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
            $table->string('status', 20)->default('Active');
            $table->text('internal_notes')->nullable();
            $table->string('image_path')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('materials');
    }
};
