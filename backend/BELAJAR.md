# Panduan belajar backend Laravel

Dokumen ini menjelaskan isi folder `backend/` dan urutan membacanya.

## 1. Gambaran besar: apa yang terjadi saat tombol Save diklik?

Contoh: kamu klik **Save** di Form Produk.

```
1. React          api.products.create({ reference: 'FG-004', name: 'Cheese Cake', ... })
2. HTTP           POST http://127.0.0.1:8000/api/products   (isi: JSON)
3. routes/api.php Route::apiResource('products', ProductController::class)  → cari controller
4. Controller     ProductController::store()  → validasi input (rules)
5. Model          Product::create($data)      → Laravel membuat perintah SQL INSERT
6. MySQL          baris baru di tabel products
7. Response       JSON produk yang baru, status 201
8. React          menampilkan "Produk tersimpan"
```

Kalau validasi gagal (contoh: kode FG-001 sudah dipakai), langkah 5 sampai 6 tidak terjadi.
Laravel langsung mengirim status **422** beserta pesan error, dan React menampilkannya.

## 2. Folder yang perlu kamu tahu

| Folder / file | Isinya | Analogi |
| --- | --- | --- |
| `database/migrations/` | Rancangan tabel (kolom, tipe, relasi) | Gambar denah bangunan |
| `database/seeders/DatabaseSeeder.php` | Data awal | Perabot pertama yang dimasukkan |
| `app/Models/` | Satu class per tabel + relasinya | "Wakil" tabel di kode PHP |
| `app/Http/Controllers/` | Logika: validasi, aturan bisnis, simpan | Petugas yang mengerjakan permintaan |
| `routes/api.php` | Daftar alamat API | Daftar pintu masuk |
| `app/Support/` | Fungsi bantu (nomor dokumen, hitung pajak) | Kalkulator |

Folder lain (`config`, `bootstrap`, `public`, `vendor`) bawaan Laravel. Belum perlu diubah.

## 3. Urutan membaca kode

Baca dari yang paling sederhana. Tiap tahap menambah satu konsep baru.

| Tahap | File | Konsep baru |
| --- | --- | --- |
| 1 | `migrations/..._create_products_table.php`, `Models/Product.php`, `Controllers/ProductController.php`, `Controllers/CrudController.php` | Migration, Model, CRUD, validasi, `unique` |
| 2 | `MaterialController.php`, `Models/Material.php` | Relasi **belongsTo** (bahan baku punya 1 vendor) |
| 3 | `BomController.php`, `Models/Bom.php` | Relasi **hasMany** (1 BoM punya banyak baris), **transaction** |
| 4 | `ManufacturingOrderController.php` | **Alur status** (Draft → Confirmed → In Progress → Done), stok berubah |
| 5 | `PurchaseOrderController.php`, `Support/OrderTotals.php` | Hitung subtotal, pajak 12% (DPP 11/12), total di server |
| 6 | `BillController.php` | Nomor dokumen (`ReferenceGenerator`), pembayaran |
| 7 | `SalesOrderController.php`, `DeliveryController.php`, `InvoiceController.php` | Satu aksi membuat dokumen lain (Confirm membuat Delivery) |

Tips: setelah tahap 7, bandingkan `BillController.php` dengan `InvoiceController.php`.
Alurnya hampir sama. Bedanya: Bill = perusahaan membayar vendor, Invoice = customer membayar perusahaan.

## 4. Relasi antar tabel

```
vendors ──< materials ──< bom_lines >── boms >── products
   │                                       │         │
   └──< purchase_orders ──< purchase_order_lines     ├──< manufacturing_orders
            │                                         │
            └── bills                                 └──< sales_order_lines >── sales_orders >── customers
                                                                                   │
                                                                                   ├── deliveries
                                                                                   └──< invoices
```

Cara membaca `A ──< B`: satu A punya banyak B. Contoh: satu vendor menjual banyak bahan baku.

## 5. Daftar API

| Method | Alamat | Fungsi |
| --- | --- | --- |
| GET / POST | `/api/products` | Daftar / tambah produk |
| GET / PUT / DELETE | `/api/products/{id}` | Detail / ubah / hapus produk |
| (sama) | `/api/materials`, `/api/vendors`, `/api/customers`, `/api/boms` | CRUD data master |
| GET / POST | `/api/manufacturing-orders` | Daftar / buat MO (status Draft) |
| PUT | `/api/manufacturing-orders/{id}` | Ganti status, contoh `{ "state": "Done" }` |
| GET / POST | `/api/purchase-orders` | Daftar / buat RFQ |
| PUT | `/api/purchase-orders/{id}` | Ubah RFQ, atau `{ "state": "Purchase Order" }` (Confirm Order) |
| POST | `/api/purchase-orders/{id}/receive` | Receive, stok bahan baku bertambah |
| GET / POST | `/api/bills` | Daftar / buat Vendor Bill |
| POST | `/api/bills/{id}/post` | Post Bill |
| POST | `/api/bills/{id}/payments` | Register Payment Bill |
| GET / POST | `/api/sales-orders` | Daftar / buat Quotation |
| PUT | `/api/sales-orders/{id}` | Ubah Quotation, atau `{ "state": "Sales Order" }` (Confirm) |
| GET | `/api/deliveries` | Daftar Delivery |
| POST | `/api/deliveries/{id}/validate` | Validate, stok produk berkurang |
| GET / POST | `/api/invoices` | Daftar / Create Invoice dari Sales Order |
| POST | `/api/invoices/{id}/confirm` | Confirm, invoice Posted |
| POST | `/api/invoices/{id}/payments` | Pay (Register Payment), invoice Paid |

Cara cepat melihat semua alamat: `php artisan route:list --path=api`

## 6. Aturan bisnis penting (yang sering ditanya dosen)

1. **Stok bahan baku** bertambah saat Receive PO, berkurang saat MO Done.
2. **Stok produk** bertambah saat MO Done, berkurang saat Delivery Validate.
3. **Pajak 12% (Non-Luxury Good)** = subtotal × 11/12 × 12%. Hasilnya sama dengan 11% dari subtotal.
4. Bill baru boleh dibuat setelah barang PO diterima (Billing Status **Waiting Bills**).
5. Invoice baru boleh dibuat setelah Sales Order di-Confirm (Invoice Status **To Invoice**).
6. Dokumen yang sudah Posted / Done / Sales Order tidak bisa diedit atau dihapus.
7. Pembayaran dicatat **lunas penuh**. Pembayaran sebagian (cicilan) belum didukung.

## 7. Tes otomatis

Untuk mengecek alur Purchase dan Sales sekaligus, jalankan:

```
php artisan test
```

Isi tesnya ada di `tests/Feature/PurchaseFlowTest.php` dan `tests/Feature/SalesFlowTest.php`. Tes memakai database MySQL terpisah bernama `lucky_cake_house_ana_test` (buat dulu di phpMyAdmin, kosong saja). Database utama `lucky_cake_house_ana` tidak terganggu.

Pelajaran dari tes: jangan menulis id langsung (misalnya `customer_id => 2`). Setiap tes selesai, RefreshDatabase membatalkan datanya (rollback), tetapi AUTO_INCREMENT di MySQL tidak ikut mundur. Tes berikutnya mendapat id baru. Karena itu tes mencari id lewat nama atau kode, misalnya `Customer::where('name', 'Kafe Kopi Senja')->value('id')`.

Pelajaran kedua: `default('Draft')` di migration hanya diketahui oleh database. Setelah `Invoice::create([...])`, objek di PHP belum tahu nilai itu, jadi `state` di JSON berisi null. Solusinya, tulis nilai awal yang sama di model lewat `protected $attributes = ['state' => 'Draft', ...]`.

## 8. Latihan

Coba kerjakan sendiri, lalu cek dengan menjalankan aplikasi.

1. Tambahkan kolom `barcode` (boleh kosong) ke tabel products. File apa saja yang harus diubah?
2. Di `SalesOrderController`, apa yang terjadi kalau Quotation tanpa produk di-Confirm? Cari baris kodenya.
3. Kenapa `DeliveryController::validateDelivery()` mengecek semua stok dulu, baru mengurangi? Apa yang bisa salah kalau langsung dikurangi satu per satu?
4. Buat MO 100 Chocolate Cake dengan data awal. Kenapa gagal di tahap Done? (Petunjuk: lihat stok Tepung Terigu.)
