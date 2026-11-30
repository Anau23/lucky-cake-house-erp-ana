# ERP PT Lucky Cake House (versi belajar Ana)

Sistem ERP untuk tugas besar mata kuliah ERP (IF7607), PT Lucky Cake House.

Repo ini berisi 2 bagian yang terpisah:

| Folder | Isi | Teknologi |
| --- | --- | --- |
| `frontend/` | Tampilan (halaman, form, tombol) | React + TypeScript + Vite + Tailwind |
| `backend/` | API dan database | Laravel + MySQL |

Frontend dan backend berbicara lewat **API** (alamat seperti `http://127.0.0.1:8000/api/products`).
Frontend mengirim dan menerima data dalam bentuk **JSON**.

```
Browser (React, port 5173)  ──HTTP + JSON──▶  Laravel (port 8000)  ──SQL──▶  MySQL (database lucky_cake_house_ana)
```

Backend di repo ini **ditulis baru dari nol untuk pembelajaran**. Nama tabel, kolom, dan alamat API
disamakan dengan backend kelompok buatan Acid (repo `acc1d/lucky-cake-house-erp`), jadi keduanya bisa
dibandingkan. Daftar fitur yang belum ada di repo Acid ada di [CATATAN_UNTUK_ACID.md](CATATAN_UNTUK_ACID.md).

---

## Modul yang sudah ada

| Tugas | Modul | Halaman |
| --- | --- | --- |
| 2 sampai 4 | Manufacturing | Products, Materials, Bills of Materials |
| 5 | Manufacturing | Manufacturing Orders (Draft, Confirmed, In Progress, Done) |
| 6 sampai 8 | Purchase | Vendors, RFQ / Purchase Order, Receive, Vendor Bill, Register Payment |
| 9 | Sales | Customers |
| 10 | Sales | Quotation, Sales Order, Delivery, Customer Invoice |
| 11 | Sales | Pay (Register Payment) untuk Customer Invoice |

---

## Cara menjalankan di laptop (Windows + Laragon)

Yang dibutuhkan (sekali saja):

- **Laragon** (sudah ada PHP, MySQL, dan Composer)
- **Node.js** versi 20 atau lebih baru (cek dengan `node -v`)
- **Git**
- PHP minimal versi **8.3** (cek dengan `php -v` di terminal Laragon)

### Langkah 1: Ambil kode dari GitHub

1. Buka Laragon, klik tombol **Terminal** (di bawah).
2. Ketik:

   ```
   cd C:\laragon\www
   git clone https://github.com/Anau23/NAMA-REPO.git erp-ana
   cd erp-ana
   ```

   Ganti `NAMA-REPO` dengan nama repo ini.

### Langkah 2: Nyalakan MySQL dan buat database

1. Di Laragon, klik **Start All**. Tunggu sampai Apache dan MySQL berwarna hijau.
2. Klik tombol **Database** (membuka HeidiSQL), lalu klik **Open**.
3. Klik kanan nama koneksi di kiri, pilih **Create new** lalu **Database**.
4. Isi nama: `lucky_cake_house_ana`, klik **OK**.

### Langkah 3: Jalankan backend (Laravel)

Masih di terminal Laragon:

```
cd C:\laragon\www\erp-ana\backend
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve
```

Penjelasan singkat:

| Perintah | Fungsinya |
| --- | --- |
| `composer install` | Mengunduh library Laravel ke folder `vendor` (butuh internet, sekali saja) |
| `copy .env.example .env` | Membuat file pengaturan. Isinya nama database, user MySQL, dll |
| `php artisan key:generate` | Membuat kunci rahasia aplikasi |
| `php artisan migrate:fresh --seed` | Membuat semua tabel, lalu mengisi data awal (produk, bahan, vendor, customer) |
| `php artisan storage:link` | Supaya gambar produk bisa dibuka dari browser |
| `php artisan serve` | Menyalakan backend di `http://127.0.0.1:8000` |

Cek: buka `http://127.0.0.1:8000/api/products` di browser. Kalau muncul data 3 produk dalam bentuk JSON, backend sudah jalan.

**Jangan tutup terminal ini.** Backend berhenti kalau terminal ditutup.

### Langkah 4: Jalankan frontend (React)

Buka terminal **kedua** (klik Terminal lagi di Laragon):

```
cd C:\laragon\www\erp-ana\frontend
npm install
copy .env.example .env
npm run dev
```

Buka `http://localhost:5173` di browser. Di pojok kiri bawah sidebar ada tulisan **API**,
artinya data diambil dari backend Laravel.

### Kalau ingin kembali ke mode prototype (tanpa backend)

Buka `frontend/.env`, ubah menjadi `VITE_DATA_MODE=prototype`, lalu matikan (`Ctrl + C`) dan jalankan lagi `npm run dev`.
Di pojok kiri bawah akan muncul tombol **Reset Data**.

### Kalau data mau dikembalikan ke awal (mode API)

```
cd C:\laragon\www\erp-ana\backend
php artisan migrate:fresh --seed
```

Semua data yang kamu input akan **hilang** dan diganti data awal.

---

## Urutan belajar yang disarankan

Lihat [backend/BELAJAR.md](backend/BELAJAR.md). Mulai dari yang paling sederhana (Product),
lalu naik ke yang punya baris (BoM, PO), lalu yang punya alur status (MO, Sales Order, Invoice).
