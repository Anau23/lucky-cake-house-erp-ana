// ============================================================================
// Deliveries: pengiriman produk ke pelanggan (Tugas 10)
// Alamat: /deliveries, /deliveries/:id
// Delivery WH/OUT dibuat otomatis saat Sales Order di-Confirm (status Ready).
// Validate → status Done, stok produk (Quantity On Hand) berkurang.
// ============================================================================
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { dateText, qty } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { DeliveryRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar } from '../components/FormBar'
import { Badge, Breadcrumb, CARAMEL, CLS, Card, FormField, InfoBox, Input, Loading, StatusBar } from '../components/ui'

export function DeliveryList() {
  const { data, loading, error } = useLoad(() => api.deliveries.list(), [])
  return (
    <ListPage<DeliveryRow>
      title="Deliveries"
      crumbs={['Sales', 'Deliveries']}
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference} ${r.customer?.name ?? ''} ${r.sales_order?.reference ?? ''}`}
      rowTo={(r) => `/deliveries/${r.id}`}
      empty="Belum ada pengiriman. Delivery dibuat otomatis saat Sales Order di-Confirm."
      filters={[
        { label: 'Ready', test: (r) => r.state === 'Ready' },
        { label: 'Done', test: (r) => r.state === 'Done' },
      ]}
      columns={[
        { label: 'Reference', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference}</span> },
        { label: 'Delivery Address', render: (r) => r.customer?.name ?? '-' },
        { label: 'Scheduled Date', render: (r) => dateText(r.scheduled_date) },
        { label: 'Source Document', render: (r) => r.sales_order?.reference ?? '-' },
        { label: 'Status', render: (r) => <Badge text={r.state} tone={r.state === 'Done' ? 'green' : 'amber'} /> },
      ]}
    />
  )
}

export function DeliveryForm() {
  const { id } = useParams()
  const [d, setD] = useState<DeliveryRow | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.deliveries
      .get(Number(id))
      .then(setD)
      .catch((e) => showError('Gagal mengambil delivery', e))
  }, [id])

  if (!d) return <Loading />
  const done = d.state === 'Done'
  const so = d.sales_order!

  /** Validate: barang dikirim, stok produk berkurang. */
  const validate = async () => {
    setBusy(true)
    try {
      setD(await api.deliveries.validate(d.id))
    } catch (e) {
      showError('Gagal Validate delivery', e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="p-5">
      <Breadcrumb items={[{ label: 'Deliveries', to: '/deliveries' }, { label: so.reference, to: `/sales-orders/${so.id}` }, d.reference]} />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">Form Delivery Order</h2>

      <div className="flex gap-5">
        <Card className="flex-1 min-w-0">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F3E9DA]">
            <div className="flex items-center gap-2">
              {!done && (
                <button id="dlv-validate" onClick={validate} disabled={busy} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                  Validate
                </button>
              )}
              <Link to={`/sales-orders/${so.id}`} className={CLS.secondaryBtn}>
                Sales Order {so.reference}
              </Link>
            </div>
            <StatusBar states={['Draft', 'Ready', 'Done']} current={d.state} />
          </div>

          <p className="text-xs font-semibold text-gray-400">Delivery Order</p>
          <p className="text-2xl font-semibold text-[#2C1A10] mb-4">{d.reference}</p>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <FormField label="Delivery Address" id="dlvcustomer">
              <Input id="dlvcustomer" value={d.customer?.name ?? ''} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Scheduled Date" id="dlvdate">
              <Input id="dlvdate" value={dateText(d.scheduled_date)} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Operation Type" id="dlvtype">
              <Input id="dlvtype" value="PT Lucky Cake House: Delivery Orders" readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label={done ? 'Effective Date' : 'Source Document'} id="dlvsrc">
              <Input id="dlvsrc" value={done ? dateText(d.effective_date) : so.reference} readOnly className="bg-[#FDF8F0]" />
            </FormField>
          </div>

          <div className="mt-6 flex border-b border-[#E5D5C0]">
            <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">Operations</span>
          </div>
          <div className="mt-4 border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Product</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Demand</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Quantity</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Unit</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">On Hand</th>
                </tr>
              </thead>
              <tbody>
                {so.lines.map((l) => (
                  <tr key={l.id} className="border-b border-[#F3E9DA] last:border-0">
                    <td className="px-3 py-2 text-[#2C1A10]">
                      [{l.product.reference}] {l.product.name}
                    </td>
                    <td className="px-3 py-2 text-right">{qty(l.quantity)}</td>
                    <td className="px-3 py-2 text-right font-semibold">{qty(l.quantity)}</td>
                    <td className="px-3 py-2 text-gray-500">{l.product.unit}</td>
                    <td className="px-3 py-2 text-right text-gray-500">{qty(l.product.qty_on_hand)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {done && (
            <p className="mt-4 text-sm font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              Barang sudah dikirim ke {d.customer?.name}. Stok produk sudah berkurang (lihat kolom On Hand).
            </p>
          )}

          <FormBar backTo="/deliveries" />
        </Card>

        <div className="w-64 space-y-4">
          <InfoBox>
            Delivery dibuat otomatis saat Sales Order di-<strong>Confirm</strong>. Klik <strong>Validate</strong> kalau barang sudah siap dikirim: stok produk
            (On Hand) berkurang.
          </InfoBox>
        </div>
      </div>
    </div>
  )
}
