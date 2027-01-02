import {complete,betweenFrames} from './work'
import type {Part,Survey} from './survey'
import {finishes,type XYZ} from './kit'
// Faces in local box order +X, -X, +Y, -Y, +Z, -Z. Axis indices start at one.
// u cross v points outwards. This layout is also used for projections on tubing.
export const axes=[[1,-3,2],[-1,3,2],[2,1,-3],[-2,1,3],[3,1,2],[-3,-1,2]]
export const sheetWidth=2048
export const solverRevision=6
// Four quarter circles retain the same six address slots as a box.
// One texel per facet boundary, with a shared sample along each seam.
export function axialBands(p:Part){
  const step=p.mat.axialStep
  if(step===undefined)return 1
  const e=p.matrix.elements
  const n=Math.ceil(Math.hypot(e[4],e[5],e[6])/step)
  if(p.kind!=='cyl'||p.seg%8||p.seg<8||p.seg>1024||!(n>0&&n<=899)||p.mat.shadow===false||p.moving>=0)
    throw Error('Axial sampling requires a fixed opaque cylinder with eightfold subdivisions')
  return n
}
// Curved meshes that were not given a separate low-poly shadow proxy.
// Transparent labels and moving geometry never become static occluders.
export function castsMesh(p:Part){
  const m=p.mat
  if(p.kind!=='mesh'||!p.geometry||p.moving>=0||m.shadow!==undefined||m.bakeOnly||m.emit)return false
  if(['water','glass','lamp','led','sky','hole','trace'].includes(m.mat))return false
  return true
}
export type Charts={rect:Int32Array;width:number;height:number;checksum:string;count:number;suns:XYZ[];returnRows:number;reflect:Uint8Array|null}
export function charts(s:Survey):Charts{return complete(plan(s))}
export function chartsLive(s:Survey,next:()=>Promise<void>){return betweenFrames(plan(s),next)}
function* plan(s:Survey):Generator<void,Charts>{
  let sum=2166136261
  function hash(x:number){sum=Math.imul(sum^Math.round(x*10000),16777619)}
  hash(solverRevision)
  const suns:XYZ[]=[]
  if(s.lights.some(l=>l.fixedSun&&l.sun)){
    hash(37031)
    for(const l of s.lights)if(l.sun){
      if(!l.fixedSun)throw Error('Do not mix fixedSun and switchable glazing')
      if(!suns.some(v=>v[0]*l.sun![0]+v[1]*l.sun![1]+v[2]*l.sun![2]>.99999))suns.push(l.sun)
    }
    if(suns.length>2)throw Error('A fixed-light room can record at most two non-overlapping sun directions')
  }
  const receiver=s.lights.find(l=>l.throughWater)
  const pool=receiver?.throughWater
  const reflect=pool?new Uint8Array(s.parts.length*6):null
  const rect=new Int32Array(24*s.parts.length)
  const maxWidth=1050,maxHeight=900
  const widths=new Int32Array(maxWidth+1),heights=new Int32Array(maxHeight+1)
  let bottom=0,count=0
  function add(p:Part){
    const e=p.matrix.elements
    const dims=[0,Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10])]
    const m=p.mat
    const bands=m.axialStep===undefined?0:axialBands(p)
    if(m.partition)hash(51137)
    if(bands){hash(97261);hash(bands);hash(p.seg)}
    for(const v of e)hash(v)
    hash(p.kind==='ball'?16:p.kind==='cyl'?8:0)
    hash(finishes.indexOf(m.mat));hash(m.color);hash(m.shadow===false?1:m.shadow?2:0);hash(p.moving)
    const isDetail=p.kind!=='box'||m.bevel||p.moving>=0
    if(castsMesh(p)){
      const g=p.geometry!,a=g.attributes.position
      hash(g.userData.lightFace??-1);hash(a.count);hash(g.index?.count??0)
      for(let i=0;i<a.count;i++){hash(a.getX(i));hash(a.getY(i));hash(a.getZ(i))}
      if(g.index)for(let i=0;i<g.index.count;i++)hash(g.index.getX(i))
    }
    p.chart=count
    // A sparse second footprint for sun reflected up off a fixed tank.
    // Bound the possible receivers, not their centres. The receiving
    // walls and the fronts of arches sometimes span rooms.
    const radius=(k:number)=>.5*(Math.abs(e[k])+Math.abs(e[k+4])+Math.abs(e[k+8]))
    const near=pool&&e[13]+radius(1)>pool.level&&e[13]-radius(1)<pool.level+7.2&&
      e[12]+radius(0)>pool.l-8.5&&e[12]-radius(0)<pool.r+8.5&&
      e[14]+radius(2)>pool.t-8.5&&e[14]-radius(2)<pool.b+8.5
    for(let i=0;i<6;i++){
      if(near&&reflect){
        const n=axes[i][0],j=4*(Math.abs(n)-1),a=receiver!.sun!
        const cosine=(e[j]*a[0]-e[j+1]*a[1]+e[j+2]*a[2])*Math.sign(n)/dims[Math.abs(n)]
        // Static metal, fabric, glass and the soffit receive the same
        // integrated reflection. Only the upright, per-pixel tile faces
        // need an extra signal. Exclude the underside of the pool bed.
        if(cosine>-.137){
          const animate=p.kind==='box'&&(m.bevel??.00085)>0&&Math.abs(e[j+1])<.6*dims[Math.abs(n)]&&
            ['tile','poolTile','ceramic','grout','paint','plaster'].includes(m.mat)&&e[13]+radius(1)>0
          reflect[count]=animate?1:2
        }
        hash(reflect[count])
      }
      const [,u,v]=axes[i],a=dims[Math.abs(u)],b=dims[Math.abs(v)]
      const large=Math.max(a,b),small=Math.min(a,b)
      const rate=m.faceDensity?.[i as 0|1|2|3|4|5]
      if(rate!==undefined&&!(rate>0&&Number.isFinite(rate)))throw Error('Invalid face density')
      // Explicit rates select the window integration budget even if
      // rounding or the chart limits happen to yield identical sizes.
      if(rate!==undefined){hash(37116);hash(rate)}
      let density=rate??m.density??(isDetail?5:small<.085?5.5:large>1.5?12:9)
      // Diffusers with an explicit resolution must also receive bounced
      // light on the unpowered face. A bare emitter needs no receiving chart.
      if(m.mat==='water'||m.mat==='lamp'&&!m.density||m.mat==='sky'||m.mat==='led')density=0
      else if(m.mat==='glass')density=2
      else if(p.kind==='print'&&i!==4)density=0
      else if(p.kind==='box'){
        // Keep short fasteners at one sample. Long rails need a gradient and
        // the upper faces of counters receive detailed contact shadows.
        if(i===2&&m.contact)density=Math.max(m.contact,density)
        if(large>.4&&rate===undefined)density=Math.max(density,4)
        if(i===2&&Math.abs(e[5])>.002&&e[13]>.38&&e[13]<1.55&&large<4.6&&small>.16&&
           ['laminate','wood','marble','steel','enamel','paint','plastic'].includes(m.mat))
          density=Math.max(density,large>2.8?32:55)
      }
      const round=bands>0&&v===2
      const w=round?1+p.seg/4:Math.min(maxWidth,Math.max(1,Math.ceil(a*density-.00001)))
      const h=round?1+bands:Math.min(maxHeight,Math.max(1,Math.ceil(b*density-.00001)))
      rect[4*count+2]=w;rect[4*count+3]=h
      widths[w]++;heights[h]++;count++;hash(w);hash(h)
    }
  }
  for(let i=0;i<s.parts.length;i++){
    const p=s.parts[i]
    if((i&255)===255||(p.geometry?.attributes.position?.count??0)>4096)yield
    add(p)
  }
  yield
  // Descending shelves. A nearly empty shelf of every distinct height used
  // several times the necessary texture memory on the stair and shaft modules.
  // Integer face sizes are bounded. Two stable counting passes give the
  // same order as a descending (height,width) sort, preserving the bake's
  // component order even when thousands of fastener faces tie at 1×1.
  for(const sizes of [widths,heights]){
    let start=0
    for(let i=sizes.length-1;i>0;i--){
      const n=sizes[i]
      sizes[i]=start;start+=n
    }
  }
  const byWidth=new Int32Array(count),order=new Int32Array(count)
  for(let i=0;i<rect.length;i+=4)byWidth[widths[rect[i+2]]++]=i
  for(let i=0;i<count;i++){
    const k=byWidth[i]
    order[heights[rect[k+3]]++]=k
  }
  function place(mask:number){
    const rows:{y:number;next:number}[]=[]
    let first=0
    for(const i of order){
      if(reflect&&+(reflect[i/4]===1)!==mask)continue
      const w=rect[i+2],h=rect[i+3]
      let j=first
      while(j<rows.length&&rows[j].next+w>sheetWidth)j++
      if(!rows[j]){rows.push({y:bottom,next:0});bottom+=h}
      const row=rows[j]
      rect[i]=row.next;rect[i+1]=row.y;row.next+=w
      while(rows[first]?.next===sheetWidth)first++
    }
  }
  // Primary receivers in the first band. The same coordinates in
  // the last band hold only the portion which follows the ripples.
  if(reflect)place(1)
  const returnRows=bottom
  place(0)
  bottom+=returnRows
  if(returnRows)hash(returnRows)
  // Green and blue store the entry field below the direct-sun receivers.
  if(pool&&returnRows>=82)hash(510320)
  for(const l of s.lights){
    for(const v of [l.x,l.y,l.z,l.w,l.d,l.power,l.color,l.circuit??0,+!!l.transfer,...l.normal??[],...l.sun??[]])hash(v)
    if(l.distribution==='prism'||l.distribution==='strip'||l.distribution==='batwing'){
      if(l.sun||l.throughWater||l.transfer)throw Error('Prismatic diffuser on incompatible emitter')
      hash(l.distribution==='batwing'?73024:l.distribution==='prism'?198411:79119)
    }
    if(l.distribution==='pleated'){
      if(!l.pleatSection||l.throughWater||l.sun||l.circuit)throw Error('Invalid fixed wall lamp')
      for(const a of [17839,...l.pleatSection])hash(a)
    }
    if(l.tintedSun){
      if(!(l.fixedSun&&l.sun&&l.transfer&&l.sunPower!==undefined&&l.power===0))throw Error('A tinted beam needs a pure directional transfer source')
      hash(34878)
    }
    if(l.canopy){
      if(!l.fixedSun||!l.sun||l.sunBlock||!l.canopy.length||l.canopy.length>256)throw Error('Invalid light well')
      hash(65536);hash(l.canopy.length)
      for(const box of l.canopy){
        if(box.length!==6||!box.every(Number.isFinite)||[0,1,2].some(i=>box[i+3]<=box[i]))
          throw Error('Invalid slab at aperture')
        for(const value of box)hash(value)
      }
    }
    if(l.sunBlock){
      const box=l.sunBlock
      if(!l.sun||l.throughWater||l.distribution==='pleated'||l.tintedSun||box.length!==6||
          !box.every(Number.isFinite)||[0,1,2].some(i=>box[i+3]<=box[i]))throw Error('Invalid solar obstruction')
      hash(32768)
      for(const value of box)hash(value)
    }
    if(l.sunPower!==undefined){
      if(!l.fixedSun||!l.sun||!(l.sunPower>=0&&l.sunPower<=6.35))throw Error('Sun strength outside fixed-light encoding')
      hash(84327);hash(l.sunPower)
    }
    if(l.throughWater){
      const {l:x,r,t,b,level,bottom}=l.throughWater
      if(!pool||pool.l!==x||pool.r!==r||pool.t!==t||pool.b!==b||pool.level!==level||pool.bottom!==bottom||!!pool.clear!==!!l.throughWater.clear||
          !receiver?.sun||!l.sun||Math.hypot(l.sun[0]-receiver.sun[0],l.sun[1]-receiver.sun[1],l.sun[2]-receiver.sun[2])>.0001)
        throw Error('One fixed water plane and direction per solar map')
      if(!(l.fixedSun&&l.sun&&l.sun[1]>.001&&r>x&&b>t&&level>bottom&&l.y>level))throw Error('Invalid air-to-water aperture')
      for(const v of [29402,x,r,t,b,level,bottom])hash(v)
      if(l.throughWater.clear)hash(16384)
    }
  }
  return {rect,suns,returnRows,reflect,width:sheetWidth,height:Math.max(1,bottom),checksum:(sum>>>0).toString(16),count}
}
