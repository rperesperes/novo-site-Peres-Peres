'use strict'

const fs = require('fs')
const path = require('path')

// jimp v1+/v2 é ESM-only, sem export default: em CJS, exigir via createRequire
// e pegar o Jimp do namespace. Rejeita jimp v0 (default export, sem Jimp.read).
async function loadJimp() {
  const { createRequire } = await import('node:module')
  const requireEsm = createRequire(__filename)
  const jimp = requireEsm('jimp')
  const Jimp = jimp && (jimp.Jimp || jimp.default)
  if (!Jimp || typeof Jimp.read !== 'function' || typeof Jimp.prototype.getBuffer !== 'function') {
    throw new Error(
      'biblioteca jimp não encontrada com a API esperada (v1+); instale "jimp" e rode o prebuild de novo',
    )
  }
  return Jimp
}

// [rota, PNG de origem em src/assets/, nome estável em public/share/]
const SHARE_ART_SOURCES = [
  ['app', 'src/assets/imagemgerada1796503109061-751ed.png', 'app'],
  [
    'holdings-familiares-e-patrimoniais',
    'src/assets/holdings-familiares-d0690.png',
    'holdings-familiares',
  ],
  ['reforma-tributaria', 'src/assets/reforma-tributaria-e19cb.png', 'reforma-tributaria'],
  ['servicos', 'src/assets/servicos-05631.png', 'servicos'],
]

const START_QUALITY = 92
const TARGET_BYTES = 250 * 1024
const MAX_BYTES = 300 * 1024

function readPngSize(pngPath) {
  const buf = fs.readFileSync(pngPath)
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

/** Gera public/share/<nome>.jpg a partir do PNG de origem. Retorna bytes. */
async function generateShareJpeg(Jimp, route, sourceRel, destName) {
  const artSource = path.resolve(__dirname, '..', sourceRel)
  const artDest = path.resolve(__dirname, '../public/share', destName + '.jpg')

  if (!fs.existsSync(artSource)) {
    throw new Error(`og:image art source not found: ${sourceRel}`)
  }

  const sourceSize = readPngSize(artSource)
  if (sourceSize.width < 1200) {
    throw new Error(
      `og:image art ${sourceRel} tem apenas ${sourceSize.width}px de largura; mínimo exigido: 1200px`,
    )
  }

  const image = await Jimp.read(artSource)
  if (image.width !== sourceSize.width || image.height !== sourceSize.height) {
    throw new Error(
      `og:image art ${sourceRel} decodificou com dimensão diferente do cabeçalho: ${image.width}x${image.height} != ${sourceSize.width}x${sourceSize.height}`,
    )
  }

  let quality = START_QUALITY
  let jpeg = null

  while (true) {
    jpeg = await image.getBuffer('image/jpeg', { quality })
    if (jpeg.length <= TARGET_BYTES || quality <= 40) break
    quality -= 5
  }

  if (jpeg.length > MAX_BYTES) {
    throw new Error(
      `og:image art da rota ${route} (arquivo public/share/${destName}.jpg) ficou com ${(jpeg.length / 1024).toFixed(1)} KB, acima do teto de ${Math.round(MAX_BYTES / 1024)} KB`,
    )
  }

  fs.writeFileSync(artDest, jpeg)
  console.log(
    `Share art ${destName}.jpg (rota ${route}): JPEG ${sourceSize.width}x${sourceSize.height}, qualidade ${quality}, ${(jpeg.length / 1024).toFixed(1)} KB em ${artDest}`,
  )
  return { width: sourceSize.width, height: sourceSize.height, bytes: jpeg.length, quality }
}

async function run() {
  const Jimp = await loadJimp()
  const sizes = {}
  for (const [route, sourceRel, destName] of SHARE_ART_SOURCES) {
    sizes[destName] = await generateShareJpeg(Jimp, route, sourceRel, destName)
  }

  // Manifesto de conferência: dimensão e tamanho de cada JPEG publicado.
  fs.writeFileSync(
    path.resolve(__dirname, '../public/share/manifest.json'),
    JSON.stringify(sizes, null, 2) + '\n',
  )
  return sizes
}

module.exports = { SHARE_ART_SOURCES, MAX_BYTES, TARGET_BYTES, generateShareJpeg, run }

if (require.main === module) {
  run().catch((err) => {
    console.error(err?.message || err)
    process.exit(1)
  })
}
