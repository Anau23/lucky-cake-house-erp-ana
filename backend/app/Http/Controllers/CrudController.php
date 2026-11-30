<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\HandlesImages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

/**
 * Dasar CRUD (Create, Read, Update, Delete) untuk data master yang punya gambar:
 * Product, Material, Vendor, dan Customer.
 *
 * Controller turunan cukup mengisi: model apa, folder gambar, dan aturan validasi.
 * Fungsi index/store/show/update/destroy di bawah dipakai bersama.
 *
 *   GET    /api/products          index()    daftar (bisa ?search=cake&status=Active)
 *   POST   /api/products          store()    tambah
 *   GET    /api/products/{id}     show()     detail
 *   PUT    /api/products/{id}     update()   ubah (boleh kirim sebagian field)
 *   DELETE /api/products/{id}     destroy()  hapus
 */
abstract class CrudController extends Controller
{
    use HandlesImages;

    /** @return class-string<Model> */
    abstract protected function modelClass(): string;

    /** Folder penyimpanan gambar, contoh "products" → storage/app/public/products. */
    abstract protected function imageDir(): string;

    /** Aturan validasi. $record = null saat tambah baru, berisi data lama saat update. */
    abstract protected function rules(?Model $record): array;

    /** Kolom yang dicari oleh ?search=. */
    protected function searchable(): array
    {
        return ['name'];
    }

    /** Kolom yang bisa difilter persis, contoh ?status=Active. */
    protected function filterable(): array
    {
        return ['status'];
    }

    /** Relasi yang ikut dikirim, contoh Material ikut membawa data vendor-nya. */
    protected function relations(): array
    {
        return [];
    }

    /** "required" saat tambah, "sometimes|required" saat update. */
    protected function required(?Model $record): array
    {
        return $record ? ['sometimes', 'required'] : ['required'];
    }

    public function index(Request $request): JsonResponse
    {
        $query = ($this->modelClass())::with($this->relations())->orderBy('id');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                foreach ($this->searchable() as $column) {
                    $q->orWhere($column, 'like', "%{$search}%");
                }
            });
        }

        foreach ($this->filterable() as $column) {
            if ($value = $request->query($column)) {
                $query->where($column, $value);
            }
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request, null);

        $path = $this->resolveImagePath($request, $this->imageDir(), null);
        if ($path !== false) {
            $data['image_path'] = $path;
        }

        $record = ($this->modelClass())::create($data);

        return response()->json($record->fresh($this->relations()), 201); // 201 = Created
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(($this->modelClass())::with($this->relations())->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $record = ($this->modelClass())::findOrFail($id);
        $data = $this->validated($request, $record);

        $path = $this->resolveImagePath($request, $this->imageDir(), $record->image_path);
        if ($path !== false) {
            $data['image_path'] = $path;
        }

        $record->update($data);

        return response()->json($record->fresh($this->relations()));
    }

    public function destroy(string $id): JsonResponse
    {
        $record = ($this->modelClass())::findOrFail($id);

        try {
            $record->delete();
        } catch (QueryException) {
            // Foreign key menolak: data masih dipakai (contoh: produk sudah punya BoM).
            return response()->json(['message' => 'Data tidak bisa dihapus karena masih dipakai data lain.'], 409);
        }

        $this->deleteImage($record->image_path);

        return response()->json(null, 204); // 204 = berhasil, tanpa isi
    }

    /** Kolom yang punya default di database. Kalau frontend mengirim null, nilai default yang dipakai. */
    protected function defaulted(): array
    {
        return [];
    }

    /**
     * Validasi input, lalu buang field yang bukan kolom tabel (image, remove_image)
     * dan nilai null untuk kolom yang punya default (lihat defaulted()).
     */
    private function validated(Request $request, ?Model $record): array
    {
        $data = Arr::except($request->validate($this->rules($record)), ['image', 'remove_image']);

        foreach ($this->defaulted() as $column) {
            if (array_key_exists($column, $data) && $data[$column] === null) {
                unset($data[$column]);
            }
        }

        return $data;
    }
}
