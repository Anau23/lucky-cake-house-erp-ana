<?php

namespace App\Http\Controllers;

use App\Models\Material;
use App\Models\PurchaseOrder;
use App\Support\OrderTotals;
use App\Support\ReferenceGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 7 dan 8: RFQ sampai Purchase Order, lalu Receive.
 *   POST /api/purchase-orders                  buat RFQ (P00001)
 *   PUT  /api/purchase-orders/{id}             ubah isi, atau majukan status { "state": "RFQ Sent" }
 *   POST /api/purchase-orders/{id}/receive     barang diterima, stok bahan baku bertambah
 */
class PurchaseOrderController extends Controller
{
    private const WITH = ['vendor', 'lines.material'];

    public function index(Request $request): JsonResponse
    {
        $query = PurchaseOrder::with(self::WITH)->orderBy('id');
        foreach (['state', 'billing_status'] as $column) {
            if ($value = $request->query($column)) {
                $query->where($column, $value);
            }
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(false));

        $po = DB::transaction(function () use ($data) {
            $po = PurchaseOrder::create([
                'reference' => ReferenceGenerator::next('purchase_orders', 'P'),
                'vendor_id' => $data['vendor_id'],
                'vendor_reference' => $data['vendor_reference'] ?? null,
                'order_date' => $data['order_date'] ?? now()->toDateString(),
                'state' => 'RFQ',
            ]);
            $this->saveLines($po, $data['lines']);

            return $po;
        });

        return response()->json($po->load(self::WITH), 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(PurchaseOrder::with(self::WITH)->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $data = $request->validate($this->rules(true));

        $po = DB::transaction(function () use ($id, $data) {
            $po = PurchaseOrder::lockForUpdate()->findOrFail($id);
            if ($po->state === 'Purchase Order') {
                $this->fail('state', 'Purchase Order yang sudah dikonfirmasi tidak bisa diedit lagi.');
            }

            // Status sama dengan sekarang = tidak berubah (tombol Save biasa).
            if (isset($data['state']) && $data['state'] !== $po->state) {
                $from = array_search($po->state, PurchaseOrder::STATES, true);
                $to = array_search($data['state'], PurchaseOrder::STATES, true);
                if ($to !== $from + 1) {
                    $this->fail('state', 'Status hanya boleh maju satu tahap: RFQ → RFQ Sent → Purchase Order.');
                }
                $po->state = $data['state'];

                // Confirm Order
                if ($po->state === 'Purchase Order') {
                    $po->confirmation_date = now()->toDateString();
                    $po->receipt_status = 'Not Received';
                    $po->billing_status = 'Nothing to Bill'; // Bill baru boleh dibuat setelah Receive
                }
            }

            foreach (['vendor_id', 'vendor_reference', 'order_date'] as $field) {
                if (array_key_exists($field, $data)) {
                    $po->{$field} = $data[$field];
                }
            }
            $po->save();

            if (isset($data['lines'])) {
                $po->lines()->delete();
                $this->saveLines($po, $data['lines']);
            }

            return $po;
        });

        return response()->json($po->fresh(self::WITH));
    }

    /** Receive: stok setiap bahan baku bertambah sesuai jumlah di PO. */
    public function receive(string $id): JsonResponse
    {
        $po = DB::transaction(function () use ($id) {
            $po = PurchaseOrder::with('lines')->lockForUpdate()->findOrFail($id);
            if ($po->state !== 'Purchase Order') {
                $this->fail('state', 'Hanya Purchase Order yang bisa di-Receive.');
            }
            if ($po->receipt_status === 'Fully Received') {
                $this->fail('receipt_status', 'Barang untuk PO ini sudah diterima.');
            }

            foreach ($po->lines as $line) {
                Material::whereKey($line->material_id)->increment('qty_on_hand', $line->quantity);
            }

            $po->update([
                'receipt_status' => 'Fully Received',
                'receipt_date' => now()->toDateString(),
                'billing_status' => $po->billing_status === 'Nothing to Bill' ? 'Waiting Bills' : $po->billing_status,
            ]);

            return $po;
        });

        return response()->json($po->fresh(self::WITH));
    }

    public function destroy(string $id): JsonResponse
    {
        $po = PurchaseOrder::findOrFail($id);
        if ($po->state === 'Purchase Order') {
            return response()->json(['message' => 'Purchase Order tidak bisa dihapus.'], 422);
        }
        $po->delete(); // baris ikut terhapus (cascadeOnDelete di migration)

        return response()->json(null, 204);
    }

    /** Simpan baris dan hitung total di server (frontend hanya menampilkan). */
    private function saveLines(PurchaseOrder $po, array $lines): void
    {
        $costs = Material::whereIn('id', array_column($lines, 'material_id'))->pluck('cost', 'id');

        $rows = array_map(fn ($l) => [
            'material_id' => $l['material_id'],
            'quantity' => $l['quantity'],
            // Harga kosong = pakai Cost dari data bahan baku
            'unit_price' => $l['unit_price'] ?? $costs[$l['material_id']],
            // "tax" tidak dikirim = pajak default 12%. Dikirim null = tanpa pajak.
            'tax' => array_key_exists('tax', $l) ? ($l['tax'] ?: null) : OrderTotals::DEFAULT_TAX,
        ], $lines);

        $totals = OrderTotals::calculate($rows);
        $po->lines()->createMany($totals['lines']);
        $po->update([
            'untaxed_amount' => $totals['untaxed_amount'],
            'tax_amount' => $totals['tax_amount'],
            'total_amount' => $totals['total_amount'],
        ]);
    }

    private function rules(bool $updating): array
    {
        return [
            'vendor_id' => [$updating ? 'sometimes' : 'required', 'integer', 'exists:vendors,id'],
            'vendor_reference' => ['nullable', 'string', 'max:255'],
            'order_date' => ['nullable', 'date'],
            'state' => ['sometimes', 'nullable', 'in:'.implode(',', PurchaseOrder::STATES)],
            'lines' => [$updating ? 'sometimes' : 'required', 'array', 'min:1'],
            'lines.*.material_id' => ['required', 'integer', 'exists:materials,id'],
            'lines.*.quantity' => ['required', 'numeric', 'gt:0', 'max:99999999'],
            'lines.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'lines.*.tax' => ['nullable', 'string', 'max:100'],
        ];
    }
}
