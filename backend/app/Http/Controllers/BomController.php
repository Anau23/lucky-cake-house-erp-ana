<?php

namespace App\Http\Controllers;

use App\Models\Bom;
use App\Support\ReferenceGenerator;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Tugas 4: Bill of Materials (resep produk).
 * Satu request menyimpan kepala BoM + semua barisnya sekaligus:
 *   { "product_id": 1, "quantity": 1, "bom_type": "...", "lines": [ { "material_id": 1, "quantity": 0.3 }, ... ] }
 */
class BomController extends Controller
{
    private const WITH = ['product', 'lines.material'];

    public function index(): JsonResponse
    {
        return response()->json(Bom::with(self::WITH)->orderBy('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(null));

        // transaction: kalau salah satu baris gagal disimpan, kepala BoM juga dibatalkan.
        $bom = DB::transaction(function () use ($data) {
            $bom = Bom::create([
                'reference' => $data['reference'] ?? ReferenceGenerator::next('boms', 'BOM/'),
                'product_id' => $data['product_id'],
                'quantity' => $data['quantity'],
                'bom_type' => $data['bom_type'] ?? 'Manufacture this product',
            ]);
            $bom->lines()->createMany($data['lines']);

            return $bom;
        });

        return response()->json($bom->load(self::WITH), 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(Bom::with(self::WITH)->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $bom = Bom::findOrFail($id);
        $data = $request->validate($this->rules($bom));

        DB::transaction(function () use ($bom, $data) {
            $bom->update([
                'reference' => $data['reference'] ?? $bom->reference,
                'product_id' => $data['product_id'],
                'quantity' => $data['quantity'],
                'bom_type' => $data['bom_type'] ?? $bom->bom_type,
            ]);
            // Cara paling sederhana mengganti isi resep: hapus semua baris lama, simpan baris baru.
            $bom->lines()->delete();
            $bom->lines()->createMany($data['lines']);
        });

        return response()->json($bom->fresh(self::WITH));
    }

    public function destroy(string $id): JsonResponse
    {
        try {
            Bom::findOrFail($id)->delete();
        } catch (QueryException) {
            return response()->json(['message' => 'BoM tidak bisa dihapus karena sudah dipakai Manufacturing Order.'], 409);
        }

        return response()->json(null, 204);
    }

    private function rules(?Bom $bom): array
    {
        return [
            'reference' => ['nullable', 'string', 'max:50', Rule::unique('boms', 'reference')->ignore($bom?->id)],
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'bom_type' => ['nullable', 'string', 'max:50'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.material_id' => ['required', 'integer', 'distinct', 'exists:materials,id'],
            'lines.*.quantity' => ['required', 'numeric', 'gt:0'],
        ];
    }
}
