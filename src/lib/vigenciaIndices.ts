/**
 * Vigência dos índices exibida no bloco "Como calculamos" das calculadoras que
 * leem índices do banco (Juros de Mora de Tributos, Custo de Funcionário CLT e
 * Pró-labore e Dividendos).
 *
 * A data chega PRONTA na página, resolvida antes da exibição: o prerender
 * (src/ssr/prerender-entry.tsx) lê a coleção "indices" uma única vez antes de
 * renderizar, guarda o resultado aqui (via setVigenciaMap, usado pelo SSR) e
 * injeta o mesmo mapa em window.__VIGENCIA_INDICES__ no HTML gerado, para a
 * hidratação começar com o mesmo valor já renderizado, sem flash de texto
 * provisório.
 *
 * Em falha de leitura do banco (no prerender ou no navegador) não há texto
 * provisório nem data inventada: o hook devolve null e o item "Vigência dos
 * índices" simplesmente não é renderizado, com o restante do bloco intacto.
 */
import type { IndexRecord } from '@/services/indices'
import { getIndices } from '@/services/indices'

/** Chave do mapa injetado no HTML pelo prerender. */
export const VIGENCIA_WINDOW_KEY = '__VIGENCIA_INDICES__'

/** Converte texto DD/MM/AAAA em Date local (sem depender de fuso ou ordenação textual). */
export function parseDDMMYYYY(dateStr?: string | null): Date | null {
  if (!dateStr) return null
  const parts = dateStr.trim().split('/')
  if (parts.length !== 3) return null
  const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
  return isNaN(d.getTime()) ? null : d
}

/** Formata uma data no padrão DD/MM/AAAA usado no site. */
export function formatDDMMYYYY(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = String(d.getFullYear())
  return `${dd}/${mm}/${yyyy}`
}

/**
 * Maior data de vigência (effective_date) entre os slugs que a calculadora
 * usa. Sem nenhum slug com data válida, devolve null (item oculto).
 */
export function computeVigenciaFromIndices(indices: IndexRecord[], slugs: string[]): string | null {
  const wanted = new Set(slugs)
  let maxDate: Date | null = null

  for (const idx of indices) {
    if (!wanted.has(idx.slug)) continue
    const d = parseDDMMYYYY(idx.effective_date)
    if (d && (!maxDate || d.getTime() > maxDate.getTime())) {
      maxDate = d
    }
  }

  return maxDate ? formatDDMMYYYY(maxDate) : null
}

/** Slugs de índice que cada calculadora exibe na vigência (chave = slugs.join('|')). */
const VIGENCIA_SOURCES: Record<string, string[]> = {
  'salario-minimo-federal': ['salario-minimo-federal'],
  'taxa-selic': ['taxa-selic'],
}

// Mapa vigente no processo do prerender (SSR): chave -> data DD/MM/AAAA ou null.
let vigenciaMap: Record<string, string | null> = {}

/** Grava o mapa pré-resolvido para o SSR (chamado pelo prerender). */
export function setVigenciaMap(map: Record<string, string | null>): void {
  vigenciaMap = map
}

/** Lê o mapa pré-resolvido (usado pelo prerender para gerar o script inline). */
export function getVigenciaMap(): Record<string, string | null> {
  return vigenciaMap
}

/**
 * Valor inicial síncrono do hook: no SSR vem do mapa pré-resolvido; no
 * navegador, do script injetado pelo prerender. Sem valor em nenhum deles,
 * devolve null (item oculto até uma leitura bem-sucedida, sem texto provisório).
 */
export function getInitialVigencia(key: string): string | null {
  if (vigenciaMap[key]) return vigenciaMap[key]

  if (typeof window !== 'undefined') {
    const injected = (window as unknown as Record<string, unknown>)[VIGENCIA_WINDOW_KEY] as
      | Record<string, string | null>
      | undefined
    if (injected && injected[key]) return injected[key]
  }

  return null
}

/** Promise de cache do prerender: lê o banco uma única vez por build. */
let prefetchPromise: Promise<Record<string, string | null>> | null = null

/**
 * Lê os índices do banco uma única vez e devolve o mapa de vigências. Em
 * falha de leitura devolve um mapa vazio (itens ocultos), sem derrubar o
 * prerender nem propagar erro.
 */
export function prefetchVigenciaMap(): Promise<Record<string, string | null>> {
  if (prefetchPromise) return prefetchPromise

  prefetchPromise = getIndices()
    .then((indices: IndexRecord[]) => {
      const map: Record<string, string | null> = {}
      for (const [key, slugs] of Object.entries(VIGENCIA_SOURCES)) {
        map[key] = computeVigenciaFromIndices(indices, slugs)
      }
      return map
    })
    .catch(() => ({}))

  return prefetchPromise
}

/**
 * Script inline com o mapa de vigências para injetar no <head> do HTML
 * pré-renderizado, antes do bundle: a hidratação começa com a data já
 * resolvida. Sem valores resolvidos, devolve string vazia (nada é injetado
 * e o item fica oculto, sem texto provisório).
 */
export function buildVigenciaScript(): string {
  const map = getVigenciaMap()
  const hasValue = Object.values(map).some((v) => !!v)
  if (!hasValue) return ''

  // "<" vira "\u003c" para o JSON nunca fechar a tag <script> antes da hora.
  const json = JSON.stringify(map).replace(/</g, '\\u003c')
  return `<script>window.${VIGENCIA_WINDOW_KEY}=${json};</script>`
}
