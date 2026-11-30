<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Support\Facades\Storage;

/**
 * Menambahkan field image_url ke JSON.
 * Di database yang disimpan hanya image_path (contoh: products/abc.jpg),
 * frontend butuh alamat lengkap (contoh: http://127.0.0.1:8000/storage/products/abc.jpg).
 */
trait HasImageUrl
{
    public function initializeHasImageUrl(): void
    {
        $this->append('image_url');
        $this->makeHidden('image_path');
    }

    protected function imageUrl(): Attribute
    {
        return Attribute::get(
            fn () => $this->image_path ? Storage::disk('public')->url($this->image_path) : null
        );
    }
}
