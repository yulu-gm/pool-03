import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dataMap } from './image.mjs'

const tmp = 'bake/tmp/galleria',
  dir = tmp + '/bake/tmp'
mkdirSync(dir, { recursive: true })
const option = (s) => process.argv.includes('--' + s)
async function layout() {
  await build({
    entryPoints: ['src/galleria/build.ts'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: tmp + '/model.mjs',
  })
  const { buildMall, Joinery, k, WIDTH } = await import('./tmp/galleria/model.mjs')
  await build({
    entryPoints: ['bake/galleria-occlusion.mjs'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    external: ['three'],
    outfile: tmp + '/relief.mjs',
  })
  const { selfOcclusion } = await import('./tmp/galleria/relief.mjs')
  const tr = []
  let count = 0
  const kit = new Joinery((g, glass) => {
    if (glass) return
    const t = new Float32Array((18 * g.ix.length) / 3)
    let i = 0
    for (let j = 0; j < g.ix.length; j += 3) {
      const a = g.ix[j],
        b = g.ix[j + 1],
        c = g.ix[j + 2],
        base = a * 4,
        m = g.material[base + 3]
      if ([k.sky, k.film, k.glass, k.trace, k.contact].includes(m)) continue
      for (const ix of [a, b, c]) for (let f = 0; f < 3; f++) t[i++] = g.pos[3 * ix + f]
      // Explicit lamps are importance sampled. Only emissive signs are
      // sampled as meshes, keeping neon lettering out of opaque transport.
      const factor =
        m === k.bulb
          ? 0
          : m === k.neon || m === k.crt
            ? 0.36
            : m === k.ink
              ? 0.38
              : m === k.floor
                ? 0.81
                : m === k.brass
                  ? 0.41
                  : 0.96
      for (let f = 0; f < 3; f++) t[i++] = Math.min(m === k.neon ? 5 : 0.84, factor * g.material[base + f])
      for (const ix of [a, b, c]) for (let f = 0; f < 2; f++) t[i++] = g.light[2 * ix + f]
    }
    count += i / 18
    tr.push(Buffer.from(t.buffer, 0, i * 4))
  }, true)
  buildMall(kit)
  kit.group('done')
  count += selfOcclusion(kit, tr)
  const h = kit.map.height
  console.log({
    count,
    lights: kit.lampData.length / 8,
    charts: kit.chartData.length / 16,
    width: WIDTH,
    height: h,
    print: kit.print.height,
  })
  if (h > 4096 || kit.print.height > 4096) throw Error('Atlas exceeds WebGL budget')
  if (option('inspect')) return
  writeFileSync(dir + '/triangles.f32', Buffer.concat(tr))
  writeFileSync(dir + '/sources.f32', Float32Array.from(kit.lampData))
  writeFileSync(dir + '/islands.f32', Float32Array.from(kit.chartData))
  writeFileSync(dir + '/extent.txt', WIDTH + ' ' + h)
  writeFileSync(dir + '/roof.h', readFileSync('bake/galleria.metal'))
  writeFileSync(tmp + '/bake/hotel.metal', readFileSync('bake/hotel.metal'))
}
if (!option('encode')) {
  await layout()
  if (option('inspect')) process.exit()
  execFileSync(
    'clang++',
    [
      '-std=c++20',
      '-O3',
      '-fobjc-arc',
      '-framework',
      'Metal',
      '-framework',
      'Foundation',
      'bake/hotel.mm',
      '-o',
      tmp + '/trace',
    ],
    { stdio: 'inherit' }
  )
  const options = option('draft') ? ['24', '3'] : option('review') ? ['128', '5'] : ['640', '7']
  const rig = readFileSync('bake/galleria.metal', 'utf8')
  for (const state of ['day', 'night']) {
    console.log(state)
    writeFileSync(dir + '/roof.h', (state === 'night' ? '#define STANDBY 1\n' : '') + rig)
    execFileSync('./trace', options, { stdio: 'inherit', cwd: tmp })
    writeFileSync(dir + '/' + state + '.rgb', readFileSync(dir + '/irradiance.rgb'))
  }
}
const [w, h] = readFileSync(dir + '/extent.txt', 'utf8')
  .split(' ')
  .map(Number)
// R and B capture the warm and cool responses. The third component
// carries a second GI solution without a second texture or shader sampler.
const data = readFileSync(dir + '/day.rgb'),
  night = readFileSync(dir + '/night.rgb')
if (data.length !== night.length || night.length !== w * h * 3) throw Error('Mismatched lighting passes')
for (let i = 0; i < data.length; i += 3) {
  data[i + 1] = data[i + 2]
  data[i + 2] = night[i + 1]
}
dataMap(data, 3, w, h, 'tideline')
