import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { deflateSync, crc32 } from 'node:zlib'
const tmp = 'bake/tmp'
mkdirSync(tmp, { recursive: true })
await build({
  entryPoints: ['bake/extract.ts'],
  outfile: tmp + '/surfaces.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  logLevel: 'warning',
})
execFileSync(process.execPath, [tmp + '/surfaces.mjs', ...process.argv.slice(2)], { stdio: 'inherit' })
if (process.argv.includes('--layout')) process.exit(0)
const samples = process.argv.includes('--draft') ? 14 : 112
execFileSync(
  process.env.CXX || 'c++',
  ['-O3', '-std=c++20', '-ffast-math', '-pthread', 'bake/contacts.cpp', '-o', tmp + '/contacts'],
  { stdio: 'inherit' }
)
execFileSync(tmp + '/contacts', [String(samples)], { stdio: 'inherit' })
const raw = readFileSync(tmp + '/shadows.raw')
const w = 4096,
  h = raw.length / w
if (!Number.isInteger(h) || h > 4096) throw Error('Invalid atlas height')
const scanlines = Buffer.alloc(h * (w + 1))
for (let y = 0; y < h; y++) {
  const i = y * (w + 1)
  scanlines[i] = 1
  for (let x = 0; x < w; x++) {
    const a = y * w + x
    scanlines[i + 1 + x] = raw[a] - (x ? raw[a - 1] : 0)
  }
}
function be(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(name, bytes = Buffer.alloc(0)) {
  const buf = Buffer.concat([Buffer.from(name), bytes])
  return Buffer.concat([be(bytes.length), buf, be(crc32(buf))])
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', Buffer.concat([be(w), be(h), Buffer.from([8, 0, 0, 0, 0])])),
  chunk('IDAT', deflateSync(scanlines, { level: 9 })),
  chunk('IEND'),
])
writeFileSync('assets/contact.png', png)
console.log('Soft contact shadows', png.length, 'bytes')
