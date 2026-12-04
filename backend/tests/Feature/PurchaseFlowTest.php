<?php

namespace Tests\Feature;

use App\Models\Material;
use App\Models\Product;
use App\Models\Vendor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Tes alur Tugas 7 dan 8: RFQ → Purchase Order → Receive → Bill → Paid.
 */
class PurchaseFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seed();
    }

    // id dicari lewat nama atau kode, karena AUTO_INCREMENT MySQL tidak mundur setelah rollback (lihat SalesFlowTest).

    public function test_rfq_sampai_bill_paid(): void
    {
        $vendorId = Vendor::where('name', 'PT Sumber Bahan Bakery')->value('id');
        $tepung = Material::where('reference', 'RM-001')->value('id'); // Tepung Terigu

        $po = $this->postJson('/api/purchase-orders', [
            'vendor_id' => $vendorId,
            'lines' => [['material_id' => $tepung, 'quantity' => 30, 'unit_price' => 14000, 'tax' => '12% (Non-Luxury Good)']],
        ])->assertCreated()->assertJsonPath('reference', 'P00001')->json();

        $this->putJson("/api/purchase-orders/{$po['id']}", ['state' => 'RFQ Sent'])->assertOk();
        $this->putJson("/api/purchase-orders/{$po['id']}", ['state' => 'Purchase Order'])->assertOk()->assertJsonPath('billing_status', 'Nothing to Bill');

        // Bill belum boleh dibuat sebelum Receive
        $this->postJson('/api/bills', ['purchase_order_id' => $po['id']])->assertStatus(422);

        // Receive: Tepung Terigu 8 + 30 = 38
        $this->postJson("/api/purchase-orders/{$po['id']}/receive")->assertOk()->assertJsonPath('billing_status', 'Waiting Bills');
        $this->getJson("/api/materials/{$tepung}")->assertJsonPath('qty_on_hand', '38.0000');

        $bill = $this->postJson('/api/bills', ['purchase_order_id' => $po['id'], 'bill_reference' => 'Bayar-P00001'])->assertCreated()->json();
        $this->postJson("/api/bills/{$bill['id']}/post")->assertOk()->assertJsonPath('state', 'Posted');
        $this->postJson("/api/bills/{$bill['id']}/payments", ['payment_journal' => 'Cash', 'payment_date' => now()->toDateString()])
            ->assertOk()->assertJsonPath('payment_state', 'Paid');
    }

    public function test_edit_produk_boleh_kirim_sebagian_field(): void
    {
        // Bug di repo kelompok: edit sebagian field menyebabkan error.
        $cake = Product::where('reference', 'FG-001')->value('id');
        $this->putJson("/api/products/{$cake}", ['sales_price' => 46000])->assertOk()->assertJsonPath('sales_price', '46000.00');
    }
}
