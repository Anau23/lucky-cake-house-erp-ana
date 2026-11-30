<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use App\Models\PurchaseOrder;
use App\Support\ReferenceGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 8: Vendor Bill (tagihan dari vendor).
 *   POST /api/bills                  buat Bill Draft dari PO (PO harus Waiting Bills)
 *   POST /api/bills/{id}/post        Draft → Posted, nomor BILL/2026/11/0001
 *   POST /api/bills/{id}/payments    Register Payment → Paid, Amount Due 0
 */
class BillController extends Controller
{
    private const WITH = ['vendor', 'purchaseOrder.lines.material'];

    public function index(Request $request): JsonResponse
    {
        $query = Bill::with(self::WITH)->orderBy('id');
        foreach (['state', 'payment_state'] as $column) {
            if ($value = $request->query($column)) {
                $query->where($column, $value);
            }
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'purchase_order_id' => ['required', 'integer', 'exists:purchase_orders,id'],
            'bill_reference' => ['nullable', 'string', 'max:255'],
            'bill_date' => ['nullable', 'date'],
            'accounting_date' => ['nullable', 'date'],
            'payment_terms' => ['nullable', 'string', 'max:255'],
        ]);

        $bill = DB::transaction(function () use ($data) {
            $po = PurchaseOrder::lockForUpdate()->findOrFail($data['purchase_order_id']);
            if ($po->billing_status !== 'Waiting Bills') {
                $this->fail('purchase_order_id', 'Bill hanya bisa dibuat dari PO yang barangnya sudah diterima (Waiting Bills).');
            }

            $date = $data['bill_date'] ?? now()->toDateString();
            $bill = Bill::create([
                'purchase_order_id' => $po->id,
                'vendor_id' => $po->vendor_id,
                'bill_reference' => $data['bill_reference'] ?? null,
                'bill_date' => $date,
                'accounting_date' => $data['accounting_date'] ?? $date,
                'payment_terms' => $data['payment_terms'] ?? null,
                // Nilai tagihan disalin dari PO, bukan dari frontend
                'untaxed_amount' => $po->untaxed_amount,
                'tax_amount' => $po->tax_amount,
                'total_amount' => $po->total_amount,
                'amount_due' => $po->total_amount,
            ]);
            $po->update(['billing_status' => 'Fully Billed']);

            return $bill;
        });

        return response()->json($bill->load(self::WITH), 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(Bill::with(self::WITH)->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'bill_reference' => ['sometimes', 'nullable', 'string', 'max:255'],
            'bill_date' => ['sometimes', 'nullable', 'date'],
            'accounting_date' => ['sometimes', 'nullable', 'date'],
            'payment_terms' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);

        $bill = Bill::findOrFail($id);
        if ($bill->state !== 'Draft') {
            $this->fail('state', 'Hanya Bill Draft yang bisa diedit.');
        }
        $bill->update($data);

        return response()->json($bill->fresh(self::WITH));
    }

    public function destroy(string $id): JsonResponse
    {
        DB::transaction(function () use ($id) {
            $bill = Bill::lockForUpdate()->findOrFail($id);
            if ($bill->state !== 'Draft') {
                $this->fail('state', 'Hanya Bill Draft yang bisa dihapus.');
            }
            PurchaseOrder::whereKey($bill->purchase_order_id)->update(['billing_status' => 'Waiting Bills']);
            $bill->delete();
        });

        return response()->json(null, 204);
    }

    public function post(string $id): JsonResponse
    {
        $bill = DB::transaction(function () use ($id) {
            $bill = Bill::lockForUpdate()->findOrFail($id);
            if ($bill->state !== 'Draft') {
                $this->fail('state', 'Hanya Bill Draft yang bisa di-Post.');
            }
            // Nomor mengikuti tahun dan bulan tanggal Bill, contoh BILL/2026/11/0001
            $period = ($bill->bill_date ?? now())->format('Y/m');
            $bill->update([
                'reference' => ReferenceGenerator::next('bills', "BILL/{$period}/", 4),
                'state' => 'Posted',
            ]);

            return $bill;
        });

        return response()->json($bill->fresh(self::WITH));
    }

    /** Register Payment. Dicatat sebagai pelunasan penuh (sama seperti di Odoo saat jumlah tidak diubah). */
    public function payments(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'payment_journal' => ['required', 'string', 'max:255'],
            'payment_date' => ['required', 'date'],
            'payment_memo' => ['nullable', 'string', 'max:255'],
            'amount' => ['nullable', 'numeric', 'gt:0'],
        ]);

        $bill = DB::transaction(function () use ($id, $data) {
            $bill = Bill::lockForUpdate()->findOrFail($id);
            if ($bill->state !== 'Posted') {
                $this->fail('state', 'Bill harus di-Post sebelum dibayar.');
            }
            if ($bill->payment_state === 'Paid') {
                $this->fail('payment_state', 'Bill ini sudah lunas.');
            }
            if (isset($data['amount']) && abs((float) $data['amount'] - (float) $bill->amount_due) >= 1) {
                $this->fail('amount', 'Pembayaran sebagian belum didukung. Amount harus sama dengan Amount Due.');
            }

            $bill->update([
                'payment_journal' => $data['payment_journal'],
                'payment_date' => $data['payment_date'],
                'payment_memo' => $data['payment_memo'] ?? $bill->reference,
                'amount_due' => 0,
                'payment_state' => 'Paid',
            ]);

            return $bill;
        });

        return response()->json($bill->fresh(self::WITH));
    }
}
