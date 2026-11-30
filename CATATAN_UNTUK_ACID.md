# Catatan untuk Acid: fitur yang belum ada di backend kelompok

Repo kelompok: `acc1d/lucky-cake-house-erp`. Commit terakhir yang dicek: `7247f35 Add purchase order receiving workflow`.

Backend di repo ini (`backend/`) bisa dipakai sebagai contoh. Nama tabel, kolom, dan alamat API-nya
sengaja disamakan dengan repo kelompok, jadi file-filenya bisa dibandingkan langsung.

## Ringkasan

| No | Fitur | Tugas | Status di repo kelompok | Contoh file di repo ini |
| --- | --- | --- | --- | --- |
| 1 | Perbaikan validasi saat edit Products, Materials, Vendors | 8 | Belum. Edit data gagal (error 500) | `app/Http/Controllers/CrudController.php` (fungsi `required()`) |
| 2 | Customer (CRUD) | 9 | Belum ada | `CustomerController.php`, migration `..._create_customers_table.php` |
| 3 | Quotation dan Sales Order | 10 | Belum ada | `SalesOrderController.php`, migration `..._create_sales_orders_table.php` |
| 4 | Delivery (WH/OUT) + Validate, stok produk berkurang | 10 | Belum ada | `DeliveryController.php`, migration `..._create_deliveries_table.php` |
| 5 | Customer Invoice (Draft, Posted) | 10 | Belum ada | `InvoiceController.php`, migration `..._create_invoices_table.php` |
| 6 | Pay / Register Payment untuk Customer Invoice | 11 | Belum ada | `InvoiceController::payments()` |
| 7 | Upload gambar dari frontend (format data URL di JSON) | 2 sampai 9 | Belum. Backend hanya menerima file multipart, frontend mengirim data URL | `app/Http/Controllers/Concerns/HandlesImages.php` |
| 8 | Data awal customer dan S00002, S00003 (sudah dibayar) | 9, 10 | Belum ada di seeder | `database/seeders/DatabaseSeeder.php` |

## Penjelasan singkat

**1. Validasi edit.** Di `CrudController::required()`, nilai `'sometimes|required'` dimasukkan sebagai
satu elemen array. Di dalam array, Laravel tidak memecah tanda `|`, jadi dibaca sebagai satu aturan
bernama `sometimes|required` dan menyebabkan error saat update. Perbaikan: kembalikan array
`['sometimes', 'required']`, lalu pakai `[...$this->required($record), 'string', ...]`.

**2 sampai 6. Modul Sales.** Alur yang diharapkan frontend:

```
POST /api/sales-orders                       Quotation S00004 (state Quotation)
PUT  /api/sales-orders/{id} {state: "Sales Order"}   Confirm → invoice_status To Invoice + Delivery WH/OUT Ready
POST /api/deliveries/{id}/validate           Delivery Done, stok produk berkurang
POST /api/invoices {sales_order_id}          Invoice Draft, Sales Order jadi Fully Invoiced
POST /api/invoices/{id}/confirm              Invoice Posted, nomor INV/2026/00003
POST /api/invoices/{id}/payments             Paid, amount_due 0
     body: { payment_journal, payment_date, payment_memo, amount }
```

**7. Gambar.** Frontend mengirim `"image": "data:image/png;base64,..."` di dalam JSON.
Backend perlu mengubah teks itu menjadi file lalu menyimpannya di `storage/app/public/...`.

## Catatan lain

- `composer.lock` di repo kelompok mengunci Symfony 8, yang butuh **PHP 8.4**. Laptop dengan PHP 8.3
  (bawaan beberapa versi Laragon) akan gagal `composer install`. Di repo ini `composer.lock` tidak
  disertakan, jadi Composer memilih versi yang cocok dengan PHP di laptop masing-masing.
- Default `unit` produk di repo ini `Units` (sama dengan Odoo), di repo kelompok `pcs`.
