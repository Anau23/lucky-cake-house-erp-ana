<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Delivery extends Model
{
    protected $guarded = ['id'];

    /**
     * Nilai awal, sama dengan default() di migration.
     * Tanpa ini, model yang baru dibuat dengan create() tidak tahu nilai default
     * dari database, sehingga JSON yang dikirim balik berisi null.
     */
    protected $attributes = ['state' => 'Ready'];

    protected function casts(): array
    {
        return [
            'scheduled_date' => 'date:Y-m-d',
            'effective_date' => 'date:Y-m-d',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class);
    }
}
