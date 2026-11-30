<?php

namespace App\Models;

use App\Models\Concerns\HasImageUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasImageUrl;

    protected $guarded = ['id'];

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
