// ============================================================================
// PrintModal.tsx: jendela preview dokumen cetak (Production Order, RFQ, PO)
// Dirender lewat portal ke <body>, jadi saat dicetak hanya dokumen yang tampil
// (aplikasi di #root disembunyikan oleh CSS @media print).
// Tombol "Print / Save as PDF" membuka dialog cetak browser.
// ============================================================================
import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { CARAMEL, CLS, Icon } from './ui'

export function PrintModal({ title, reference, onClose, children }: { title: string; reference: string; onClose: () => void; children: React.ReactNode }) {
  // Tombol Esc menutup preview
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="print-overlay fixed inset-0 z-50 flex flex-col" style={{ backgroundColor: 'rgba(30,16,8,0.65)' }}>
      <style>{`
        @media print {
          #root { display: none !important; }
          body { background: #fff !important; }
          .print-overlay { position: static !important; background: none !important; display: block !important; }
          .print-toolbar { display: none !important; }
          .print-scroll { overflow: visible !important; padding: 0 !important; background: none !important; }
          .print-sheet { box-shadow: none !important; border: none !important; margin: 0 !important; width: 100% !important; padding: 0 !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @page { size: A4; margin: 14mm; }
        }
      `}</style>
      <div className="print-toolbar flex items-center justify-between px-6 h-14 bg-[#2C1A10] shrink-0">
        <div className="flex items-center gap-3 text-white">
          <Icon name="print" size={16} className="text-[#C8892A]" />
          <span className="text-sm font-semibold">{title}</span>
          <span className="text-xs text-white/40">{reference}</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => window.print()} className={CLS.primaryBtn + ' !py-2'} style={{ backgroundColor: CARAMEL }}>
            Print / Save as PDF
          </button>
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-white/20 text-sm font-medium text-white/80 hover:bg-white/10">
            Close
          </button>
        </div>
      </div>
      <div className="print-scroll flex-1 overflow-y-auto p-8" style={{ backgroundColor: '#E8D9C4' }}>
        <div className="print-sheet mx-auto bg-white rounded-lg shadow-lg p-10" style={{ width: 794 }}>
          {children}
          <p className="mt-10 text-[10px] text-gray-400">
            Dicetak pada {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
