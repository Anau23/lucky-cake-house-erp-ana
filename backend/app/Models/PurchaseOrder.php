<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PurchaseOrder extends Model
{
    public const STATES = ['RFQ', 'RFQ Sent', 'Purchase Order'];

    protected $guarded = ['id'];

    /**
     * Nilai awal, sama dengan default() di migration.
     * Tanpa ini, model yang baru dibuat dengan create() tidak tahu nilai default
     * dari database, sehingga JSON yang dikirim balik berisi null.
     */
    protected $attributes = ['state' => 'RFQ', 'billing_status' => 'Nothing to Bill'];

    protected function casts(): array
    {
        return [
            'order_date' => 'date:Y-m-d',
            'confirmation_date' => 'date:Y-m-d',
            'receipt_date' => 'date:Y-m-d',
            'untaxed_amount' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
        ];
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function lines(): HasMany
    {
        return $this->hasMany(PurchaseOrderLine::class);
    }

    public function bill(): HasOne
    {
        return $this->hasOne(Bill::class);
    }
}
