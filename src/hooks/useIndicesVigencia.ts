import { useEffect, useState } from 'react'
import { computeVigenciaFromIndices, getInitialVigencia } from '@/lib/vigenciaIndices'
import { getIndices } from '@/services/indices'

/**
 * Vigência dos índices exibida no bloco "Como calculamos" das calculadoras.
 *
 * A data chega PRONTA na página: no prerender, o mapa foi resolvido antes da
 * renderização (src/lib/vigenciaIndices.ts) e o valor inicial do estado já nasce
 * preenchido; no navegador, o script injetado pelo prerender repõe o mesmo valor
 * na hidratação. O visitante nunca vê "[a confirmar]": em carregamento ou em
 * falha de leitura, o item "Vigência dos índices" simplesmente não é exibido,
 * com o restante do bloco "Como calculamos" intacto.
 */
export function useIndicesVigencia(slugs: string[]): string | null {
  const key = slugs.join('|')
  // Valor inicial síncrono: resolvido pelo prerender ou pelo script injetado.
  const [vigencia, setVigencia] = useState<string | null>(() => getInitialVigencia(key))

  useEffect(() => {
    // Já resolvido antes da exibição (prerender + script injetado): nada a fazer.
    if (vigencia) return

    let cancelled = false

    getIndices()
      .then((indices) => {
        if (cancelled) return
        setVigencia(computeVigenciaFromIndices(indices, slugs))
      })
      .catch(() => {
        // Falha de leitura: permanece null, o item continua oculto.
        if (!cancelled) setVigencia(null)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return vigencia
}

/** Converte texto DD/MM/AAAA em Date local (reexportado para usos existentes). */
export { parseDDMMYYYY } from '@/lib/vigenciaIndices'
