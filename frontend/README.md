# ERP PT Lucky Cake House: Frontend

Prototype tampilan sistem ERP PT Lucky Cake House (Tugas Besar ERP IF7607).
Dibuat dengan **React + TypeScript + Vite + Tailwind CSS**.

**Versi ini tidak terFrontend ini punya **2 mode**, diatur di file `.env` (salin dari `.env.example`):

| Mode | Isi `.env` | Data disimpan di | Kapan dipakai |
| --- | --- | --- | --- |
| Prototype | `VITE_DATA_MODE=prototype` | Browser (`src/lib/prototypeDb.ts`) | Presentasi tugas mingguan, tanpa backend |
| API | `VITE_DATA_MODE=api` | Backend Laravel + MySQL (`../backend`) | Sistem akhir |

Kalau file `.env` tidak ada, mode yang dipakai adalah **prototype**.
Semua halaman memanggil `src/lib/api.ts`. File itu yang memilih: ke `prototypeDb.ts` atau ke Laravel.

## Cara Menjalankan

1. Buka terminal di folder `frontend`, lalu:

   ```
   npm install
   copy .env.example .env
   npm run dev
   ```

   Untuk mode API, backend harus sudah jalan (lihat README di folder utama).

2. Buka `http://localhost:5173` di browser.
   - `http://localhost:5173/`: aplikasi tampil di dalam **bingkai laptop** (seperti mockup Figma)
   - `http://localhost:5173/?mode=app`: aplikasi **layar penuh** (atau klik tombol "Layar penuh")

ngan Odoo kelompok)

- 3 produk: Chocolate Cake (On Hand 94), Butter Croissant dan Milk Bread (On Hand 95)
- 15 bahan baku, 11 vendor, 3 Bill of Materials
- 5 customer: Toko Roti Bahagia, Kafe Kopi Senja, CV Catering Berkah Rasa, Bayu bin Jaya, Samuel Ace
- S00002 Toko Roti Bahagia: sudah dikirim (WH/OUT/00002) dan dibayar (INV/2026/00001)
- S00003 Bayu bin Jaya: sudah dikirim (WH/OUT/00003) dan dibayar (INV/2026/00002)

## Alur Tugas 10: Quotation dan Sales Order

1. Sales > Quotations > **New**: pilih Customer, **Add a product**, isi Quantity
2. **Save**: nomor S00004 dibuat, status **Quotation**
3. **Confirm**: status berubah menjadi **Sales Order**
4. Ulangi untuk 3 produk:
   - S00004 Kafe Kopi Senja: Chocolate Cake 10
   - S00005 CV Catering Berkah Rasa: Butter Croissant 20
   - S00006 Samuel Ace: Milk Bread 15
5. Cek daftar di Sales > Quotations dan Sales > Sales Orders

Fitur lanjutan (Delivery dan Customer Invoice) juga sudah tersedia di menu Sales.

## Struktur Folder

```
src/
  main.tsx              titik awal: pilih bingkai laptop atau layar penuh
  App.tsx               daftar alamat halaman (route)
  index.css             Tailwind + warna tema
  assets/               foto produk
  lib/
    api.ts              semua pemanggilan data (diteruskan ke prototypeDb)
    prototypeDb.ts      database tiruan: data awal + aturan (stok, nomor dokumen, status)
    types.ts            bentuk data (nama field = nama kolom tabel di ERD)
    format.ts           format rupiah, tanggal, hitung pajak
    hooks.ts            useLoad (ambil data saat halaman dibuka)
  components/
    DeviceFrame.tsx     bingkai laptop (aplikasi dimuat lewat iframe 1440 x 900)
    Layout.tsx          sidebar + header + zoom otomatis (muat satu layar)
    ListPage.tsx        halaman daftar: New, Search, Filter, klik baris
    FormBar.tsx         tombol Discard / Delete / Save di bawah form
    PrintModal.tsx      preview dokumen cetak (Print / Save as PDF)
    ui.tsx              Input, Select, Icon, Badge, StatusBar, dll.
  pages/
    Products.tsx, Materials.tsx, Boms.tsx, ManufacturingOrders.tsx   (Manufacturing)
    Vendors.tsx, Purchase.tsx, Bills.tsx                             (Purchase)
    Customers.tsx, Sales.tsx, Invoices.tsx, Deliveries.tsx           (Sales)
```

## Halaman

| Menu | Alamat | Fitur |
| --- | --- | --- |
| Products | /products | lihat, tambah, edit, hapus, upload gambar |
| Materials | /materials | lihat, tambah, edit, hapus, upload gambar |
| Bills of Materials | /boms | lihat, tambah, edit, hapus |
| Manufacturing Orders | /manufacturing-orders | Mark as ToDo, Check Availability, Produce, Mark as Done, Print |
| Vendors | /vendors | lihat, tambah, edit, hapus, upload gambar |
| Requests for Quotation | /rfq | Save, Send by Email, Confirm Order, Print RFQ/PO |
| Purchase Orders | /purchase-orders | Receive, Create Bill |
| Vendor Bills | /bills | Save, Post, Register Payment, Validate |
| Customers | /customers | lihat, tambah, edit, hapus |
| Quotations | /quotations | New, Save, Confirm |
| Sales Orders | /sales-orders | Create Invoice, smart button Delivery dan Invoice |
| Customer Invoices | /invoices | Confirm, Pay, Create Payment |
| Deliveries | /deliveries | Validate (On Hand berkurang) |

## Kalau Nanti Disambungkan ke Backend

Cukup ganti isi fungsi `request()` di `src/lib/api.ts` dengan `fetch()` ke API Laravel.
Halaman lain tidak perlu diubah, karena alamat dan bentuk datanya sudah sama.
