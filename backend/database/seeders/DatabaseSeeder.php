<?php

namespace Database\Seeders;

use App\Models\Bom;
use App\Models\Customer;
use App\Models\Delivery;
use App\Models\Invoice;
use App\Models\Material;
use App\Models\Product;
use App\Models\SalesOrder;
use App\Models\Vendor;
use App\Support\OrderTotals;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Data awal PT Lucky Cake House, disamakan dengan Odoo kelompok dan prototype frontend.
 * Jalankan: php artisan migrate:fresh --seed
 *
 * Isi:
 *   - 11 vendor, 3 produk, 15 bahan baku, 3 BoM, 5 customer
 *   - S00002 (Toko Roti Bahagia) dan S00003 (Bayu bin Jaya): sudah dikirim dan dibayar,
 *     jadi Quotation baru mulai dari S00004, sama dengan Odoo.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->seedVendors();
        $this->seedProducts();
        $this->seedMaterials();
        $this->seedBoms();
        $this->seedCustomers();

        // Stok produk awal 100. Setelah S00002 (5 per produk) jadi 95, setelah S00003 Chocolate Cake jadi 94.
        $this->seedPaidOrder('S00002', 'WH/OUT/00002', 'INV/2026/00001', 'Toko Roti Bahagia', ['FG-001' => 5, 'FG-002' => 5, 'FG-003' => 5]);
        $this->seedPaidOrder('S00003', 'WH/OUT/00003', 'INV/2026/00002', 'Bayu bin Jaya', ['FG-001' => 1]);
    }

    private function seedVendors(): void
    {
        // [nama, tipe, alamat, kota, telepon, email]
        $vendors = [
            ['PT Sumber Bahan Bakery', 'Company', 'Jl. Raya Sawojajar No. 12', 'Malang', '(0341) 555-0101', 'sumberbahan@example.com'],
            ['PT Manis Gula Indah', 'Company', 'Jl. Brawijaya No. 45', 'Kediri', '(0354) 555-0102', 'manisgula@example.com'],
            ['CV Ternak Sejahtera', 'Company', 'Jl. Anggrek No. 8', 'Blitar', '(0342) 555-0103', 'ternaksejahtera@example.com'],
            ['CV Mitra Dairy & Ingredients', 'Company', 'Jl. Soekarno Hatta No. 21', 'Malang', '(0341) 555-0104', 'mitradairy@example.com'],
            ['CV Kakao Nusantara', 'Company', 'Jl. Rungkut Industri No. 3', 'Surabaya', '(031) 555-0105', 'kakaonusantara@example.com'],
            ['Toko Sinar Bahan Kue', 'Company', 'Jl. Kawi No. 17', 'Malang', '(0341) 555-0106', 'sinarbahankue@example.com'],
            ['CV Aroma Vanila', 'Company', 'Jl. Kenjeran No. 56', 'Surabaya', '(031) 555-0107', 'aromavanila@example.com'],
            ['PT Ragi Mekar', 'Company', 'Jl. Raya Waru No. 9', 'Sidoarjo', '(031) 555-0108', 'ragimekar@example.com'],
            ['Anthony Morgan', 'Individual', 'Jl. Gajayana No. 30', 'Malang', '(0341) 555-0109', 'morgananthony@example.com'],
            ['Brechmans Jaya', 'Individual', 'Jl. Bunga Merak No. 5', 'Malang', '(0341) 555-0110', 'brechmansjaya@example.com'],
        ];

        foreach ($vendors as [$name, $type, $street, $city, $phone, $email]) {
            Vendor::create([
                'name' => $name, 'vendor_type' => $type, 'street' => $street, 'city' => $city,
                'state' => 'Jawa Timur', 'country' => 'Indonesia', 'phone' => $phone, 'email' => $email,
            ]);
        }

        // Kontak orang dari PT Sumber Bahan Bakery
        Vendor::create([
            'name' => 'Anna Lee', 'vendor_type' => 'Individual',
            'parent_id' => Vendor::where('name', 'PT Sumber Bahan Bakery')->value('id'),
            'street' => 'Jl. Raya Sawojajar No. 12', 'city' => 'Malang', 'state' => 'Jawa Timur', 'country' => 'Indonesia',
            'phone' => '(0341) 555-0111', 'email' => 'anna.lee@example.com',
        ]);
    }

    private function seedProducts(): void
    {
        // [kode, nama, kategori, harga jual, file gambar]
        $products = [
            ['FG-001', 'Chocolate Cake', 'Cake', 45000, 'chocolate-cake.jpg'],
            ['FG-002', 'Butter Croissant', 'Pastry', 25000, 'butter-croissant.jpg'],
            ['FG-003', 'Milk Bread', 'Bread', 15000, 'milk-bread.jpg'],
        ];

        foreach ($products as [$reference, $name, $category, $price, $image]) {
            // Salin gambar contoh ke storage/app/public/products
            $path = "products/{$image}";
            Storage::disk('public')->put($path, file_get_contents(__DIR__."/images/{$image}"));

            Product::create([
                'reference' => $reference, 'name' => $name, 'category' => $category, 'unit' => 'Units',
                'qty_on_hand' => 100, 'sales_price' => $price, 'image_path' => $path,
            ]);
        }
    }

    private function seedMaterials(): void
    {
        // [kode, nama, satuan, cost, stok, vendor]
        $materials = [
            ['RM-001', 'Tepung Terigu', 'kg', 14000, 8, 'PT Sumber Bahan Bakery'],
            ['RM-002', 'Gula Pasir', 'kg', 17500, 9, 'PT Manis Gula Indah'],
            ['RM-003', 'Telur', 'pcs', 2500, 50, 'CV Ternak Sejahtera'],
            ['RM-004', 'Butter', 'kg', 180000, 6.5, 'CV Mitra Dairy & Ingredients'],
            ['RM-005', 'Cocoa Powder', 'kg', 100000, 6.5, 'CV Kakao Nusantara'],
            ['RM-006', 'Susu', 'L', 25000, 9, 'CV Mitra Dairy & Ingredients'],
            ['RM-007', 'Baking Powder', 'kg', 80000, 1.2, 'Toko Sinar Bahan Kue'],
            ['RM-008', 'Baking Soda', 'kg', 60000, 0.6, 'Toko Sinar Bahan Kue'],
            ['RM-009', 'Vanilla Extract', 'L', 300000, 1.6, 'CV Aroma Vanila'],
            ['RM-010', 'Whipping Cream', 'L', 75000, 11, 'CV Mitra Dairy & Ingredients'],
            ['RM-011', 'Ragi', 'kg', 70000, 2.5, 'PT Ragi Mekar'],
            ['RM-012', 'Garam', 'kg', 12000, 4.65, 'Anthony Morgan'],
            ['RM-013', 'Air', 'L', 5000, 493.5, null], // Internal Source, tanpa vendor
            ['RM-014', 'Milk Powder', 'kg', 90000, 4, 'Brechmans Jaya'],
            ['RM-015', 'Bread Improver', 'kg', 65000, 2.7, 'PT Ragi Mekar'],
        ];

        foreach ($materials as [$reference, $name, $unit, $cost, $stock, $vendor]) {
            Material::create([
                'reference' => $reference, 'name' => $name, 'unit' => $unit, 'cost' => $cost, 'qty_on_hand' => $stock,
                'vendor_id' => $vendor ? Vendor::where('name', $vendor)->value('id') : null,
            ]);
        }
    }

    private function seedBoms(): void
    {
        // Takaran untuk 1 produk (lihat Notion Tugas 4)
        $boms = [
            'FG-001' => ['RM-001' => 0.3, 'RM-002' => 0.15, 'RM-003' => 1, 'RM-004' => 0.04, 'RM-006' => 0.1, 'RM-005' => 0.025, 'RM-007' => 0.008, 'RM-008' => 0.004, 'RM-009' => 0.004, 'RM-010' => 0.02],
            'FG-002' => ['RM-001' => 0.12, 'RM-002' => 0.015, 'RM-003' => 0.5, 'RM-004' => 0.05, 'RM-006' => 0.04, 'RM-011' => 0.003, 'RM-012' => 0.002, 'RM-013' => 0.03, 'RM-014' => 0.005, 'RM-015' => 0.002],
            'FG-003' => ['RM-001' => 0.1, 'RM-002' => 0.015, 'RM-003' => 0.5, 'RM-004' => 0.015, 'RM-006' => 0.04, 'RM-011' => 0.002, 'RM-012' => 0.0015, 'RM-013' => 0.025, 'RM-014' => 0.005, 'RM-015' => 0.001],
        ];

        $n = 0;
        foreach ($boms as $productRef => $lines) {
            $bom = Bom::create([
                'reference' => sprintf('BOM/%05d', ++$n),
                'product_id' => Product::where('reference', $productRef)->value('id'),
                'quantity' => 1,
            ]);
            foreach ($lines as $materialRef => $qty) {
                $bom->lines()->create(['material_id' => Material::where('reference', $materialRef)->value('id'), 'quantity' => $qty]);
            }
        }
    }

    private function seedCustomers(): void
    {
        // [nama, tipe, alamat, kode pos, telepon, email, tags, payment terms, catatan]
        $customers = [
            ['Toko Roti Bahagia', 'Company', 'Jl. Ijen No. 25', '65119', '(0341) 555-0201 / 0812-3456-0201', 'tokorotibahagia@example.com', 'Toko Roti', 'Immediate Payment', 'Pelanggan toko roti, pesan rutin tiap minggu.'],
            ['Kafe Kopi Senja', 'Company', 'Jl. Soekarno Hatta No. 8', '65141', '(0341) 555-0202 / 0812-3456-0202', 'kafekopisenja@example.com', 'Kafe', 'Immediate Payment', 'Kafe, pesan croissant dan cake untuk menu harian.'],
            ['CV Catering Berkah Rasa', 'Company', 'Jl. Sulfat No. 14', '65123', '(0341) 555-0203 / 0812-3456-0203', 'berkahrasa@example.com', 'Catering', '15 Days', 'Catering acara, pesanan dalam jumlah besar.'],
            ['Bayu bin Jaya', 'Individual', 'Jl. Bunga Kumis Kucing No. 7', '65142', '+62 812-3456-0204', 'bayu.binjaya@example.com', 'Pelanggan Perorangan', 'Immediate Payment', 'Pelanggan perorangan.'],
            ['Samuel Ace', 'Individual', 'Jl. Kawi Atas No. 3', '65116', '+62 813-4567-0205', 'samuel.ace@example.com', 'Reseller', 'Immediate Payment', 'Reseller, menjual kembali produk.'],
        ];

        foreach ($customers as [$name, $type, $street, $zip, $phone, $email, $tags, $terms, $notes]) {
            Customer::create([
                'name' => $name, 'customer_type' => $type, 'street' => $street, 'city' => 'Malang', 'state' => 'Jawa Timur',
                'zip' => $zip, 'phone' => $phone, 'email' => $email, 'tags' => $tags, 'payment_terms' => $terms, 'internal_notes' => $notes,
            ]);
        }
    }

    /** Sales Order yang sudah lengkap: Confirm, Delivery Done, Invoice Posted dan Paid. */
    private function seedPaidOrder(string $soRef, string $outRef, string $invRef, string $customerName, array $items): void
    {
        $customer = Customer::where('name', $customerName)->firstOrFail();
        $today = now()->toDateString();

        $rows = [];
        foreach ($items as $productRef => $qty) {
            $product = Product::where('reference', $productRef)->firstOrFail();
            $rows[] = ['product_id' => $product->id, 'quantity' => $qty, 'unit_price' => $product->sales_price, 'tax' => OrderTotals::DEFAULT_TAX];
        }
        $totals = OrderTotals::calculate($rows);

        $so = SalesOrder::create([
            'reference' => $soRef, 'customer_id' => $customer->id, 'order_date' => $today, 'payment_terms' => $customer->payment_terms,
            'state' => 'Sales Order', 'invoice_status' => 'Fully Invoiced', 'confirmation_date' => $today,
            'untaxed_amount' => $totals['untaxed_amount'], 'tax_amount' => $totals['tax_amount'], 'total_amount' => $totals['total_amount'],
        ]);
        $so->lines()->createMany($totals['lines']);

        Delivery::create([
            'reference' => $outRef, 'sales_order_id' => $so->id, 'customer_id' => $customer->id,
            'scheduled_date' => $today, 'effective_date' => $today, 'state' => 'Done',
        ]);
        foreach ($items as $productRef => $qty) {
            Product::where('reference', $productRef)->decrement('qty_on_hand', $qty);
        }

        Invoice::create([
            'reference' => $invRef, 'sales_order_id' => $so->id, 'customer_id' => $customer->id, 'invoice_date' => $today,
            'payment_terms' => $so->payment_terms, 'state' => 'Posted', 'payment_state' => 'Paid',
            'untaxed_amount' => $so->untaxed_amount, 'tax_amount' => $so->tax_amount, 'total_amount' => $so->total_amount, 'amount_due' => 0,
            'payment_journal' => 'Cash', 'payment_date' => $today, 'payment_memo' => $invRef,
        ]);
    }
}
