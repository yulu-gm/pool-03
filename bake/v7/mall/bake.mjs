import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, renameSync, rmSync, rmdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { resolve, delimiter, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hierarchy } from './tree.mjs'
import { openings } from './openings.mjs'

process.chdir(fileURLToPath(new URL('../../../', import.meta.url)))
const opt = key => process.argv.includes('--' + key)
const quality = opt('draft') ? 'draft' : opt('review') ? 'review' : 'final'
const work = resolve('bake/tmp/v7-mall')
const upstairs = opt('upper')
const floor = upstairs ? 'M2' : 'M1'
const chartFile = floor.toLowerCase()+'.webp'
const dest = resolve(opt('preview') ? work+'/preview' : 'assets/v7/mall/light',upstairs?'upper':'')
const bundle = await build({
  stdin: { contents: [
    "export { geometry, chartLayout } from './src/v7/mall/geometry.ts'",
    "export { upperGeometry, film } from './src/v7/mall/upper/geometry.ts'",
    "export { cells, volume } from './src/v7/mall/"+(upstairs?'upper':'lighting')+"/probes.ts'",
    "export { roofs, sun } from './src/v7/mall/lighting/daylight.ts'",
    "export { Joinery, k, WIDTH, PAPER } from './src/galleria/kit.ts'",
    "export { buildDeck } from './src/v7/mall/adjacent/index.ts'",
    "export { seams } from './src/v7/shared/seams.ts'",
    "export { passages, origin } from './src/v7/shared/world.ts'",
  ].join('\n'), resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'esm', write: false,
})
const model = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const { geometry, Joinery, k, WIDTH, PAPER, cells, volume } = model
const hash = createHash('sha256')
function checksum(folder, name) {
  const bytes = readFileSync(folder + '/' + name)
  // VP8L stores two 14-bit dimensions after the 0x2f signature.  Keep
  // this check Node-only so CI does not need Python or a graphics driver.
  const [w, h] = name !== 'environment.webp' ? [width, height] : [256, cells.length * 128]
  const shape = bytes.readUInt32LE(21)
  if (bytes.toString('ascii', 8, 16) !== 'WEBPVP8L' || bytes[20] !== 47 ||
      (shape & 16383) + 1 !== w || ((shape >>> 14) & 16383) + 1 !== h)
    throw Error('Unexpected lossless WebP layout: ' + name)
  return createHash('sha256').update(bytes).digest('hex')
}
for (const name of ['tree.mjs', 'bake.mjs', 'solve.py', 'transport.cl', 'thresholds.mjs','openings.mjs'])
  hash.update(readFileSync('bake/v7/mall/' + name, 'utf8').replaceAll('\r\n','\n'))
const {sun,origin}=model
const delta=origin.M1.map((v,i)=>upstairs?v-origin.M2[i]:0)
const roofs=model.roofs.map(r=>({...r,x:r.x+delta[0],z:r.z+delta[2],eaves:r.eaves+delta[1]}))
const screen=upstairs?model.film:undefined
hash.update(JSON.stringify({ floor,cells,volume,roofs,sun,screen }))
const pieces = []
let layout = 0, mainFloor = true
const kit = new Joinery((part, glass) => {
  // A collapsed first edge can hide a real triangle with a zero normal.
  // Detect the resulting invalid radiance before it reaches the display.
  for (let i=0; i<part.normals.length; i+=3) {
    const normals = part.normals
    if (!(normals[i]**2 + normals[i+1]**2 + normals[i+2]**2 > .75))
      throw Error('Missing surface normal in ' + part.tag + ' vertex ' + i/3)
  }
  if (glass) return
  if (mainFloor) layout = model.chartLayout(layout, part)
  const dial = kit.plates.get('coast:dial')
  const buf = new Float32Array(part.ix.length / 3 * 16)
  let ptr = 0
  for (let i = 0; i < part.ix.length; i += 3) {
    const first = part.ix[i]*4, m = part.material[first+3]
    const bulb = m === k.bulb || m === k.backup
    if ([k.trace, k.contact, k.film].includes(m)) continue
    // Alpha-cut ink on a circular brass backing. Trace the backing and
    // hands, keeping the printed face as a receiver only. Otherwise the
    // four transparent corners cast a square shadow across the mosaic.
    if (m === k.print && dial) {
      const u = part.uv[part.ix[i]*2]*PAPER, v = part.uv[part.ix[i]*2+1]*PAPER
      if (u >= dial.x && u < dial.x+dial.w && v >= dial.y && v < dial.y+dial.h) continue
    }
    // Inlaid bands and flush service strips sit a few millimetres above
    // the underlying tile to keep the depth test stable. They still receive
    // light, but cannot cast isolated black texels on the continuous slab.
    if (m === k.brass || m === k.stone || m === k.steel) {
      const a = part.pos[part.ix[i]*3+1], b = part.pos[part.ix[i+1]*3+1], c = part.pos[part.ix[i+2]*3+1]
      if (Math.min(a,b,c) >= 0 && Math.max(a,b,c) <= .0121 && Math.max(a,b,c)>0) continue
    }
    for (let j = i; j < i+3; j++) {
      const v = part.ix[j]
      for (let d = 0; d < 3; d++) buf[ptr++] = part.pos[v*3+d]
      const u = part.light[v*2], y = part.light[v*2+1]
      buf[ptr++] = !u ? 0 : Math.sign(u) * (Math.floor(y) * WIDTH + Math.floor(Math.abs(u)) + 1)
    }
    const reflectance = m === k.print || m === k.ink ? .39 : m === k.floor ? .81 :
      m === k.neon ? .48 : m === k.brass ? .38 : .91
    for (let j = 0; j < 3; ++j) buf[ptr++] = Math.min(
      bulb || m === k.sky ? 8 : .83, part.material[first+j] * reflectance)
    buf[ptr++] = m
  }
  const slice = buf.subarray(0,ptr)
  if (!slice.every(Number.isFinite)) throw Error('Invalid surface in ' + part.tag)
  pieces.push(slice)
  hash.update(slice)
}, true)
for (const _ of (upstairs?model.upperGeometry:geometry)(kit)) {}
mainFloor = false
const staticHeight = kit.map.height
const v = volume
for (let z = 0; z < v.ny*6; z++) {
  const n = [0,0,0]
  n[Math.floor((z%6)*.5)] = z%2 ? 1 : -1
  kit.chartData.push(v.x,v.y+v.dy*Math.floor(z/6),v.z,z%v.columns*v.nx,
    v.nx-1,0,0,staticHeight+Math.floor(z/v.columns)*v.nz,0,0,v.nz-1,v.nx,...n,v.nz)
}
const width = WIDTH, height = staticHeight + Math.ceil(v.ny*6/v.columns)*v.nz
const neighbour = new Joinery(kit.send, true)
neighbour.map.height = height
openings(neighbour, model, upstairs)
const transportHeight = neighbour.map.height
const chart = new Float32Array(kit.chartData.length + neighbour.chartData.length)
chart.set(kit.chartData)
chart.set(neighbour.chartData, kit.chartData.length)
const lamps = Float32Array.from(kit.lampData.concat(neighbour.lampData))
if (!chart.every(Number.isFinite) || !lamps.every(Number.isFinite)) throw Error('Invalid chart or lamp')
hash.update(chart)
hash.update(lamps)
const total = pieces.reduce((n,p) => n + p.length, 0)
const meta = { width, height, staticHeight, layout, charts: chart.length / 16, lamps: lamps.length / 8,
  triangles: total/16, probes: cells.length, signature: hash.digest('hex') }
console.log(meta)
if (width !== 4096 || transportHeight > width || kit.print.height > width)
  throw Error('Atlas exceeds budget. Reduce chart density for hidden surfaces.')
const taken = new Uint8Array(width * transportHeight)
for (let j=0; j<chart.length; j+=16) {
  const x=chart[j+3], y=chart[j+7], w=chart[j+11], h=chart[j+15]
  if (w<1 || h<1 || x<0 || y<0 || x+w>width || y+h>transportHeight) throw Error('Chart outside M1 atlas')
  for (let v=y; v<y+h; ++v) for (let u=x; u<x+w; ++u)
    if (taken[v*width+u]++) throw Error('Overlapping M1 charts at ' + u + ', ' + v)
}
// readLight() uses the sign of the first vertex to select the sampler
// for all three. Reject mixed modes and stale addresses before dispatch.
for (const part of pieces) for(let i=0;i<part.length;i+=16) {
  const sign=Math.sign(part[i+3])
  for (let j=i+3;j<i+12;j+=4) {
    const ref=part[j]
    if (!Number.isInteger(ref) || Math.sign(ref)!==sign || (ref && !taken[Math.abs(ref)-1]))
      throw Error('Invalid irradiance address '+ref+' on M1 triangle '+i/16)
  }
}
if (opt('inspect')) process.exit()
const outputs = [chartFile,'environment.webp',...upstairs?['projection.webp']:[]]
if (opt('verify')) {
  const saved = JSON.parse(readFileSync(dest + '/manifest.json'))
  if (Object.entries(meta).some(([k,v]) => saved[k] !== v))
    throw Error(floor+' geometry or bake settings changed. Run node bake/v7/mall/bake.mjs'+(upstairs?' --upper':''))
  for (const name of outputs) if (checksum(dest, name) !== saved.checksums[name])
    throw Error(floor+' image mismatch: ' + name)
  if (saved.quality !== quality) throw Error('Unexpected bake quality: ' + saved.quality)
  console.log(floor+' bake, geometry and image checksums verified (' + quality + ')')
  process.exit()
}
const all = new Float32Array(total)
let count = 0
for (const p of pieces) { all.set(p, count); count += p.length }
const { nodes, triangles } = hierarchy(all)
const files = { nodes, triangles, chart, lamps }
mkdirSync(work, { recursive: true })
const tmp = mkdtempSync(resolve(work, 'solve-'))
if (dirname(tmp) !== work) throw Error('Unexpected bake directory')
try {
  for (const [key, data] of Object.entries(files))
    writeFileSync(tmp + '/' + key + '.f32', data)
  writeFileSync(tmp + '/model.json', JSON.stringify({ ...meta, transportHeight, roofs, sun, screen, chartFile, origins: cells.map(c=>c.probe) }))
  execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
    ['bake/v7/mall/solve.py', tmp, quality], {
      stdio: 'inherit',
      env: { ...process.env, PYTHONPATH: [work + '/python', process.env.PYTHONPATH].filter(Boolean).join(delimiter) },
    })
  const checksums = Object.fromEntries(outputs.map(name => [name, checksum(tmp, name)]))
  mkdirSync(dest, { recursive: true })
  writeFileSync(tmp + '/manifest.json', JSON.stringify({ ...meta, quality, checksums },null,2)+'\n')
  for (const name of [...outputs, 'manifest.json']) renameSync(tmp + '/' + name, dest + '/' + name)
  console.log(floor+' ' + quality + ' light and environment -> ' + dest)
} finally {
  const inputs = Object.keys(files).map(key => key + '.f32')
  for (const file of [...inputs, ...outputs, 'model.json', 'manifest.json'])
    rmSync(resolve(tmp, file), {force:true})
  rmdirSync(tmp)
}
