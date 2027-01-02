// Exercise real floor construction, texture leases and Three disposal
// events without using a GPU. Only the rasterizer and I/O are stand-ins.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { setImmediate as flush } from 'node:timers/promises'
import lower from '../../../assets/v7/mall/light/manifest.json' with {type:'json'}
import upper from '../../../assets/v7/mall/light/upper/manifest.json' with {type:'json'}

const result=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../../../',import.meta.url)),loader:'ts',contents:`
    export {Registry} from './src/v7/shared/registry.ts'
    export {fresh} from './src/v7/shared/save.ts'
    export {create as M1} from './src/v7/mall/index.ts'
    export {create as M2} from './src/v7/mall/upper/index.ts'
    export {basement} from './src/v7/mall/deck.ts'
    export {garage,office} from './src/v7/stubs/index.ts'
    export {Scene,Texture,PerspectiveCamera,Color} from 'three'
  `},
  bundle:true,write:false,format:'esm',target:'node22',platform:'node',
  plugins:[{name:'asset-urls',setup(b){
    b.onLoad({filter:/\.webp$/},args=>({contents:'export default '+JSON.stringify(args.path)}))
  }}]
})
const {Registry,fresh,M1,M2,basement,garage,office,Scene,Texture,PerspectiveCamera,Color}=await import(
  'data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))

const noop=()=>{}
const brushes={
  createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
  measureText:()=>({width:35}),
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
}
const mock=()=>new Proxy({...brushes},{get:(obj,key)=>obj[key]??noop})
globalThis.requestAnimationFrame=fn=>setImmediate(fn)
globalThis.cancelAnimationFrame=id=>clearImmediate(id)
globalThis.Path2D=class { constructor(){return mock()} }
globalThis.Image=class {width=512;height=768;async decode(){}}
globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>({getContext:mock})})
globalThis.fetch=async url=>({ok:true,blob:async()=>url})
const images=new Set(),resources=new Set()
globalThis.createImageBitmap=async url=>{
  const {width,height}=url.endsWith('m2.webp')?upper:url.endsWith('m1.webp')?lower:{width:512,height:512}
  const image={width,height,close(){assert(images.delete(image),'bitmap closed twice')}}
  images.add(image)
  return image
}
// r188 adds a dispose listener on the first use of each material by a
// renderer. Keep its generation separate, including off-screen draws.
let programs=new Set(), observe=noop
function track(item,set=resources){
  if(set.has(item))return
  set.add(item)
  function release(){set.delete(item);item.removeEventListener('dispose',release)}
  item.addEventListener('dispose',release)
}
function link(material){track(material);track(material,programs)}

const stageTarget={}, upload=Error('interrupted lettering upload'), prime=Error('interrupted ghost frame')
const allocations=new WeakMap()
const shared=new Set()
let target=null, failure, strips=0, draws=0, lost=false
const renderer={
  info:{},
  capabilities:{getMaxAnisotropy:()=>4},extensions:{has:()=>false},
  getContext:()=>({isContextLost:()=>lost}),
  getRenderTarget:()=>target,
  setRenderTarget(t){
    target=t
    if(t && t!==stageTarget)track(t)
  },
  setClearColor:noop,getClearColor:()=>new Color(),getClearAlpha:()=>1,
  initTexture(map){
    observe('init')
    if(map.source.dataReady&&map.wrapS===map.wrapT&&map.anisotropy===4){
      assert.notEqual(allocations.get(map),renderer.info,'repeated surface upload on the same device')
      if(!shared.has(map)){
        shared.add(map)
        map.addEventListener('dispose',()=>shared.delete(map))
      }
    }
    track(map)
    allocations.set(map,renderer.info)
  },
  copyTextureToTexture(src,dst){
    assert.equal(allocations.get(dst),renderer.info,'strip continued in a different renderer generation')
    observe(dst.isCanvasTexture?'lettering':'map')
    if(failure===upload && dst.isCanvasTexture && ++strips===2)throw upload
  },
  async compileAsync(draw){observe('compile',draw);link(draw.material)},
  render(scene,camera){
    observe('draw')
    assert.equal(camera.name,'M2/print/camera')
    scene.traverse(m=>{if(m.isMesh){track(m.geometry);link(m.material)}})
    // First plate, repeat plate, then the reflection in its own target.
    if(failure===prime && ++draws===3)throw prime
  }
}
const ctx={renderer,scene:new Scene(),camera:new PerspectiveCamera(),target:stageTarget,
  field:new Texture(),mobile:false,hdr:true,progress:noop,
  save:fresh({floor:'M1',x:0,y:0,z:0,yaw:0,pitch:0})}
const registry=new Registry(ctx)
for(const [floor,create] of Object.entries({M1,M2}))registry.register(floor,async()=>({create}))
function assemble(floor){
  ctx.save.pose.floor=floor
  return registry.load(floor)
}
// Retire a prefetch between batches. A late command is a failure
// even if the factory eventually releases all of its resources.
async function retire(floor,phase){
  let scheduled=false,retired=false
  const late=[]
  observe=kind=>{
    if(retired)late.push(kind)
    if(kind!==phase||scheduled)return
    scheduled=true
    queueMicrotask(()=>{retired=true;registry.unload(floor)})
  }
  assert.equal(await registry.load(floor),undefined)
  await flush()
  observe=noop
  assert(retired && !registry.get(floor))
  assert.deepEqual(late,[],floor+' work after cancellation during '+phase)
}
async function interrupt(floor,cause){
  const before=[...resources],shared=[...images]
  if(cause instanceof Error) {
    failure=cause
    strips=draws=0
    await assert.rejects(assemble(floor),e=>e===cause)
    failure=undefined
    await flush()
  } else await retire(floor,cause)
  assert.equal(target,null,'renderer target not restored')
  assert.equal(images.size,shared.length,floor+' leaked a bitmap after '+cause)
  assert(shared.every(t=>images.has(t)),'neighbour lost a shared image')
  assert.equal(resources.size,before.length,floor+' leaked resources after '+cause)
  assert(before.every(t=>resources.has(t)),'neighbour lost live resources')
}
async function cancelProof(){
  const Picture=Image,started=Promise.withResolvers()
  let released=false
  globalThis.Image=class extends Picture {
    decode(){started.resolve();return new Promise(()=>{})}
    removeAttribute(name){assert.equal(name,'src');released=true}
  }
  const visit=registry.load('M2')
  await started.promise
  registry.unload('M2')
  await flush()
  assert(released,'retired studio proof kept its pending source')
  assert.equal(await visit,undefined)
  globalThis.Image=Picture
}

// One private request and one bitmap decode stall, while M1 still
// needs the other six surfaces. Re-enter before the old decoder returns.
async function stall(){
  const request=fetch,decode=createImageBitmap
  const waiting=Promise.withResolvers(),late=Promise.withResolvers(),shared=[...images]
  let network
  globalThis.fetch=(url,options)=>{
    if(!url.endsWith('m2.webp'))return request(url,options)
    network=options.signal
    return new Promise((_,reject)=>network.addEventListener('abort',()=>reject(network.reason),{once:true}))
  }
  globalThis.createImageBitmap=async url=>{
    if(url.endsWith('projection.webp')){
      waiting.resolve()
      await late.promise
    }
    return decode(url)
  }
  const visit=registry.load('M2')
  await waiting.promise
  await flush()
  assert.equal(images.size,shared.length+1,'missing private environment')
  registry.unload('M2')
  await flush()
  assert(network.aborted,'stalled request outlived its last lease')
  assert.equal(images.size,shared.length,'cancelled floor kept decoded siblings')
  assert(shared.every(t=>images.has(t)),'retiring a prefetch closed a shared surface')
  assert.equal(await visit,undefined)
  globalThis.fetch=request
  globalThis.createImageBitmap=decode
  return async()=>{
    const kept=[...images]
    late.resolve()
    await flush()
    assert.equal(images.size,kept.length,'late bitmap leaked')
    assert(kept.every(t=>images.has(t)),'late bitmap retired the new visit')
  }
}

function disconnect(){
  lost=true
  const previous=programs,mounted=new Set()
  programs=new Set()
  ctx.scene.traverse(node=>{if(node.material)mounted.add(node.material)})
  for(const material of mounted)material.dispose()
  return previous
}
async function recover(previous){
  lost=false
  renderer.info={}
  for(const area of registry.all())await area.restore()
  assert.equal(shared.size,6)
  for(const map of shared)assert.equal(allocations.get(map),renderer.info,'surface not restored')
  assert.equal([...programs].filter(m=>!m.colorWrite).length,1,'missing or duplicate mask')
  assert.equal(previous.size,0,'retained old renderer listener in an off-screen material')
}

// Lose the device before registry.load mounts a landing. No material in
// this job was reachable by optics.release. Also exercise the case where
// the renderer has already changed by the time RAF resumes.
for(const [floor,create,at,swapped] of [
  ['M−1',basement,4,false],['B−2',garage,1,true],['L0',office,1,false]
]){
  registry.register(floor,async()=>({create}))
  let old,links=0,retired=0
  observe=(kind,draw)=>{
    if(kind!=='compile')return
    draw.material.addEventListener('dispose',()=>retired++)
    if(++links===at)queueMicrotask(()=>{
      old=disconnect()
      if(swapped){lost=false;renderer.info={}}
    })
  }
  const area=await registry.load(floor)
  observe=noop
  assert.equal(links,at,floor+' continued linking on the wrong device')
  assert.equal(old.size,0,floor+' retained an unmounted renderer listener')
  assert.equal(retired,at,floor+' did not retire each submitted material exactly once')
  lost=false
  if(!swapped)renderer.info={}
  await area.restore()
  assert.equal(programs.size,at,floor+' did not link on the replacement renderer')
  // A subsequent interruption during mounted warmup is already covered
  // by the scene traversal. Do not dispose the submitted subset twice.
  observe=kind=>{if(kind==='compile')queueMicrotask(disconnect)}
  await area.restore()
  observe=noop
  assert(lost)
  assert.equal(retired,2*at,floor+' released a mounted program twice')
  lost=false;renderer.info={}
  registry.unload(floor)
  assert.equal(resources.size,0)
  assert.equal(programs.size,0)
}

// The cinema warms the exposure and its depth-only mask in a nested
// job. Replace the device between the first and second prime frames.
{
  let old,exposures=0
  const retired=new Map()
  observe=(kind,draw)=>{
    if(kind==='compile'){
      const m=draw.material
      retired.set(m,0)
      m.addEventListener('dispose',()=>retired.set(m,retired.get(m)+1))
    }
    if(kind==='draw' && ++exposures===1)queueMicrotask(()=>{
      old=disconnect()
      lost=false;renderer.info={}
    })
  }
  const area=await assemble('M2')
  observe=noop
  assert.equal(exposures,1,'stale projector warmed a frame on the new renderer')
  assert.equal(old.size,0,'an interrupted exposure retained a renderer listener')
  assert([...retired.values()].every(n=>n===1),'nested warmup released a material twice')
  await area.restore()
  for(const m of retired.keys())assert(programs.has(m),'projector material not restored')
  registry.unload('M2')
  await flush()
  assert.equal(images.size,0)
  assert.equal(resources.size,0)
  assert.equal(programs.size,0)
}

await interrupt('M1',upload)
await assemble('M1')
assert.equal(images.size,8)
assert.equal(shared.size,6)
for(const stage of ['lettering','compile'])await interrupt('M2',stage)
await interrupt('M2',upload)
await interrupt('M2',prime)
await assemble('M1')
await cancelProof()
const late=await stall()
// The first M2 draw has linked, but registry.load has not yet added
// the floor to the tree visited by optics.release.
let interrupted
observe=kind=>{
  if(kind==='compile'&&!interrupted)queueMicrotask(()=>{interrupted=disconnect()})
}
await registry.load('M2')
observe=noop
assert.equal(images.size,11,'retry must share the six surface maps')
assert(interrupted && !interrupted.size,'unfinished visit retained old material listeners')
await late()
await assemble('M2')
await recover(interrupted)
for(let i=0;i<3;i++){
  // As in optics.release, the main tree cannot reach a separate film
  // camera's depth mask. Its owner must retire that old listener.
  await recover(disconnect())
}
registry.unload('M1')
await flush()
assert.equal(images.size,9)
for(const stage of ['lettering','compile'])await interrupt('M1',stage)
// A background RAF can be delayed past both loss and restoration,
// skipping the interval in which isContextLost() was true.
let swapped=false
observe=kind=>{
  if(kind==='lettering'&&!swapped){
    swapped=true
    queueMicrotask(()=>{renderer.info={}})
  }
}
await registry.load('M1')
assert(swapped)
observe=noop
registry.dispose()
await flush()
assert.equal(images.size,0)
assert.equal(shared.size,0)
assert.equal(resources.size,0)
assert.equal(programs.size,0)
console.log('M1 / M2 stalled fetch and decode, cancelled uploads, prefetch interruption, landing resets, projector faults and three mounted resets OK')
