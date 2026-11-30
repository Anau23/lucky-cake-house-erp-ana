<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Upload gambar untuk Product, Material, Vendor, dan Customer.
 *
 * Frontend mengirim gambar dalam bentuk teks "data URL" di dalam JSON, contoh:
 *   "image": "data:image/png;base64,iVBORw0KGgo..."
 * Backend juga menerima file biasa (multipart/form-data), misalnya saat dites dari Postman.
 *
 * Aturan: PNG, JPG, atau WEBP, maksimal 2 MB.
 */
trait HandlesImages
{
    private const IMAGE_TYPES = ['png' => 'png', 'jpeg' => 'jpg', 'jpg' => 'jpg', 'webp' => 'webp'];

    private const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

    /**
     * Mengembalikan image_path baru, null (gambar dihapus), atau false (gambar tidak berubah).
     */
    protected function resolveImagePath(Request $request, string $dir, ?string $currentPath): string|null|false
    {
        // 1) File biasa (multipart)
        if ($request->hasFile('image')) {
            $request->validate(['image' => ['file', 'mimes:png,jpg,jpeg,webp', 'max:2048']]);
            $this->deleteImage($currentPath);

            return $request->file('image')->store($dir, 'public');
        }

        // 2) Data URL dari frontend
        $image = $request->input('image');
        if (is_string($image) && str_starts_with($image, 'data:image/')) {
            $this->deleteImage($currentPath);

            return $this->storeDataUrl($image, $dir);
        }

        // 3) Minta gambar dihapus
        if ($request->boolean('remove_image')) {
            $this->deleteImage($currentPath);

            return null;
        }

        return false;
    }

    protected function deleteImage(?string $path): void
    {
        if ($path) {
            Storage::disk('public')->delete($path);
        }
    }

    private function storeDataUrl(string $dataUrl, string $dir): string
    {
        if (! preg_match('#^data:image/(png|jpe?g|webp);base64,(.+)$#s', $dataUrl, $m)) {
            throw ValidationException::withMessages(['image' => ['Gambar harus PNG, JPG, atau WEBP.']]);
        }

        $bytes = base64_decode($m[2], true);
        if ($bytes === false) {
            throw ValidationException::withMessages(['image' => ['Data gambar rusak.']]);
        }
        if (strlen($bytes) > self::IMAGE_MAX_BYTES) {
            throw ValidationException::withMessages(['image' => ['Ukuran gambar maksimal 2 MB.']]);
        }

        $path = $dir.'/'.Str::random(32).'.'.self::IMAGE_TYPES[$m[1]];
        Storage::disk('public')->put($path, $bytes);

        return $path;
    }
}
