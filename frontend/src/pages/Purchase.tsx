// ============================================================================
// Purchase: RFQ / Purchase Order (Tugas 7)
// Alamat: /rfq (semua RFQ & PO), /purchase-orders (PO + Billing Status),
//         /rfq/new (RFQ baru), /rfq/:id (lihat / edit / ubah status)
//
// Alur status (seperti Odoo):
//   RFQ             → Save (nomor P00001 dibuat otomatis)
//   RFQ Sent        → Send by Email
//   Purchase Order  → Confirm Order (tidak bisa diedit, Receipt Status: Not Received)
//   Receive         → barang diterima, stok bahan baku bertambah, Billing Status jadi Waiting Bills
// ============================================================================
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { TAX_12, dateText, numText, qty, rupiah, todayIso, toNum, totals } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { PoState, PurchaseOrderRow } from '../lib/types'
import { ListPage, type Column } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { PrintModal } from '../components/PrintModal'
import { Badge, Breadcrumb, CARAMEL, CLS, Card, FormField, Icon, InfoBox, Input, Loading, Select, SheetHeader, SheetInfo, StatusBar, TH, statusTone } from '../components/ui'

const STATES: PoState[] = ['RFQ', 'RFQ Sent', 'Purchase Order']

const baseColumns: Column<PurchaseOrderRow>[] = [
  { label: 'Reference', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference}</span> },
  { label: 'Order Date', render: (r) => dateText(r.order_date) },
  { label: 'Vendor', render: (r) => r.vendor?.name ?? '-' },
  { label: 'Total', align: 'right', render: (r) => <span className="font-semibold">{rupiah(r.total_amount)}</span> },
  { label: 'Status', render: (r) => <Badge text={r.state} tone={statusTone(r.state)} /> },
]

/** Semua RFQ (menu Requests for Quotation). */
export function RfqList() {
  const { data, loading, error } = useLoad(() => api.purchaseOrders.list(), [])
  return (
    <ListPage<PurchaseOrderRow>
      title="Requests for Quotation"
      crumbs={['Purchase', 'Requests for Quotation']}
      newTo="/rfq/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.vendor?.name ?? ''} ${r.state}`}
      rowTo={(r) => `/rfq/${r.id}`}
      filters={[
        { label: 'RFQ', test: (r) => r.state === 'RFQ' },
        { label: 'RFQ Sent', test: (r) => r.state === 'RFQ Sent' },
        { label: 'Purchase Order', test: (r) => r.state === 'Purchase Order' },
      ]}
      columns={baseColumns}
    />
  )
}

/** PO yang sudah dikonfirmasi + Billing Status (tahap 1 pembayaran: cari Waiting Bills). */
export function PoList() {
  const { data, loading, error } = useLoad(() => api.purchaseOrders.list(), [])
  return (
    <ListPage<PurchaseOrderRow>
      title="Purchase Orders"
      crumbs={['Purchase', 'Purchase Orders']}
      rows={data?.filter((r) => r.state === 'Purchase Order') ?? null}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.vendor?.name ?? ''} ${r.receipt_status ?? ''} ${r.billing_status}`}
      rowTo={(r) => `/rfq/${r.id}`}
      empty="Belum ada Purchase Order. Buat RFQ lalu klik Confirm Order."
      filters={[
        { label: 'Not Received', test: (r) => r.receipt_status === 'Not Received' },
        { label: 'Waiting Bills', test: (r) => r.billing_status === 'Waiting Bills' },
        { label: 'Fully Billed', test: (r) => r.billing_status === 'Fully Billed' },
      ]}
      columns={[
        baseColumns[0],
        { label: 'Confirmation Date', render: (r) => dateText(r.confirmation_date) },
        baseColumns[2],
        baseColumns[3],
        { label: 'Receipt Status', render: (r) => (r.receipt_status ? <Badge text={r.receipt_status} tone={statusTone(r.receipt_status)} /> : '-') },
        { label: 'Billing Status', render: (r) => <Badge text={r.billing_status} tone={statusTone(r.billing_status)} /> },
      ]}
    />
  )
}

type Line = { material_id: string; qty: string; price: string; tax: string }
type Form = { vendor_id: string; vendor_reference: string; order_date: string; lines: Line[] }
const EMPTY: Form = { vendor_id: '', vendor_reference: '', order_date: todayIso(), lines: [] }

const fromRow = (r: PurchaseOrderRow): Form => ({
  vendor_id: String(r.vendor_id),
  vendor_reference: r.vendor_reference ?? '',
  order_date: r.order_date?.slice(0, 10) ?? '',
  lines: r.lines.map((l) => ({ material_id: String(l.material_id), qty: numText(l.quantity), price: numText(l.unit_price), tax: l.tax ?? '' })),
})

export function RfqForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [po, setPo] = useState<PurchaseOrderRow | null>(null)
  const [printing, setPrinting] = useState(false)
  const [busy, setBusy] = useState(false)
  const { data: vendors } = useLoad(() => api.vendors.list(), [])
  const { data: materials } = useLoad(() => api.materials.list(), [])

  useEffect(() => {
    if (!id) {
      setPo(null)
      setForm({ ...EMPTY, order_date: todayIso() })
      return
    }
    api.purchaseOrders
      .get(Number(id))
      .then((r) => {
        setPo(r)
        setForm(fromRow(r))
      })
      .catch((e) => showError('Gagal mengambil RFQ', e))
  }, [id])

  const state: PoState = po?.state ?? 'RFQ'
  const isPo = state === 'Purchase Order'
  const material = (mid: string) => materials?.find((m) => String(m.id) === mid)
  const vendor = vendors?.find((v) => String(v.id) === form.vendor_id)
  const { rows, untaxed, taxes, total } = totals(form.lines.map((l) => ({ qty: l.qty, price: l.price, tax: l.tax })))

  /** Receive: barang dari vendor diterima di gudang, stok setiap bahan baku bertambah sesuai Quantity. */
  const receive = async () => {
    if (!po) return
    const list = po.lines.map((l) => `- ${l.material?.name ?? 'Bahan'}: +${qty(l.quantity)} ${l.material?.unit ?? ''}`).join('\n')
    if (!window.confirm(`Terima barang untuk ${po.reference}?\n\nStok bertambah:\n${list}`)) return
    setBusy(true)
    try {
      const saved = await api.purchaseOrders.receive(po.id)
      setPo(saved)
      window.alert(`Barang ${saved.reference} diterima. Stok bahan baku bertambah, PO siap ditagih (Waiting Bills).`)
    } catch (e) {
      showError('Gagal Receive', e)
    } finally {
      setBusy(false)
    }
  }

  /** Saat memilih bahan, Unit Price otomatis diisi dari Cost bahan baku. */
  const updateLine = (i: number, field: keyof Line, value: string) =>
    setForm({
      ...form,
      lines: form.lines.map((l, j) => (j !== i ? l : field === 'material_id' ? { ...l, material_id: value, price: numText(material(value)?.cost) } : { ...l, [field]: value })),
    })
  const addLine = () => setForm({ ...form, lines: [...form.lines, { material_id: '', qty: '1', price: '', tax: TAX_12 }] })
  const removeLine = (i: number) => setForm({ ...form, lines: form.lines.filter((_, j) => j !== i) })

  /** Simpan ke database dengan status tertentu (POST kalau baru, PUT kalau sudah ada). */
  const save = async (next: PoState, message?: string) => {
    setBusy(true)
    const payload = {
      vendor_id: Number(form.vendor_id) || 0,
      vendor_reference: form.vendor_reference || null,
      order_date: form.order_date || null,
      state: next,
      lines: form.lines
        .filter((l) => l.material_id)
        .map((l) => ({ material_id: Number(l.material_id), quantity: toNum(l.qty), unit_price: toNum(l.price), tax: l.tax || null })),
    }
    try {
      // 1) Simpan isi form (RFQ baru dibuat dengan status RFQ)
      let saved = po ? await api.purchaseOrders.update(po.id, { ...payload, state: po.state }) : await api.purchaseOrders.create({ ...payload, state: undefined })
      // 2) Majukan status satu per satu, karena alurnya RFQ → RFQ Sent → Purchase Order
      const steps: PoState[] = ['RFQ', 'RFQ Sent', 'Purchase Order']
      for (let i = steps.indexOf(saved.state) + 1; i <= steps.indexOf(next); i++) saved = await api.purchaseOrders.update(saved.id, { state: steps[i] })
      setPo(saved)
      setForm(fromRow(saved))
      if (message) window.alert(message.replace('{ref}', saved.reference))
      if (!id) navigate(`/rfq/${saved.id}`, { replace: true })
    } catch (e) {
      showError('Gagal menyimpan RFQ', e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`RFQ ${po?.reference}`)) return
    try {
      await api.purchaseOrders.remove(po!.id)
      navigate('/rfq')
    } catch (e) {
      showError('Gagal menghapus RFQ', e)
    }
  }

  if (id && !po) return <Loading />

  const docTitle = isPo ? 'Purchase Order' : 'Request for Quotation'

  return (
    <div className="p-5">
      <Breadcrumb items={[isPo ? { label: 'Purchase Orders', to: '/purchase-orders' } : { label: 'Requests for Quotation', to: '/rfq' }, po?.reference ?? 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">Form {docTitle}</h2>

      <div className="flex gap-5">
        <Card className="flex-1 min-w-0">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F3E9DA]">
            <div className="flex items-center gap-2">
              {!isPo && (
                <>
                  <button id="rfq-email" disabled={busy} onClick={() => save('RFQ Sent', `RFQ {ref} dikirim ke ${vendor?.name ?? 'vendor'}${vendor?.email ? ` (${vendor.email})` : ''}.`)} className={CLS.secondaryBtn}>
                    Send by Email
                  </button>
                  <button id="rfq-confirm" disabled={busy} onClick={() => save('Purchase Order')} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                    Confirm Order
                  </button>
                </>
              )}
              {isPo && po?.receipt_status === 'Not Received' && (
                <button id="po-receive" disabled={busy} onClick={receive} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                  Receive
                </button>
              )}
              {isPo && po?.billing_status === 'Waiting Bills' && (
                <button id="po-create-bill" onClick={() => navigate(`/bills/new?po=${po.id}`)} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                  Create Bill
                </button>
              )}
              {po && (
                <button id="rfq-print" onClick={() => setPrinting(true)} className={CLS.secondaryBtn + ' flex items-center gap-2'}>
                  <Icon name="print" size={14} /> {isPo ? 'Print PO' : 'Print RFQ'}
                </button>
              )}
              {po && (
                <button onClick={() => navigate('/rfq/new')} className={CLS.secondaryBtn}>
                  New
                </button>
              )}
            </div>
            <StatusBar states={STATES} current={state} />
          </div>

          <p className="text-xs font-semibold text-gray-400">{docTitle}</p>
          <p className="text-2xl font-semibold text-[#2C1A10] mb-4">
            {po?.reference ?? 'New'}
            {isPo && (
              <span className="ml-3 align-middle">
                {po!.receipt_status && <Badge text={po!.receipt_status} tone={statusTone(po!.receipt_status)} />}{' '}
                <Badge text={po!.billing_status} tone={statusTone(po!.billing_status)} />
              </span>
            )}
          </p>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <FormField label="Vendor" id="rfqvendor" required>
              <Select
                id="rfqvendor"
                value={form.vendor_id}
                options={(vendors ?? []).filter((v) => !v.parent_id).map((v) => ({ value: String(v.id), label: v.name }))}
                placeholder="Pilih vendor"
                onChange={(e) => setForm({ ...form, vendor_id: e.target.value })}
                disabled={isPo}
              />
            </FormField>
            <FormField label="Order Date" id="rfqdate" required>
              <Input id="rfqdate" type="date" value={form.order_date} onChange={(e) => setForm({ ...form, order_date: e.target.value })} readOnly={isPo} />
            </FormField>
            <FormField label="Vendor Reference" id="rfqvref" hint="Nomor penawaran dari vendor (opsional).">
              <Input id="rfqvref" value={form.vendor_reference} onChange={(e) => setForm({ ...form, vendor_reference: e.target.value })} readOnly={isPo} />
            </FormField>
            <FormField label="Company" id="rfqcompany">
              <Input id="rfqcompany" value="PT Lucky Cake House" readOnly className="bg-[#FDF8F0]" />
            </FormField>
          </div>

          <div className="mt-6 flex border-b border-[#E5D5C0]">
            <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">Products</span>
          </div>

          <div className="mt-4 border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  <th className="w-[30%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Product</th>
                  <th className="w-[12%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Quantity</th>
                  <th className="w-[7%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Unit</th>
                  <th className="w-[15%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Unit Price</th>
                  <th className="w-[13%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Taxes</th>
                  <th className="w-[18%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Subtotal</th>
                  <th className="w-[5%]" />
                </tr>
              </thead>
              <tbody>
                {form.lines.map((line, i) => (
                  <tr key={i} className="border-b border-[#F3E9DA]">
                    <td className="px-2 py-1.5">
                      <Select
                        id={`rfqmat-${i}`}
                        value={line.material_id}
                        options={(materials ?? []).map((m) => ({ value: String(m.id), label: `[${m.reference}] ${m.name}` }))}
                        placeholder="Pilih bahan baku"
                        onChange={(e) => updateLine(i, 'material_id', e.target.value)}
                        disabled={isPo}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <Input id={`rfqqty-${i}`} value={line.qty} onChange={(e) => updateLine(i, 'qty', e.target.value)} readOnly={isPo} className="text-right" />
                    </td>
                    <td className="px-2 py-1.5 text-gray-500">{material(line.material_id)?.unit ?? '-'}</td>
                    <td className="px-2 py-1.5">
                      <Input id={`rfqprice-${i}`} value={line.price} onChange={(e) => updateLine(i, 'price', e.target.value)} readOnly={isPo} className="text-right" />
                    </td>
                    <td className="px-2 py-1.5">
                      <Select id={`rfqtax-${i}`} value={line.tax} options={[{ value: TAX_12, label: '12%' }]} placeholder="-" onChange={(e) => updateLine(i, 'tax', e.target.value)} disabled={isPo} />
                    </td>
                    <td className="px-2 py-1.5 text-right font-semibold text-[#2C1A10] whitespace-nowrap">{rupiah(rows[i].subtotal)}</td>
                    <td className="px-1 py-1.5 text-center">
                      {!isPo && (
                        <button onClick={() => removeLine(i)} className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50" title="Hapus baris">
                          <Icon name="trash" size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {!isPo && (
                  <tr>
                    <td colSpan={7} className="px-3 py-2.5">
                      <button id="rfq-add" onClick={addLine} className="text-sm font-medium text-[#C8892A] hover:underline">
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
                <span id="rfq-total">{rupiah(total)}</span>
              </div>
            </div>
          </div>

          <FormBar
            backTo={isPo ? '/purchase-orders' : '/rfq'}
            onSave={isPo ? undefined : () => save(state, 'RFQ {ref} tersimpan.')}
            saving={busy}
            onDelete={po && !isPo ? remove : undefined}
          />
        </Card>

        <div className="w-64 space-y-4">
          <InfoBox>
            <strong>RFQ</strong> dikirim ke vendor untuk meminta penawaran harga. Setelah <strong>Confirm Order</strong>, RFQ menjadi{' '}
            <strong>Purchase Order</strong>. Klik <strong>Receive</strong> saat barang datang: stok bahan baku bertambah dan PO siap ditagih
            (<strong>Waiting Bills</strong>).
          </InfoBox>
        </div>
      </div>

      {printing && po && (
        <PrintModal title={docTitle} reference={po.reference} onClose={() => setPrinting(false)}>
          <SheetHeader title={docTitle} reference={po.reference} dept="Purchase" />
          <div className="grid grid-cols-2 gap-8 mb-6 text-sm text-[#2C1A10]">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-1">Shipping address</p>
              <p className="font-semibold">PT Lucky Cake House</p>
              <p>Malang, Jawa Timur</p>
              <p>Indonesia</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-1">Vendor</p>
              <p className="font-semibold">{vendor?.name}</p>
              <p>{vendor?.street}</p>
              <p>
                {vendor?.city} {vendor?.zip}
              </p>
              <p>{vendor?.phone}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-x-6 mb-5 p-4 rounded-xl bg-[#FDF8F0] border border-[#E5D5C0]">
            <SheetInfo label="Order Date" value={dateText(form.order_date)} />
            <SheetInfo label="Vendor Reference" value={form.vendor_reference} />
            <SheetInfo label="Status" value={state} />
          </div>
          <table className="w-full text-sm border border-[#E5D5C0]">
            <thead>
              <tr className="bg-[#F3E9DA]">
                <th className={TH + ' text-left'}>Description</th>
                {!isPo && <th className={TH + ' text-left'}>Expected Date</th>}
                <th className={TH + ' text-right'}>Qty</th>
                {isPo && <th className={TH + ' text-right'}>Unit Price</th>}
                {isPo && <th className={TH + ' text-left'}>Taxes</th>}
                {isPo && <th className={TH + ' text-right'}>Amount</th>}
              </tr>
            </thead>
            <tbody>
              {form.lines.map((l, i) => {
                const m = material(l.material_id)
                return (
                  <tr key={i} className="border-t border-[#F3E9DA]">
                    <td className="px-3 py-2">{m ? `[${m.reference}] ${m.name}` : '-'}</td>
                    {!isPo && <td className="px-3 py-2 text-gray-500">{dateText(form.order_date)}</td>}
                    <td className="px-3 py-2 text-right">
                      {qty(toNum(l.qty))} {m?.unit}
                    </td>
                    {isPo && <td className="px-3 py-2 text-right text-gray-500">{rupiah(toNum(l.price))}</td>}
                    {isPo && <td className="px-3 py-2 text-gray-500">{l.tax ? '12%' : '-'}</td>}
                    {isPo && <td className="px-3 py-2 text-right font-semibold">{rupiah(rows[i].subtotal)}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
          {isPo && (
            <div className="flex justify-end mt-4">
              <div className="w-64 space-y-1 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Untaxed Amount</span>
                  <span>{rupiah(untaxed)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Taxes</span>
                  <span>{rupiah(taxes)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#2C1A10] font-bold">
                  <span>Total</span>
                  <span>{rupiah(total)}</span>
                </div>
              </div>
            </div>
          )}
        </PrintModal>
      )}
    </div>
  )
}
