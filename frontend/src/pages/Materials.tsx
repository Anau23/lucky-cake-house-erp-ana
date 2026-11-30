// ============================================================================
// Materials: daftar bahan baku + form (tambah / lihat / edit / hapus)
// Alamat: /materials, /materials/new, /materials/:id
// ============================================================================
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { newImage, numText, qty, rupiah, toNum } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { MaterialRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { Badge, Breadcrumb, Card, FormField, GeneralInfoTab, ImageCard, InfoBox, Input, Loading, NameInput, RadioGroup, Select, Textarea, Toggle, statusTone } from '../components/ui'

export function MaterialList() {
  const { data, loading, error } = useLoad(() => api.materials.list(), [])
  return (
    <ListPage<MaterialRow>
      title="Materials"
      crumbs={['Manufacturing', 'Materials']}
      newTo="/materials/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.name} ${r.vendor?.name ?? ''}`}
      rowTo={(r) => `/materials/${r.id}`}
      columns={[
        { label: 'Reference', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference}</span> },
        { label: 'Material Name', render: (r) => r.name },
        { label: 'Vendor', render: (r) => r.vendor?.name ?? 'Internal Source' },
        { label: 'Cost', align: 'right', render: (r) => `${rupiah(r.cost)} / ${r.unit}` },
        { label: 'On Hand', align: 'right', render: (r) => (r.track_inventory ? `${qty(r.qty_on_hand)} ${r.unit}` : '-') },
        { label: 'Status', render: (r) => <Badge text={r.status} tone={statusTone(r.status)} /> },
      ]}
    />
  )
}

type Form = {
  reference: string
  name: string
  product_type: string
  track_inventory: boolean
  qty_on_hand: string
  unit: string
  cost: string
  vendor_id: string // "" = Internal Source
  status: string
  internal_notes: string
  image: string
}

const EMPTY: Form = {
  reference: '',
  name: '',
  product_type: 'Goods',
  track_inventory: true,
  qty_on_hand: '0',
  unit: 'kg',
  cost: '',
  vendor_id: '',
  status: 'Active',
  internal_notes: '',
  image: '',
}

const fromRow = (r: MaterialRow): Form => ({
  reference: r.reference,
  name: r.name,
  product_type: r.product_type,
  track_inventory: Boolean(r.track_inventory),
  qty_on_hand: numText(r.qty_on_hand),
  unit: r.unit,
  cost: numText(r.cost),
  vendor_id: r.vendor_id ? String(r.vendor_id) : '',
  status: r.status,
  internal_notes: r.internal_notes ?? '',
  image: r.image_url ?? '',
})

export function MaterialForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  // Pilihan vendor: vendor Company dan Individual (kontak dari Company tidak ikut)
  const { data: vendors } = useLoad(() => api.vendors.list(), [])

  useEffect(() => {
    if (!id) return setForm(EMPTY)
    setLoading(true)
    api.materials
      .get(Number(id))
      .then((r) => setForm(fromRow(r)))
      .catch((e) => showError('Gagal mengambil bahan baku', e))
      .finally(() => setLoading(false))
  }, [id])

  const update = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [field]: e.target.value })

  const save = async () => {
    setSaving(true)
    const payload = {
      ...form,
      qty_on_hand: form.track_inventory ? toNum(form.qty_on_hand) : 0,
      cost: toNum(form.cost),
      vendor_id: form.vendor_id ? Number(form.vendor_id) : null,
      internal_notes: form.internal_notes || null,
      image: newImage(form.image),
    }
    try {
      const saved = id ? await api.materials.update(Number(id), payload) : await api.materials.create(payload)
      window.alert(`Bahan baku "${saved.name}" tersimpan.`)
      navigate(`/materials/${saved.id}`)
    } catch (e) {
      showError('Gagal menyimpan bahan baku', e)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`bahan baku ${form.name}`)) return
    try {
      await api.materials.remove(Number(id))
      navigate('/materials')
    } catch (e) {
      showError('Gagal menghapus bahan baku (mungkin masih dipakai di BoM / RFQ)', e)
    }
  }

  if (loading) return <Loading />

  const vendorOptions = [
    ...(vendors ?? []).filter((v) => !v.parent_id).map((v) => ({ value: String(v.id), label: v.name })),
    { value: '', label: 'Internal Source' },
  ]

  return (
    <div className="p-5">
      <Breadcrumb items={[{ label: 'Materials', to: '/materials' }, id ? form.reference : 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">{id ? 'Edit Bahan Baku' : 'Tambah Bahan Baku'}</h2>

      <div className="flex gap-5">
        <Card className="flex-1">
          <NameInput id="mname" label="Material Name" value={form.name} placeholder="e.g. Butter" onChange={update('name')} />
          <GeneralInfoTab />

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-4">
              <FormField label="Product Type" id="mtype" required>
                <RadioGroup name="mtype" value={form.product_type} options={['Goods', 'Service', 'Combo']} onChange={update('product_type')} />
              </FormField>
              <FormField label="Track Inventory" id="mtrack" hint="Aktif = stok bahan baku dihitung oleh sistem">
                <Toggle id="mtrack" checked={form.track_inventory} onChange={() => setForm({ ...form, track_inventory: !form.track_inventory })} />
              </FormField>
              {form.track_inventory && (
                <FormField label="Quantity On Hand" id="monhand" hint="Stok di gudang. Berkurang otomatis saat MO selesai (Mark as Done).">
                  <div className="flex items-center gap-2">
                    <Input id="monhand" value={form.qty_on_hand} onChange={update('qty_on_hand')} />
                    <span className="text-sm text-gray-400 w-12 flex-shrink-0">{form.unit}</span>
                  </div>
                </FormField>
              )}
            </div>
            <div className="space-y-4">
              <FormField label="Cost" id="mprice" required>
                <div className="flex items-center gap-2">
                  <Input id="mprice" value={form.cost} onChange={update('cost')} />
                  <span className="text-sm text-gray-400">per</span>
                  <div className="w-28 flex-shrink-0">
                    <Select id="munit" value={form.unit} options={['kg', 'L', 'pcs', 'g', 'ml']} onChange={update('unit')} />
                  </div>
                </div>
              </FormField>
              <FormField label="Vendor" id="mvendor" required>
                <Select id="mvendor" value={form.vendor_id} options={vendorOptions} onChange={update('vendor_id')} />
              </FormField>
              <FormField label="Reference" id="mcode" required>
                <Input id="mcode" value={form.reference} placeholder="e.g. RM-004" onChange={update('reference')} />
              </FormField>
              <FormField label="Status" id="mstatus">
                <Select id="mstatus" value={form.status} options={['Active', 'Inactive']} onChange={update('status')} />
              </FormField>
            </div>
            <div className="col-span-2">
              <FormField label="Internal Notes" id="mdesc">
                <Textarea id="mdesc" value={form.internal_notes} onChange={update('internal_notes')} />
              </FormField>
            </div>
          </div>

          <FormBar backTo="/materials" onSave={save} saving={saving} onDelete={id ? remove : undefined} />
        </Card>

        <div className="w-64 space-y-4">
          <ImageCard label="Gambar Bahan Baku" image={form.image} onChange={(image) => setForm({ ...form, image })} />
          <InfoBox>
            <strong>Cost</strong> adalah harga beli terakhir per satuan. Harga ini otomatis dipakai sebagai Unit Price saat membuat RFQ.
          </InfoBox>
        </div>
      </div>
    </div>
  )
}
