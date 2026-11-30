// ============================================================================
// Customers: daftar pelanggan + form (tambah / lihat / edit / hapus)
// Alamat: /customers, /customers/new, /customers/:id
// Susunan field mengikuti form Customer di Odoo (Sales > Orders > Customers)
// ============================================================================
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { newImage } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { CustomerRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar, confirmDelete } from '../components/FormBar'
import { Badge, Breadcrumb, Card, FormField, GeneralInfoTab, ImageCard, InfoBox, Input, Loading, NameInput, RadioGroup, Select, Textarea, statusTone } from '../components/ui'

const PROVINCES = ['Jawa Timur', 'Jawa Tengah', 'Jawa Barat', 'DKI Jakarta', 'DI Yogyakarta', 'Banten', 'Bali']
const PAYMENT_TERMS = ['Immediate Payment', '15 Days', '30 Days']

export function CustomerList() {
  const { data, loading, error } = useLoad(() => api.customers.list(), [])
  return (
    <ListPage<CustomerRow>
      title="Customers"
      crumbs={['Sales', 'Customers']}
      newTo="/customers/new"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.name} ${r.city ?? ''} ${r.email ?? ''}`}
      rowTo={(r) => `/customers/${r.id}`}
      columns={[
        { label: 'Name', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.name}</span> },
        { label: 'Type', render: (r) => r.customer_type },
        { label: 'City', render: (r) => r.city ?? '-' },
        { label: 'Phone', render: (r) => r.phone ?? '-' },
        { label: 'Email', render: (r) => r.email ?? '-' },
        { label: 'Status', render: (r) => <Badge text={r.status} tone={statusTone(r.status)} /> },
      ]}
    />
  )
}

type Form = {
  customer_type: 'Individual' | 'Company'
  name: string
  street: string
  street2: string
  city: string
  state: string
  zip: string
  country: string
  tax_id: string
  phone: string
  email: string
  website: string
  tags: string
  payment_terms: string
  status: string
  internal_notes: string
  image: string
  company_employer: string
  job_position: string
}

const EMPTY: Form = {
  customer_type: 'Company', name: '', street: '', street2: '', city: '', state: 'Jawa Timur', zip: '', country: 'Indonesia',
  tax_id: '', phone: '', email: '', website: '', tags: '', payment_terms: 'Immediate Payment', status: 'Active', internal_notes: '', image: '',
  company_employer: '', job_position: '',
}

const fromRow = (r: CustomerRow): Form => ({
  customer_type: r.customer_type, name: r.name, street: r.street ?? '', street2: r.street2 ?? '', city: r.city ?? '', state: r.state ?? '',
  zip: r.zip ?? '', country: r.country, tax_id: r.tax_id ?? '', phone: r.phone ?? '', email: r.email ?? '',
  website: r.website ?? '', tags: r.tags ?? '', payment_terms: r.payment_terms ?? 'Immediate Payment', status: r.status,
  internal_notes: r.internal_notes ?? '', image: r.image_url ?? '',
  company_employer: r.company_employer ?? '', job_position: r.job_position ?? '',
})

export function CustomerForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return setForm(EMPTY)
    setLoading(true)
    api.customers
      .get(Number(id))
      .then((r) => setForm(fromRow(r)))
      .catch((e) => showError('Gagal mengambil customer', e))
      .finally(() => setLoading(false))
  }, [id])

  const update = (field: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [field]: e.target.value })
  // kosong → null, supaya kolom opsional di database berisi NULL
  const orNull = (v: string) => v.trim() || null

  const save = async () => {
    setSaving(true)
    const payload = {
      customer_type: form.customer_type, name: form.name, street: orNull(form.street), street2: orNull(form.street2), city: orNull(form.city),
      state: orNull(form.state), zip: orNull(form.zip), country: form.country, tax_id: orNull(form.tax_id), phone: orNull(form.phone),
      email: orNull(form.email), website: orNull(form.website), tags: orNull(form.tags),
      payment_terms: form.payment_terms, status: form.status, company_employer: orNull(form.company_employer), job_position: orNull(form.job_position), internal_notes: orNull(form.internal_notes), image: newImage(form.image),
    }
    try {
      const saved = id ? await api.customers.update(Number(id), payload) : await api.customers.create(payload)
      window.alert(`Customer "${saved.name}" tersimpan.`)
      navigate(`/customers/${saved.id}`)
    } catch (e) {
      showError('Gagal menyimpan customer', e)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete(`customer ${form.name}`)) return
    try {
      await api.customers.remove(Number(id))
      navigate('/customers')
    } catch (e) {
      showError('Gagal menghapus customer (mungkin masih dipakai di Sales Order)', e)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="p-5">
      <Breadcrumb items={[{ label: 'Customers', to: '/customers' }, id ? form.name : 'New']} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">{id ? 'Edit Customer' : 'Tambah Customer'}</h2>

      <div className="flex gap-5">
        <Card className="flex-1">
          <RadioGroup name="ctype" value={form.customer_type} options={['Individual', 'Company']} onChange={update('customer_type')} />
          <NameInput id="cname" label="Customer Name" value={form.name} placeholder="e.g. Toko Roti Bahagia" onChange={update('name')} />

          <GeneralInfoTab />

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-4">
              <FormField label="Address" id="cstreet" required>
                <div className="space-y-2">
                  <Input id="cstreet" value={form.street} placeholder="Street..." onChange={update('street')} />
                  <Input id="cstreet2" value={form.street2} placeholder="Street 2..." onChange={update('street2')} />
                  <div className="flex gap-2">
                    <Input id="ccity" value={form.city} placeholder="City" onChange={update('city')} />
                    <div className="w-36 flex-shrink-0">
                      <Select id="cstate" value={form.state} options={PROVINCES} onChange={update('state')} />
                    </div>
                    <div className="w-24 flex-shrink-0">
                      <Input id="czip" value={form.zip} placeholder="ZIP" onChange={update('zip')} />
                    </div>
                  </div>
                  <Select id="ccountry" value={form.country} options={['Indonesia']} onChange={update('country')} />
                </div>
              </FormField>
              <FormField label="NPWP/NIK" id="ctax" hint="NPWP untuk Company, NIK untuk Individual (opsional)">
                <Input id="ctax" value={form.tax_id} onChange={update('tax_id')} />
              </FormField>
              <FormField label="Payment Terms" id="cterms" hint="Tab Sales & Purchase di Odoo. Jadi default di Quotation.">
                <Select id="cterms" value={form.payment_terms} options={PAYMENT_TERMS} onChange={update('payment_terms')} />
              </FormField>
              <FormField label="Status" id="cstatus">
                <Select id="cstatus" value={form.status} options={['Active', 'Inactive']} onChange={update('status')} />
              </FormField>
            </div>
            <div className="space-y-4">
              <FormField label="Company Employer" id="cemployer" hint="Untuk Individual yang bekerja di perusahaan (opsional)">
                <Input id="cemployer" value={form.company_employer} onChange={update('company_employer')} />
              </FormField>
              <FormField label="Phone" id="cphone">
                <Input id="cphone" value={form.phone} onChange={update('phone')} />
              </FormField>
              <FormField label="Email" id="cemail" required>
                <Input id="cemail" type="email" value={form.email} onChange={update('email')} />
              </FormField>
              <FormField label="Job Position" id="cjob">
                <Input id="cjob" value={form.job_position} placeholder="e.g. Sales Director" onChange={update('job_position')} />
              </FormField>
              <FormField label="Website" id="cweb">
                <Input id="cweb" value={form.website} onChange={update('website')} />
              </FormField>
              <FormField label="Tags" id="ctags">
                <Input id="ctags" value={form.tags} placeholder="e.g. Toko Roti" onChange={update('tags')} />
              </FormField>
            </div>
            <div className="col-span-2">
              <FormField label="Internal Notes" id="cnotes">
                <Textarea id="cnotes" value={form.internal_notes} onChange={update('internal_notes')} />
              </FormField>
            </div>
          </div>

          <FormBar backTo="/customers" onSave={save} saving={saving} onDelete={id ? remove : undefined} />
        </Card>

        <div className="w-64 space-y-4">
          <ImageCard label="Logo / Foto Customer" image={form.image} onChange={(image) => setForm({ ...form, image })} />
          <InfoBox>
            Customer yang disimpan menjadi pilihan <strong>Customer</strong> di form Quotation.
          </InfoBox>
        </div>
      </div>
    </div>
  )
}
