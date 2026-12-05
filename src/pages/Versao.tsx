import { SITE_VERSION, SITE_BUILD_DATE } from '@/generated/version'

/**
 * Rota de verificação de implantação (/versao). Fora dos buscadores (robots
 * noindex, nofollow, inclusive no prerender). Fora do menu, sem link em
 * nenhum lugar do site. Mínima de propósito: existe para confirmar em
 * segundos qual versão e qual build estão no ar.
 */
export default function Versao() {
  return (
    <div className="min-h-dvh bg-background flex items-center justify-center px-4">
      <main className="text-center">
        <h1 className="text-lg font-semibold text-foreground">Versão publicada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Versão: <span className="font-mono">{SITE_VERSION}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          Build: <span className="font-mono">{SITE_BUILD_DATE}</span>
        </p>
      </main>
    </div>
  )
}
