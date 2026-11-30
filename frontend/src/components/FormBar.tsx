// Tombol bawah form: Discard (kembali ke daftar), Delete (kalau data sudah ada), Save.
import { useNavigate } from 'react-router-dom'
import { CARAMEL, CLS } from './ui'

export function FormBar({
  backTo,
  onSave,
  onDelete,
  saving,
  saveLabel = 'Save',
}: {
  backTo: string
  onSave?: () => void
  onDelete?: () => void
  saving?: boolean
  saveLabel?: string
}) {
  const navigate = useNavigate()
  return (
    <div className="flex items-center justify-between gap-3 mt-6 pt-4 border-t border-[#F3E9DA]">
      <div>
        {onDelete && (
          <button id="form-delete" onClick={onDelete} className={CLS.dangerBtn}>
            Delete
          </button>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(backTo)} className={CLS.secondaryBtn}>
          Discard
        </button>
        {onSave && (
          <button id="form-save" onClick={onSave} disabled={saving} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
            {saving ? 'Menyimpan...' : saveLabel}
          </button>
        )}
      </div>
    </div>
  )
}

/** Tanya dulu sebelum menghapus. */
export const confirmDelete = (what: string) => window.confirm(`Hapus ${what}? Data yang dihapus tidak bisa dikembalikan.`)
