import { SITE_BUILD_DATE, SITE_BUILD_TIME } from '@/generated/version'

/**
 * Rota de verificação de implantação (/versao). Fora dos buscadores (robots
 * noindex, nofollow, inclusive no prerender). Fora do menu, sem link em
 * nenhum lugar do site. Mínima de propósito: existe para confirmar em
 * segundos qual build está no ar.
 *
 * Exibe apenas a data e hora do build (gravadas em src/generated/version.ts
 * a cada implantação, hora no fuso de Brasília, America/Sao_Paulo), sem
 * número de versão: esse número é autoincrementado pela plataforma só no
 * momento do commit, então fica sempre 1 atrás da release publicada e não
 * serve como identificador confiável.
 */
export default function Versao() {
  return (
    <div className="min-h-dvh bg-background flex items-center justify-center px-4">
      <main className="text-center">
        <h1 className="text-lg font-semibold text-foreground">Versão publicada</h1>
        <p className="mt-3 text-base text-muted-foreground">
          Build:{' '}
          <span className="mt-1 block text-2xl font-bold font-mono text-foreground">
            {SITE_BUILD_DATE} às {SITE_BUILD_TIME}
          </span>
        </p>
      </main>
    </div>
  )
}
