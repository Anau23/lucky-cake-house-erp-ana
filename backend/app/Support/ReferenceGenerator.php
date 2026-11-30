<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Membuat nomor dokumen berurutan.
 *   next('purchase_orders', 'P')             => P00001, P00002, ...
 *   next('manufacturing_orders', 'MO/')      => MO/00001
 *   next('invoices', 'INV/2026/')            => INV/2026/00001
 *   next('bills', 'BILL/2026/11/', 4)        => BILL/2026/11/0001
 *
 * Cara kerja: cari nomor terakhir yang awalannya sama, ambil angkanya, tambah 1.
 * Panggil di dalam DB::transaction(), karena lockForUpdate() mengunci baris
 * supaya dua orang yang menyimpan bersamaan tidak mendapat nomor yang sama.
 */
class ReferenceGenerator
{
    public static function next(string $table, string $prefix, int $digits = 5): string
    {
        $last = DB::table($table)
            ->where('reference', 'like', $prefix.'%')
            ->orderByDesc('reference')
            ->lockForUpdate()
            ->value('reference');

        $lastNumber = $last ? (int) substr($last, strlen($prefix)) : 0;

        return $prefix.str_pad((string) ($lastNumber + 1), $digits, '0', STR_PAD_LEFT);
    }
}
