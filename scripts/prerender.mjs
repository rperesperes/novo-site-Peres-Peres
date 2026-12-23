/**
 * Pré-renderização estática (SSR) das rotas principais do site PERES PERES.
 *
 * Uso manual: node scripts/prerender.mjs
 * (idempotente: roda o build e gera de novo os mesmos arquivos; sem hook no
 * package.json, porque os arquivos de build são protegidos contra edição)
 *
 * O script:
 *  1. faz o build normal do Vite (mesmo comportamento de `npm run build`);
 *  2. carrega src/ssr/prerender-entry.tsx via ssrLoadModule (fora dos arquivos
 *     protegidos) e renderiza cada rota principal para string;
 *  3. escreve dist/<rota>/index.html com o corpo preenchido em <div id="root">,
 *     mantendo o script do bundle, para a SPA hidratar normalmente no navegador;
 *  4. injeta no <head> o title, meta description, canonical e os JSON-LDs da
 *     rota (mesmos valores que o useSeo da página define no navegador).
 *
 * Rotas com falha de prerender (etiqueta ausente, render quebrado, padrão não
 * encontrado no head) são FATAIS: abortam o build imediatamente. Falha externa
 * (ex. rede) pula a rota com aviso, mas o build falha ao final se houver
 * rotas puladas.
 */
import { build, createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Substitui uma tag no head tolerando variação de ordem de atributos e de
 * aspas (o build do Vite pode minificar/reescrever o template).
 * `headPattern` casa a tag inteira; usa o flag "s" para atributos multilinha.
 */
function replaceTag(out, tagRegex, replacement) {
  const next = out.replace(tagRegex, replacement)
  if (next === out) {
    throw new Error(`prerender: padrão não encontrado no head: ${tagRegex}`)
  }
  return next
}

/** Escreve dist/<rota>/index.html preenchido; devolve o caminho gravado. */
function writeRouteFile(route, html, bodyHtml, seo, share, jsonLdScripts) {
  const cleanRoute = route === '/' ? '' : route.replace(/^\//, '')
  const dir = path.join(root, 'dist', cleanRoute)
  const file = path.join(dir, 'index.html')

  let out = html

  // 1. head: title da rota
  out = replaceTag(
    out,
    /<title\b[^>]*>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`,
  )

  // 1b. head: meta robots da rota, quando ela define diretiva (ex. noindex).
  //     Rotas sem diretiva seguem indexáveis e não recebem a tag.
  if (seo.robots) {
    out = replaceTag(
      out,
      /<head>/i,
      `<head>\n    <meta name="robots" content="${escapeHtml(seo.robots)}" />`,
    )
  }

  // 2. head: meta description da rota
  out = replaceTag(
    out,
    /<meta\b[^>]*name=["']description["'][^>]*>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
  )

  // 3. head: canonical da rota
  out = replaceTag(
    out,
    /<link\b[^>]*rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${seo.canonical}" />`,
  )

  // 4. head: og:title, og:description, og:url e twitter:* da rota
  //    (valores de compartilhamento próprios, mantidos em sincronia com o useSeo)
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${share.ogUrl}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(share.ogTitle)}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(share.ogDescription)}" />`,
  )

  // 4b. head: og:image e complementos (width, height, alt, type) da rota,
  //     mais twitter:image. A imagem vive em public/ e o arquivo referenciado
  //     PRECISA existir, para o robô de WhatsApp e de LinkedIn não ler 404.
  const ogImage = share.ogImage
  if (
    !ogImage ||
    !ogImage.file ||
    !ogImage.width ||
    !ogImage.height ||
    !ogImage.alt ||
    !ogImage.type
  ) {
    throw new Error(
      `prerender: rota ${route} com ogImage incompleta (exige file, width, height, alt e type)`,
    )
  }
  if (!/\/share\//.test(ogImage.file)) {
    throw new Error(
      `prerender: rota ${route} com ogImage.file fora da pasta pública de compartilhamento (esperado /share/<arquivo>): ${ogImage.file}`,
    )
  }
  const ogImageDiskPath = path.join(root, 'public', ogImage.file.replace(/^\//, ''))
  if (!fs.existsSync(ogImageDiskPath)) {
    throw new Error(
      `prerender: rota ${route} aponta ogImage para arquivo inexistente: ${ogImage.file} (esperado em public${ogImage.file})`,
    )
  }
  // Arte própria (qualquer imagem em /share/ que não seja o logo padrão
  // 700x550): exige largura mínima de 1200px declarada e arquivo publicado
  // dentro do teto de 300 KB. Falha o build nomeando rota e arquivo.
  const DEFAULT_SHARE_FILE = '/share/logo-peresperes.png'
  const SHARE_ART_MAX_BYTES = 300 * 1024
  if (ogImage.file !== DEFAULT_SHARE_FILE) {
    if (ogImage.width < 1200) {
      throw new Error(
        `prerender: rota ${route} com arte própria ${ogImage.file} de apenas ${ogImage.width}px de largura (mínimo exigido: 1200px)`,
      )
    }
    const ogImageBytes = fs.statSync(ogImageDiskPath).size
    if (ogImageBytes > SHARE_ART_MAX_BYTES) {
      throw new Error(
        `prerender: rota ${route} com arte própria ${ogImage.file} de ${(ogImageBytes / 1024).toFixed(1)} KB, acima do teto de ${Math.round(SHARE_ART_MAX_BYTES / 1024)} KB`,
      )
    }
  }
  const ogImageAbsoluteUrl = `https://peresperes.com.br${ogImage.file}`
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:image["'][^>]*>/i,
    `<meta property="og:image" content="${escapeHtml(ogImageAbsoluteUrl)}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:image:width["'][^>]*>/i,
    `<meta property="og:image:width" content="${ogImage.width}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:image:height["'][^>]*>/i,
    `<meta property="og:image:height" content="${ogImage.height}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:image:alt["'][^>]*>/i,
    `<meta property="og:image:alt" content="${escapeHtml(ogImage.alt)}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*property=["']og:image:type["'][^>]*>/i,
    `<meta property="og:image:type" content="${escapeHtml(ogImage.type)}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*name=["']twitter:image["'][^>]*>/i,
    `<meta name="twitter:image" content="${escapeHtml(ogImageAbsoluteUrl)}" />`,
  )

  out = replaceTag(
    out,
    /<meta\b[^>]*name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(share.ogTitle)}" />`,
  )
  out = replaceTag(
    out,
    /<meta\b[^>]*name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(share.ogDescription)}" />`,
  )

  // 5. body: conteúdo renderizado dentro do div#root (vazio ou já preenchido
  //    por uma execução anterior, para o script ser reexecutável).
  out = out.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${bodyHtml}</div>`)

  // 6. head: script inline com o mapa de vigências pré-resolvido (antes do
  //    bundle), para a hidratação nascer com a data já preenchida, sem flash
  //    de texto provisório.
  if (vigenciaScript) {
    out = replaceTag(out, /<\/head>/i, `${vigenciaScript}\n  </head>`)
  }

  // 7. head: JSON-LDs da rota (FAQPage + BreadcrumbList das páginas de segmento)
  if (jsonLdScripts.length > 0) {
    out = replaceTag(out, /<\/head>/i, `${jsonLdScripts.join('\n')}\n  </head>`)
  }

  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(file, out, 'utf8')
  return file
}

async function main() {
  console.log('prerender: build do Vite (npm equivalent: vite build)')
  await build({
    root,
    logLevel: 'info',
    build: {
      emptyOutDir: true,
    },
  })

  console.log('prerender: criando servidor Vite em middlewareMode para SSR')
  const vite = await createServer({
    root,
    logLevel: 'error',
    server: { middlewareMode: true },
    appType: 'custom',
    // O entry SSR resolve '@/...' pelo mesmo alias do app
    resolve: { conditions: ['import', 'module', 'browser|default'] },
  })

  const { ROUTES, renderRoute, JSONLD_CONTENT_BY_ID, prepareVigencia, vigenciaScriptTag } =
    await vite.ssrLoadModule('/src/ssr/prerender-entry.tsx')
  const jsonLdContentById = JSONLD_CONTENT_BY_ID || {}

  // Lê a coleção "indices" UMA VEZ por build, antes de renderizar, para a
  // vigência chegar pronta no HTML e no script de hidratação. Falha de leitura
  // não derruba o build: os itens de vigência simplesmente não são gravados.
  await prepareVigencia()
  const vigenciaScript = vigenciaScriptTag()

  const template = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8')
  if (!/<div id="root">\s*<\/div>/.test(template)) {
    throw new Error('prerender: dist/index.html nao contem <div id="root"></div>')
  }

  const written = []
  const skipped = []
  for (const route of ROUTES) {
    try {
      const { html: bodyHtml, seo, share, jsonLdIds } = renderRoute(route)

      // JSON-LDs reais por rota: lê o conteúdo dos scripts com o id conhecido
      // diretamente do HTML SSR do corpo? O useEffect não roda no SSR; então o
      // conteúdo vive no módulo da página, e o entry SSR o importa (ver
      // JSONLD_CONTENT_BY_ID em prerender-entry.tsx).
      const jsonLdScripts = (jsonLdIds || []).map((id) => {
        const content = jsonLdContentById[id]
        if (!content) {
          console.warn(`prerender: aviso: JSON-LD ${id} sem conteúdo mapeado; script vazio`)
          return `<script type="application/ld+json" id="${id}">{}</script>`
        }
        return `<script type="application/ld+json" id="${id}">${content}</script>`
      })

      const file = writeRouteFile(route, template, bodyHtml, seo, share, jsonLdScripts)
      written.push(file)
      console.log(
        `prerender: ${route} -> ${path.relative(root, file)} (${bodyHtml.length} bytes de corpo)`,
      )
    } catch (err) {
      const message = err?.message || String(err)
      if (message.startsWith('prerender:')) {
        // Erro de prerender (etiqueta de compartilhamento ausente, falha de
        // render, padrão não encontrado no head): FATAL, aborta o build
        // imediatamente nomeando rota e campo.
        await vite.close().catch(() => {})
        throw err
      }
      // Falha externa (ex. rede no PocketBase) não derruba as demais, mas o
      // build falha ao final com a lista de rotas puladas.
      skipped.push({ route, message })
      console.warn(`prerender: aviso: rota ${route} pulada: ${message}`)
    }
  }

  await vite.close()
  console.log(`prerender: ${written.length} páginas geradas em dist/`)
  if (skipped.length > 0) {
    console.error(
      `prerender: FALHA: ${skipped.length} rota(s) pulada(s): ` +
        skipped.map((s) => `${s.route} (${s.message})`).join('; '),
    )
    process.exit(1)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
