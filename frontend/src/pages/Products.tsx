// ============================================================================
// Products: daftar produk jadi + form (tambah / lihat / edit / hapus)
// Alamat: /products (daftar), /products/new (tambah), /products/:id (edit)
// ============================================================================
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { newImage, numText, qty, rupiah, toNum } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { ProductRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { Badge, Breadcrumb, Card, FormField, GeneralInfoTab, ImageCard, InfoBox, Input, Loading, NameInput, RadioGroup, Select, Textarea, Toggle, statusTone } from '../components/ui'

export function ProductList() {
  const { data, loading, error } = useLoad(() => api.products.list(), [])
  return (
    <ListPage<ProductRow>
      title="Products"
      crumbs={['Manufacturing', 'Products']}
      newTo="/products/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.name} ${r.category ?? ''}`}
      rowTo={(r) => `/products/${r.id}`}
      columns={[
        { label: 'Reference', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference}</span> },
        { label: 'Product Name', render: (r) => r.name },
        { label: 'Category', render: (r) => r.category ?? '-' },
        { label: 'Sales Price', align: 'right', render: (r) => rupiah(r.sales_price) },
        { label: 'On Hand', align: 'right', render: (r) => (r.track_inventory ? `${qty(r.qty_on_hand)} ${r.unit}` : '-') },
        { label: 'Status', render: (r) => <Badge text={r.status} tone={statusTone(r.status)} /> },
      ]}
    />
  )
}

/** Isi form produk (semua teks, supaya mudah diketik). */
type Form = {
  reference: string
  name: string
  product_type: string
  track_inventory: boolean
  qty_on_hand: string
  category: string
  unit: string
  sales_price: string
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
  category: 'Cake',
  unit: 'Units',
  sales_price: '',
  status: 'Active',
  internal_notes: '',
  image: '',
}

const fromRow = (r: ProductRow): Form => ({
  reference: r.reference,
  name: r.name,
  product_type: r.product_type,
  track_inventory: Boolean(r.track_inventory),
  qty_on_hand: numText(r.qty_on_hand),
  category: r.category ?? '',
  unit: r.unit,
  sales_price: numText(r.sales_price),
  status: r.status,
  internal_notes: r.internal_notes ?? '',
  image: r.image_url ?? '',
})

export function ProductForm() {
  const { id } = useParams() // undefined = tambah baru
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)

  // Edit: ambil data produk dari API
  useEffect(() => {
    if (!id) return setForm(EMPTY)
    setLoading(true)
    api.products
      .get(Number(id))
      .then((r) => setForm(fromRow(r)))
      .catch((e) => showError('Gagal mengambil produk', e))
      .finally(() => setLoading(false))
  }, [id])

  const update = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [field]: e.target.value })

  const save = async () => {
    setSaving(true)
    const payload = {
      ...form,
      qty_on_hand: form.track_inventory ? toNum(form.qty_on_hand) : 0,
      sales_price: toNum(form.sales_price),
      internal_notes: form.internal_notes || null,
      image: newImage(form.image),
    }
    try {
      const saved = id ? await api.products.update(Number(id), payload) : await api.products.create(payload)
      window.alert(`Produk "${saved.name}" tersimpan.`)
      navigate(`/products/${saved.id}`)
      setForm(fromRow(saved))
    } catch (e) {
      showError('Gagal menyimpan produk', e)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`produk ${form.name}`)) return
    try {
      await api.products.remove(Number(id))
      navigate('/products')
    } catch (e) {
      showError('Gagal menghapus produk (mungkin masih dipakai di BoM / MO)', e)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="p-5">
      <Breadcrumb items={[{ label: 'Products', to: '/products' }, id ? form.reference : 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">{id ? 'Edit Produk' : 'Tambah Produk'}</h2>

      <div className="flex gap-5">
        <Card className="flex-1">
          <NameInput id="pname" label="Product Name" value={form.name} placeholder="e.g. Chocolate Cake" onChange={update('name')} />
          <GeneralInfoTab />

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-4">
              <FormField label="Product Type" id="ptype" required>
                <RadioGroup name="ptype" value={form.product_type} options={['Goods', 'Service', 'Combo']} onChange={update('product_type')} />
              </FormField>
              <FormField label="Track Inventory" id="ptrack" hint="Aktif = stok produk dihitung oleh sistem">
                <Toggle id="ptrack" checked={form.track_inventory} onChange={() => setForm({ ...form, track_inventory: !form.track_inventory })} />
              </FormField>
              {form.track_inventory && (
                <FormField label="Quantity On Hand" id="ponhand" hint="Stok di gudang. Bertambah otomatis saat MO selesai (Mark as Done).">
                  <div className="flex items-center gap-2">
                    <Input id="ponhand" value={form.qty_on_hand} onChange={update('qty_on_hand')} />
                    <span className="text-sm text-gray-400 w-12 flex-shrink-0">{form.unit}</span>
                  </div>
                </FormField>
              )}
            </div>
            <div className="space-y-4">
              <FormField label="Sales Price" id="pprice" required>
                <div className="flex items-center gap-2">
                  <Input id="pprice" value={form.sales_price} onChange={update('sales_price')} />
                  <span className="text-sm text-gray-400">per</span>
                  <div className="w-28 flex-shrink-0">
                    <Select id="punit" value={form.unit} options={['Units', 'kg', 'pcs', 'box', 'L']} onChange={update('unit')} />
                  </div>
                </div>
              </FormField>
              <FormField label="Category" id="pcat" required>
                <Select id="pcat" value={form.category} options={['Cake', 'Pastry', 'Bread', 'Cookie']} onChange={update('category')} />
              </FormField>
              <FormField label="Reference" id="pcode" required>
                <Input id="pcode" value={form.reference} placeholder="e.g. FG-001" onChange={update('reference')} />
              </FormField>
              <FormField label="Status" id="pstatus">
                <Select id="pstatus" value={form.status} options={['Active', 'Inactive']} onChange={update('status')} />
              </FormField>
            </div>
            <div className="col-span-2">
              <FormField label="Internal Notes" id="pdesc">
                <Textarea id="pdesc" value={form.internal_notes} onChange={update('internal_notes')} />
              </FormField>
            </div>
          </div>

          <FormBar backTo="/products" onSave={save} saving={saving} onDelete={id ? remove : undefined} />
        </Card>

        <div className="w-64 space-y-4">
          <ImageCard label="Gambar Produk" image={form.image} onChange={(image) => setForm({ ...form, image })} />
          <InfoBox>
            <strong>Quantity On Hand</strong> diisi sebagai stok awal. Setelah itu stok bertambah otomatis saat <strong>MO selesai (Mark as Done)</strong>.
          </InfoBox>
        </div>
      </div>
    </div>
  )
}
