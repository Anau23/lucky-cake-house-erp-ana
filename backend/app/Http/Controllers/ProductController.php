<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

/** Tugas 2 dan 3: Form Produk. */
class ProductController extends CrudController
{
    protected function modelClass(): string
    {
        return Product::class;
    }

    protected function imageDir(): string
    {
        return 'products';
    }

    protected function searchable(): array
    {
        return ['name', 'reference', 'category'];
    }

    protected function defaulted(): array
    {
        return ['product_type', 'track_inventory', 'unit', 'qty_on_hand', 'sales_price', 'status'];
    }

    protected function rules(?Model $record): array
    {
        return [
            // unique: kode FG-001 tidak boleh dipakai dua produk. ignore(): saat update, abaikan produk ini sendiri.
            'reference' => [...$this->required($record), 'string', 'max:50', Rule::unique('products', 'reference')->ignore($record?->id)],
            'name' => [...$this->required($record), 'string', 'max:255'],
            'product_type' => ['nullable', 'string', 'max:50'],
            'track_inventory' => ['nullable', 'boolean'],
            'category' => ['nullable', 'string', 'max:100'],
            'unit' => ['nullable', 'string', 'max:20'],
            'qty_on_hand' => ['nullable', 'numeric', 'min:0', 'max:99999999'],
            'sales_price' => ['nullable', 'numeric', 'min:0'],
            'status' => ['nullable', Rule::in(['Active', 'Inactive'])],
            'internal_notes' => ['nullable', 'string'],
        ];
    }
}
