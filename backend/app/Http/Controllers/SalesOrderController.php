<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Delivery;
use App\Models\Product;
use App\Models\SalesOrder;
use App\Support\OrderTotals;
use App\Support\ReferenceGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 10: Quotation dan Sales Order (satu tabel, dibedakan oleh state).
 *   POST /api/sales-orders          buat Quotation (S00001)
 *   PUT  /api/sales-orders/{id}     ubah isi, atau majukan status:
 *                                   { "state": "Quotation Sent" }  (Send by Email)
 *                                   { "state": "Sales Order" }     (Confirm)
 *
 * Saat Confirm:
 *   - invoice_status menjadi To Invoice
 *   - Delivery WH/OUT/00001 dibuat otomatis dengan status Ready
 */
class SalesOrderController extends Controller
{
    public const WITH = ['customer', 'lines.product', 'delivery', 'invoices'];

    public function index(Request $request): JsonResponse
    {
        $query = SalesOrder::with(self::WITH)->orderBy('id');
        foreach (['state', 'invoice_status', 'customer_id'] as $column) {
            if ($value = $request->query($column)) {
                $query->where($column, $value);
            }
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(false));

        $so = DB::transaction(function () use ($data) {
            $so = SalesOrder::create([
                'reference' => ReferenceGenerator::next('sales_orders', 'S'),
                'customer_id' => $data['customer_id'],
                'order_date' => $data['order_date'] ?? now()->toDateString(),
                // Payment Terms kosong = ambil dari data customer (sama seperti Odoo)
                'payment_terms' => $data['payment_terms'] ?? Customer::find($data['customer_id'])->payment_terms,
                'state' => 'Quotation',
            ]);
            $this->saveLines($so, $data['lines']);

            // Frontend boleh langsung minta status lain, contoh simpan + Confirm sekaligus.
            if (! empty($data['state']) && $data['state'] !== 'Quotation') {
                $this->moveTo($so, $data['state']);
            }

            return $so;
        });

        return response()->json($so->load(self::WITH), 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(SalesOrder::with(self::WITH)->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $data = $request->validate($this->rules(true));

        $so = DB::transaction(function () use ($id, $data) {
            $so = SalesOrder::lockForUpdate()->findOrFail($id);

            if ($so->state === 'Sales Order') {
                // Sales Order yang sudah dikonfirmasi dikunci. Kirim ulang status yang sama boleh (tidak mengubah apa-apa).
                if (array_diff(array_keys($data), ['state']) || ($data['state'] ?? 'Sales Order') !== 'Sales Order') {
                    $this->fail('state', 'Sales Order yang sudah dikonfirmasi tidak bisa diedit lagi.');
                }

                return $so;
            }

            foreach (['customer_id', 'order_date', 'payment_terms'] as $field) {
                if (array_key_exists($field, $data)) {
                    $so->{$field} = $data[$field];
                }
            }
            $so->save();

            if (isset($data['lines'])) {
                $so->lines()->delete();
                $this->saveLines($so, $data['lines']);
            }

            if (! empty($data['state']) && $data['state'] !== $so->state) {
                $this->moveTo($so, $data['state']);
            }

            return $so;
        });

        return response()->json($so->fresh(self::WITH));
    }

    public function destroy(string $id): JsonResponse
    {
        $so = SalesOrder::findOrFail($id);
        if ($so->state === 'Sales Order') {
            return response()->json(['message' => 'Sales Order yang sudah dikonfirmasi tidak bisa dihapus.'], 422);
        }
        $so->delete();

        return response()->json(null, 204);
    }

    /**
     * Pindah status. Boleh maju saja:
     *   Quotation → Quotation Sent → Sales Order
     *   Quotation → Sales Order (Confirm tanpa kirim email, seperti di Odoo)
     */
    private function moveTo(SalesOrder $so, string $state): void
    {
        $from = array_search($so->state, SalesOrder::STATES, true);
        $to = array_search($state, SalesOrder::STATES, true);
        if ($to <= $from) {
            $this->fail('state', "Status tidak bisa mundur dari {$so->state} ke {$state}.");
        }

        if ($state === 'Sales Order') {
            $this->confirm($so);

            return;
        }

        $so->update(['state' => $state]);
    }

    /** Confirm: Quotation menjadi Sales Order dan Delivery dibuat otomatis. */
    private function confirm(SalesOrder $so): void
    {
        if (! $so->lines()->exists()) {
            $this->fail('lines', 'Quotation harus punya minimal 1 produk sebelum di-Confirm.');
        }

        $so->update([
            'state' => 'Sales Order',
            'invoice_status' => 'To Invoice',
            'confirmation_date' => now()->toDateString(),
        ]);

        Delivery::create([
            'reference' => ReferenceGenerator::next('deliveries', 'WH/OUT/'),
            'sales_order_id' => $so->id,
            'customer_id' => $so->customer_id,
            'scheduled_date' => now()->toDateString(),
            'state' => 'Ready',
        ]);
    }

    private function saveLines(SalesOrder $so, array $lines): void
    {
        $prices = Product::whereIn('id', array_column($lines, 'product_id'))->pluck('sales_price', 'id');

        $rows = array_map(fn ($l) => [
            'product_id' => $l['product_id'],
            'quantity' => $l['quantity'],
            // Harga kosong = pakai Sales Price dari data produk
            'unit_price' => $l['unit_price'] ?? $prices[$l['product_id']],
            'tax' => array_key_exists('tax', $l) ? ($l['tax'] ?: null) : OrderTotals::DEFAULT_TAX,
        ], $lines);

        $totals = OrderTotals::calculate($rows);
        $so->lines()->createMany($totals['lines']);
        $so->update([
            'untaxed_amount' => $totals['untaxed_amount'],
            'tax_amount' => $totals['tax_amount'],
            'total_amount' => $totals['total_amount'],
        ]);
    }

    private function rules(bool $updating): array
    {
        return [
            'customer_id' => [$updating ? 'sometimes' : 'required', 'integer', 'exists:customers,id'],
            'order_date' => ['nullable', 'date'],
            'payment_terms' => ['nullable', 'string', 'max:50'],
            'state' => ['sometimes', 'nullable', 'in:'.implode(',', SalesOrder::STATES)],
            'lines' => [$updating ? 'sometimes' : 'required', 'array', 'min:1'],
            'lines.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'lines.*.quantity' => ['required', 'numeric', 'gt:0', 'max:99999999'],
            'lines.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'lines.*.tax' => ['nullable', 'string', 'max:100'],
        ];
    }
}
