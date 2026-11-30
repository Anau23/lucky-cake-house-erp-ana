<?php

namespace App\Models;

use App\Models\Concerns\HasImageUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vendor extends Model
{
    use HasImageUrl;

    // Semua kolom boleh diisi lewat create()/update(), kecuali id.
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['is_pkp' => 'boolean'];
    }

    /** Company induk (untuk vendor Individual yang menjadi kontak sebuah Company). */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(Vendor::class, 'parent_id');
    }

    public function materials(): HasMany
    {
        return $this->hasMany(Material::class);
    }
}
