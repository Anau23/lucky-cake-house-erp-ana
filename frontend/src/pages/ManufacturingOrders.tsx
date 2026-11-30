// ============================================================================
// Manufacturing Orders: daftar perintah produksi + form 4 tahap
// Alamat: /manufacturing-orders, /manufacturing-orders/new, /manufacturing-orders/:id
//
// 4 tahap (tombol berganti sesuai status):
//   1. Mark as ToDo        Draft → Confirmed (MO disimpan, nomor MO/00001 dibuat)
//   2. Check Availability  bandingkan kebutuhan bahan dengan stok (On Hand)
//   3. Produce             Confirmed → In Progress
//   4. Mark as Done        In Progress → Done (stok bahan berkurang, stok produk bertambah)
// ============================================================================
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { dateText, qty, todayIso, toNum } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { MoRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { PrintModal } from '../components/PrintModal'
import { Badge, Breadcrumb, CARAMEL, CLS, Card, FormField, Icon, InfoBox, Input, Loading, Select, SheetHeader, SheetInfo, StatusBar, TH, statusTone } from '../components/ui'

const STATES = ['Draft', 'Confirmed', 'In Progress', 'Done']

export function MoList() {
  const { data, loading, error } = useLoad(() => api.mos.list(), [])
  return (
    <ListPage<MoRow>
      title="Manufacturing Orders"
      crumbs={['Manufacturing', 'Manufacturing Orders']}
      newTo="/manufacturing-orders/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.product?.name ?? ''} ${r.state}`}
      rowTo={(r) => `/manufacturing-orders/${r.id}`}
      filters={[
        { label: 'Confirmed', test: (r) => r.state === 'Confirmed' },
        { label: 'In Progress', test: (r) => r.state === 'In Progress' },
        { label: 'Done', test: (r) => r.state === 'Done' },
      ]}
      columns={[
        { label: 'Reference', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference}</span> },
        { label: 'Product', render: (r) => (r.product ? `${r.product.reference} - ${r.product.name}` : '-') },
        { label: 'Quantity', align: 'right', render: (r) => `${qty(r.quantity_to_produce)} ${r.product?.unit ?? ''}` },
        { label: 'Planned Date', render: (r) => dateText(r.planned_date) },
        { label: 'Responsible', render: (r) => r.responsible ?? '-' },
        { label: 'Status', render: (r) => <Badge text={r.state} tone={statusTone(r.state)} /> },
      ]}
    />
  )
}

type Form = { product_id: string; bom_id: string; quantity: string; planned_date: string; responsible: string }
const EMPTY: Form = { product_id: '', bom_id: '', quantity: '1', planned_date: todayIso(), responsible: 'Admin User' }

export function MoForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [mo, setMo] = useState<MoRow | null>(null) // MO yang sudah disimpan
  const [checked, setChecked] = useState(false) // sudah klik Check Availability
  const [printing, setPrinting] = useState(false)
  const [busy, setBusy] = useState(false)
  const { data: products } = useLoad(() => api.products.list(), [])
  const { data: boms } = useLoad(() => api.boms.list(), [])
  const { data: materials, reload: reloadMaterials } = useLoad(() => api.materials.list(), [])

  const loadMo = async (moId: number) => {
    const r = await api.mos.get(moId)
    setMo(r)
    setForm({
      product_id: String(r.product_id),
      bom_id: String(r.bom_id),
      quantity: String(Number(r.quantity_to_produce)),
      planned_date: r.planned_date ?? '',
      responsible: r.responsible ?? '',
    })
  }

  useEffect(() => {
    setChecked(false)
    if (!id) {
      setMo(null)
      setForm(EMPTY)
      return
    }
    loadMo(Number(id)).catch((e) => showError('Gagal mengambil MO', e))
  }, [id])

  const state = mo?.state ?? 'Draft'
  const locked = state !== 'Draft'
  const product = products?.find((p) => String(p.id) === form.product_id)
  const bom = boms?.find((b) => String(b.id) === form.bom_id)
  const bomOptions = (boms ?? []).filter((b) => String(b.product_id) === form.product_id)
  const toProduce = toNum(form.quantity)

  /** Baris komponen = isi BoM × Quantity To Produce. Contoh: 0,3 kg tepung × 100 unit = 30 kg. */
  const rows = (bom?.lines ?? []).map((l) => {
    const m = materials?.find((x) => x.id === l.material_id) ?? l.material
    const toConsume = Number(((toNum(l.quantity) / (toNum(bom!.quantity) || 1)) * toProduce).toFixed(4))
    const onHand = toNum(m.qty_on_hand)
    return {
      key: l.id,
      name: `${m.reference} - ${m.name}`,
      unit: m.unit,
      toConsume,
      onHand,
      reserved: checked || state === 'In Progress' || state === 'Done' ? Math.min(toConsume, Math.max(onHand, 0)) : 0,
      consumed: state === 'In Progress' || state === 'Done' ? toConsume : 0,
    }
  })
  const enough = rows.every((r) => r.onHand >= r.toConsume)

  /** Tahap 1: simpan MO ke database. Sistem memberi nomor MO dan status Confirmed. */
  const markTodo = async () => {
    setBusy(true)
    try {
      const saved = await api.mos.create({
        product_id: Number(form.product_id) || 0,
        bom_id: Number(form.bom_id) || 0,
        quantity_to_produce: toProduce,
        planned_date: form.planned_date || null,
        responsible: form.responsible || null,
      })
      // MO baru berstatus Draft, lalu langsung dikonfirmasi (Mark as ToDo)
      if (saved.state === 'Draft') await api.mos.setState(saved.id, 'Confirmed')
      navigate(`/manufacturing-orders/${saved.id}`)
    } catch (e) {
      showError('Gagal membuat MO', e)
    } finally {
      setBusy(false)
    }
  }

  /** Tahap 3 dan 4: ubah status. Saat Done, stok berubah. */
  const setState = async (next: 'In Progress' | 'Done') => {
    setBusy(true)
    try {
      await api.mos.setState(mo!.id, next)
      await loadMo(mo!.id)
      if (next === 'Done') await reloadMaterials() // stok bahan di layar ikut diperbarui
    } catch (e) {
      showError('Gagal mengubah status MO', e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`MO ${mo?.reference}`)) return
    try {
      await api.mos.remove(mo!.id)
      navigate('/manufacturing-orders')
    } catch (e) {
      showError('Gagal menghapus MO', e)
    }
  }

  if (id && !mo) return <Loading />

  const stage =
    state === 'Draft'
      ? { label: 'Mark as ToDo', run: markTodo }
      : state === 'Confirmed' && !checked
        ? { label: 'Check Availability', run: async () => setChecked(true) }
        : state === 'Confirmed'
          ? { label: 'Produce', run: () => setState('In Progress') }
          : state === 'In Progress'
            ? { label: 'Mark as Done', run: () => setState('Done') }
            : null

  const status = state === 'Draft' ? '-' : !checked && state === 'Confirmed' ? 'Waiting (belum dicek)' : enough ? 'Available' : 'Not Available'

  return (
    <div className="p-5">
      <Breadcrumb items={[{ label: 'Manufacturing Orders', to: '/manufacturing-orders' }, mo?.reference ?? 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">Form Manufacturing Order</h2>

      <div className="flex gap-5">
        <Card className="flex-1">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F3E9DA]">
            <div className="flex items-center gap-2">
              {stage && (
                <button id="mo-stage" onClick={stage.run} disabled={busy} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                  {stage.label}
                </button>
              )}
              {mo && (
                <button id="mo-print" onClick={() => setPrinting(true)} className={CLS.secondaryBtn + ' flex items-center gap-2'}>
                  <Icon name="print" size={14} /> Print
                </button>
              )}
              {mo && (
                <button onClick={() => navigate('/manufacturing-orders/new')} className={CLS.secondaryBtn}>
                  New
                </button>
              )}
            </div>
            <StatusBar states={STATES} current={state} />
          </div>

          <p className="text-2xl font-semibold text-[#2C1A10] mb-4">{mo?.reference ?? 'New'}</p>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-4">
              <FormField label="Product" id="moproduct" required>
                <Select
                  id="moproduct"
                  value={form.product_id}
                  options={(products ?? []).map((p) => ({ value: String(p.id), label: `${p.reference} - ${p.name}` }))}
                  placeholder="Pilih produk"
                  onChange={(e) => setForm({ ...form, product_id: e.target.value, bom_id: '' })}
                  disabled={locked}
                />
              </FormField>
              <FormField label="Quantity To Produce" id="moqty" required>
                <div className="flex gap-2">
                  <Input id="moqty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} readOnly={locked} />
                  <Input id="mounit" value={product?.unit ?? ''} readOnly className="w-24 bg-[#FDF8F0]" />
                </div>
              </FormField>
              <FormField
                label="Bill of Material"
                id="mobom"
                required
                hint={form.product_id && bomOptions.length === 0 ? 'Produk ini belum punya BoM. Buat BoM dulu.' : undefined}
              >
                <Select
                  id="mobom"
                  value={form.bom_id}
                  options={bomOptions.map((b) => ({ value: String(b.id), label: `${b.reference ?? 'BoM'}: ${b.product.name}` }))}
                  placeholder="Pilih BoM"
                  onChange={(e) => setForm({ ...form, bom_id: e.target.value })}
                  disabled={locked}
                />
              </FormField>
            </div>
            <div className="space-y-4">
              <FormField label="Planned Date" id="modate">
                <Input id="modate" type="date" value={form.planned_date} onChange={(e) => setForm({ ...form, planned_date: e.target.value })} readOnly={locked} />
              </FormField>
              <FormField label="Responsible" id="moresp">
                <Input id="moresp" value={form.responsible} onChange={(e) => setForm({ ...form, responsible: e.target.value })} readOnly={locked} />
              </FormField>
              <FormField label="Component Status" id="moavail">
                <Input
                  id="moavail"
                  value={status}
                  readOnly
                  className={status === 'Not Available' ? 'bg-red-50 text-red-600 font-semibold' : 'bg-[#FDF8F0]'}
                />
              </FormField>
            </div>
          </div>

          <div className="mt-6 flex border-b border-[#E5D5C0]">
            <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">Components</span>
          </div>
          <div className="mt-4 border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  <th className="w-[46%] px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Product</th>
                  <th className="w-[14%] px-3 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">On Hand</th>
                  <th className="w-[14%] px-3 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">To Consume</th>
                  <th className="w-[10%] px-3 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Reserved</th>
                  <th className="w-[10%] px-3 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Consumed</th>
                  <th className="w-[6%] px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Unit</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-3 text-xs text-gray-400">
                      Pilih Product dan Bill of Material. Komponen dihitung otomatis: BoM × Quantity To Produce.
                    </td>
                  </tr>
                )}
                {rows.map((r) => (
                  <tr key={r.key} className="border-b border-[#F3E9DA] last:border-0">
                    <td className="px-3 py-2 text-[#2C1A10]">{r.name}</td>
                    <td className="px-3 py-2 text-right text-gray-500">{qty(r.onHand)}</td>
                    <td className={`px-3 py-2 text-right font-semibold ${checked && r.onHand < r.toConsume ? 'text-red-600' : 'text-[#2C1A10]'}`}>{qty(r.toConsume)}</td>
                    <td className="px-3 py-2 text-right text-gray-500">{qty(r.reserved)}</td>
                    <td className="px-3 py-2 text-right text-gray-500">{qty(r.consumed)}</td>
                    <td className="px-3 py-2 text-gray-500">{r.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {state === 'Done' && (
            <p className="mt-4 text-sm font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              Produksi selesai: {qty(toProduce)} {product?.unit} {product?.name}. Stok sudah diperbarui.
            </p>
          )}

          <FormBar backTo="/manufacturing-orders" onDelete={mo && state !== 'Done' ? remove : undefined} />
        </Card>

        <div className="w-64 space-y-4">
          <InfoBox>
            Komponen dihitung otomatis: <strong>BoM × Quantity To Produce</strong>. Saat <strong>Mark as Done</strong>, stok bahan berkurang dan stok
            produk bertambah.
          </InfoBox>
        </div>
      </div>

      {printing && mo && (
        <PrintModal title="Production Order" reference={mo.reference} onClose={() => setPrinting(false)}>
          <SheetHeader title="Production Order" reference={mo.reference} />
          <div className="grid grid-cols-3 gap-x-6 gap-y-4 mb-6 p-4 rounded-xl bg-[#FDF8F0] border border-[#E5D5C0]">
            <SheetInfo label="Product" value={product ? `${product.reference} - ${product.name}` : ''} />
            <SheetInfo label="Quantity To Produce" value={`${qty(toProduce)} ${product?.unit ?? ''}`} />
            <SheetInfo label="Bill of Material" value={bom?.reference ?? ''} />
            <SheetInfo label="Planned Date" value={dateText(form.planned_date)} />
            <SheetInfo label="Responsible" value={form.responsible} />
            <SheetInfo label="Status" value={state} />
          </div>
          <p className="text-sm font-bold text-[#2C1A10] mb-2">Components</p>
          <table className="w-full text-sm border border-[#E5D5C0]">
            <thead>
              <tr className="bg-[#F3E9DA]">
                <th className={TH + ' text-left'}>Product</th>
                <th className={TH + ' text-right'}>To Consume</th>
                <th className={TH + ' text-right'}>Reserved</th>
                <th className={TH + ' text-right'}>Consumed</th>
                <th className={TH + ' text-left'}>Unit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-[#F3E9DA]">
                  <td className="px-3 py-2">{r.name}</td>
                  <td className="px-3 py-2 text-right font-semibold">{qty(r.toConsume)}</td>
                  <td className="px-3 py-2 text-right text-gray-500">{qty(r.reserved)}</td>
                  <td className="px-3 py-2 text-right text-gray-500">{qty(r.consumed)}</td>
                  <td className="px-3 py-2 text-gray-500">{r.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grid grid-cols-3 gap-8 mt-14 text-center">
            {['Dibuat oleh', 'Diperiksa oleh', 'Disetujui oleh'].map((role, i) => (
              <div key={role}>
                <p className="text-xs text-gray-500 mb-14">{role}</p>
                <div className="border-t border-[#2C1A10] pt-1 text-xs font-medium">{i === 0 ? form.responsible : ' '}</div>
              </div>
            ))}
          </div>
        </PrintModal>
      )}
    </div>
  )
}
