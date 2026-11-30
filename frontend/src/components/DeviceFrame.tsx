/**
 * ============================================================================
 *  DeviceFrame: menampilkan aplikasi di dalam bingkai laptop (MacBook)
 * ============================================================================
 *
 *  Cara kerjanya:
 *   1. Aplikasi asli (App.tsx) dimuat di dalam <iframe> dengan alamat "/?mode=app".
 *      iframe = "jendela browser kecil" di dalam halaman. Karena punya layarnya
 *      sendiri, aplikasi di dalamnya selalu melihat layar berukuran 1440 × 900,
 *      jadi tata letaknya persis sama seperti di laptop sungguhan.
 *   2. Bingkai laptop (bezel hitam, notch kamera, alas perak) digambar dengan CSS.
 *   3. Seluruh laptop diperkecil/diperbesar (CSS transform: scale) supaya
 *      selalu muat di jendela browser, berapa pun ukuran layarnya.
 *
 *  App.tsx sama sekali tidak diubah. Mode layar penuh tetap bisa dibuka
 *  lewat tombol "Layar penuh" (alamat: /?mode=app).
 *  Pemilihan tampilan (bingkai atau layar penuh) ada di main.tsx.
 * ============================================================================
 */

import { useEffect, useState } from 'react'

// ── Ukuran (dalam pixel, sebelum di-scale) ──────────────────────────────────
const SCREEN_W = 1440 // lebar layar laptop yang "dilihat" aplikasi
const SCREEN_H = 900 // tinggi layar laptop
const BEZEL = 18 // tebal bingkai hitam di sisi kiri, kanan, bawah
const BEZEL_TOP = 26 // bingkai atas sedikit lebih tebal (tempat kamera)
const BASE_H = 34 // tinggi alas (bagian keyboard yang terlihat dari depan)
const BASE_OVERHANG = 90 // alas lebih lebar dari layar, di masing-masing sisi

// Ukuran total laptop (layar + bingkai + alas)
const LID_W = SCREEN_W + BEZEL * 2
const LID_H = SCREEN_H + BEZEL_TOP + BEZEL
const TOTAL_W = LID_W + BASE_OVERHANG * 2
const TOTAL_H = LID_H + BASE_H

const PADDING = 32 // jarak laptop ke tepi jendela browser
const TOOLBAR_H = 56 // tinggi bar tombol di atas laptop

/** Hitung skala supaya laptop muat di jendela browser saat ini. */
function useFitScale() {
  const calc = () => {
    const availW = window.innerWidth - PADDING * 2
    const availH = window.innerHeight - PADDING * 2 - TOOLBAR_H
    return Math.min(availW / TOTAL_W, availH / TOTAL_H, 1) // maksimal 1 (ukuran asli)
  }

  const [scale, setScale] = useState(calc)

  useEffect(() => {
    // Hitung ulang setiap kali ukuran jendela berubah
    const onResize = () => setScale(calc())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return scale
}

export default function DeviceFrame() {
  const scale = useFitScale()

  return (
    <div className="min-h-screen w-full flex flex-col items-center" style={{ backgroundColor: '#F2F2F2' }}>
      {/* ── Bar tombol di atas laptop ── */}
      <div className="w-full flex items-center justify-between px-8" style={{ height: TOOLBAR_H }}>
        <p className="text-sm font-semibold text-[#2C1A10]">
          PT Lucky Cake House <span className="font-normal text-gray-400">· ERP Prototype</span>
        </p>
        <a
          href="/?mode=app"
          className="text-xs font-medium text-gray-500 hover:text-[#C8892A] border border-gray-300 rounded-lg px-3 py-1.5 bg-white"
        >
          Layar penuh ↗
        </a>
      </div>

      {/* ── Area laptop. Ukurannya = ukuran laptop setelah di-scale ── */}
      <div className="flex-1 flex items-center justify-center w-full">
        <div style={{ width: TOTAL_W * scale, height: TOTAL_H * scale }}>
          {/* Laptop dalam ukuran asli, lalu diperkecil dari pojok kiri atas */}
          <div style={{ width: TOTAL_W, height: TOTAL_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            {/* ── Tutup laptop (bingkai hitam + layar) ── */}
            <div
              style={{
                width: LID_W,
                height: LID_H,
                marginLeft: BASE_OVERHANG,
                padding: `${BEZEL_TOP}px ${BEZEL}px ${BEZEL}px`,
                background: '#111111',
                borderRadius: '28px 28px 8px 8px',
                boxShadow: '0 0 0 2px #3a3a3a, 0 30px 60px rgba(0,0,0,0.18)',
                position: 'relative',
              }}
            >
              {/* Notch kamera di tengah atas */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 170,
                  height: BEZEL_TOP + 8,
                  background: '#111111',
                  borderRadius: '0 0 14px 14px',
                  zIndex: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#1f2a36', boxShadow: 'inset 0 0 2px #4a6178' }} />
              </div>

              {/* Layar: aplikasi asli di dalam iframe */}
              <iframe
                src="/?mode=app"
                title="PT Lucky Cake House ERP"
                style={{ width: SCREEN_W, height: SCREEN_H, border: 0, display: 'block', background: '#FDF8F0', borderRadius: 4 }}
              />
            </div>

            {/* ── Alas laptop (perak) ── */}
            <div
              style={{
                width: TOTAL_W,
                height: BASE_H,
                background: 'linear-gradient(to bottom, #e3e4e6 0%, #c9cacc 55%, #a9aaad 100%)',
                borderRadius: '0 0 22px 22px',
                position: 'relative',
                boxShadow: '0 12px 24px rgba(0,0,0,0.15)',
              }}
            >
              {/* Cekungan tempat membuka laptop */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 260,
                  height: 14,
                  background: 'linear-gradient(to bottom, #a8a9ac, #cfd0d2)',
                  borderRadius: '0 0 14px 14px',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
