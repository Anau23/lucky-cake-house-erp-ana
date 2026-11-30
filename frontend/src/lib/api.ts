// ============================================================================
// api.ts: penghubung halaman React ke data
//
// Ada 2 mode, diatur di file .env (lihat .env.example):
//
//   VITE_DATA_MODE=prototype   Data disimpan di browser (prototypeDb.ts). Tanpa backend.
//                              Dipakai untuk presentasi tugas mingguan.
//   VITE_DATA_MODE=api         Data diambil dari backend Laravel lewat HTTP.
//                              Alamatnya diatur di VITE_API_URL, contoh http://127.0.0.1:8000/api
//
// Halaman React tidak perlu tahu mode mana yang aktif. Semua halaman memanggil api.xxx(),
// dan alamat serta bentuk datanya sama di kedua mode.
//
// Alur data:  Halaman React  →  api.xxx()  →  request()  →  prototypeDb.handle()   (mode prototype)
//                                                       →  fetch() ke Laravel       (mode api)
// ============================================================================
import type { BillRow, BomRow, CustomerRow, DeliveryRow, InvoiceRow, SalesOrderRow, MaterialRow, MoRow, MoState, ProductRow, PurchaseOrderRow, VendorRow } from './types'
import { handle } from './prototypeDb'

export const DATA_MODE: 'prototype' | 'api' = import.meta.env.VITE_DATA_MODE === 'api' ? 'api' : 'prototype'
const API_URL = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api').replace(/\/$/, '')

/** Semua halaman memanggil fungsi ini. */
function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return DATA_MODE === 'api' ? httpRequest<T>(path, method, body) : handle<T>(path, method, body)
}

/**
 * Kirim request ke Laravel.
 * - Data dikirim sebagai JSON.
 * - Kalau Laravel menolak (contoh 422 validasi), pesan error-nya dijadikan Error
 *   supaya halaman bisa menampilkannya dengan showError().
 */
async function httpRequest<T>(path: string, method: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(`Tidak bisa terhubung ke backend (${API_URL}). Pastikan "php artisan serve" sudah jalan.`)
  }

  if (res.status === 204) return undefined as T // berhasil tanpa isi (contoh: hapus data)

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // Bentuk error validasi Laravel: { message: "...", errors: { field: ["pesan"] } }
    const details = data?.errors ? Object.values(data.errors as Record<string, string[]>).flat() : []
    throw new Error(details.length ? details.join('\n') : data?.message ?? `Error ${res.status}`)
  }
  return data as T
}

/** Fungsi CRUD standar untuk satu resource (index, show, store, update, destroy). */
function resource<Row, Input = unknown>(path: string) {
  return {
    list: () => request<Row[]>(path),
    get: (id: number) => request<Row>(`${path}/${id}`),
    create: (data: Input) => request<Row>(path, 'POST', data),
    update: (id: number, data: Input) => request<Row>(`${path}/${id}`, 'PUT', data),
    remove: (id: number) => request<void>(`${path}/${id}`, 'DELETE'),
  }
}

export const api = {
  products: resource<ProductRow>('/products'),
  materials: resource<MaterialRow>('/materials'),
  vendors: resource<VendorRow>('/vendors'),

  // ── Sales (Tugas 9 dan 10) ──
  customers: resource<CustomerRow>('/customers'),

  // ── Sales (Tugas 10) ──
  /** Quotation dan Sales Order satu tabel. Confirm = update dengan state 'Sales Order' (Delivery dibuat otomatis). */
  salesOrders: resource<SalesOrderRow>('/sales-orders'),
  invoices: {
    list: () => request<InvoiceRow[]>('/invoices'),
    get: (id: number) => request<InvoiceRow>(`/invoices/${id}`),
    /** Create Invoice (Regular invoice): status Draft. */
    create: (data: { sales_order_id: number; invoice_date: string }) => request<InvoiceRow>('/invoices', 'POST', data),
    /** Confirm: status Posted, nomor INV/2026/00002. */
    confirm: (id: number) => request<InvoiceRow>(`/invoices/${id}/confirm`, 'POST'),
    /** Pay + Create Payment: status Paid. */
    pay: (id: number, data: unknown) => request<InvoiceRow>(`/invoices/${id}/payments`, 'POST', data),
  },
  deliveries: {
    list: () => request<DeliveryRow[]>('/deliveries'),
    get: (id: number) => request<DeliveryRow>(`/deliveries/${id}`),
    /** Validate: status Done, On Hand produk berkurang. */
    validate: (id: number) => request<DeliveryRow>(`/deliveries/${id}/validate`, 'POST'),
  },
  boms: resource<BomRow>('/boms'),
  mos: {
    ...resource<MoRow>('/manufacturing-orders'),
    /** Produce (In Progress) dan Mark as Done (Done). Saat Done, stok berubah. */
    setState: (id: number, state: MoState) => request<MoRow>(`/manufacturing-orders/${id}`, 'PUT', { state }),
  },
  purchaseOrders: {
    ...resource<PurchaseOrderRow>('/purchase-orders'),
    /** Receive: barang diterima di gudang, stok bahan baku bertambah, Billing Status jadi Waiting Bills. */
    receive: (id: number) => request<PurchaseOrderRow>(`/purchase-orders/${id}/receive`, 'POST'),
  },
  bills: {
    list: () => request<BillRow[]>('/bills'),
    get: (id: number) => request<BillRow>(`/bills/${id}`),
    /** Create Bill + Save: status Draft. */
    create: (data: unknown) => request<BillRow>('/bills', 'POST', data),
    /** Post: status Posted, nomor BILL/2026/11/0001. */
    post: (id: number) => request<BillRow>(`/bills/${id}/post`, 'POST'),
    /** Register Payment + Validate: status Paid. */
    pay: (id: number, data: unknown) => request<BillRow>(`/bills/${id}/payments`, 'POST', data),
  },
}
