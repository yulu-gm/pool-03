import { build } from 'esbuild'
import { mkdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dataMap } from './image.mjs'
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
dataMap(raw, 1, w, h, 'contact')
