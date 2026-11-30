<?php

namespace App\Http\Controllers;

use App\Models\Delivery;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 10 dan 11: Delivery Order (WH/OUT).
 * Delivery tidak dibuat manual: dibuat otomatis saat Sales Order di-Confirm.
 *   GET  /api/deliveries                  daftar
 *   GET  /api/deliveries/{id}             detail
 *   POST /api/deliveries/{id}/validate    Ready → Done, stok produk berkurang
 */
class DeliveryController extends Controller
{
    private const WITH = ['customer', 'salesOrder.lines.product', 'salesOrder.customer'];

    public function index(Request $request): JsonResponse
    {
        $query = Delivery::with(self::WITH)->orderBy('id');
        if ($state = $request->query('state')) {
            $query->where('state', $state);
        }

        return response()->json($query->get());
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(Delivery::with(self::WITH)->findOrFail($id));
    }

    /**
     * Validate. Contoh S00004: Chocolate Cake 94 - 10 = 84.
     * Kalau stok kurang, Validate ditolak dan tidak ada stok yang berubah.
     */
    public function validateDelivery(string $id): JsonResponse
    {
        $delivery = DB::transaction(function () use ($id) {
            $delivery = Delivery::with('salesOrder.lines')->lockForUpdate()->findOrFail($id);
            if ($delivery->state === 'Done') {
                $this->fail('state', 'Delivery ini sudah Done.');
            }

            $lines = $delivery->salesOrder->lines;

            // Cek dulu semua stok, baru kurangi (supaya tidak setengah jalan).
            $shortages = [];
            foreach ($lines as $line) {
                $product = Product::lockForUpdate()->findOrFail($line->product_id);
                if ($product->track_inventory && (float) $product->qty_on_hand < (float) $line->quantity) {
                    $shortages[] = "{$product->name}: dikirim {$line->quantity}, stok {$product->qty_on_hand}";
                }
            }
            if ($shortages) {
                $this->fail('state', 'Stok produk tidak cukup: '.implode('; ', $shortages));
            }

            foreach ($lines as $line) {
                Product::whereKey($line->product_id)->where('track_inventory', true)->decrement('qty_on_hand', $line->quantity);
            }

            $delivery->update(['state' => 'Done', 'effective_date' => now()->toDateString()]);

            return $delivery;
        });

        return response()->json($delivery->fresh(self::WITH));
    }
}
