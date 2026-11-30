<?php

namespace App\Http\Controllers;

use App\Models\Material;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

/** Tugas 3: Form Bahan Baku. */
class MaterialController extends CrudController
{
    protected function modelClass(): string
    {
        return Material::class;
    }

    protected function imageDir(): string
    {
        return 'materials';
    }

    protected function searchable(): array
    {
        return ['name', 'reference'];
    }

    protected function filterable(): array
    {
        return ['status', 'vendor_id'];
    }

    protected function relations(): array
    {
        return ['vendor'];
    }

    protected function defaulted(): array
    {
        return ['product_type', 'track_inventory', 'unit', 'qty_on_hand', 'cost', 'status'];
    }

    protected function rules(?Model $record): array
    {
        return [
            'reference' => [...$this->required($record), 'string', 'max:50', Rule::unique('materials', 'reference')->ignore($record?->id)],
            'name' => [...$this->required($record), 'string', 'max:255'],
            'product_type' => ['nullable', 'string', 'max:50'],
            'track_inventory' => ['nullable', 'boolean'],
            'unit' => ['nullable', 'string', 'max:20'],
            'qty_on_hand' => ['nullable', 'numeric', 'min:0', 'max:99999999'],
            'cost' => ['nullable', 'numeric', 'min:0'],
            'vendor_id' => ['nullable', 'integer', 'exists:vendors,id'], // null = Internal Source
            'status' => ['nullable', Rule::in(['Active', 'Inactive'])],
            'internal_notes' => ['nullable', 'string'],
        ];
    }
}
