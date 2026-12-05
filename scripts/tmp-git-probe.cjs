// Temporary run-only diagnostic: read-only loose-object git probe.
// NOT part of the app; deleted before commit. Reads only .git/objects.
const fs = require('node:fs')
const path = require('node:path')
const { inflateSync } = require('node:zlib')
const assert = require('node:assert')

function readObject(sha) {
  const p = path.join('.git', 'objects', sha.slice(0, 2), sha.slice(2))
  const raw = inflateSync(fs.readFileSync(p))
  const nul = raw.indexOf(0)
  const header = raw.slice(0, nul).toString('utf8')
  const [type, size] = header.split(' ')
  const body = raw.slice(nul + 1)
  assert.strictEqual(body.length, Number(size), 'size mismatch')
  return { type, body }
}

function parseCommit(body) {
  const tree = /^tree ([0-9a-f]{40})/m.exec(body.toString('utf8'))
  return { tree: tree && tree[1] }
}

function parseTreeEntries(body) {
  const entries = []
  let i = 0
  while (i < body.length) {
    const sp = body.indexOf(32, i)
    const nul = body.indexOf(0, sp)
    const name = body.slice(sp + 1, nul).toString('utf8')
    const sha = body.slice(nul + 1, nul + 21).toString('hex')
    entries.push({ name, sha })
    i = nul + 21
  }
  return entries
}

const parts = ['src', 'pages', 'Services.tsx']

function blobAt(commitSha) {
  const commit = readObject(commitSha)
  assert.strictEqual(commit.type, 'commit', 'expected commit object')
  const c = parseCommit(commit.body)
  let treeSha = c.tree
  let entry = null
  for (let i = 0; i < parts.length; i++) {
    const t = readObject(treeSha)
    assert.strictEqual(t.type, 'tree', 'expected tree at ' + treeSha)
    const entries = parseTreeEntries(t.body)
    entry = entries.find((e) => e.name === parts[i])
    if (!entry) throw new Error('path not found: ' + parts.slice(0, i + 1).join('/'))
    if (i < parts.length - 1) treeSha = entry.sha
  }
  const blob = readObject(entry.sha)
  assert.strictEqual(blob.type, 'blob', 'expected blob')
  return entry.sha
}

const sha249 = blobAt('16ce0032a415eec9c6f40232e244ea70bc15c6b7')
const sha250 = blobAt('cafacb6dd6484e8e6815e6d06b8f857f2d724528')
const text249 = readObject(sha249).body.toString('utf8')
const text250 = readObject(sha250).body.toString('utf8')

console.log('BLOB_249_SHA', sha249)
console.log('BLOB_250_SHA', sha250)
console.log('249_VS_250_BLOBS_DIFFER', sha249 !== sha250)

const current = fs.readFileSync('src/pages/Services.tsx', 'utf8')
console.log(
  'CURRENT_FILE_LINES',
  current.split('\n').length,
  'BLOB_249_LINES',
  text249.split('\n').length,
)
console.log('CURRENT_MATCHES_250_BLOB', current === text250)

// Line diff 249 -> current (a = 249, b = current): list first 60 differing lines
if (current === text249) {
  console.log('DIFF_249_VS_CURRENT: IDENTICAL')
} else {
  const a = text249.split('\n')
  const b = current.split('\n')
  console.log('DIFF_249_VS_CURRENT: differs; 249 lines', a.length, 'vs current lines', b.length)
  let shown = 0
  for (let i = 0; i < Math.max(a.length, b.length) && shown < 60; i++) {
    if (a[i] !== b[i]) {
      console.log(`@${i + 1}`)
      console.log(`  249: ${JSON.stringify(a[i])}`)
      console.log(`  cur: ${JSON.stringify(b[i])}`)
      shown++
    }
  }
  // also verify no removed lines: current should contain every 249 line in order (insertion only)
  const ai = [...a]
  const insertedAt = []
  let cursor = 0
  for (let i = 0; i < b.length; i++) {
    if (cursor < ai.length && ai[cursor] === b[i]) {
      cursor++
    } else {
      insertedAt.push(i + 1)
    }
  }
  console.log(
    'INSERTION_ONLY_CHECK: 249 fully consumed in order =',
    cursor === ai.length,
    'inserted line numbers =',
    JSON.stringify(insertedAt),
  )
}
