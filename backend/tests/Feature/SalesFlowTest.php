<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Tes alur Tugas 10 dan 11 dengan data S00004 (Kafe Kopi Senja, 10 Chocolate Cake).
 * Jalankan: php artisan test
 */
class SalesFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seed();
    }

    /*
     * Kenapa tidak menulis id langsung (misalnya customer_id => 2)?
     * Di MySQL, RefreshDatabase membatalkan (rollback) data setiap selesai satu tes,
     * tapi AUTO_INCREMENT tidak ikut mundur. Jadi di tes kedua, Kafe Kopi Senja
     * bisa mendapat id 7, bukan 2. Karena itu id dicari lewat nama atau kode.
     */
    private function customerId(string $name): int
    {
        return Customer::where('name', $name)->value('id');
    }

    private function productId(string $reference): int
    {
        return Product::where('reference', $reference)->value('id');
    }

    public function test_quotation_sampai_invoice_paid(): void
    {
        $cake = $this->productId('FG-001'); // Chocolate Cake

        // 1) Quotation
        $so = $this->postJson('/api/sales-orders', [
            'customer_id' => $this->customerId('Kafe Kopi Senja'),
            'lines' => [['product_id' => $cake, 'quantity' => 10, 'unit_price' => 45000, 'tax' => '12% (Non-Luxury Good)']],
        ])->assertCreated()->assertJsonPath('reference', 'S00004')->json();

        $this->assertSame('499500.00', $so['total_amount']); // 450.000 + pajak 49.500

        // 2) Confirm: Sales Order + Delivery Ready
        $so = $this->putJson("/api/sales-orders/{$so['id']}", ['state' => 'Sales Order'])
            ->assertOk()
            ->assertJsonPath('invoice_status', 'To Invoice')
            ->assertJsonPath('delivery.state', 'Ready')
            ->json();

        // 3) Delivery Validate: stok Chocolate Cake 94 → 84
        $this->postJson("/api/deliveries/{$so['delivery']['id']}/validate")->assertOk()->assertJsonPath('state', 'Done');
        $this->getJson("/api/products/{$cake}")->assertJsonPath('qty_on_hand', '84.0000');

        // 4) Create Invoice (Draft) lalu Confirm (Posted)
        $inv = $this->postJson('/api/invoices', ['sales_order_id' => $so['id']])->assertCreated()->assertJsonPath('state', 'Draft')->json();
        $this->postJson("/api/invoices/{$inv['id']}/confirm")->assertOk()->assertJsonPath('reference', 'INV/'.now()->year.'/'.(now()->year === 2026 ? '00003' : '00001'));

        // 5) Pay: Paid, Amount Due 0
        $this->postJson("/api/invoices/{$inv['id']}/payments", [
            'payment_journal' => 'Cash',
            'payment_date' => now()->toDateString(),
            'amount' => 499500,
        ])->assertOk()->assertJsonPath('payment_state', 'Paid')->assertJsonPath('amount_due', '0.00');

        // Tidak bisa dibayar dua kali
        $this->postJson("/api/invoices/{$inv['id']}/payments", ['payment_journal' => 'Cash', 'payment_date' => now()->toDateString()])
            ->assertStatus(422);
    }

    public function test_sales_order_yang_sudah_confirm_tidak_bisa_diedit(): void
    {
        $so = $this->postJson('/api/sales-orders', [
            'customer_id' => $this->customerId('Samuel Ace'),
            'state' => 'Sales Order',
            'lines' => [['product_id' => $this->productId('FG-003'), 'quantity' => 15]],
        ])->assertCreated()->json();

        $this->putJson("/api/sales-orders/{$so['id']}", ['lines' => [['product_id' => $this->productId('FG-003'), 'quantity' => 1]]])->assertStatus(422);
        $this->deleteJson("/api/sales-orders/{$so['id']}")->assertStatus(422);
    }

    public function test_delivery_ditolak_kalau_stok_kurang(): void
    {
        $croissant = $this->productId('FG-002');

        $so = $this->postJson('/api/sales-orders', [
            'customer_id' => $this->customerId('Toko Roti Bahagia'),
            'state' => 'Sales Order',
            'lines' => [['product_id' => $croissant, 'quantity' => 500]],
        ])->assertCreated()->json();

        $this->postJson("/api/deliveries/{$so['delivery']['id']}/validate")->assertStatus(422);
        $this->getJson("/api/products/{$croissant}")->assertJsonPath('qty_on_hand', '95.0000'); // tidak berubah
    }
}
