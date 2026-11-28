// Lista o tamanho de cada JPEG e PNG publicado em public/share/, para
// conferência manual após o prebuild (node scripts/share-art-report.cjs).
'use strict'

const fs = require('fs')
const path = require('path')

const SHARE_DIR = path.resolve(__dirname, '../public/share')

for (const file of fs.readdirSync(SHARE_DIR).sort()) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue
  const buf = fs.readFileSync(path.join(SHARE_DIR, file))
  const kind =
    buf[0] === 0x89 ? 'PNG' : buf[0] === 0xff && buf[1] === 0xd8 ? 'JPEG' : 'desconhecido'
  const dims =
    kind === 'PNG'
      ? `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`
      : kind === 'JPEG'
        ? `${buf.readUInt16BE(0)}-${buf.readUInt16BE(2)}`
        : ''
  console.log(`${file}: ${kind}${dims ? ' ' + dims : ''}, ${(buf.length / 1024).toFixed(1)} KB`)
}
