// Etapa de entrega leve das artes de compartilhamento (og:image) próprias.
//
// Para cada arte própria, o prebuild já copia o PNG fiel para public/share/
// (regra anterior, mantida byte a byte). Esta etapa acrescenta, ao lado do
// PNG: um JPEG de MESMO NOME com extensão .jpg, MESMA DIMENSÃO do PNG de
// origem (sem reamostragem, sem recorte e sem barras), começando em qualidade
// 90 e reduzindo gradualmente até ficar abaixo de 250 KB. O prebuild falha
// nomeando rota e arquivo se o JPEG publicado passar de 300 KB.
//
// O PNG original em src/assets/ permanece intocado: o encoder apenas lê.
'use strict'

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')
const { encodeJpeg } = require('./jpeg-encoder.cjs')

// [rota, PNG de origem em src/assets/, nome estável em public/share/]
const SHARE_ART_SOURCES = [
  [
    'holdings-familiares-e-patrimoniais',
    'src/assets/holdings-familiares-d0690.png',
    'holdings-familiares',
  ],
  ['reforma-tributaria', 'src/assets/reforma-tributaria-e19cb.png', 'reforma-tributaria'],
  ['servicos', 'src/assets/servicos-05631.png', 'servicos'],
]

const START_QUALITY = 90
const TARGET_BYTES = 250 * 1024
const MAX_BYTES = 300 * 1024

function paeth(a, b, c) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

/** Decodificador PNG simples (RGBA ou RGB, bitDepth 8, filtros 0 a 4). */
function decodePngBuffer(pngBuffer) {
  let p = 8
  let w = 0
  let h = 0
  let depth = 0
  let cType = 0
  const chunks = []

  while (p < pngBuffer.length) {
    const len = pngBuffer.readUInt32BE(p)
    const t = pngBuffer.toString('ascii', p + 4, p + 8)
    const d = pngBuffer.subarray(p + 8, p + 8 + len)
    p += 12 + len

    if (t === 'IHDR') {
      w = d.readUInt32BE(0)
      h = d.readUInt32BE(4)
      depth = d[8]
      cType = d[9]
    } else if (t === 'IDAT') {
      chunks.push(d)
    }
  }

  const decomp = zlib.inflateSync(Buffer.concat(chunks))
  const bpp = cType === 6 ? 4 : 3
  const outStride = w * 4
  const inStride = w * bpp
  const rgbaPixels = Buffer.alloc(w * h * 4)

  let off = 0
  let prev = Buffer.alloc(inStride)

  for (let y = 0; y < h; y++) {
    const filter = decomp[off++]
    const curr = Buffer.alloc(inStride)

    for (let x = 0; x < inStride; x++) {
      const raw = decomp[off++]
      const a = x >= bpp ? curr[x - bpp] : 0
      const b = prev[x]
      const c = x >= bpp ? prev[x - bpp] : 0

      let recon = 0
      if (filter === 0) recon = raw
      else if (filter === 1) recon = (raw + a) & 0xff
      else if (filter === 2) recon = (raw + b) & 0xff
      else if (filter === 3) recon = (raw + Math.floor((a + b) / 2)) & 0xff
      else if (filter === 4) recon = (raw + paeth(a, b, c)) & 0xff
      curr[x] = recon
    }

    for (let px = 0; px < w; px++) {
      const dstIdx = y * outStride + px * 4
      if (cType === 6) {
        const srcIdx = px * 4
        rgbaPixels[dstIdx] = curr[srcIdx]
        rgbaPixels[dstIdx + 1] = curr[srcIdx + 1]
        rgbaPixels[dstIdx + 2] = curr[srcIdx + 2]
        rgbaPixels[dstIdx + 3] = curr[srcIdx + 3]
      } else {
        const srcIdx = px * 3
        rgbaPixels[dstIdx] = curr[srcIdx]
        rgbaPixels[dstIdx + 1] = curr[srcIdx + 1]
        rgbaPixels[dstIdx + 2] = curr[srcIdx + 2]
        rgbaPixels[dstIdx + 3] = 255
      }
    }
    prev = curr
  }

  return { width: w, height: h, pixels: rgbaPixels, bitDepth: depth, colorType: cType }
}

/** Gera public/share/<nome>.jpg a partir do PNG de origem. Retorna bytes. */
function generateShareJpeg(route, sourceRel, destName) {
  const artSource = path.resolve(__dirname, '..', sourceRel)
  const artDest = path.resolve(__dirname, '../public/share', destName + '.jpg')

  if (!fs.existsSync(artSource)) {
    throw new Error(`og:image art source not found: ${sourceRel}`)
  }

  const decoded = decodePngBuffer(fs.readFileSync(artSource))
  let quality = START_QUALITY
  let jpeg = null

  while (true) {
    jpeg = encodeJpeg({
      width: decoded.width,
      height: decoded.height,
      rgba: decoded.pixels,
      quality,
    })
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
    `Share art ${destName}.jpg (rota ${route}): JPEG ${decoded.width}x${decoded.height}, qualidade ${quality}, ${(jpeg.length / 1024).toFixed(1)} KB em ${artDest}`,
  )
  return jpeg.length
}

function run() {
  const sizes = {}
  for (const [route, sourceRel, destName] of SHARE_ART_SOURCES) {
    sizes[destName] = generateShareJpeg(route, sourceRel, destName)
  }
  return sizes
}

module.exports = { decodePngBuffer, generateShareJpeg, SHARE_ART_SOURCES, MAX_BYTES }

if (require.main === module) {
  run()
}
