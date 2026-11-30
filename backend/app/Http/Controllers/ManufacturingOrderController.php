<?php

namespace App\Http\Controllers;

use App\Models\Bom;
use App\Models\ManufacturingOrder;
use App\Models\Material;
use App\Models\Product;
use App\Support\ReferenceGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 5: Manufacturing Order.
 * Alur: Draft → Confirmed (Mark as ToDo) → In Progress (Produce) → Done (Mark as Done)
 * Ganti status = PUT /api/manufacturing-orders/{id} dengan { "state": "Confirmed" }.
 * Saat Done: stok bahan baku berkurang (sesuai BoM x jumlah produksi), stok produk bertambah.
 */
class ManufacturingOrderController extends Controller
{
    private const WITH = ['product', 'bom.lines.material'];

    public function index(Request $request): JsonResponse
    {
        $query = ManufacturingOrder::with(self::WITH)->orderBy('id');
        if ($state = $request->query('state')) {
            $query->where('state', $state);
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'bom_id' => ['required', 'integer', 'exists:boms,id'],
            'quantity_to_produce' => ['required', 'numeric', 'gt:0', 'max:99999999'],
            'planned_date' => ['nullable', 'date'],
            'responsible' => ['nullable', 'string', 'max:255'],
        ]);
        $this->assertBomMatchesProduct($data['bom_id'], $data['product_id']);

        $mo = DB::transaction(fn () => ManufacturingOrder::create($data + [
            'reference' => ReferenceGenerator::next('manufacturing_orders', 'MO/'),
            'state' => 'Draft',
        ]));

        return response()->json($mo->load(self::WITH), 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(ManufacturingOrder::with(self::WITH)->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['sometimes', 'required', 'integer', 'exists:products,id'],
            'bom_id' => ['sometimes', 'required', 'integer', 'exists:boms,id'],
            'quantity_to_produce' => ['sometimes', 'required', 'numeric', 'gt:0', 'max:99999999'],
            'planned_date' => ['nullable', 'date'],
            'responsible' => ['nullable', 'string', 'max:255'],
            'state' => ['sometimes', 'required', 'in:'.implode(',', ManufacturingOrder::STATES)],
        ]);

        $mo = DB::transaction(function () use ($id, $data) {
            $mo = ManufacturingOrder::lockForUpdate()->findOrFail($id);
            if ($mo->state === 'Done') {
                $this->fail('state', 'MO yang sudah Done tidak bisa diubah lagi.');
            }

            $newState = $data['state'] ?? $mo->state;
            unset($data['state']);
            $mo->fill($data);
            $this->assertBomMatchesProduct($mo->bom_id, $mo->product_id);

            if ($newState !== $mo->state) {
                $from = array_search($mo->state, ManufacturingOrder::STATES, true);
                $to = array_search($newState, ManufacturingOrder::STATES, true);
                if ($to !== $from + 1) {
                    $this->fail('state', "Status tidak bisa berubah dari {$mo->state} ke {$newState}. Urutannya: Draft → Confirmed → In Progress → Done.");
                }
                if ($newState === 'Done') {
                    $this->consumeAndProduce($mo);
                }
                $mo->state = $newState;
            }

            $mo->save();

            return $mo;
        });

        return response()->json($mo->fresh(self::WITH));
    }

    public function destroy(string $id): JsonResponse
    {
        $mo = ManufacturingOrder::findOrFail($id);
        if ($mo->state === 'Done') {
            return response()->json(['message' => 'MO yang sudah Done tidak bisa dihapus.'], 422);
        }
        $mo->delete();

        return response()->json(null, 204);
    }

    /**
     * Mark as Done.
     * Kebutuhan bahan = jumlah di BoM x (jumlah produksi / jumlah BoM).
     * Contoh: Butter Croissant 100 unit, BoM untuk 1 unit, Tepung 0,12 kg → butuh 12 kg.
     */
    private function consumeAndProduce(ManufacturingOrder $mo): void
    {
        $bom = Bom::with('lines')->findOrFail($mo->bom_id);
        $factor = (float) $mo->quantity_to_produce / (float) $bom->quantity;

        $needs = [];
        $shortages = [];
        foreach ($bom->lines as $line) {
            $material = Material::lockForUpdate()->findOrFail($line->material_id);
            if (! $material->track_inventory) {
                continue;
            }
            $needed = round((float) $line->quantity * $factor, 4);
            if ((float) $material->qty_on_hand < $needed) {
                $shortages[] = "{$material->name}: butuh {$needed} {$material->unit}, stok {$material->qty_on_hand}";
            }
            $needs[] = [$material, $needed];
        }

        if ($shortages) {
            $this->fail('state', 'Stok bahan tidak cukup: '.implode('; ', $shortages));
        }

        foreach ($needs as [$material, $needed]) {
            $material->decrement('qty_on_hand', $needed);
        }

        $product = Product::lockForUpdate()->findOrFail($mo->product_id);
        if ($product->track_inventory) {
            $product->increment('qty_on_hand', (float) $mo->quantity_to_produce);
        }
    }

    private function assertBomMatchesProduct(int|string $bomId, int|string $productId): void
    {
        if (! Bom::whereKey($bomId)->where('product_id', $productId)->exists()) {
            $this->fail('bom_id', 'BoM yang dipilih bukan untuk produk ini.');
        }
    }
}
