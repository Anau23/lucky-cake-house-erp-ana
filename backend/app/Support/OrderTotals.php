<?php

namespace App\Support;

/**
 * Menghitung subtotal, pajak, dan total untuk baris pembelian (PO) dan penjualan (Sales Order).
 *
 * Pajak "12% (Non-Luxury Good)" di Odoo dihitung dari DPP 11/12:
 *   pajak = subtotal x 11/12 x 12%   (hasilnya sama dengan 11% dari subtotal)
 *
 * Contoh S00004: 10 Chocolate Cake x Rp45.000
 *   subtotal = 450.000
 *   pajak    = 450.000 x 11/12 x 12% = 49.500
 *   total    = 499.500
 */
class OrderTotals
{
    public const DEFAULT_TAX = '12% (Non-Luxury Good)';

    /**
     * @param  array<int, array{quantity: float|string, unit_price: float|string, tax?: string|null}>  $lines
     * @return array{lines: array, untaxed_amount: float, tax_amount: float, total_amount: float}
     */
    public static function calculate(array $lines): array
    {
        $untaxed = 0.0;
        $taxAmount = 0.0;

        foreach ($lines as $i => $line) {
            $subtotal = round((float) $line['quantity'] * (float) $line['unit_price'], 2);
            $lines[$i]['subtotal'] = $subtotal;

            $untaxed += $subtotal;
            if (! empty($line['tax'])) {
                $taxAmount += $subtotal * 11 / 12 * 0.12;
            }
        }

        $taxAmount = round($taxAmount, 2);

        return [
            'lines' => $lines,
            'untaxed_amount' => round($untaxed, 2),
            'tax_amount' => $taxAmount,
            'total_amount' => round($untaxed + $taxAmount, 2),
        ];
    }
}
