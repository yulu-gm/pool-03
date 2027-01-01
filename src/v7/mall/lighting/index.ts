import * as T from 'three'
import { origin } from '../../shared/world'
import type { XYZ } from '../../shared/space'
import { cells } from './probes'
import { reflection } from './reflection'
import { pond } from '../concourse/basin'
import { motes } from './dust'
import { glints } from './glints'
import { vertex } from './transport'
import { solid as opaqueFrag, glass as glassFrag } from './finish'
import baked from '../../../../assets/v7/mall/light/m1.webp?url'
import environment from '../../../../assets/v7/mall/light/environment.webp?url'
import manifest from '../../../../assets/v7/mall/light/manifest.json'
import paint from '../../../../assets/painted_plaster_wall.webp?url'
import stone from '../../../../assets/worn_tile_floor.webp?url'
import chips from '../../../../assets/worn_tile_floor_normal.webp?url'
import metal from '../../../../assets/metal_plate_02.webp?url'
import veneer from '../../../../assets/walnut_veneer_02.webp?url'
import carpet from '../../../../assets/dirty_carpet.webp?url'

type Options = {
  print: T.Texture; field: T.Texture; mobile: boolean; hdr: boolean
  chartHeight: number; lamps?: readonly number[]; layout: number
}
type State = {
  time: number; drip:number; loss: number; clay: boolean; flash: number; threat?: XYZ; actor?: XYZ
  circuit: { low:number; high:number; z:number; drop:number }; abandoned:boolean
  soles?: readonly [XYZ,XYZ]; hunterYaw?: number
}
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const uniform = <V>(value: V) => ({value})
const triplet = (v: XYZ) => new T.Vector3(...v)
const locate = () => {
  const map = new Uint8Array(800*512).fill(255)
  for (const [i,c] of cells.entries()) {
    const xx = 8*(c.centre[0]+57), zz = 8*(c.centre[2]+41)
    const w = c.half[0]*8, h = c.half[2]*8
    for (let z=Math.round(zz-h); z<Math.round(zz+h); ++z)
      map.fill(i,z*800+Math.round(xx-w),z*800+Math.round(xx+w))
  }
  const texture = new T.DataTexture(map,800,512,T.RedFormat)
  texture.needsUpdate = true
  return texture
}
// In the single-file build a fetch of the 4 MiB light chart parses a
// multi-megabyte data URL on the main thread. Keep only the compressed
// bytes between crossings. A decoded bitmap still belongs to one area
// and is closed as soon as that area is retired.
const embedded = new Map<string,Promise<Blob>>()
const webp = 'data:image/webp;base64,'
async function bytes(url: string) {
  const decoder = Uint8Array as typeof Uint8Array & {fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
  if (url.startsWith(webp) && decoder.fromBase64) {
    return new Blob([decoder.fromBase64(url.slice(webp.length))],{type:'image/webp'})
  }
  const reply = await fetch(url)
  if (!reply.ok) throw Error('M1 texture request failed: HTTP ' + reply.status)
  return reply.blob()
}

async function texture(url: string) {
  if (typeof createImageBitmap === 'undefined') {
    const t = await new T.TextureLoader().loadAsync(url)
    t.flipY = false
    return t
  }
  const cacheable = url.startsWith(webp)
  const source = (cacheable && embedded.get(url)) || bytes(url)
  if (cacheable) embedded.set(url,source)
  let image: ImageBitmap
  try {
    image = await createImageBitmap(await source, {
      premultiplyAlpha: 'none', colorSpaceConversion: 'none',
    })
  } catch (error) {
    if (embedded.get(url)===source) embedded.delete(url)
    throw error
  }
  const t = new T.Texture(image)
  t.flipY = false
  t.needsUpdate = true
  return t
}

// Allocate storage once. The source ImageBitmap must stay unpremultiplied,
// since its alpha is the second light solve rather than surface coverage.
async function upload(renderer: T.WebGLRenderer, map: T.Texture, stale: () => boolean) {
  const {width,height} = map.image as ImageBitmap
  map.source.dataReady = false
  try {
    renderer.initTexture(map)
  } finally {
    map.source.dataReady = true
  }
  const source = new T.Texture(map.image)
  const section = new T.Box2(), at = new T.Vector2()
  try {
    for (let y=0; y<height; y+=256) {
      await frame()
      if (stale()) break
      section.min.set(0,y)
      section.max.set(width,Math.min(height,y+256))
      renderer.copyTextureToTexture(source,map,section,at.set(0,y))
    }
  } finally {
    source.dispose()
  }
}

export async function lighting(renderer: T.WebGLRenderer, scene: T.Scene, options: Options) {
  const owned: T.Texture[] = []
  const maps = await Promise.allSettled([baked,environment,paint,stone,chips,metal,veneer,carpet].map(texture))
  for (const item of maps) if (item.status==='fulfilled') owned.push(item.value)
  function release() {
    for (const t of owned) {
      t.dispose()
      ;(t.image as ImageBitmap)?.close?.()
    }
  }
  const failed = maps.find(r => r.status==='rejected')
  if (failed) { release(); throw failed.reason }
  const [map, env, wall, tile, normal, steel, wood, pile] = owned
  const image = map.image as ImageBitmap
  const ready = 'layout' in manifest && manifest.layout===options.layout &&
    manifest.staticHeight===options.chartHeight && image.height===manifest.height &&
    image.width===manifest.width && cells.length===manifest.probes
  if (!ready) console.warn('M1 geometry changed. Preview lighting only. Run node bake/v7/mall/bake.mjs --draft')
  const index = locate()
  owned.push(index)
  map.generateMipmaps = false
  map.magFilter = map.minFilter = T.LinearFilter
  env.wrapS = T.RepeatWrapping
  normal.format = T.RGFormat
  const anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy())
  const surfaces = [wall,tile,normal,steel,wood,pile]
  for (const t of surfaces) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = anisotropy
  }
  let generation = 0, closed = false
  async function stage() {
    const id = ++generation
    const stale = () => closed || id !== generation || renderer.getContext().isContextLost()
    for (const t of [...surfaces, env, index]) {
      await frame()
      if (stale()) return
      renderer.initTexture(t)
    }
    if (ready) await upload(renderer,map,stale)
  }
  try {
    await stage()
  } catch (error) {
    release()
    throw error
  }
  const mirror = reflection(renderer,scene,options.hdr,options.mobile)
  const highlights = glints(options.lamps ?? [])
  const shared = {
    ...mirror.uniforms, ...highlights.uniforms, plate:uniform(triplet(origin.M1)),
    tField:uniform(options.field), tLetter:uniform(options.print),
    tLight:uniform(ready ? map : null), tEnvironment:uniform(ready ? env : null),
    tCells:uniform(index), tPaint:uniform(wall), tTile:uniform(tile), tDents:uniform(normal),
    tMetal:uniform(steel), tOak:uniform(wood), tPile:uniform(pile),
    chartHeight:uniform(ready ? options.chartHeight : 0),
    bounds:uniform(cells.map(c=>triplet(c.half))), probes:uniform(cells.map(c=>triplet(c.probe))),
    centres:uniform(cells.map(c=>triplet(c.centre))),
    time:uniform(0), loss:uniform(0), clay:uniform(0), flash:uniform(0), ldr:uniform(+!options.hdr),
    beam:uniform(new T.Vector3()), actor:uniform(new T.Vector4(0,0,0,0)),
    circuit:uniform(new T.Vector4(0,0,0,0)),abandoned:uniform(0),
    threat:uniform(new T.Vector4(0,0,0,0)),splash:uniform(new T.Vector3(pond.x,pond.z,-1)),
    leftFoot:uniform(new T.Vector3()), rightFoot:uniform(new T.Vector3()),
    gait:uniform(new T.Vector2(1,0)),
  }
  const common = { vertexShader:vertex, fragmentShader:opaqueFrag, uniforms:shared, toneMapped:false }
  const solid = new T.ShaderMaterial(common)
  const foliage = new T.ShaderMaterial({...common, side:T.DoubleSide})
  const glass = new T.ShaderMaterial({...common, fragmentShader:glassFrag, side:T.DoubleSide,
    forceSinglePass:true, transparent:true, depthWrite:false})
  const dust = motes(shared)
  async function restore() {
    if (closed) return
    mirror.invalidate()
    await stage()
  }
  function update(camera: T.PerspectiveCamera, s: State) {
    if (closed || renderer.getContext().isContextLost()) return
    shared.time.value = s.time
    shared.splash.value.z = s.drip
    shared.loss.value = s.loss
    const {low,high,z,drop}=s.circuit
    shared.circuit.value.set(low,high,z,drop)
    shared.abandoned.value=+s.abandoned
    shared.clay.value = +s.clay
    shared.flash.value = s.flash
    camera.getWorldDirection(shared.beam.value)
    highlights.update(camera.position)
    for (const k of ['actor','threat'] as const) {
      const p = s[k]
      if (p) shared[k].value.set(p[0],p[1],p[2],1)
      else shared[k].value.w = 0
    }
    if (s.threat) {
      const [x,y,z] = s.threat
      const c = Math.cos(s.hunterYaw ?? 0), u = Math.sin(s.hunterYaw ?? 0)
      shared.gait.value.set(c,u)
      if (s.soles) {
        shared.leftFoot.value.set(...s.soles[0])
        shared.rightFoot.value.set(...s.soles[1])
      } else {
        shared.leftFoot.value.set(x-.098*c,y,z+.098*u)
        shared.rightFoot.value.set(x+.098*c,y,z-.098*u)
      }
    }
    mirror.draw(camera,s.time,s.loss,s.clay)
  }
  function dispose() {
    if (closed) return
    closed = true
    mirror.dispose()
    solid.dispose()
    foliage.dispose()
    glass.dispose()
    dust.material.dispose()
    dust.geometry.dispose()
    release()
  }
  return {solid,glass,foliage,dust,update,restore,dispose,invalidate:mirror.invalidate,
    baked: ready ? manifest.quality : 'preview'}
}
