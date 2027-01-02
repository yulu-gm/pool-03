import * as T from 'three'
import { origin } from '../../shared/world'
import { awaitAssets, pacedPause } from '../../shared/warm'
import type { XYZ } from '../../shared/space'
import { cells as groundCells } from './probes'
import type { Room } from '../plan'
import { reflection } from './reflection'
import { pond } from '../concourse/basin'
import { motes } from './dust'
import { glints } from './glints'
import { vertex } from './transport'
import { solid as opaqueFrag, glass as glassFrag } from './finish'
import baked from '../../../../assets/v7/mall/light/m1.webp?url'
import environment from '../../../../assets/v7/mall/light/environment.webp?url'
import groundManifest from '../../../../assets/v7/mall/light/manifest.json'
import paint from '../../../../assets/painted_plaster_wall.webp?url'
import stone from '../../../../assets/worn_tile_floor.webp?url'
import chips from '../../../../assets/worn_tile_floor_normal.webp?url'
import metal from '../../../../assets/metal_plate_02.webp?url'
import veneer from '../../../../assets/walnut_veneer_02.webp?url'
import carpet from '../../../../assets/dirty_carpet.webp?url'

type Options = {
  signal?: AbortSignal
  prefetch: boolean
  print: T.Texture; field: T.Texture; mobile: boolean; hdr: boolean
  chartHeight: number; lamps?: readonly number[]; layout: number
  upper?: {cells: typeof groundCells; baked:string; environment:string; projection:string
    rooms:Room[]; glass:number; roomAt:(x:number,z:number)=>Room|undefined
    manifest:Pick<typeof groundManifest,'layout'|'staticHeight'|'width'|'height'|'probes'|'quality'>}
}
type State = {
  time: number; drip:number; loss: number; clay: boolean; flash: number; threat?: XYZ; actor?: XYZ
  circuit: { low:number; high:number; z:number; drop:number }; abandoned:boolean
  soles?: readonly [XYZ,XYZ]; hunterYaw?: number; active?:boolean
  show?: {dim:number; light:number; shutter:number; lens:number}
}
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const uniform = <V>(value: V) => ({value})
const triplet = (v: XYZ) => new T.Vector3(...v)
const locate = (cells:typeof groundCells) => {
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
async function bytes(url: string, signal?: AbortSignal) {
  const decoder = Uint8Array as typeof Uint8Array & {fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
  if (url.startsWith(webp) && decoder.fromBase64) {
    return new Blob([decoder.fromBase64(url.slice(webp.length))],{type:'image/webp'})
  }
  const reply = await fetch(url,{signal})
  if (!reply.ok) throw Error('Mall texture request failed: HTTP ' + reply.status)
  return reply.blob()
}

async function texture(url: string, signal: AbortSignal) {
  if (typeof createImageBitmap === 'undefined') {
    const t = await new T.TextureLoader().loadAsync(url)
    t.flipY = false
    return t
  }
  const cacheable = url.startsWith(webp)
  const source = (cacheable && embedded.get(url)) || bytes(url,cacheable?undefined:signal)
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
async function upload(renderer: T.WebGLRenderer, map: T.Texture, stale: () => boolean, pause:typeof frame) {
  const {width,height} = map.image as ImageBitmap
  map.source.dataReady = false
  try {
    renderer.initTexture(map)
  } finally {
    map.source.dataReady = true
  }
  const source = new T.Texture(map.image)
  const auto = map.mipmapsAutoUpdate
  const section = new T.Box2(), at = new T.Vector2()
  try {
    for (let y=0; y<height; y+=256) {
      await pause()
      if (stale()) break
      section.min.set(0,y)
      section.max.set(width,Math.min(height,y+256))
      // The lettering sheet also needs all mip levels, but generating
      // them after every strip stalls the visible floor on Windows.
      map.mipmapsAutoUpdate=auto && y+256>=height
      renderer.copyTextureToTexture(source,map,section,at.set(0,y))
    }
  } finally {
    map.mipmapsAutoUpdate=auto
    source.dispose()
  }
}

// Both sides of the K/L threshold draw the same six surface maps. A
// lease includes an in-flight decode so parallel arrival cannot double its
// GPU storage. The last visible owner closes the bitmap on retirement.
type Lease={users:number; pending:Promise<T.Texture>; controller:AbortController}
const mapsByDevice=new WeakMap<T.WebGLRenderer,Map<string,Lease>>()
// Shared textures can outlive a context. Only skip a successful init
// on this exact renderer generation, never an interrupted strip upload.
const initialized=new WeakMap<T.Texture,T.WebGLRenderer['info']>()
function closeTexture(t:T.Texture){
  t.dispose()
  ;(t.image as ImageBitmap)?.close?.()
}
function borrow(renderer:T.WebGLRenderer,url:string){
  let pool=mapsByDevice.get(renderer)
  if(!pool){pool=new Map();mapsByDevice.set(renderer,pool)}
  let slot=pool.get(url)
  if(!slot){
    const controller=new AbortController()
    slot={pending:texture(url,controller.signal),users:0,controller}
    pool.set(url,slot)
  }
  ++slot.users
  const ref=slot
  return {pending:ref.pending,release(){
    if(--ref.users)return
    pool.delete(url)
    // Fetch is cancellable, createImageBitmap is not. Keep the late
    // close attached only to this generation, never to a fresh visit.
    ref.controller.abort()
    void ref.pending.then(closeTexture,()=>{})
  }}
}

export async function lighting(renderer: T.WebGLRenderer, scene: T.Scene, options: Options) {
  options.signal?.throwIfAborted()
  const {upper}=options
  const manifest=upper?.manifest??groundManifest, cells=upper?.cells??groundCells
  if(cells.length>groundCells.length)throw Error('Probe table too large')
  const atlas=upper?[upper.baked,upper.environment]:[baked,environment]
  const leases=[...atlas,paint,stone,chips,metal,veneer,carpet,...upper?[upper.projection]:[]].map(url=>borrow(renderer,url))
  let index:T.DataTexture|undefined
  function release() {
    for(const l of leases)l.release()
    index?.dispose()
  }
  const pending=Promise.all(leases.map(t=>t.pending))
  const [map, env, wall, tile, normal, steel, wood, pile, bounce] =
    await awaitAssets(pending,options.signal,'商场贴图').catch(error=>{release();throw error})
  const image = map.image as ImageBitmap
  const ready = 'layout' in manifest && manifest.layout===options.layout &&
    manifest.staticHeight===options.chartHeight && image.height===manifest.height &&
    image.width===manifest.width && cells.length===manifest.probes
  if (!ready) console.warn((upper?'M2':'M1')+' geometry changed. Preview lighting only. Rebuild this floor.')
  index=locate(cells)
  if(bounce){
    bounce.format=T.RedFormat
    bounce.generateMipmaps=false
    bounce.magFilter=bounce.minFilter=T.LinearFilter
  }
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
  async function stage(prefetch=false) {
    const id = ++generation
    // K is visible after just 2.3 s at full speed. On a 15 Hz display
    // allow one small strip per timer task between refreshes. Keep full
    // texture initialization, shader links and device recovery on RAF.
    const pause=prefetch?()=>pacedPause(options.signal,18):frame
    const retired = () => closed || id !== generation || options.signal?.aborted || renderer.getContext().isContextLost()
    while (!retired()) {
      // A suspended tab can miss both context events between strips.
      // Reallocate on the new device before copying the first strip or
      // Three may synchronously upload the entire chart on first use.
      const device=renderer.info
      const stale=()=>retired() || renderer.info!==device
      for (const t of [...surfaces, env, index!]) {
        if(initialized.get(t)===device)continue
        await frame()
        if (stale()) break
        if(initialized.get(t)!==device){
          renderer.initTexture(t)
          initialized.set(t,device)
        }
      }
      if (ready && !stale()) await upload(renderer,map,stale,pause)
      if (ready && bounce && !stale()) await upload(renderer,bounce,stale,pause)
      if (!stale()) await upload(renderer,options.print,stale,pause)
      if (renderer.info===device) return
    }
  }
  try {
    options.signal?.throwIfAborted()
    await stage(options.prefetch)
    options.signal?.throwIfAborted()
  } catch (error) {
    release()
    throw error
  }
  const plate=upper?origin.M2:origin.M1
  const mirror = reflection(renderer,scene,options.hdr,options.mobile,upper)
  const highlights = glints(options.lamps ?? [],plate,upper?.roomAt)
  // Same uniform array size and shader program on both sides of the door.
  const table=Array.from({length:groundCells.length},(_,i)=>cells[i]??cells[0])
  const shared = {
    ...mirror.uniforms, ...highlights.uniforms, plate:uniform(triplet(plate)),
    upstairs:uniform(+!!upper),show:uniform(new T.Vector4()),probeCount:uniform(cells.length),
    tPrintLight:uniform(ready&&bounce?bounce:null),
    tField:uniform(options.field), tLetter:uniform(options.print),
    tLight:uniform(ready ? map : null), tEnvironment:uniform(ready ? env : null),
    tCells:uniform(index), tPaint:uniform(wall), tTile:uniform(tile), tDents:uniform(normal),
    tMetal:uniform(steel), tOak:uniform(wood), tPile:uniform(pile),
    chartHeight:uniform(ready ? options.chartHeight : 0),
    bounds:uniform(table.map(c=>triplet(c.half))), probes:uniform(table.map(c=>triplet(c.probe))),
    centres:uniform(table.map(c=>triplet(c.centre))),
    time:uniform(0), loss:uniform(0), clay:uniform(0), flash:uniform(0), ldr:uniform(+!options.hdr),
    beam:uniform(new T.Vector3()), actor:uniform(new T.Vector4(0,0,0,0)),
    circuit:uniform(new T.Vector4(0,0,0,0)),abandoned:uniform(0),
    threat:uniform(new T.Vector4(0,0,0,0)),splash:uniform(new T.Vector3(pond.x,pond.z,-1)),
    leftFoot:uniform(new T.Vector3()), rightFoot:uniform(new T.Vector3()),
    fingertips:uniform([new T.Vector3(),new T.Vector3()]),
    gait:uniform(new T.Vector2(1,0)),
  }
  const common = { vertexShader:vertex, fragmentShader:opaqueFrag, uniforms:shared, toneMapped:false }
  const solid = new T.ShaderMaterial(common)
  const foliage = new T.ShaderMaterial({...common, side:T.DoubleSide})
  const glass = new T.ShaderMaterial({...common, fragmentShader:glassFrag, side:T.DoubleSide,
    forceSinglePass:true, transparent:true, depthWrite:false})
  const dust = motes(shared,upper && Object.fromEntries(upper.rooms.map(r=>[r.id,r])))
  async function restore() {
    if (closed) return
    mirror.invalidate()
    await stage()
  }
  function update(camera: T.PerspectiveCamera, s: State) {
    if (closed || renderer.getContext().isContextLost()) return
    shared.time.value = s.time
    if(s.show)shared.show.value.set(s.show.dim,s.show.light,s.show.shutter,s.show.lens)
    shared.splash.value.z = s.drip
    shared.loss.value = s.loss
    const {low,high,z,drop}=s.circuit
    shared.circuit.value.set(low,high,z,drop)
    shared.abandoned.value=+s.abandoned
    shared.clay.value = +s.clay
    shared.flash.value = s.flash
    camera.getWorldDirection(shared.beam.value)
    highlights.update(camera.position,s.threat?s.soles:undefined)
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
    mirror.draw(camera,s.time,s.loss,s.clay,s.active)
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
