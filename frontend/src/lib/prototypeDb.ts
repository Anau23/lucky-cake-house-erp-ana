// ============================================================================
// prototypeDb.ts: "database" tiruan di dalam browser (PROTOTYPE, tanpa backend)
//
// Semua data disimpan di browser (localStorage), jadi tetap ada walau halaman di-refresh.
// Untuk kembali ke data awal: klik "Reset Data" di pojok kiri bawah sidebar.
// Fungsi handle() menerima alamat dan method seperti API sungguhan
// (contoh: POST /sales-orders), lalu mengembalikan data dengan bentuk yang sama.
// Jadi kalau nanti disambungkan ke backend, halaman React tidak perlu diubah.
//
// Data awal disamakan dengan Odoo kelompok:
//   - 3 produk (On Hand 95), 15 bahan baku, 11 vendor, 3 BoM, 5 customer
//   - S00002 Toko Roti Bahagia: sudah dikirim (WH/OUT/00002) dan dibayar (INV/2026/00001)
//   - S00003 Bayu bin Jaya (Chocolate Cake 1): sudah dikirim (WH/OUT/00003) dan dibayar (INV/2026/00002)
//   Jadi quotation baru mulai dari S00004, sama dengan Odoo.
// ============================================================================
import imgCake from '../assets/chocolate-cake.jpg'
import imgCroissant from '../assets/butter-croissant.jpg'
import imgBread from '../assets/milk-bread.jpg'
import { taxOf } from './format'

type Rec = Record<string, any>
const TODAY = new Date().toISOString().slice(0, 10)
const pad = (n: number, w = 5) => String(n).padStart(w, '0')
const num = (v: unknown) => Number(v) || 0

// ── Tabel ──────────────────────────────────────────────────────────────────
const db: Record<string, Rec[]> = {
  vendors: [],
  products: [],
  materials: [],
  boms: [],
  mos: [],
  purchaseOrders: [],
  bills: [],
  customers: [],
  salesOrders: [],
  invoices: [],
  deliveries: [],
}
const nextId: Record<string, number> = {}
const insert = (table: string, row: Rec) => {
  nextId[table] = (nextId[table] ?? db[table].length) + 1
  const rec = { ...row, id: nextId[table] }
  db[table].push(rec)
  return rec
}
const find = (table: string, id: unknown) => db[table].find((r) => r.id === Number(id))

// ── Data awal ──────────────────────────────────────────────────────────────
const VENDORS: [string, string, string, string, string, string][] = [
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
]
const vendorBase = { parent_id: null, job_position: null, street2: null, state: 'Jawa Timur', zip: null, country: 'Indonesia', tax_id: null, is_pkp: false, mobile: null, website: null, tags: null, status: 'Active', internal_notes: null, image_url: null }
for (const [name, vendor_type, street, city, phone, email] of VENDORS) insert('vendors', { ...vendorBase, name, vendor_type, street, city, phone, email })
insert('vendors', { ...vendorBase, name: 'Anna Lee', vendor_type: 'Individual', parent_id: 1, street: 'Jl. Raya Sawojajar No. 12', city: 'Malang', phone: '(0341) 555-0111', email: 'anna.lee@example.com' })

const PRODUCTS: [string, string, string, number, string][] = [
  ['FG-001', 'Chocolate Cake', 'Cake', 45000, imgCake],
  ['FG-002', 'Butter Croissant', 'Pastry', 25000, imgCroissant],
  ['FG-003', 'Milk Bread', 'Bread', 15000, imgBread],
]
for (const [reference, name, category, price, image] of PRODUCTS)
  insert('products', { reference, name, category, product_type: 'Goods', track_inventory: true, unit: 'Units', qty_on_hand: '95', sales_price: String(price), status: 'Active', internal_notes: null, image_url: image })

const MATERIALS: [string, string, string, number, number, string | null][] = [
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
  ['RM-013', 'Air', 'L', 5000, 493.5, null],
  ['RM-014', 'Milk Powder', 'kg', 90000, 4, 'Brechmans Jaya'],
  ['RM-015', 'Bread Improver', 'kg', 65000, 2.7, 'PT Ragi Mekar'],
]
for (const [reference, name, unit, cost, stock, vendor] of MATERIALS)
  insert('materials', {
    reference, name, unit, product_type: 'Goods', track_inventory: true, qty_on_hand: String(stock), cost: String(cost),
    vendor_id: vendor ? db.vendors.find((v) => v.name === vendor)!.id : null, status: 'Active', internal_notes: null, image_url: null,
  })

const BOMS: [string, string, Record<string, number>][] = [
  ['BOM/00001', 'FG-001', { 'RM-001': 0.3, 'RM-002': 0.15, 'RM-003': 1, 'RM-004': 0.04, 'RM-006': 0.1, 'RM-005': 0.025, 'RM-007': 0.008, 'RM-008': 0.004, 'RM-009': 0.004, 'RM-010': 0.02 }],
  ['BOM/00002', 'FG-002', { 'RM-001': 0.12, 'RM-002': 0.015, 'RM-003': 0.5, 'RM-004': 0.05, 'RM-006': 0.04, 'RM-011': 0.003, 'RM-012': 0.002, 'RM-013': 0.03, 'RM-014': 0.005, 'RM-015': 0.002 }],
  ['BOM/00003', 'FG-003', { 'RM-001': 0.1, 'RM-002': 0.015, 'RM-003': 0.5, 'RM-004': 0.015, 'RM-006': 0.04, 'RM-011': 0.002, 'RM-012': 0.0015, 'RM-013': 0.025, 'RM-014': 0.005, 'RM-015': 0.001 }],
]
let lineId = 0
for (const [reference, productRef, lines] of BOMS)
  insert('boms', {
    reference, quantity: '1', bom_type: 'Manufacture this product',
    product_id: db.products.find((p) => p.reference === productRef)!.id,
    lines: Object.entries(lines).map(([ref, q]) => ({ id: ++lineId, material_id: db.materials.find((m) => m.reference === ref)!.id, quantity: String(q) })),
  })

const CUSTOMERS: [string, 'Company' | 'Individual', string, string, string, string, string, string, string][] = [
  ['Toko Roti Bahagia', 'Company', 'Jl. Ijen No. 25', '65119', '(0341) 555-0201 / 0812-3456-0201', 'tokorotibahagia@example.com', 'Toko Roti', 'Immediate Payment', 'Pelanggan toko roti, pesan rutin tiap minggu.'],
  ['Kafe Kopi Senja', 'Company', 'Jl. Soekarno Hatta No. 8', '65141', '(0341) 555-0202 / 0812-3456-0202', 'kafekopisenja@example.com', 'Kafe', 'Immediate Payment', 'Kafe, pesan croissant dan cake untuk menu harian.'],
  ['CV Catering Berkah Rasa', 'Company', 'Jl. Sulfat No. 14', '65123', '(0341) 555-0203 / 0812-3456-0203', 'berkahrasa@example.com', 'Catering', '15 Days', 'Catering acara, pesanan dalam jumlah besar.'],
  ['Bayu bin Jaya', 'Individual', 'Jl. Bunga Kumis Kucing No. 7', '65142', '+62 812-3456-0204', 'bayu.binjaya@example.com', 'Pelanggan Perorangan', 'Immediate Payment', 'Pelanggan perorangan.'],
  ['Samuel Ace', 'Individual', 'Jl. Kawi Atas No. 3', '65116', '+62 813-4567-0205', 'samuel.ace@example.com', 'Reseller', 'Immediate Payment', 'Reseller, menjual kembali produk.'],
]
for (const [name, customer_type, street, zip, phone, email, tags, payment_terms, notes] of CUSTOMERS)
  insert('customers', {
    name, customer_type, street, street2: null, city: 'Malang', state: 'Jawa Timur', zip, country: 'Indonesia', phone, email, tags, payment_terms,
    internal_notes: notes, company_employer: null, job_position: null, tax_id: null, website: null, status: 'Active', image_url: null,
  })

// ── Nomor dokumen ──────────────────────────────────────────────────────────
const counter = { mo: 0, po: 0, bill: 0, so: 1, out: 1, inv: 0 } // S00001 dan WH/OUT/00001 sudah terpakai di Odoo

// ── Hitung total (pajak 12% Non-Luxury Good dihitung dari DPP 11/12) ─────────
function withLines(body: Rec, key: 'material_id' | 'product_id') {
  const lines = (body.lines ?? []).map((l: Rec) => {
    const subtotal = num(l.quantity) * num(l.unit_price)
    return { id: ++lineId, [key]: Number(l[key]), quantity: String(l.quantity), unit_price: String(l.unit_price), tax: l.tax ?? null, subtotal: String(subtotal) }
  })
  const untaxed = lines.reduce((s: number, l: Rec) => s + num(l.subtotal), 0)
  const tax = lines.reduce((s: number, l: Rec) => s + taxOf(num(l.subtotal), l.tax), 0)
  return { lines, untaxed_amount: String(untaxed), tax_amount: String(tax), total_amount: String(untaxed + tax) }
}
const addStock = (table: 'products' | 'materials', id: number, qty: number) => {
  const r = find(table, id)!
  r.qty_on_hand = String(Math.round((num(r.qty_on_hand) + qty) * 10000) / 10000)
}

// ── Bentuk data yang dikirim ke halaman (dengan relasi) ───────────────────
const vendorView = (v: Rec | undefined) => v && { ...v, parent: v.parent_id ? find('vendors', v.parent_id) : null }
const materialView = (m: Rec) => ({ ...m, vendor: m.vendor_id ? find('vendors', m.vendor_id) : null })
const bomView = (b: Rec) => ({ ...b, product: find('products', b.product_id), lines: b.lines.map((l: Rec) => ({ ...l, material: materialView(find('materials', l.material_id)!) })) })
const moView = (m: Rec) => ({ ...m, product: find('products', m.product_id), bom: bomView(find('boms', m.bom_id)!) })
const poView = (p: Rec) => ({ ...p, vendor: vendorView(find('vendors', p.vendor_id)), lines: p.lines.map((l: Rec) => ({ ...l, material: materialView(find('materials', l.material_id)!) })) })
const billView = (b: Rec) => ({ ...b, vendor: vendorView(find('vendors', b.vendor_id)), purchase_order: poView(find('purchaseOrders', b.purchase_order_id)!) })
const soView = (s: Rec): Rec => ({
  ...s,
  customer: find('customers', s.customer_id),
  lines: s.lines.map((l: Rec) => ({ ...l, product: find('products', l.product_id) })),
  invoices: db.invoices.filter((i) => i.sales_order_id === s.id),
  delivery: db.deliveries.find((d) => d.sales_order_id === s.id) ?? null,
})
const invoiceView = (i: Rec) => ({ ...i, customer: find('customers', i.customer_id), sales_order: soView(find('salesOrders', i.sales_order_id)!) })
const deliveryView = (d: Rec) => ({ ...d, customer: find('customers', d.customer_id), sales_order: soView(find('salesOrders', d.sales_order_id)!) })

const VIEWS: Record<string, (r: Rec) => Rec | undefined> = {
  vendors: vendorView, materials: materialView, boms: bomView, mos: moView, purchaseOrders: poView, bills: billView,
  salesOrders: soView, invoices: invoiceView, deliveries: deliveryView,
}
const view = (table: string, r: Rec) => (VIEWS[table] ? VIEWS[table](r) : { ...r })

// ── Aturan saat data dibuat / diubah ──────────────────────────────────────
function required(body: Rec, fields: [string, string][]) {
  for (const [key, label] of fields) if (body[key] === undefined || body[key] === null || body[key] === '' || body[key] === 0) throw new Error(`${label} wajib diisi.`)
}
const clean = (body: Rec) => {
  const { image, ...rest } = body
  return typeof image === 'string' && image.startsWith('data:image/') ? { ...rest, image_url: image } : rest
}

function create(table: string, body: Rec): Rec {
  switch (table) {
    case 'products':
    case 'materials':
      required(body, [['name', 'Nama']])
      return insert(table, { image_url: null, ...clean(body), qty_on_hand: String(body.qty_on_hand ?? 0) })
    case 'vendors':
      required(body, [['name', 'Nama vendor']])
      return insert(table, { image_url: null, ...clean(body) })
    case 'customers':
      required(body, [['name', 'Nama customer'], ['street', 'Alamat'], ['email', 'Email']])
      return insert(table, { image_url: null, ...clean(body) })
    case 'boms':
      required(body, [['product_id', 'Produk']])
      return insert(table, { ...body, quantity: String(body.quantity), lines: body.lines.map((l: Rec) => ({ id: ++lineId, material_id: l.material_id, quantity: String(l.quantity) })) })
    case 'mos':
      required(body, [['product_id', 'Produk'], ['bom_id', 'Bill of Materials']])
      return insert(table, { ...body, quantity_to_produce: String(body.quantity_to_produce), reference: `MO/${pad(++counter.mo)}`, state: 'Draft' })
    case 'purchaseOrders':
      required(body, [['vendor_id', 'Vendor']])
      return insert(table, {
        ...body, ...withLines(body, 'material_id'), reference: `P${pad(++counter.po)}`, state: 'RFQ', order_date: body.order_date ?? TODAY,
        confirmation_date: null, billing_status: 'Nothing to Bill', receipt_status: null, receipt_date: null,
      })
    case 'bills': {
      const po = find('purchaseOrders', body.purchase_order_id)!
      po.billing_status = 'Fully Billed'
      return insert(table, {
        ...body, reference: null, vendor_id: po.vendor_id, state: 'Draft', payment_state: 'Not Paid', untaxed_amount: po.untaxed_amount,
        tax_amount: po.tax_amount, total_amount: po.total_amount, amount_due: po.total_amount, payment_journal: null, payment_date: null, payment_memo: null,
      })
    }
    case 'salesOrders':
      required(body, [['customer_id', 'Customer']])
      return insert(table, { ...body, ...withLines(body, 'product_id'), reference: `S${pad(++counter.so)}`, state: body.state ?? 'Quotation', invoice_status: 'Nothing to Invoice' })
    case 'invoices': {
      const so = find('salesOrders', body.sales_order_id)!
      so.invoice_status = 'Fully Invoiced'
      return insert(table, {
        sales_order_id: so.id, customer_id: so.customer_id, invoice_date: body.invoice_date ?? TODAY, reference: null, state: 'Draft', payment_state: 'Not Paid',
        untaxed_amount: so.untaxed_amount, tax_amount: so.tax_amount, total_amount: so.total_amount, amount_due: so.total_amount,
        payment_journal: null, payment_date: null, payment_memo: null,
      })
    }
  }
  throw new Error('Data tidak dikenal')
}

function update(table: string, r: Rec, body: Rec): Rec {
  const before = r.state
  switch (table) {
    case 'boms':
      Object.assign(r, { ...body, quantity: String(body.quantity), lines: body.lines.map((l: Rec) => ({ id: ++lineId, material_id: l.material_id, quantity: String(l.quantity) })) })
      break
    case 'mos':
      Object.assign(r, body)
      // Mark as Done: bahan baku berkurang sesuai BoM, stok produk bertambah
      if (before !== 'Done' && r.state === 'Done') {
        const bom = find('boms', r.bom_id)!
        const factor = num(r.quantity_to_produce) / (num(bom.quantity) || 1)
        for (const l of bom.lines) addStock('materials', l.material_id, -num(l.quantity) * factor)
        addStock('products', r.product_id, num(r.quantity_to_produce))
      }
      break
    case 'purchaseOrders':
      Object.assign(r, body.lines ? { ...body, ...withLines(body, 'material_id') } : body)
      // Confirm Order: Billing Status Nothing to Bill, barang belum diterima
      if (before !== 'Purchase Order' && r.state === 'Purchase Order') Object.assign(r, { confirmation_date: TODAY, billing_status: 'Nothing to Bill', receipt_status: 'Not Received' })
      break
    case 'salesOrders':
      Object.assign(r, body.lines ? { ...body, ...withLines(body, 'product_id') } : body)
      // Confirm: Quotation menjadi Sales Order, Delivery WH/OUT dibuat otomatis (Ready)
      if (before !== 'Sales Order' && r.state === 'Sales Order') {
        r.invoice_status = 'To Invoice'
        insert('deliveries', { reference: `WH/OUT/${pad(++counter.out)}`, sales_order_id: r.id, customer_id: r.customer_id, scheduled_date: TODAY, effective_date: null, state: 'Ready' })
      }
      break
    default:
      Object.assign(r, clean(body))
  }
  return r
}

function action(table: string, r: Rec, name: string, body: Rec): Rec {
  switch (`${table}/${name}`) {
    case 'purchaseOrders/receive': // Receive: stok bahan baku bertambah
      for (const l of r.lines) addStock('materials', l.material_id, num(l.quantity))
      return Object.assign(r, { receipt_status: 'Fully Received', receipt_date: TODAY, billing_status: 'Waiting Bills' })
    case 'bills/post':
      return Object.assign(r, { state: 'Posted', reference: `BILL/${TODAY.slice(0, 4)}/${TODAY.slice(5, 7)}/${pad(++counter.bill, 4)}` })
    case 'bills/payments':
    case 'invoices/payments':
      return Object.assign(r, { payment_state: 'Paid', amount_due: '0', payment_journal: body.payment_journal ?? body.journal, payment_date: body.payment_date, payment_memo: body.payment_memo ?? body.memo ?? null })
    case 'invoices/confirm':
      return Object.assign(r, { state: 'Posted', reference: `INV/${TODAY.slice(0, 4)}/${pad(++counter.inv)}` })
    case 'deliveries/validate': // Validate: On Hand produk berkurang
      if (r.state !== 'Done') {
        for (const l of find('salesOrders', r.sales_order_id)!.lines) addStock('products', l.product_id, -num(l.quantity))
        Object.assign(r, { state: 'Done', effective_date: TODAY })
      }
      return r
  }
  throw new Error('Aksi tidak dikenal')
}

// ── Transaksi yang sudah ada di Odoo: S00002 dan S00003 ───────────────────
function seedPaidOrder(customer_id: number, lines: [number, number][]) {
  const so = create('salesOrders', {
    customer_id, order_date: TODAY, payment_terms: 'Immediate Payment',
    lines: lines.map(([pid, quantity]) => ({ product_id: pid, quantity, unit_price: num(find('products', pid)!.sales_price), tax: '12% (Non-Luxury Good)' })),
  })
  update('salesOrders', so, { state: 'Sales Order' })
  action('deliveries', db.deliveries.find((d) => d.sales_order_id === so.id)!, 'validate', {})
  const inv = create('invoices', { sales_order_id: so.id, invoice_date: TODAY })
  action('invoices', inv, 'confirm', {})
  action('invoices', inv, 'payments', { payment_journal: 'Cash', payment_date: TODAY, payment_memo: inv.reference })
}
// Stok awal 100, setelah S00002 (5 per produk) menjadi 95, setelah S00003 Chocolate Cake menjadi 94
for (const p of db.products) p.qty_on_hand = '100'
seedPaidOrder(1, [[1, 5], [2, 5], [3, 5]]) // S00002 Toko Roti Bahagia
seedPaidOrder(4, [[1, 1]]) // S00003 Bayu bin Jaya

// ── Simpan ke browser supaya data tidak hilang saat refresh ───────────────
const STORAGE_KEY = 'lucky-cake-erp-prototype-v2'
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
  if (saved) {
    Object.assign(db, saved.db)
    Object.assign(nextId, saved.nextId)
    Object.assign(counter, saved.counter)
    lineId = saved.lineId
  }
} catch {
  // localStorage tidak tersedia: data cukup disimpan di memori
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ db, nextId, counter, lineId }))
  } catch {
    // penyimpanan penuh atau diblokir: data tetap ada sampai halaman ditutup
  }
}

/** Hapus data yang tersimpan, lalu muat ulang halaman dengan data awal. */
export function resetPrototype() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // abaikan
  }
  window.location.href = '/'
}

// ── Pintu masuk: dipanggil oleh api.ts ────────────────────────────────────
const TABLES: Record<string, string> = {
  products: 'products', materials: 'materials', vendors: 'vendors', boms: 'boms', 'manufacturing-orders': 'mos',
  'purchase-orders': 'purchaseOrders', bills: 'bills', customers: 'customers', 'sales-orders': 'salesOrders', invoices: 'invoices', deliveries: 'deliveries',
}

export async function handle<T>(path: string, method: string, body?: unknown): Promise<T> {
  await new Promise((r) => setTimeout(r, 120)) // jeda kecil supaya terasa seperti memanggil server
  const [, name, id, act] = path.split('/')
  const table = TABLES[name]
  if (!table) throw new Error(`Alamat ${path} tidak ada di prototype`)
  const data = (body ?? {}) as Rec
  const out = (r: Rec) => JSON.parse(JSON.stringify(view(table, r))) as T

  if (!id) {
    if (method === 'GET') return db[table].map((r) => view(table, r)).map((r) => JSON.parse(JSON.stringify(r))) as T
    const created = out(create(table, data))
    persist()
    return created
  }
  const rec = find(table, id)
  if (!rec) throw new Error('Data tidak ditemukan')
  if (method === 'GET' && !act) return out(rec)
  let result: T
  if (act) result = out(action(table, rec, act, data))
  else if (method === 'PUT') result = out(update(table, rec, data))
  else if (method === 'DELETE') {
    db[table] = db[table].filter((r) => r !== rec)
    result = undefined as T
  } else throw new Error('Method tidak dikenal')
  persist()
  return result
}
