<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\SalesOrder;
use App\Support\ReferenceGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Tugas 10 dan 11: Customer Invoice dan pembayarannya.
 *   POST /api/invoices                   Create Invoice (Regular invoice) dari Sales Order → Draft
 *   POST /api/invoices/{id}/confirm      Draft → Posted, nomor INV/2026/00001
 *   POST /api/invoices/{id}/payments     Pay (Register Payment) → Paid, Amount Due 0
 *
 * Alurnya sengaja dibuat sama dengan Vendor Bill (BillController), bedanya:
 *   Bill    = kita membayar vendor (uang keluar)
 *   Invoice = customer membayar kita (uang masuk)
 */
class InvoiceController extends Controller
{
    private const WITH = ['customer', 'salesOrder.lines.product', 'salesOrder.customer', 'salesOrder.delivery'];

    public function index(Request $request): JsonResponse
    {
        $query = Invoice::with(self::WITH)->orderBy('id');
        foreach (['state', 'payment_state', 'customer_id'] as $column) {
            if ($value = $request->query($column)) {
                $query->where($column, $value);
            }
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'sales_order_id' => ['required', 'integer', 'exists:sales_orders,id'],
            'invoice_date' => ['nullable', 'date'],
        ]);

        $invoice = DB::transaction(function () use ($data) {
            $so = SalesOrder::lockForUpdate()->findOrFail($data['sales_order_id']);
            if ($so->state !== 'Sales Order') {
                $this->fail('sales_order_id', 'Invoice hanya bisa dibuat dari Sales Order yang sudah di-Confirm.');
            }
            if ($so->invoice_status !== 'To Invoice') {
                $this->fail('sales_order_id', 'Sales Order ini sudah dibuatkan invoice.');
            }

            $invoice = Invoice::create([
                'sales_order_id' => $so->id,
                'customer_id' => $so->customer_id,
                'invoice_date' => $data['invoice_date'] ?? now()->toDateString(),
                'payment_terms' => $so->payment_terms,
                // Nilai tagihan disalin dari Sales Order
                'untaxed_amount' => $so->untaxed_amount,
                'tax_amount' => $so->tax_amount,
                'total_amount' => $so->total_amount,
                'amount_due' => $so->total_amount,
            ]);
            $so->update(['invoice_status' => 'Fully Invoiced']);

            return $invoice;
        });

        return response()->json($invoice->load(self::WITH), 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(Invoice::with(self::WITH)->findOrFail($id));
    }

    /** Hapus invoice Draft. Sales Order kembali ke To Invoice. */
    public function destroy(string $id): JsonResponse
    {
        DB::transaction(function () use ($id) {
            $invoice = Invoice::lockForUpdate()->findOrFail($id);
            if ($invoice->state !== 'Draft') {
                $this->fail('state', 'Hanya invoice Draft yang bisa dihapus.');
            }
            SalesOrder::whereKey($invoice->sales_order_id)->update(['invoice_status' => 'To Invoice']);
            $invoice->delete();
        });

        return response()->json(null, 204);
    }

    public function confirm(string $id): JsonResponse
    {
        $invoice = DB::transaction(function () use ($id) {
            $invoice = Invoice::lockForUpdate()->findOrFail($id);
            if ($invoice->state !== 'Draft') {
                $this->fail('state', 'Hanya invoice Draft yang bisa di-Confirm.');
            }
            $year = ($invoice->invoice_date ?? now())->format('Y');
            $invoice->update([
                'reference' => ReferenceGenerator::next('invoices', "INV/{$year}/"),
                'state' => 'Posted',
            ]);

            return $invoice;
        });

        return response()->json($invoice->fresh(self::WITH));
    }

    /**
     * Tugas 11: Pay (di soal disebut Register Payment).
     * Input sama dengan dialog Pay di Odoo: Journal, Amount, Payment Date, Memo.
     */
    public function payments(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'payment_journal' => ['required', 'string', 'max:255'],
            'payment_date' => ['required', 'date'],
            'payment_memo' => ['nullable', 'string', 'max:255'],
            'amount' => ['nullable', 'numeric', 'gt:0'],
        ]);

        $invoice = DB::transaction(function () use ($id, $data) {
            $invoice = Invoice::lockForUpdate()->findOrFail($id);
            if ($invoice->state !== 'Posted') {
                $this->fail('state', 'Invoice harus di-Confirm (Posted) sebelum dibayar.');
            }
            if ($invoice->payment_state === 'Paid') {
                $this->fail('payment_state', 'Invoice ini sudah lunas.');
            }
            if (isset($data['amount']) && abs((float) $data['amount'] - (float) $invoice->amount_due) >= 1) {
                $this->fail('amount', 'Pembayaran sebagian belum didukung. Amount harus sama dengan Amount Due.');
            }

            $invoice->update([
                'payment_journal' => $data['payment_journal'],
                'payment_date' => $data['payment_date'],
                'payment_memo' => $data['payment_memo'] ?? $invoice->reference,
                'amount_due' => 0,
                'payment_state' => 'Paid',
            ]);

            return $invoice;
        });

        return response()->json($invoice->fresh(self::WITH));
    }
}
