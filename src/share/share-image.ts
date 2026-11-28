/**
 * Imagem de compartilhamento social (og:image) por rota.
 *
 * Estrutura declarada por rota na tabela SEO_BY_ROUTE de
 * src/ssr/prerender-entry.tsx, para os robôs de WhatsApp e de LinkedIn lerem o
 * arquivo corretamente. O prerender (scripts/prerender.mjs) valida que o
 * arquivo existe em public/ e que todos os campos estão preenchidos.
 */
export interface ShareImage {
  /** Caminho público do arquivo, sempre dentro de /share/ (pasta public/share/). */
  file: string
  /** Largura em pixels, igual à do arquivo real no disco. */
  width: number
  /** Altura em pixels, igual à do arquivo real no disco. */
  height: number
  /** Texto alternativo em português, descrevendo a imagem. */
  alt: string
  /** Tipo MIME do arquivo (ex. image/png, image/jpeg). */
  type: string
}

/**
 * Imagem padrão do site: o logo oficial, copiado de public/og-image.png
 * (700x550, PNG) para public/share/logo-peresperes.png. Usado por todas as
 * rotas enquanto não possuem arte própria.
 */
export const DEFAULT_SHARE_IMAGE: ShareImage = {
  file: '/share/logo-peresperes.png',
  width: 700,
  height: 550,
  alt: 'Logo da PERES PERES Consultoria & Contabilidade',
  type: 'image/png',
}
