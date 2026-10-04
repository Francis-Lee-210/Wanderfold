import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve, relative } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const collection = JSON.parse(readFileSync(resolve(root, 'art/wanderfold-avatars/manifest.json'), 'utf8'))
const destination = resolve(root, 'apps/web/public/avatars/v1')
const receiptPath = resolve(root, 'art/wanderfold-avatars/web-exports.json')
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const sources = [
  { id: 'app-icon', source: collection.styleReference.path, sha256: collection.styleReference.sha256 },
  ...collection.avatars.map(a => ({ id: a.id, source: `art/wanderfold-avatars/${a.file}`, sha256: a.sha256 })),
]
const check = process.argv.includes('--check')
const recorded = check ? JSON.parse(readFileSync(receiptPath, 'utf8')) : null
if (check && recorded.exports.length !== sources.length) throw new Error('Avatar export count changed')
mkdirSync(destination, { recursive: true })
const exports = sources.map(source => {
  const input = resolve(root, source.source)
  if (hash(input) !== source.sha256) throw new Error(`Avatar source changed: ${source.id}`)
  const output = resolve(destination, `${source.id}.webp`)
  if (!check) execFileSync('cwebp', ['-quiet', '-q', '85', '-m', '6', '-resize', '256', '256', input, '-o', output])
  const result = { ...source, file: relative(root, output), width: 256, height: 256, outputSha256: hash(output), bytes: readFileSync(output).length }
  if (check && JSON.stringify(recorded.exports.find(item => item.id === source.id)) !== JSON.stringify(result)) throw new Error(`Avatar export changed: ${source.id}`)
  return result
})
if (check && readdirSync(destination).sort().join() !== sources.map(s => `${s.id}.webp`).sort().join()) throw new Error('Unexpected avatar exports')
if (!check) writeFileSync(receiptPath, JSON.stringify({ tool: `cwebp ${execFileSync('cwebp', ['-version'], { encoding: 'utf8' }).trim()}`, arguments: '-q 85 -m 6 -resize 256 256', exports }, null, 2) + '\n')
console.log(`${check ? 'Verified' : 'Exported'} ${exports.length} account avatars (${Math.round(exports.reduce((size, item) => size + item.bytes, 0) / 1024)} KiB total).`)
