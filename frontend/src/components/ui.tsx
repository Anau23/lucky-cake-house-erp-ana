// ============================================================================
// ui.tsx: komponen tampilan kecil yang dipakai ulang di semua halaman
// ============================================================================
import React from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'

/** Class Tailwind yang dipakai berulang kali. */
export const CLS = {
  primaryBtn: 'px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors disabled:opacity-50',
  secondaryBtn: 'px-5 py-2.5 rounded-lg border border-[#E5D5C0] text-sm font-medium text-gray-500 hover:bg-[#F3E9DA] transition-colors',
  dangerBtn: 'px-5 py-2.5 rounded-lg border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors',
}
export const CARAMEL = '#C8892A'

/**
 * Ikon SVG. Pemakaian: <Icon name="plus" size={16} />
 * Beberapa ikon (dashboard, suppliers, inventory, dll.) belum dipakai,
 * disiapkan untuk modul berikutnya.
 */
export function Icon({ name, size = 16, className = '' }: { name: string; size?: number; className?: string }) {
  // Atribut yang sama untuk semua ikon
  const svgProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
  }

  const icons: Record<string, React.ReactElement> = {
    dashboard: (
      <svg {...svgProps}>
        <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
    products: (
      <svg {...svgProps}>
        <path d="M20 7H4a2 2 0 00-2 2v6a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" /><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
      </svg>
    ),
    materials: (
      <svg {...svgProps}>
        <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
      </svg>
    ),
    suppliers: (
      <svg {...svgProps}>
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
    inventory: (
      <svg {...svgProps}>
        <polyline points="21 8 21 21 3 21 3 8" /><rect x="1" y="3" width="22" height="5" /><line x1="10" y1="12" x2="14" y2="12" />
      </svg>
    ),
    purchases: (
      <svg {...svgProps}>
        <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 001.97-1.67L23 6H6" />
      </svg>
    ),
    manufacturing: (
      <svg {...svgProps}>
        <path d="M12 2a10 10 0 1010 10A10 10 0 0012 2z" /><path d="M12 8v4l3 3" />
      </svg>
    ),
    print: (
      <svg {...svgProps}>
        <polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" /><rect x="6" y="14" width="12" height="8" />
      </svg>
    ),
    chevrondown: (
      <svg {...svgProps}>
        <polyline points="6 9 12 15 18 9" />
      </svg>
    ),
    bom: (
      <svg {...svgProps}>
        <path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
      </svg>
    ),
    sales: (
      <svg {...svgProps}>
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    reports: (
      <svg {...svgProps}>
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    search: (
      <svg {...svgProps}>
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
    plus: (
      <svg {...svgProps}>
        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    ),
    edit: (
      <svg {...svgProps}>
        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
    trash: (
      <svg {...svgProps}>
        <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" />
      </svg>
    ),
    eye: (
      <svg {...svgProps}>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
      </svg>
    ),
    chevron: (
      <svg {...svgProps}>
        <polyline points="6 9 12 15 18 9" />
      </svg>
    ),
    bell: (
      <svg {...svgProps}>
        <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" />
      </svg>
    ),
    user: (
      <svg {...svgProps}>
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
      </svg>
    ),
    wheat: (
      <svg {...svgProps}>
        <path d="M2 22 16 8" /><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 010 4.94L5 19l-1.53-1.53a3.5 3.5 0 010-4.94z" /><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 010 4.94L9 15l-1.53-1.53a3.5 3.5 0 010-4.94z" /><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 010 4.94L13 11l-1.53-1.53a3.5 3.5 0 010-4.94z" /><path d="M20 2h2v2a4 4 0 01-4 4h-2V6a4 4 0 014-4z" /><path d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 01-4.94 0L5 19l1.53-1.53a3.5 3.5 0 014.94 0z" />
      </svg>
    ),
    filter: (
      <svg {...svgProps}>
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
      </svg>
    ),
    image: (
      <svg {...svgProps}>
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
      </svg>
    ),
    package: (
      <svg {...svgProps}>
        <line x1="16.5" y1="9.4" x2="7.5" y2="4.21" /><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    ),
  }

  // Kalau nama ikon tidak ada, tampilkan elemen kosong (tidak error)
  return icons[name] || <span className={className} />
}

/** Pembungkus satu field form: label + input + petunjuk (opsional). */
export function FormField({
  label,
  id,
  required,
  children,
  hint,
}: {
  label: string
  id: string
  required?: boolean
  children: React.ReactNode
  hint?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-[#2C1A10]">
        {label} {required && <span className="text-[#C8892A]">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
    </div>
  )
}

/**
 * Input teks.
 * `readOnly` = mode View: tidak bisa diketik, tidak bisa di-Tab, tanpa kursor.
 */
export function Input({
  id,
  value,
  placeholder,
  className = '',
  onChange,
  readOnly = false,
  type = 'text',
}: {
  id: string
  value?: string
  placeholder?: string
  className?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  readOnly?: boolean
  type?: string // text / date / email
}) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      readOnly={readOnly}
      tabIndex={readOnly ? -1 : 0}
      className={`w-full px-3 py-2.5 bg-white border border-[#E5D5C0] rounded-lg text-sm text-[#374151] placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#C8892A]/30 focus:border-[#C8892A] transition-all ${readOnly ? 'cursor-default caret-transparent' : ''} ${className}`}
    />
  )
}

/**
 * Dropdown pilihan (buatan sendiri, bukan <select> bawaan browser).
 *
 * Kenapa tidak pakai <select>? Daftar pilihan <select> digambar oleh browser/Windows,
 * jadi warnanya biru kaku dan tidak bisa diatur dengan CSS. Komponen ini membuat
 * daftar sendiri supaya serasi dengan tema (krem, karamel, sudut membulat).
 *
 * Cara pakainya tetap sama seperti <select>, jadi halaman lain tidak perlu diubah:
 * - Kalau ada `onChange` → controlled (nilai dari state). onChange menerima objek
 *   berbentuk event, jadi `e.target.value` tetap bisa dipakai.
 * - Kalau tidak ada → uncontrolled (nilai disimpan di state komponen ini).
 * `disabled` = mode View: dropdown terkunci.
 *
 * Daftar pilihan digambar lewat createPortal ke <body> dengan posisi `fixed`,
 * supaya tidak terpotong oleh tabel atau kartu yang memakai overflow-hidden.
 * Keyboard: panah atas/bawah memilih, Enter memilih, Esc menutup.
 */
export function Select({
  id,
  value,
  options,
  onChange,
  disabled = false,
  placeholder,
}: {
  id: string
  value: string
  // Pilihan bisa teks biasa ("kg") atau pasangan nilai + label
  // ({ value: 'FG-001', label: 'FG-001 - Chocolate Cake' })
  options: (string | { value: string; label: string })[]
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void
  disabled?: boolean
  placeholder?: string // pilihan kosong paling atas, contoh "Pilih produk"
}) {
  // Samakan bentuk pilihan menjadi { value, label }
  const items = [
    ...(placeholder !== undefined ? [{ value: '', label: placeholder }] : []),
    ...options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)),
  ]

  const [inner, setInner] = React.useState(value) // dipakai kalau uncontrolled
  React.useEffect(() => setInner(value), [value]) // ikut berubah kalau data baru dimuat
  const current = onChange ? value : inner
  const selected = items.find((o) => o.value === current)

  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(0) // baris yang disorot keyboard/mouse
  const [pos, setPos] = React.useState({ top: 0, left: 0, width: 0, up: false })
  const btnRef = React.useRef<HTMLButtonElement>(null)
  const listRef = React.useRef<HTMLUListElement>(null)

  // Hitung posisi daftar dari posisi tombol. Kalau ruang di bawah sempit, buka ke atas.
  const place = React.useCallback(() => {
    const r = btnRef.current?.getBoundingClientRect()
    if (!r) return
    const up = window.innerHeight - r.bottom < 260 && r.top > window.innerHeight - r.bottom
    setPos({ top: up ? r.top - 4 : r.bottom + 4, left: r.left, width: r.width, up })
  }, [])

  const openList = () => {
    if (disabled) return
    place()
    setActive(Math.max(0, items.findIndex((o) => o.value === current)))
    setOpen(true)
  }

  const choose = (v: string) => {
    if (onChange) onChange({ target: { value: v }, currentTarget: { value: v } } as unknown as React.ChangeEvent<HTMLSelectElement>)
    else setInner(v)
    setOpen(false)
    btnRef.current?.focus()
  }

  // Saat terbuka: tutup kalau klik di luar, ikuti scroll dan ubah ukuran jendela
  React.useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!btnRef.current?.contains(t) && !listRef.current?.contains(t)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  // Baris yang disorot selalu terlihat saat dipilih dengan keyboard
  React.useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        openList()
      }
      return
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (items[active]) choose(items[active].value) }
    else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
  }

  const isPlaceholder = !selected || selected.value === ''

  return (
    <div className="relative">
      <button
        ref={btnRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`w-full text-left px-3 py-2.5 pr-9 bg-white border rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#C8892A]/30 focus:border-[#C8892A] disabled:cursor-default ${
          open ? 'border-[#C8892A] ring-2 ring-[#C8892A]/30' : 'border-[#E5D5C0]'
        } ${isPlaceholder ? 'text-gray-400' : 'text-[#374151]'}`}
      >
        <span className="block truncate">{selected?.label ?? placeholder ?? (current || '\u00a0')}</span>
      </button>
      {/* Ikon panah di kanan, berputar saat terbuka */}
      <div className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}>
        <Icon name="chevron" size={14} />
      </div>

      {open &&
        createPortal(
          <ul
            ref={listRef}
            role="listbox"
            style={{
              position: 'fixed',
              left: pos.left,
              width: Math.max(pos.width, 160),
              ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }),
            }}
            className="z-50 max-h-60 overflow-auto py-1 bg-white border border-[#E5D5C0] rounded-lg shadow-lg shadow-[#2C1A10]/10"
          >
            {items.map((o, i) => {
              const isSel = o.value === current && o.value !== '' // pilihan kosong (placeholder) tidak diberi warna terpilih
              return (
                <li
                  key={o.value + i}
                  role="option"
                  aria-selected={isSel}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()} // supaya tombol tidak kehilangan fokus
                  onClick={() => choose(o.value)}
                  className={`mx-1 px-2.5 py-2 rounded-md text-sm cursor-pointer flex items-center justify-between gap-2 ${
                    i === active ? 'bg-[#F3E9DA]' : ''
                  } ${isSel ? 'text-[#C8892A] font-semibold' : o.value === '' ? 'text-gray-400' : 'text-[#374151]'}`}
                >
                  <span className="truncate">{o.label}</span>
                  {isSel && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </li>
              )
            })}
          </ul>,
          document.body,
        )}
    </div>
  )
}

/**
 * Textarea (Internal Notes).
 */
export function Textarea({ id, value, readOnly = false, onChange }: {
  id: string
  value?: string
  readOnly?: boolean
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
}) {
  return (
    <textarea
      id={id}
      value={value}
      onChange={readOnly ? undefined : onChange}
      readOnly={readOnly}
      tabIndex={readOnly ? -1 : 0}
      rows={3}
      className={`w-full px-3 py-2.5 bg-white border border-[#E5D5C0] rounded-lg text-sm text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#C8892A]/30 focus:border-[#C8892A] transition-all resize-none ${readOnly ? 'cursor-default caret-transparent' : ''}`}
    />
  )
}

/** Breadcrumb, contoh: "Products / FG-001". Item {label, to} bisa diklik. */
export function Breadcrumb({ items }: { items: (string | { label: string; to: string })[] }) {
  return (
    <nav className="flex items-center gap-1.5 text-sm text-gray-400 mb-4">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <span>/</span>}
          {typeof item === 'string' ? (
            <span className={i === items.length - 1 ? 'text-[#2C1A10] font-medium' : ''}>{item}</span>
          ) : (
            <Link to={item.to} className="hover:text-[#C8892A] transition-colors">
              {item.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  )
}

/**
 * Kolom nama besar di bagian atas form (seperti judul produk di Odoo).
 */
export function NameInput({ id, label, value, placeholder, onChange, readOnly = false }: {
  id: string
  label: string
  value: string
  placeholder: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  readOnly?: boolean
}) {
  return (
    <div>
      <label htmlFor={id} className="text-xs font-semibold text-gray-400">
        {label} <span className="text-[#C8892A]">*</span>
      </label>
      <input
        id={id}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        placeholder={placeholder}
        className="w-full py-1 bg-transparent text-2xl font-semibold text-[#2C1A10] placeholder-gray-300 border-0 border-b-2 border-[#E5D5C0] focus:outline-none focus:border-[#C8892A] transition-colors"
      />
    </div>
  )
}

/** Judul tab tunggal "General Information" (seperti tab di Odoo). */
export function GeneralInfoTab() {
  return (
    <div className="mt-5 mb-4 flex border-b border-[#E5D5C0]">
      <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">General Information</span>
    </div>
  )
}

/** Pilihan radio berjajar, dipakai untuk Product Type. */
export function RadioGroup({ name, value, options, onChange, disabled = false }: {
  name: string
  value: string
  options: string[]
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center gap-5 h-[42px]">
      {options.map((o) => (
        <label key={o} className="flex items-center gap-2 text-sm text-[#374151] cursor-pointer">
          <input type="radio" name={name} value={o} checked={value === o} onChange={onChange} disabled={disabled} className="accent-[#C8892A]" />
          {o}
        </label>
      ))}
    </div>
  )
}

/** Saklar on/off, dipakai untuk Track Inventory. */
export function Toggle({ id, checked, onChange, disabled = false }: { id: string; checked: boolean; onChange?: () => void; disabled?: boolean }) {
  return (
    <div className="h-[42px] flex items-center">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        disabled={disabled}
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? 'bg-[#C8892A]' : 'bg-gray-300'}`}
      >
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  )
}

export function SheetHeader({ title, reference, dept = 'Manufacturing' }: { title: string; reference: string; dept?: string }) {
  return (
    <div className="flex items-end justify-between pb-4 mb-5 border-b-2 border-[#C8892A]">
      <div>
        <p className="text-lg font-bold text-[#2C1A10] leading-tight">PT Lucky Cake House</p>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#C8892A]">{dept}</p>
      </div>
      <div className="text-right">
        <p className="text-base font-bold text-[#2C1A10] leading-tight">{title}</p>
        <p className="text-sm font-semibold text-[#C8892A]">{reference}</p>
      </div>
    </div>
  )
}

/** Pasangan label kecil + nilai (dipakai di kotak informasi dokumen). */
export function SheetInfo({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      <p className="text-sm font-medium text-[#2C1A10]">{value || '-'}</p>
    </div>
  )
}

export const TH = 'px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase tracking-wide'

/**
 * Jendela preview dokumen. Dirender lewat portal ke <body> supaya saat dicetak
 * hanya dokumen yang tampil (aplikasi di #root disembunyikan oleh CSS @media print).
/** Badge warna kecil, contoh status "Done" atau "Waiting Bills". */
export function Badge({ text, tone = 'gray' }: { text: string; tone?: 'gray' | 'amber' | 'green' | 'blue' | 'red' }) {
  const color = {
    gray: 'bg-gray-100 text-gray-500 border-gray-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    green: 'bg-green-100 text-green-800 border-green-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    red: 'bg-red-100 text-red-700 border-red-200',
  }[tone]
  return <span className={`inline-block px-2 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap ${color}`}>{text}</span>
}

/** Warna badge untuk setiap status. */
export const statusTone = (s: string): 'gray' | 'amber' | 'green' | 'blue' | 'red' =>
  ['Done', 'Fully Billed', 'Fully Received', 'Paid', 'Posted', 'Purchase Order', 'Active'].includes(s)
    ? 'green'
    : ['Waiting Bills', 'Not Received', 'In Progress', 'RFQ Sent'].includes(s)
      ? 'amber'
      : ['Confirmed', 'RFQ', 'Draft'].includes(s)
        ? 'blue'
        : s === 'Inactive' || s === 'Not Paid'
          ? 'red'
          : 'gray'

/** Status bar di kanan atas form (seperti Odoo): Draft > Confirmed > Done. */
export function StatusBar({ states, current }: { states: string[]; current: string }) {
  return (
    <div className="flex items-center">
      {states.map((st, i) => (
        <span
          key={st}
          className={`px-3 py-1.5 text-xs font-semibold border border-[#E5D5C0] ${i > 0 ? '-ml-px' : 'rounded-l-lg'} ${
            i === states.length - 1 ? 'rounded-r-lg' : ''
          } ${current === st ? 'bg-[#2C1A10] text-white border-[#2C1A10]' : 'bg-white text-gray-400'}`}
        >
          {st}
        </span>
      ))}
    </div>
  )
}

/** Kartu putih pembungkus form. */
export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white rounded-2xl border border-[#E5D5C0] p-5 shadow-sm ${className}`}>{children}</div>
}

/** Kotak keterangan kecil di kanan form. */
export function InfoBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-[#FDF8F0] border border-[#E5D5C0] rounded-xl p-4">
      <p className="text-xs font-semibold text-[#C8892A] mb-2">Info</p>
      <p className="text-xs text-gray-500 leading-relaxed">{children}</p>
    </div>
  )
}

/**
 * Kotak gambar yang bisa diklik untuk upload (PNG/JPG/WEBP, maks 2 MB).
 * Gambar dibaca menjadi data URL (teks base64) lalu disimpan bersama data.
 */
export function ImageCard({ image, onChange, label }: { image: string; onChange?: (image: string) => void; label: string }) {
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !onChange) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return window.alert('Gambar harus PNG, JPG, atau WEBP.')
    if (file.size > 2 * 1024 * 1024) return window.alert('Ukuran gambar maksimal 2 MB.')
    const reader = new FileReader()
    reader.onload = () => onChange(String(reader.result))
    reader.readAsDataURL(file)
  }
  return (
    <div className="bg-white rounded-2xl border border-[#E5D5C0] overflow-hidden shadow-sm">
      <label className="block cursor-pointer relative" title="Upload gambar">
        {image ? (
          <img src={image} alt={label} className="h-40 w-full object-cover" />
        ) : (
          <div className="h-40 bg-[#F3E9DA] flex flex-col items-center justify-center gap-2 text-[#C8892A]/60">
            <Icon name="image" size={32} />
            <span className="text-xs font-medium text-gray-400">Klik untuk upload gambar</span>
          </div>
        )}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pick} data-testid="image-input" />
      </label>
      <p className="px-4 py-2 text-xs font-semibold text-[#C8892A]">{label}</p>
    </div>
  )
}

/** Judul halaman + tombol di kanannya. */
export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-xl font-bold text-[#2C1A10]">{title}</h2>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  )
}

/** Tampilan saat data masih diambil dari API. */
export function Loading() {
  return <div className="p-8 text-sm text-gray-400">Memuat data...</div>
}
