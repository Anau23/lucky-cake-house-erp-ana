// ============================================================================
// Sales: Quotation / Sales Order (Tugas 10)
// Alamat: /quotations (semua), /sales-orders (yang sudah Confirm),
//         /quotations/new, /quotations/:id
//
// Alur (seperti Odoo):
//   Quotation       → Save (nomor S00003 dibuat otomatis), masih draf
//   Sales Order     → Confirm (Invoice Status: To Invoice, Delivery WH/OUT dibuat)
//   Create Invoice  → pilih Regular invoice → Create and View Invoice
// ============================================================================
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { TAX_12, dateText, numText, rupiah, todayIso, toNum, totals } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { SalesOrderRow, SoState } from '../lib/types'
import { ListPage, type Column } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { Badge, Breadcrumb, CARAMEL, CLS, Card, FormField, Icon, InfoBox, Input, Loading, Select, StatusBar, statusTone } from '../components/ui'

const STATES: SoState[] = ['Quotation', 'Quotation Sent', 'Sales Order']

const baseColumns: Column<SalesOrderRow>[] = [
  { label: 'Number', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference}</span> },
  { label: 'Order Date', render: (r) => dateText(r.order_date) },
  { label: 'Customer', render: (r) => r.customer?.name ?? '-' },
  { label: 'Total', align: 'right', render: (r) => <span className="font-semibold">{rupiah(r.total_amount)}</span> },
]

export function QuotationList() {
  const { data, loading, error } = useLoad(() => api.salesOrders.list(), [])
  return (
    <ListPage<SalesOrderRow>
      title="Quotations"
      crumbs={['Sales', 'Quotations']}
      newTo="/quotations/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.customer?.name ?? ''} ${r.state}`}
      rowTo={(r) => `/${r.state === 'Sales Order' ? 'sales-orders' : 'quotations'}/${r.id}`}
      filters={[
        { label: 'Quotation', test: (r) => r.state !== 'Sales Order' },
        { label: 'Sales Order', test: (r) => r.state === 'Sales Order' },
      ]}
      columns={[...baseColumns, { label: 'Status', render: (r) => <Badge text={r.state} tone={r.state === 'Sales Order' ? 'green' : 'blue'} /> }]}
    />
  )
}

export function SalesOrderList() {
  const { data, loading, error } = useLoad(() => api.salesOrders.list(), [])
  return (
    <ListPage<SalesOrderRow>
      title="Sales Orders"
      crumbs={['Sales', 'Sales Orders']}
      rows={data?.filter((r) => r.state === 'Sales Order') ?? null}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.customer?.name ?? ''}`}
      rowTo={(r) => `/sales-orders/${r.id}`}
      empty="Belum ada Sales Order. Buat Quotation lalu klik Confirm."
      filters={[
        { label: 'To Invoice', test: (r) => r.invoice_status === 'To Invoice' },
        { label: 'Fully Invoiced', test: (r) => r.invoice_status === 'Fully Invoiced' },
      ]}
      columns={[
        ...baseColumns,
        { label: 'Invoice Status', render: (r) => <Badge text={r.invoice_status} tone={r.invoice_status === 'To Invoice' ? 'amber' : r.invoice_status === 'Fully Invoiced' ? 'green' : 'gray'} /> },
        { label: 'Delivery', render: (r) => (r.delivery ? <Badge text={r.delivery.state} tone={r.delivery.state === 'Done' ? 'green' : 'amber'} /> : '-') },
      ]}
    />
  )
}

type Line = { product_id: string; qty: string; price: string; tax: string }
type Form = { customer_id: string; order_date: string; payment_terms: string; lines: Line[] }
const EMPTY: Form = { customer_id: '', order_date: todayIso(), payment_terms: 'Immediate Payment', lines: [] }

const fromRow = (r: SalesOrderRow): Form => ({
  customer_id: String(r.customer_id),
  order_date: r.order_date?.slice(0, 10) ?? '',
  payment_terms: r.payment_terms,
  lines: r.lines.map((l) => ({ product_id: String(l.product_id), qty: numText(l.quantity), price: numText(l.unit_price), tax: l.tax ?? '' })),
})

export function SalesOrderForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [so, setSo] = useState<SalesOrderRow | null>(null)
  const [invoicing, setInvoicing] = useState(false) // jendela Create invoices
  const [busy, setBusy] = useState(false)
  const { data: customers } = useLoad(() => api.customers.list(), [])
  const { data: products } = useLoad(() => api.products.list(), [])

  useEffect(() => {
    if (!id) {
      setSo(null)
      setForm({ ...EMPTY, order_date: todayIso() })
      return
    }
    api.salesOrders
      .get(Number(id))
      .then((r) => {
        setSo(r)
        setForm(fromRow(r))
      })
      .catch((e) => showError('Gagal mengambil quotation', e))
  }, [id])

  const state: SoState = so?.state ?? 'Quotation'
  const isSo = state === 'Sales Order'
  const product = (pid: string) => products?.find((p) => String(p.id) === pid)
  const customer = customers?.find((c) => String(c.id) === form.customer_id)
  const { rows, untaxed, taxes, total } = totals(form.lines.map((l) => ({ qty: l.qty, price: l.price, tax: l.tax })))

  /** Saat memilih produk, Unit Price otomatis diisi dari Sales Price produk. */
  const updateLine = (i: number, field: keyof Line, value: string) =>
    setForm({
      ...form,
      lines: form.lines.map((l, j) => (j !== i ? l : field === 'product_id' ? { ...l, product_id: value, price: numText(product(value)?.sales_price) } : { ...l, [field]: value })),
    })
  const addLine = () => setForm({ ...form, lines: [...form.lines, { product_id: '', qty: '1', price: '', tax: TAX_12 }] })
  const removeLine = (i: number) => setForm({ ...form, lines: form.lines.filter((_, j) => j !== i) })

  const save = async (next: SoState, message?: string) => {
    setBusy(true)
    const payload = {
      customer_id: Number(form.customer_id) || 0,
      order_date: form.order_date,
      payment_terms: form.payment_terms,
      state: next,
      lines: form.lines
        .filter((l) => l.product_id)
        .map((l) => ({ product_id: Number(l.product_id), quantity: toNum(l.qty), unit_price: toNum(l.price), tax: l.tax || null })),
    }
    try {
      const saved = so ? await api.salesOrders.update(so.id, payload) : await api.salesOrders.create(payload)
      setSo(saved)
      setForm(fromRow(saved))
      if (message) window.alert(message.replace('{ref}', saved.reference))
      const path = `/${saved.state === 'Sales Order' ? 'sales-orders' : 'quotations'}/${saved.id}`
      if (window.location.pathname !== path) navigate(path, { replace: true })
    } catch (e) {
      showError('Gagal menyimpan quotation', e)
    } finally {
      setBusy(false)
    }
  }

  /** Create Invoice (Regular invoice): invoice Draft dibuat dari Sales Order, lalu dibuka. */
  const createInvoice = async () => {
    setBusy(true)
    try {
      const inv = await api.invoices.create({ sales_order_id: so!.id, invoice_date: todayIso() })
      navigate(`/invoices/${inv.id}`)
    } catch (e) {
      showError('Gagal membuat invoice', e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`quotation ${so?.reference}`)) return
    try {
      await api.salesOrders.remove(so!.id)
      navigate('/quotations')
    } catch (e) {
      showError('Gagal menghapus quotation', e)
    }
  }

  if (id && !so) return <Loading />

  const invoice = so?.invoices?.[0]
  const hasSmart = isSo && Boolean(so?.delivery || invoice)

  return (
    <div className="p-5">
      <Breadcrumb items={[isSo ? { label: 'Sales Orders', to: '/sales-orders' } : { label: 'Quotations', to: '/quotations' }, so?.reference ?? 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">Form {isSo ? 'Sales Order' : 'Quotation'}</h2>

      {/* Grid 2 kolom: kiri = smart button + form, kanan = Info.
          Baris 1 hanya berisi smart button, jadi kartu form dan kotak Info tetap sejajar di baris 2. */}
      <div className="grid grid-cols-[minmax(0,1fr)_16rem] gap-x-5">
        {/* Smart button (seperti Odoo): Delivery dan Invoice.
            Letaknya di luar kartu form, rata kanan, persis di atas status bar
            (Quotation | Quotation Sent | Sales Order). */}
        {hasSmart && (
          <div className="flex items-center justify-end gap-2 mb-3">
            {so?.delivery && (
              <Link id="so-delivery" to={`/deliveries/${so.delivery.id}`} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5D5C0] bg-white text-sm hover:bg-[#F3E9DA]">
                <Icon name="inventory" size={15} className="text-[#C8892A]" />
                <span>
                  <span className="block text-xs text-gray-400 leading-tight">Delivery</span>
                  <span className="font-semibold text-[#2C1A10]">{so.delivery.state}</span>
                </span>
              </Link>
            )}
            {invoice && (
              <Link id="so-invoice" to={`/invoices/${invoice.id}`} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5D5C0] bg-white text-sm hover:bg-[#F3E9DA]">
                <Icon name="reports" size={15} className="text-[#C8892A]" />
                <span>
                  <span className="block text-xs text-gray-400 leading-tight">Invoice</span>
                  <span className="font-semibold text-[#2C1A10]">{invoice.payment_state === 'Paid' ? 'Paid' : invoice.state}</span>
                </span>
              </Link>
            )}
          </div>
        )}
        {hasSmart && <div />}

        <Card className="min-w-0">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F3E9DA]">
            <div className="flex items-center gap-2">
              {!isSo && so && (
                <button id="so-confirm" disabled={busy} onClick={() => save('Sales Order')} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                  Confirm
                </button>
              )}
              {isSo && so?.invoice_status === 'To Invoice' && (
                <button id="so-create-invoice" onClick={() => setInvoicing(true)} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                  Create Invoice
                </button>
              )}
              {so && (
                <button onClick={() => navigate('/quotations/new')} className={CLS.secondaryBtn}>
                  New
                </button>
              )}
            </div>
            <StatusBar states={STATES} current={state} />
          </div>

          <p className="text-xs font-semibold text-gray-400">{isSo ? 'Sales Order' : 'Quotation'}</p>
          <p className="text-2xl font-semibold text-[#2C1A10] mb-4">
            {so?.reference ?? 'New'}
            {isSo && (
              <span className="ml-3 align-middle">
                <Badge text={so!.invoice_status} tone={so!.invoice_status === 'To Invoice' ? 'amber' : 'green'} />
              </span>
            )}
          </p>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <FormField label="Customer" id="socustomer" required hint={customers?.length === 0 ? 'Belum ada customer. Simpan customer dulu.' : undefined}>
              <Select
                id="socustomer"
                value={form.customer_id}
                options={(customers ?? []).map((c) => ({ value: String(c.id), label: c.name }))}
                placeholder="Pilih customer"
                onChange={(e) => {
                  // Payment Terms ikut data customer (sama seperti Odoo)
                  const c = (customers ?? []).find((x) => String(x.id) === e.target.value)
                  setForm({ ...form, customer_id: e.target.value, payment_terms: c?.payment_terms ?? form.payment_terms })
                }}
                disabled={isSo}
              />
            </FormField>
            <FormField label="Quotation Date" id="sodate" required>
              <Input id="sodate" type="date" value={form.order_date} onChange={(e) => setForm({ ...form, order_date: e.target.value })} readOnly={isSo} />
            </FormField>
            <FormField label="Invoice Address" id="soaddr">
              <Input id="soaddr" value={customer ? [customer.street, customer.city].filter(Boolean).join(', ') : ''} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Payment Terms" id="soterms">
              <Select id="soterms" value={form.payment_terms} options={['Immediate Payment', '15 Days', '30 Days']} onChange={(e) => setForm({ ...form, payment_terms: e.target.value })} disabled={isSo} />
            </FormField>
          </div>

          <div className="mt-6 flex border-b border-[#E5D5C0]">
            <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">Order Lines</span>
          </div>
          <div className="mt-4 border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  <th className="w-[32%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Product</th>
                  <th className="w-[12%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Quantity</th>
                  <th className="w-[7%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Unit</th>
                  <th className="w-[14%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Unit Price</th>
                  <th className="w-[12%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Taxes</th>
                  <th className="w-[18%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Amount</th>
                  <th className="w-[5%]" />
                </tr>
              </thead>
              <tbody>
                {form.lines.map((line, i) => (
                  <tr key={i} className="border-b border-[#F3E9DA]">
                    <td className="px-2 py-1.5">
                      <Select
                        id={`soprod-${i}`}
                        value={line.product_id}
                        options={(products ?? []).map((p) => ({ value: String(p.id), label: `[${p.reference}] ${p.name}` }))}
                        placeholder="Pilih produk"
                        onChange={(e) => updateLine(i, 'product_id', e.target.value)}
                        disabled={isSo}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <Input id={`soqty-${i}`} value={line.qty} onChange={(e) => updateLine(i, 'qty', e.target.value)} readOnly={isSo} className="text-right" />
                    </td>
                    <td className="px-2 py-1.5 text-gray-500">{product(line.product_id)?.unit ?? '-'}</td>
                    <td className="px-2 py-1.5">
                      <Input id={`soprice-${i}`} value={line.price} onChange={(e) => updateLine(i, 'price', e.target.value)} readOnly={isSo} className="text-right" />
                    </td>
                    <td className="px-2 py-1.5">
                      <Select id={`sotax-${i}`} value={line.tax} options={[{ value: TAX_12, label: '12%' }]} placeholder="-" onChange={(e) => updateLine(i, 'tax', e.target.value)} disabled={isSo} />
                    </td>
                    <td className="px-2 py-1.5 text-right font-semibold text-[#2C1A10] whitespace-nowrap">{rupiah(rows[i].subtotal)}</td>
                    <td className="px-1 py-1.5 text-center">
                      {!isSo && (
                        <button onClick={() => removeLine(i)} className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50" title="Hapus baris">
                          <Icon name="trash" size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {!isSo && (
                  <tr>
                    <td colSpan={7} className="px-3 py-2.5">
                      <button id="so-add" onClick={addLine} className="text-sm font-medium text-[#C8892A] hover:underline">
                        Add a product
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-4">
            <div className="w-72 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Untaxed Amount:</span>
                <span>{rupiah(untaxed)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Taxes:</span>
                <span>{rupiah(taxes)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#E5D5C0] font-bold text-[#2C1A10]">
                <span>Total:</span>
                <span id="so-total">{rupiah(total)}</span>
              </div>
            </div>
          </div>

          <FormBar
            backTo={isSo ? '/sales-orders' : '/quotations'}
            onSave={isSo ? undefined : () => save(state === 'Quotation Sent' ? state : 'Quotation', 'Quotation {ref} tersimpan.')}
            saving={busy}
            onDelete={so && !isSo ? remove : undefined}
          />
        </Card>

        <div className="space-y-4">
          <InfoBox>
            <strong>Quotation</strong> adalah draf penawaran harga untuk customer. Setelah customer setuju, klik <strong>Confirm</strong>: quotation
            menjadi <strong>Sales Order</strong> (pesanan pasti). Payment Terms terisi otomatis dari data customer.
          </InfoBox>
        </div>
      </div>

      {invoicing && <CreateInvoiceModal busy={busy} onCancel={() => setInvoicing(false)} onCreate={createInvoice} />}
    </div>
  )
}

/** Jendela Create invoices (seperti Odoo): pilih Regular invoice → Create and View Invoice. */
function CreateInvoiceModal({ busy, onCancel, onCreate }: { busy: boolean; onCancel: () => void; onCreate: () => void }) {
  const [method, setMethod] = useState('Regular invoice')
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center pt-24" style={{ backgroundColor: 'rgba(30,16,8,0.45)' }}>
      <div id="invoice-modal" className="w-[560px] bg-white rounded-2xl shadow-xl border border-[#E5D5C0] overflow-hidden">
        <div className="px-5 py-3 border-b border-[#F3E9DA] flex items-center justify-between">
          <p className="font-bold text-[#2C1A10]">Create invoices</p>
          <button onClick={onCancel} className="text-gray-400 hover:text-[#2C1A10]">
            ✕
          </button>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-sm font-semibold text-[#2C1A10]">Create Invoice</p>
          {['Regular invoice', 'Down payment (percentage)', 'Down payment (fixed amount)'].map((m) => (
            <label key={m} className={`flex items-center gap-2 text-sm ${m === 'Regular invoice' ? 'text-[#374151] cursor-pointer' : 'text-gray-300'}`}>
              <input type="radio" name="invmethod" checked={method === m} disabled={m !== 'Regular invoice'} onChange={() => setMethod(m)} className="accent-[#C8892A]" />
              {m}
            </label>
          ))}
          <p className="text-xs text-gray-400">Regular invoice = tagihan untuk seluruh isi Sales Order.</p>
        </div>
        <div className="px-5 py-3 border-t border-[#F3E9DA] flex gap-3">
          <button id="invoice-create" disabled={busy} onClick={onCreate} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
            Create and View Invoice
          </button>
          <button onClick={onCancel} className={CLS.secondaryBtn}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
