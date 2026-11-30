// ============================================================================
// format.ts: fungsi bantu: angka, uang, tanggal, gambar
// ============================================================================

/** Teks angka → angka. "0,5" atau "0.5" → 0.5; "Rp 45.000" → 45000 */
export const toNum = (text: string | number | null | undefined) => {
  if (typeof text === 'number') return text
  const t = String(text ?? '').replace(/[^\d,.-]/g, '')
  // "45.000" (titik ribuan) → 45000; "0.5" / "0,5" → 0.5
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''))
  return Number(t.replace(',', '.')) || 0
}

/** Angka dari database ("8.0000") → teks rapi untuk input ("8") */
export const numText = (v: string | number | null | undefined) => String(Number(v ?? 0))

/** Uang Indonesia: 2510500 → "Rp2.510.500" */
export const rupiah = (n: number | string) => 'Rp' + Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 })

/** Jumlah: 0.0015 → "0,0015" */
export const qty = (n: number | string) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 4 })

/** Tanggal hari ini untuk input type="date": "2026-11-06" */
export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** "2026-11-06" → "06/11/2026" */
export const dateText = (iso?: string | null) => {
  const m = (iso ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '-'
}

/** Pajak 12% (Non-Luxury Good) dihitung dari 11/12 harga → sama dengan 11% dari subtotal. */
export const TAX_12 = '12% (Non-Luxury Good)'
export const taxOf = (subtotal: number, tax: string | null | undefined) => (tax ? subtotal * (11 / 12) * 0.12 : 0)

/** Hitung subtotal, pajak, dan total dari baris pembelian. */
export function totals(lines: { qty: string | number; price: string | number; tax: string | null }[]) {
  const rows = lines.map((l) => {
    const subtotal = toNum(l.qty) * toNum(l.price)
    return { subtotal, taxAmount: taxOf(subtotal, l.tax) }
  })
  const untaxed = rows.reduce((s, r) => s + r.subtotal, 0)
  const taxes = rows.reduce((s, r) => s + r.taxAmount, 0)
  return { rows, untaxed, taxes, total: untaxed + taxes }
}

/** Gambar baru (data URL) dikirim ke API; URL lama dari server tidak dikirim ulang. */
export const newImage = (image: string) => (image.startsWith('data:image/') ? image : null)
