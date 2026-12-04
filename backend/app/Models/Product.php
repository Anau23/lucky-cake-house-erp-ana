<?php

namespace App\Models;

use App\Models\Concerns\HasImageUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasImageUrl;

    protected $guarded = ['id'];

    /**
     * Nilai awal, sama dengan default() di migration.
     * Tanpa ini, model yang baru dibuat dengan create() tidak tahu nilai default
     * dari database, sehingga JSON yang dikirim balik berisi null.
     */
    protected $attributes = ['product_type' => 'Goods', 'track_inventory' => true, 'unit' => 'Units', 'status' => 'Active'];

    // decimal:4 artinya angka dikirim ke frontend sebagai teks dengan 4 angka di belakang koma, contoh "95.0000".
    protected function casts(): array
    {
        return [
            'track_inventory' => 'boolean',
            'qty_on_hand' => 'decimal:4',
            'sales_price' => 'decimal:2',
        ];
    }

    public function boms(): HasMany
    {
        return $this->hasMany(Bom::class);
    }
}
