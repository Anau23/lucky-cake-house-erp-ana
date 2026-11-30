// ============================================================================
// Bills of Materials: daftar resep + form (tambah / lihat / edit / hapus)
// Alamat: /boms, /boms/new, /boms/:id
// Pilihan produk dan bahan DIAMBIL dari data yang sudah disimpan, jadi tidak diketik ulang.
// ============================================================================
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { numText, qty, toNum } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { BomRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { Breadcrumb, Card, FormField, Icon, InfoBox, Input, Loading, Select } from '../components/ui'

const BOM_TYPES = ['Manufacture this product', 'Kit']

export function BomList() {
  const { data, loading, error } = useLoad(() => api.boms.list(), [])
  return (
    <ListPage<BomRow>
      title="Bills of Materials"
      crumbs={['Manufacturing', 'Bills of Materials']}
      newTo="/boms/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference ?? ''} ${r.product.reference} ${r.product.name}`}
      rowTo={(r) => `/boms/${r.id}`}
      columns={[
        { label: 'Reference', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference ?? '-'}</span> },
        { label: 'Product', render: (r) => `${r.product.reference} - ${r.product.name}` },
        { label: 'Quantity', align: 'right', render: (r) => `${qty(r.quantity)} ${r.product.unit}` },
        { label: 'Components', align: 'right', render: (r) => `${r.lines.length} bahan` },
        { label: 'BoM Type', render: (r) => r.bom_type },
      ]}
    />
  )
}

type Line = { material_id: string; quantity: string }
type Form = { reference: string; product_id: string; quantity: string; bom_type: string; lines: Line[] }

const EMPTY: Form = { reference: '', product_id: '', quantity: '1', bom_type: BOM_TYPES[0], lines: [] }

const fromRow = (r: BomRow): Form => ({
  reference: r.reference ?? '',
  product_id: String(r.product_id),
  quantity: numText(r.quantity),
  bom_type: r.bom_type,
  lines: r.lines.map((l) => ({ material_id: String(l.material_id), quantity: numText(l.quantity) })),
})

export function BomForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const { data: products } = useLoad(() => api.products.list(), [])
  const { data: materials } = useLoad(() => api.materials.list(), [])

  useEffect(() => {
    if (!id) return setForm(EMPTY)
    setLoading(true)
    api.boms
      .get(Number(id))
      .then((r) => setForm(fromRow(r)))
      .catch((e) => showError('Gagal mengambil BoM', e))
      .finally(() => setLoading(false))
  }, [id])

  const product = products?.find((p) => String(p.id) === form.product_id)
  const material = (mid: string) => materials?.find((m) => String(m.id) === mid)

  /** Ubah satu kolom pada baris komponen ke-i. */
  const updateLine = (i: number, field: keyof Line, value: string) =>
    setForm({ ...form, lines: form.lines.map((l, j) => (j === i ? { ...l, [field]: value } : l)) })
  const addLine = () => setForm({ ...form, lines: [...form.lines, { material_id: '', quantity: '' }] })
  const removeLine = (i: number) => setForm({ ...form, lines: form.lines.filter((_, j) => j !== i) })

  const save = async () => {
    setSaving(true)
    const payload = {
      reference: form.reference || null,
      product_id: Number(form.product_id) || 0,
      quantity: toNum(form.quantity),
      bom_type: form.bom_type,
      lines: form.lines.filter((l) => l.material_id).map((l) => ({ material_id: Number(l.material_id), quantity: toNum(l.quantity) })),
    }
    try {
      const saved = id ? await api.boms.update(Number(id), payload) : await api.boms.create(payload)
      window.alert(`BoM "${saved.reference ?? saved.product.name}" tersimpan (${saved.lines.length} komponen).`)
      navigate(`/boms/${saved.id}`)
    } catch (e) {
      showError('Gagal menyimpan BoM', e)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`BoM ${form.reference}`)) return
    try {
      await api.boms.remove(Number(id))
      navigate('/boms')
    } catch (e) {
      showError('Gagal menghapus BoM (mungkin masih dipakai di MO)', e)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="p-5">
      <Breadcrumb items={[{ label: 'Bills of Materials', to: '/boms' }, id ? form.reference || 'BoM' : 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">{id ? 'Edit Bill of Materials' : 'Tambah Bill of Materials'}</h2>

      <div className="flex gap-5">
        <Card className="flex-1">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Product" id="bproduct" required hint={products?.length === 0 ? 'Belum ada produk. Simpan produk dulu.' : undefined}>
              <Select
                id="bproduct"
                value={form.product_id}
                options={(products ?? []).map((p) => ({ value: String(p.id), label: `${p.reference} - ${p.name}` }))}
                placeholder="Pilih produk"
                onChange={(e) => setForm({ ...form, product_id: e.target.value })}
              />
            </FormField>
            <FormField label="Reference" id="bcode">
              <Input id="bcode" value={form.reference} placeholder="e.g. BOM-001" onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </FormField>
            <FormField label="Quantity" id="bqty" required hint="Resep ini untuk berapa unit produk.">
              <div className="flex gap-2">
                <Input id="bqty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                <Input id="bunit" value={product?.unit ?? ''} readOnly className="w-24 bg-[#FDF8F0]" />
              </div>
            </FormField>
            <FormField label="BoM Type" id="btype" required>
              <div className="flex items-center gap-5 h-[42px]">
                {BOM_TYPES.map((t) => (
                  <label key={t} className="flex items-center gap-2 text-sm text-[#374151] cursor-pointer">
                    <input type="radio" name="btype" checked={form.bom_type === t} onChange={() => setForm({ ...form, bom_type: t })} className="accent-[#C8892A]" />
                    {t}
                  </label>
                ))}
              </div>
            </FormField>
          </div>

          <div className="mt-6 flex border-b border-[#E5D5C0]">
            <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">Components</span>
          </div>

          <div className="mt-4 border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  <th className="w-[8%] px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">No.</th>
                  <th className="w-[50%] px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Component</th>
                  <th className="w-[20%] px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Quantity</th>
                  <th className="w-[12%] px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Unit</th>
                  <th className="w-[10%]" />
                </tr>
              </thead>
              <tbody>
                {form.lines.map((line, i) => (
                  <tr key={i} className="border-b border-[#F3E9DA]">
                    <td className="px-3 py-2 text-xs text-gray-400 font-mono">{String(i + 1).padStart(2, '0')}</td>
                    <td className="px-3 py-2">
                      <Select
                        id={`bmat-${i}`}
                        value={line.material_id}
                        options={(materials ?? []).map((m) => ({ value: String(m.id), label: `${m.reference} - ${m.name}` }))}
                        placeholder="Pilih bahan baku"
                        onChange={(e) => updateLine(i, 'material_id', e.target.value)}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input id={`bqty-${i}`} value={line.quantity} onChange={(e) => updateLine(i, 'quantity', e.target.value)} />
                    </td>
                    <td className="px-3 py-2 text-gray-500">{material(line.material_id)?.unit ?? '-'}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => removeLine(i)} className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50" title="Hapus baris">
                        <Icon name="trash" size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={5} className="px-3 py-2.5">
                    <button id="bom-add" onClick={addLine} className="text-sm font-medium text-[#C8892A] hover:underline">
                      Add a line
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <FormBar backTo="/boms" onSave={save} saving={saving} onDelete={id ? remove : undefined} />
        </Card>

        <div className="w-64 space-y-4">
          <InfoBox>
            Produk dan bahan baku diambil dari data <strong>Products</strong> dan <strong>Materials</strong>. Quantity bahan = jumlah untuk membuat
            Quantity produk di atas.
          </InfoBox>
        </div>
      </div>
    </div>
  )
}
