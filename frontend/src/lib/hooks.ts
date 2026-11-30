// ============================================================================
// hooks.ts: hook buatan sendiri
// ============================================================================
import { useCallback, useEffect, useState } from 'react'

/**
 * Ambil data dari API saat halaman dibuka.
 * Contoh: const { data, loading, reload } = useLoad(() => api.products.list(), [])
 */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps)

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await run())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [run])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, loading, error, reload, setData }
}

/** Tampilkan pesan error dari API (contoh: field wajib belum diisi) dengan alert. */
export const showError = (prefix: string, e: unknown) => window.alert(`${prefix}: ${(e as Error).message}`)
