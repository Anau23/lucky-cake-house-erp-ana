<?php

namespace App\Models;

use App\Models\Concerns\HasImageUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Customer extends Model
{
    use HasImageUrl;

    protected $guarded = ['id'];

    /**
     * Nilai awal, sama dengan default() di migration.
     * Tanpa ini, model yang baru dibuat dengan create() tidak tahu nilai default
     * dari database, sehingga JSON yang dikirim balik berisi null.
     */
    protected $attributes = ['customer_type' => 'Company', 'country' => 'Indonesia', 'payment_terms' => 'Immediate Payment', 'status' => 'Active'];

    public function salesOrders(): HasMany
    {
        return $this->hasMany(SalesOrder::class);
    }
}
