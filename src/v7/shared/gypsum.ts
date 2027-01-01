import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'

// Same random stream, octave weights and Float32 rounding as V6.3 micro.ts.
// Build the seed lattice first so each row can be finished independently.
// Only three scratch scanlines survive between rows, instead of three images.
const size=512
const budgetMs=4
const bands=[
  [.30,0,0],[.68,0,.06],[.59,0,.17],[.32,.12,.18],[.29,.16,.19],
  [.22,.37,.22],[.15,.52,.23],[.084,.58,.30],[.06,.83,.41],
]
const byte=(v:number)=>Math.min(255,Math.max(0,Math.round(v)))
type Yield=()=>Promise<void>

function lattice(level:number) {
  const width=2<<level
  const noise=new Float32Array(width*width)
  const low=new Uint16Array(size), high=new Uint16Array(size), curve=new Float64Array(size)
  for(let i=0;i<size;i++){
    const p=i*width/size, base=Math.floor(p), t=p-base
    low[i]=base
    high[i]=(base+1)&(width-1)
    curve[i]=t*t*(3-2*t)
  }
  return {noise,width,low,high,curve,weights:bands[level]}
}

async function fill(data:Uint8Array, next:Yield) {
  await next()
  let since=performance.now(), seed=43309
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const layers=bands.map((_,level)=>lattice(level))
  for(const {noise} of layers) {
    for(let i=0;i<noise.length;i++){
      noise[i]=rand()-.5
      if((i&8191)===8191 && performance.now()-since>budgetMs){await next();since=performance.now()}
    }
  }
  const cloud=new Float32Array(size), grain=new Float32Array(size), pore=new Float32Array(size)
  for(let j=0;j<size;j++){
    cloud.fill(0)
    grain.fill(0)
    pore.fill(0)
    for(const {noise,width,low,high,curve,weights} of layers){
      const top=low[j]*width, bottom=high[j]*width, t=curve[j]
      for(let i=0;i<size;i++){
        const u=low[i], v=high[i], s=curve[i]
        const a=(1-s)*noise[top+u]+s*noise[top+v]
        const b=(1-s)*noise[bottom+u]+s*noise[bottom+v]
        const f=a*(1-t)+b*t
        cloud[i]+=f*weights[0]
        grain[i]+=f*weights[1]
        pore[i]+=Math.abs(f)*weights[2]
      }
    }
    for(let i=0;i<size;i++){
      const k=4*(j*size+i)
      data[k]=byte(128+cloud[i]*181)
      data[k+1]=byte(128+grain[i]*148)
      data[k+2]=byte(49+pore[i]*285)
      data[k+3]=byte(255*rand())
    }
    if((j&3)===3 && performance.now()-since>budgetMs){await next();since=performance.now()}
  }
}

// Keep texture identity stable for every material, including restored devices.
export function gypsum(next:Yield) {
  const data=new Uint8Array(size*size*4)
  const field=new DataTexture(data,size,size)
  field.wrapS=field.wrapT=RepeatWrapping
  field.magFilter=LinearFilter
  field.minFilter=LinearMipmapLinearFilter
  field.generateMipmaps=true
  field.anisotropy=4
  let ready:Promise<void>|undefined
  const prepare=()=>ready??=fill(data,next).then(()=>{field.needsUpdate=true})
  return {field,prepare}
}
