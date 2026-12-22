import { useEffect, useState } from 'react'
import { getIndices, type IndexRecord } from '@/services/indices'

/**
 * Vigência dos índices exibida nos blocos "Como calculamos" das calculadoras.
 *
 * Lê do banco (coleção "indices") a maior data de vigência (effective_date,
 * texto DD/MM/AAAA convertido para data real) entre os slugs que a calculadora
 * realmente usa, e devolve no formato DD/MM/AAAA. Enquanto carrega ou em caso
 * de falha na leitura, retorna null (o item não é exibido, sem data inventada).
 */
export function useIndicesVigencia(slugs: string[]): string | null {
  const key = slugs.join('|')
  const [vigencia, setVigencia] = useState<string | null>(null)

  useEffect(() => {
    if (!slugs.length) return

    let cancelled = false

    getIndices()
      .then((indices: IndexRecord[]) => {
        if (cancelled) return
        const wanted = new Set(slugs)
        let maxDate: Date | null = null

        for (const idx of indices) {
          if (!wanted.has(idx.slug)) continue
          const d = parseDDMMYYYY(idx.effective_date)
          if (d && (!maxDate || d.getTime() > maxDate.getTime())) {
            maxDate = d
          }
        }

        if (maxDate) {
          const dd = String(maxDate.getDate()).padStart(2, '0')
          const mm = String(maxDate.getMonth() + 1).padStart(2, '0')
          const yyyy = String(maxDate.getFullYear())
          setVigencia(`${dd}/${mm}/${yyyy}`)
        } else {
          setVigencia(null)
        }
      })
      .catch(() => {
        if (!cancelled) setVigencia(null)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return vigencia
}

/** Converte texto DD/MM/AAAA em Date local (sem depender de fuso ou ordenação textual). */
export function parseDDMMYYYY(dateStr?: string | null): Date | null {
  if (!dateStr) return null
  const parts = dateStr.trim().split('/')
  if (parts.length !== 3) return null
  const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
  return isNaN(d.getTime()) ? null : d
}
