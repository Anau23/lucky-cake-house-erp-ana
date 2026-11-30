// ============================================================================
// Vendors: daftar vendor (pemasok) + form (tambah / lihat / edit / hapus)
// Alamat: /vendors, /vendors/new, /vendors/:id
// ============================================================================
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { newImage } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { VendorRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { Badge, Breadcrumb, Card, FormField, GeneralInfoTab, ImageCard, InfoBox, Input, Loading, NameInput, RadioGroup, Select, Textarea, Toggle, statusTone } from '../components/ui'

const PROVINCES = ['Jawa Timur', 'Jawa Tengah', 'Jawa Barat', 'DKI Jakarta', 'DI Yogyakarta', 'Banten', 'Bali']

export function VendorList() {
  const { data, loading, error } = useLoad(() => api.vendors.list(), [])
  return (
    <ListPage<VendorRow>
      title="Vendors"
      crumbs={['Purchase', 'Vendors']}
      newTo="/vendors/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.name} ${r.parent?.name ?? ''} ${r.city ?? ''} ${r.email}`}
      rowTo={(r) => `/vendors/${r.id}`}
      columns={[
        { label: 'Name', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.parent ? `${r.parent.name}, ${r.name}` : r.name}</span> },
        { label: 'Type', render: (r) => r.vendor_type },
        { label: 'City', render: (r) => r.city ?? '-' },
        { label: 'Phone', render: (r) => r.phone ?? r.mobile ?? '-' },
        { label: 'Email', render: (r) => r.email },
        { label: 'Status', render: (r) => <Badge text={r.status} tone={statusTone(r.status)} /> },
      ]}
    />
  )
}

type Form = {
  vendor_type: 'Individual' | 'Company'
  name: string
  parent_id: string
  job_position: string
  street: string
  street2: string
  city: string
  state: string
  zip: string
  country: string
  tax_id: string
  is_pkp: boolean
  phone: string
  mobile: string
  email: string
  website: string
  tags: string
  status: string
  internal_notes: string
  image: string
}

const EMPTY: Form = {
  vendor_type: 'Company',
  name: '',
  parent_id: '',
  job_position: '',
  street: '',
  street2: '',
  city: '',
  state: 'Jawa Timur',
  zip: '',
  country: 'Indonesia',
  tax_id: '',
  is_pkp: false,
  phone: '',
  mobile: '',
  email: '',
  website: '',
  tags: '',
  status: 'Active',
  internal_notes: '',
  image: '',
}

const fromRow = (r: VendorRow): Form => ({
  vendor_type: r.vendor_type,
  name: r.name,
  parent_id: r.parent_id ? String(r.parent_id) : '',
  job_position: r.job_position ?? '',
  street: r.street ?? '',
  street2: r.street2 ?? '',
  city: r.city ?? '',
  state: r.state ?? '',
  zip: r.zip ?? '',
  country: r.country,
  tax_id: r.tax_id ?? '',
  is_pkp: Boolean(r.is_pkp),
  phone: r.phone ?? '',
  mobile: r.mobile ?? '',
  email: r.email,
  website: r.website ?? '',
  tags: r.tags ?? '',
  status: r.status,
  internal_notes: r.internal_notes ?? '',
  image: r.image_url ?? '',
})

export function VendorForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const { data: vendors } = useLoad(() => api.vendors.list(), [])

  useEffect(() => {
    if (!id) return setForm(EMPTY)
    setLoading(true)
    api.vendors
      .get(Number(id))
      .then((r) => setForm(fromRow(r)))
      .catch((e) => showError('Gagal mengambil vendor', e))
      .finally(() => setLoading(false))
  }, [id])

  const update = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [field]: e.target.value })

  const individual = form.vendor_type === 'Individual'
  // kosong → null, supaya kolom opsional di database berisi NULL
  const orNull = (v: string) => v.trim() || null

  const save = async () => {
    setSaving(true)
    const payload = {
      vendor_type: form.vendor_type,
      name: form.name,
      parent_id: individual && form.parent_id ? Number(form.parent_id) : null,
      job_position: individual ? orNull(form.job_position) : null,
      street: form.street,
      street2: orNull(form.street2),
      city: form.city,
      state: orNull(form.state),
      zip: orNull(form.zip),
      country: form.country,
      tax_id: orNull(form.tax_id),
      is_pkp: form.is_pkp,
      phone: orNull(form.phone),
      mobile: orNull(form.mobile),
      email: form.email,
      website: orNull(form.website),
      tags: orNull(form.tags),
      status: form.status,
      internal_notes: orNull(form.internal_notes),
      image: newImage(form.image),
    }
    try {
      const saved = id ? await api.vendors.update(Number(id), payload) : await api.vendors.create(payload)
      window.alert(`Vendor "${saved.name}" tersimpan.`)
      navigate(`/vendors/${saved.id}`)
    } catch (e) {
      showError('Gagal menyimpan vendor', e)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`vendor ${form.name}`)) return
    try {
      await api.vendors.remove(Number(id))
      navigate('/vendors')
    } catch (e) {
      showError('Gagal menghapus vendor (mungkin masih dipakai di bahan baku / RFQ)', e)
    }
  }

  if (loading) return <Loading />

  const companies = (vendors ?? []).filter((v) => v.vendor_type === 'Company' && String(v.id) !== id)

  return (
    <div className="p-5">
      <Breadcrumb items={[{ label: 'Vendors', to: '/vendors' }, id ? form.name : 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">{id ? 'Edit Vendor' : 'Tambah Vendor'}</h2>

      <div className="flex gap-5">
        <Card className="flex-1">
          <RadioGroup name="vtype" value={form.vendor_type} options={['Individual', 'Company']} onChange={update('vendor_type')} />
          <NameInput id="vname" label="Vendor Name" value={form.name} placeholder="e.g. PT Sumber Bahan Bakery" onChange={update('name')} />

          {individual && (
            <div className="mt-4">
              <FormField label="Company" id="vcompany" hint="Opsional. Isi jika individu ini adalah kontak dari vendor Company.">
                <Select
                  id="vcompany"
                  value={form.parent_id}
                  options={companies.map((c) => ({ value: String(c.id), label: c.name }))}
                  placeholder="Pilih company"
                  onChange={update('parent_id')}
                />
              </FormField>
            </div>
          )}

          <GeneralInfoTab />

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-4">
              <FormField label="Address" id="vstreet" required>
                <div className="space-y-2">
                  <Input id="vstreet" value={form.street} placeholder="Street..." onChange={update('street')} />
                  <Input id="vstreet2" value={form.street2} placeholder="Street 2..." onChange={update('street2')} />
                  <div className="flex gap-2">
                    <Input id="vcity" value={form.city} placeholder="City" onChange={update('city')} />
                    <div className="w-36 flex-shrink-0">
                      <Select id="vstate" value={form.state} options={PROVINCES} onChange={update('state')} />
                    </div>
                    <div className="w-24 flex-shrink-0">
                      <Input id="vzip" value={form.zip} placeholder="ZIP" onChange={update('zip')} />
                    </div>
                  </div>
                  <Select id="vcountry" value={form.country} options={['Indonesia']} onChange={update('country')} />
                </div>
              </FormField>
              <FormField label="Tax ID" id="vtax" hint="NPWP vendor (opsional)">
                <Input id="vtax" value={form.tax_id} onChange={update('tax_id')} />
              </FormField>
              <FormField label="ID PKP" id="vpkp" hint="Aktif = vendor adalah Pengusaha Kena Pajak">
                <Toggle id="vpkp" checked={form.is_pkp} onChange={() => setForm({ ...form, is_pkp: !form.is_pkp })} />
              </FormField>
              <FormField label="Status" id="vstatus">
                <Select id="vstatus" value={form.status} options={['Active', 'Inactive']} onChange={update('status')} />
              </FormField>
            </div>
            <div className="space-y-4">
              {individual && (
                <FormField label="Job Position" id="vjob">
                  <Input id="vjob" value={form.job_position} placeholder="e.g. Sales Manager" onChange={update('job_position')} />
                </FormField>
              )}
              <FormField label="Phone" id="vphone">
                <Input id="vphone" value={form.phone} onChange={update('phone')} />
              </FormField>
              <FormField label="Mobile" id="vmobile">
                <Input id="vmobile" value={form.mobile} onChange={update('mobile')} />
              </FormField>
              <FormField label="Email" id="vemail" required>
                <Input id="vemail" type="email" value={form.email} onChange={update('email')} />
              </FormField>
              <FormField label="Website Link" id="vweb">
                <Input id="vweb" value={form.website} onChange={update('website')} />
              </FormField>
              <FormField label="Tags" id="vtags">
                <Input id="vtags" value={form.tags} placeholder="e.g. Vendor Bahan Baku" onChange={update('tags')} />
              </FormField>
            </div>
            <div className="col-span-2">
              <FormField label="Internal Notes" id="vdesc">
                <Textarea id="vdesc" value={form.internal_notes} onChange={update('internal_notes')} />
              </FormField>
            </div>
          </div>

          <FormBar backTo="/vendors" onSave={save} saving={saving} onDelete={id ? remove : undefined} />
        </Card>

        <div className="w-64 space-y-4">
          <ImageCard label="Logo / Foto Vendor" image={form.image} onChange={(image) => setForm({ ...form, image })} />
          <InfoBox>
            Vendor yang disimpan menjadi pilihan <strong>Vendor</strong> di form Bahan Baku dan RFQ.
          </InfoBox>
        </div>
      </div>
    </div>
  )
}
