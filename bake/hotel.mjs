import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dataMap } from './image.mjs'

const tmp = 'bake/tmp'
const draft = process.argv.includes('--draft')
const run = (exe, args) => execFileSync(exe, args, { stdio: 'inherit' })
mkdirSync(tmp, { recursive: true })
if (!process.argv.includes('--encode')) {
  await build({
    entryPoints: ['bake/hotel.ts'],
    outfile: tmp + '/hotel.mjs',
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'esm',
  })
  run(process.execPath, [tmp + '/hotel.mjs', ...process.argv.slice(2)])
  if (process.argv.includes('--inspect') || process.argv.includes('--verify')) process.exit()
  run('clang++', [
    '-std=c++20',
    '-O3',
    '-fobjc-arc',
    '-framework',
    'Metal',
    '-framework',
    'Foundation',
    'bake/hotel.mm',
    '-o',
    tmp + '/transport',
  ])
  run(tmp + '/transport', draft ? ['56', '4'] : ['1024', '7'])
}
const [width, height] = readFileSync(tmp + '/extent.txt', 'utf8')
  .trim()
  .split(/\s+/)
  .map(Number)
// Green carries most of the luminance. Leave it intact and round the
// red/blue differences to a multiple of 3, bounding the log-code error
// to one at each receiver. Keep all texels independent across islands.
const encoded = readFileSync(tmp + '/irradiance.rgb')
if (!process.argv.includes('--unquantized')) {
  for (let i = 0; i < encoded.length; i += 3) {
    const green = encoded[i + 1]
    for (let j = i; j <= i + 2; j += 2) {
      const d = encoded[j] - green
      encoded[j] = Math.max(0, Math.min(255, green + Math.round(d / 3) * 3))
    }
  }
}
dataMap(encoded, 3, width, height, 'guest-light')
copyFileSync(tmp + '/guest-light.json', 'assets/guest-light.json')
