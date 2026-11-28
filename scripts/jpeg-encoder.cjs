/**
 * Encoder JPEG (baseline, DCT, Huffman padrao do anexo K) sem dependencias,
 * para gerar os arquivos .jpg de entrega leve das artes de compartilhamento
 * (og:image) em public/share/, a partir dos PNGs originais em src/assets/.
 *
 * Sem reamostragem e sem recorte: cada pixel de entrada vira exatamente 1
 * pixel de saida; a dimensao do arquivo de saida e a do PNG de origem
 * (1536x864). YCbCr 4:4:4 (sem subamostragem de croma). Tabelas de
 * quantizacao do anexo K, escaladas pela qualidade no padrao do libjpeg.
 *
 * Tabelas de Huffman padrao transcritas de jstdhuff.c (libjpeg-turbo),
 * tabelas de quantizacao de jcparam.c (anexo K de ITU-T T.81).
 *
 * Export: encodeJpeg({ width, height, rgba, quality }) -> Buffer
 */
'use strict'

const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20,
  13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52,
  45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
]

// Anexo K, luminancia (jcparam.c, std_luminance_quant_tbl)
const LUMA_BASE = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113,
  92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
]
// Anexo K, crominancia (jcparam.c, std_chrominance_quant_tbl)
const CHROMA_BASE = [
  17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99,
  47, 66, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
]

// jstdhuff.c (secao K.3 do JPEG): 16 contagens por comprimento 1..16 + valores.
const BITS_DC_LUMA = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]
const VAL_DC_LUMA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const BITS_DC_CHROMA = [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
const VAL_DC_CHROMA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const BITS_AC_LUMA = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d]
const VAL_AC_LUMA = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07,
  0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0,
  0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28,
  0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49,
  0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69,
  0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7,
  0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5,
  0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
]
const BITS_AC_CHROMA = [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77]
const VAL_AC_CHROMA = [
  0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07, 0x61, 0x71,
  0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42, 0x91, 0xa1, 0xb1, 0xc1, 0x09, 0x23, 0x33, 0x52, 0xf0,
  0x15, 0x62, 0x72, 0xd1, 0x0a, 0x16, 0x24, 0x34, 0xe1, 0x25, 0xf1, 0x17, 0x18, 0x19, 0x1a, 0x26,
  0x27, 0x28, 0x29, 0x2a, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48,
  0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68,
  0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87,
  0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5,
  0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3,
  0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda,
  0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
]

function buildEncodeTable(bits, vals) {
  const total = vals.length
  const expected = bits.reduce((a, b) => a + b, 0)
  if (expected !== total) {
    throw new Error(`tabela Huffman inconsistente: bits somam ${expected}, valores ${total}`)
  }
  const codes = new Array(256).fill(null)
  let code = 0
  let p = 0
  for (let len = 1; len <= 16; len++) {
    for (let i = 0; i < bits[len - 1]; i++) {
      codes[vals[p]] = { code, len }
      code++
      p++
    }
    code <<= 1
  }
  return codes
}

const DC_LUMA_CODES = buildEncodeTable(BITS_DC_LUMA, VAL_DC_LUMA)
const DC_CHROMA_CODES = buildEncodeTable(BITS_DC_CHROMA, VAL_DC_CHROMA)
const AC_LUMA_CODES = buildEncodeTable(BITS_AC_LUMA, VAL_AC_LUMA)
const AC_CHROMA_CODES = buildEncodeTable(BITS_AC_CHROMA, VAL_AC_CHROMA)

function quantTablesFor(quality) {
  const q = Math.max(1, Math.min(100, Math.round(quality)))
  const scale = q < 50 ? Math.floor(5000 / q) : Math.floor(200 - 2 * q)
  const lum = new Int32Array(64)
  const chroma = new Int32Array(64)
  for (let i = 0; i < 64; i++) {
    const l = Math.floor((LUMA_BASE[i] * scale + 50) / 100)
    const c = Math.floor((CHROMA_BASE[i] * scale + 50) / 100)
    lum[i] = Math.max(1, Math.min(255, l))
    chroma[i] = Math.max(1, Math.min(255, c))
  }
  return { lum, chroma }
}

/** BitWriter com byte stuffing 0xFF -> 0xFF 0x00 dentro do scan. */
class BitWriter {
  constructor() {
    this.acc = 0
    this.nbits = 0
    this.out = []
  }
  write(value, length) {
    if (length <= 0) return
    this.acc = (this.acc << length) | (value & ((1 << length) - 1))
    this.nbits += length
    while (this.nbits >= 8) {
      this.nbits -= 8
      const b = (this.acc >>> this.nbits) & 0xff
      this.out.push(b)
      if (b === 0xff) this.out.push(0)
    }
  }
  flush() {
    if (this.nbits > 0) {
      const pad = 8 - this.nbits
      this.acc = (this.acc << pad) | ((1 << pad) - 1)
      this.nbits += pad
      while (this.nbits >= 8) {
        this.nbits -= 8
        const b = (this.acc >>> this.nbits) & 0xff
        this.out.push(b)
        if (b === 0xff) this.out.push(0)
      }
      this.acc = 0
      this.nbits = 0
    }
    return Buffer.from(this.out)
  }
}

/** RGBA -> planos Y, Cb, Cr (0-255, croma centrado em 128). */
function rgbToYcc(rgba, n) {
  const Y = new Float32Array(n)
  const Cb = new Float32Array(n)
  const Cr = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4]
    const g = rgba[i * 4 + 1]
    const b = rgba[i * 4 + 2]
    Y[i] = 0.299 * r + 0.587 * g + 0.114 * b
    Cb[i] = -0.168735892 * r - 0.331264108 * g + 0.5 * b + 128
    Cr[i] = 0.5 * r - 0.418687589 * g - 0.081312411 * b + 128
  }
  return { Y, Cb, Cr }
}

// Tabela de cossenos da DCT separavel: cos((2x+1) u pi / 16).
const COS = new Float64Array(64)
for (let x = 0; x < 8; x++) {
  for (let u = 0; u < 8; u++) {
    COS[x * 8 + u] = Math.cos(((2 * x + 1) * u * Math.PI) / 16)
  }
}

function dct2d(block) {
  const tmp = new Float64Array(64)
  const out = new Float64Array(64)
  for (let y = 0; y < 8; y++) {
    for (let u = 0; u < 8; u++) {
      let s = 0
      for (let x = 0; x < 8; x++) s += block[y * 8 + x] * COS[x * 8 + u]
      tmp[y * 8 + u] = s * (u === 0 ? Math.SQRT1_2 : 1) * 0.5
    }
  }
  for (let u = 0; u < 8; u++) {
    for (let v = 0; v < 8; v++) {
      let s = 0
      for (let y = 0; y < 8; y++) s += tmp[y * 8 + u] * COS[y * 8 + v]
      out[v * 8 + u] = s * (v === 0 ? Math.SQRT1_2 : 1) * 0.5
    }
  }
  return out
}

/** Blocos 8x8 quantizados (zigzag) de um canal; borda com clamp, sem recorte. */
function encodeChannel(pixels, w, h, qt) {
  const bw = Math.ceil(w / 8)
  const bh = Math.ceil(h / 8)
  const blocks = new Array(bw * bh)
  const block = new Float64Array(64)
  const at = (x, y) => pixels[Math.min(y, h - 1) * w + Math.min(x, w - 1)]
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) block[y * 8 + x] = at(bx * 8 + x, by * 8 + y) - 128
      }
      const coefs = dct2d(block)
      const zz = new Int32Array(64)
      for (let i = 0; i < 64; i++) {
        zz[i] = Math.round(coefs[ZIGZAG[i]] / qt[ZIGZAG[i]])
      }
      blocks[by * bw + bx] = zz
    }
  }
  return { blocks, bw, bh }
}

/** Cabecalhos JPEG: DQT, SOF0 (4:4:4), DHT x4 e SOS. */
function buildHeaders(w, h, qt) {
  const out = []
  const push = (...b) => out.push(...b)

  // DQT (2 tabelas, precisao 8 bits)
  push(0xff, 0xdb, 0x00, 0x84, 0x00)
  for (let i = 0; i < 64; i++) push(qt.lum[ZIGZAG[i]])
  push(0x01)
  for (let i = 0; i < 64; i++) push(qt.chroma[ZIGZAG[i]])

  // SOF0: 3 componentes, 4:4:4
  push(0xff, 0xc0, 0x00, 0x11, 8, (h >> 8) & 0xff, h & 0xff, (w >> 8) & 0xff, w & 0xff, 3)
  push(1, 0x11, 0)
  push(2, 0x11, 1)
  push(3, 0x11, 1)

  // DHT x4 (classe 0 = DC, classe 1 = AC)
  function dht(cls, id, bits, vals) {
    const len = 2 + 1 + 16 + vals.length
    push(0xff, 0xc4, (len >> 8) & 0xff, len & 0xff, ((cls & 1) << 4) | id)
    for (let i = 0; i < 16; i++) push(bits[i])
    for (let i = 0; i < vals.length; i++) push(vals[i])
  }
  dht(0, 0, BITS_DC_LUMA, VAL_DC_LUMA)
  dht(1, 0, BITS_AC_LUMA, VAL_AC_LUMA)
  dht(0, 1, BITS_DC_CHROMA, VAL_DC_CHROMA)
  dht(1, 1, BITS_AC_CHROMA, VAL_AC_CHROMA)

  // SOS
  push(0xff, 0xda, 0x00, 0x0c, 3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0)
  return out
}

function writeBlock(bw, block, dcCodes, acCodes, prevDc) {
  const diff = block[0] - prevDc
  let abs = Math.abs(diff)
  let s = 0
  while (abs > 0) {
    s++
    abs >>= 1
  }
  const dc = dcCodes[s]
  bw.write(dc.code, dc.len)
  if (s > 0) {
    const bits = diff < 0 ? diff + (1 << s) - 1 : diff
    bw.write(bits, s)
  }
  let run = 0
  for (let k = 1; k < 64; k++) {
    const v = block[k]
    if (v === 0) {
      run++
      continue
    }
    while (run > 15) {
      const zrl = acCodes[0xf0]
      bw.write(zrl.code, zrl.len)
      run -= 16
    }
    let av = Math.abs(v)
    let sv = 0
    while (av > 0) {
      sv++
      av >>= 1
    }
    const ac = acCodes[(run << 4) | sv]
    bw.write(ac.code, ac.len)
    const bits = v < 0 ? v + (1 << sv) - 1 : v
    bw.write(bits, sv)
    run = 0
  }
  if (run > 0) {
    const eob = acCodes[0x00]
    bw.write(eob.code, eob.len)
  }
  return block[0]
}

/** Codifica RGBA em JPEG baseline 4:4:4. quality: 1-100 (padrao libjpeg). */
function encodeJpeg({ width, height, rgba, quality }) {
  if (!rgba || rgba.length < width * height * 4) {
    throw new Error(`buffer RGBA insuficiente para ${width}x${height}`)
  }
  const qt = quantTablesFor(quality)
  const { Y, Cb, Cr } = rgbToYcc(rgba, width * height)

  const yCh = encodeChannel(Y, width, height, qt.lum)
  const cbCh = encodeChannel(Cb, width, height, qt.chroma)
  const crCh = encodeChannel(Cr, width, height, qt.chroma)

  const bw = new BitWriter()
  let dcY = 0
  let dcCb = 0
  let dcCr = 0
  for (let i = 0; i < yCh.blocks.length; i++) {
    dcY = writeBlock(bw, yCh.blocks[i], DC_LUMA_CODES, AC_LUMA_CODES, dcY)
    dcCb = writeBlock(bw, cbCh.blocks[i], DC_CHROMA_CODES, AC_CHROMA_CODES, dcCb)
    dcCr = writeBlock(bw, crCh.blocks[i], DC_CHROMA_CODES, AC_CHROMA_CODES, dcCr)
  }
  const scan = bw.flush()

  const head = buildHeaders(width, height, qt)
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    Buffer.from(head),
    scan,
    Buffer.from([0xff, 0xd9]),
  ])
}

module.exports = { encodeJpeg, quantTablesFor, ZIGZAG }
