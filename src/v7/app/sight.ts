import * as T from 'three'
import {floors,frame,rooms,links,mainFloors,type Floor,type MainRoom,type Zone} from '../shared/world'
import {submergedPortal} from '../main/pools/data'
import type {Layer} from './layer'
import type {Game} from './game'

// Conservative portal culling. It deliberately knows nothing about locks:
// the same aperture may subsequently receive an open leaf or clear glass.
// A batch touching a boundary inherits both rooms. Exterior scenery stays
// visible. A stair sightline can cross both doors on the common landing.
type Aperture={to:number;x:number;z:number;dx:number;dz:number;box:T.Box3}
type Room=typeof rooms[MainRoom]
type Visibility={edges:Aperture[][];list:Room[];bits:Uint32Array}
type Section={acrossX:boolean;local:T.Box3}
type Mouth={key:string;entry:number;acrossX:boolean;apron:T.Box3;door:T.Box3;feed:Section[];room:number;local:T.Box3;other:Floor;part:Zone;box:T.Box3;folded:boolean}
const tau=2*Math.PI
const cache=new WeakMap<Layer,Visibility>()
const mouths=new Map<Floor,Mouth[]>()
const point=new T.Vector3()
function localRect(l:Layer,x:number,z:number,dx:number,dz:number){
  const b=new T.Box3(new T.Vector3(x-dx-.13,-2.45,z-dz-.13),new T.Vector3(x+dx+.13,4.42,z+dz+.13))
  return b.applyMatrix4(l.root.matrix)
}
function setup(l:Layer):Visibility{
  const id=l.def.id as Floor
  const list=mainFloors.includes(id)?floors[id].rooms.map(k=>rooms[k as MainRoom]):[]
  const edges:Aperture[][]=list.map(()=>[])
  const bits=new Uint32Array(l.meshes.length)
  if(!list.length)return {edges,list,bits}
  const add=(from:number,to:number,x:number,z:number,dx:number,dz:number)=>{
    edges[from].push({to,x,z,dx,dz,box:localRect(l,x,z,dx,dz)})
  }
  for(let i=0;i<list.length;i++){
    const r=list[i]
    for(const d of r.doors){
      if(d.tag)continue
      const other=list.findIndex(item=>item.id===d.o)
      if(other<0)continue
      const along=d.s==='N'||d.s==='S',w=d.width*.5+.118
      add(i,other,d.x,d.z,along?w:0,along?0:w)
    }
  }
  // Fixed glazing is a visual link only. Its extents come from the same
  // solid that stops the player's capsule and the service trolley.
  for(const b of l.solids){
    if(b.id!=='transom:glass')continue
    const x=(b.w>b.d)===(Math.abs(Math.cos(b.yaw))>.7)
    const w=Math.max(b.w,b.d)*.5+.115
    const adjacent=list.flatMap((r,i)=>b.x>r.l-.15&&b.x<r.right+.15&&b.z>r.t-.15&&b.z<r.b+.15?[i]:[])
    for(const i of adjacent)for(const j of adjacent)if(i!==j)add(i,j,b.x,b.z,x?w:0,x?0:w)
  }
  for(let m=0;m<bits.length;m++){
    const b=l.meshes[m].box
    for(let i=0;i<list.length;i++){
      const r=list[i]
      if(b.max.x>=r.l-.027&&b.max.z>=r.t-.027&&b.min.x<=r.right+.027&&b.min.z<=r.b+.027)bits[m]|=1<<i
    }
    // A remote coast or a pier can share a batch with the nearest interior
    // column. It is visible through *both* open seaward elevations.
    if(!bits[m]||id==='00'&&(b.max.x>15.8||b.max.z>15.42||b.min.z< -15.5||b.min.x< -15.8))
      bits[m]=0xffffffff
  }
  return {list,edges,bits}
}
// Test a sightline from a tread through the actual wall plane. Keep the
// outside jamb and the complete door movement independently. The portal
// is a planar rectangle, so the support of an AABB against each of its
// four perspective edge planes is conservative at arbitrary pitch/yaw.
function enters(m:Section,eye:T.Vector3,box:T.Box3){
  const {min:a,max:b}=m.local,t=m.acrossX
  const d=(t?(a.z+b.z)*.5-eye.z:(a.x+b.x)*.5-eye.x)
  if(Math.abs(d)<.39)return true
  const u=t?eye.x:eye.z,v=t?eye.z:eye.x
  const start=(t?box.min.z:box.min.x)-v,end=(t?box.max.z:box.max.x)-v
  const far=d>0?end:-start,dist=Math.abs(d)
  if(far<dist-.29)return false
  const near=Math.max(dist-.29,d>0?start:-end)
  const left=(t?a.x:a.z)-u,right=(t?b.x:b.z)-u
  if(((t?box.max.x:box.max.z)-u)*dist<left*(left>0?near:far)-.12||
     ((t?box.min.x:box.min.z)-u)*dist>right*(right>0?far:near)+.12)return false
  const lo=a.y-eye.y,hi=b.y-eye.y
  return (box.max.y-eye.y)*dist>=lo*(lo>0?near:far)-.12&&
         (box.min.y-eye.y)*dist<=hi*(hi>0?far:near)+.12
}

// In a folded flight some landings can see an opening only along a
// sealed corridor. Keep cross sections of long, level runs which divide
// the whole route by a single plane. Never infer one on an open shaft,
// a return bend or a slope. Work in the receiving floor's local frame.
export function sections(key:string,floor:Floor,path:number[][]){
  const feed:Section[]=[],f=frame(floor)
  if(!/^[ABDEF]$/.test(key))return feed
  const half=key==='B'?1.1:.86
  for(let j=1;j<path.length;j++){
    const p=path[j-1],q=path[j]
    if(p[1]!==q[1])continue
    const axis=p[0]===q[0]?2:0,d=Math.sign(q[axis]-p[axis])
    const from=path.slice(0,j).map(v=>d*v[axis])
    if(key==='D')from.push(...links.C.path.map(v=>d*v[axis]))
    const start=Math.max(...from)+half+.48
    const end=Math.min(...path.slice(j).map(v=>d*v[axis]))-half-.48
    if(end-start<.56)continue
    for(const u of [start,end]){
      const x=axis===0?d*u:p[0],z=axis===2?d*u:p[2]
      const a=axis===0?0:half+.07,b=axis===2?0:half+.07
      const local=new T.Box3()
      local.expandByPoint(point.set(...f.local(x-a,p[1]-.079,z-b)))
      local.expandByPoint(point.set(...f.local(x+a,p[1]+2.895,z+b)))
      feed.push({local,acrossX:local.max.x-local.min.x>.1})
    }
  }
  return feed
}
function passes(m:Mouth,eye:T.Vector3){
  for(const section of m.feed){
    const axis=section.acrossX?'z':'x',v=section.local.min[axis]
    if(eye[axis]<v?m.local.min[axis]<=v:m.local.max[axis]>=v)continue
    if(!enters(section,eye,m.local))return false
  }
  return true
}

// A landing can be hidden by multiple returns. Split the aperture along
// its longest dimension, accepting only a union of fully occluded boxes.
// All bounds are restored before returning, even on an early rejection.
function stopped(b:T.Box3,hidden:(b:T.Box3)=>boolean,depth=0):boolean{
  if(hidden(b))return true
  if(depth===5)return false
  const w=b.max.x-b.min.x,h=b.max.y-b.min.y,d=b.max.z-b.min.z
  const a=w>h&&w>d?'x':d>h?'z':'y'
  const high=b.max[a],low=b.min[a],m=(high+low)*.5
  b.max[a]=m
  const left=stopped(b,hidden,depth+1)
  b.max[a]=high
  if(!left)return false
  b.min[a]=m
  const right=stopped(b,hidden,depth+1)
  b.min[a]=low
  return right
}

// A visible room can have several disjoint angular windows. Keep their
// union. Each half-space rejects only when even the supporting AABB corner
// misses the edge. A room directly under the lens has no angular limit.
type Cone={bit:number;l:number;t:number;r:number;b:number}
export function sight(l:Layer,frustum:T.Frustum,reflected:boolean|MainRoom=false,limit?:T.Box3,tread='',hidden?:(b:T.Box3)=>boolean){
  if(!cache.has(l))cache.set(l,setup(l))
  const {edges,list,bits}=cache.get(l)!
  const eye=l.u.localEye.value
  let mask=0,open=0
  const cones:Cone[]=[]
  // Only registered stair connections can limit the view from a flight.
  // C/D have a shared apron. Do not restrict H, J or unknown modules.
  const both=tread==='C'||tread==='D'
  const gates=tread?mouths.get(l.def.id as Floor)?.filter(m=>
    m.entry>=0&&(m.key===tread||both&&(m.key==='C'||m.key==='D'))):undefined
  const openings:Mouth[]=[]
  function within(b:T.Box3,rooms:number){
    if(gates?.length){
      // A wall, jamb, sign or ceiling facing the stair is not behind the
      // aperture. All other geometry must be seen through at least one.
      for(const m of gates)if(m.apron.intersectsBox(b))return true
      let through=false
      for(const m of openings)if(enters(m,eye,b)){through=true;break}
      if(!through)return false
    }
    if(!mask||rooms===0xffffffff||rooms&open)return true
    if(!(mask&rooms))return false
    const x0=b.min.x-eye.x,x1=b.max.x-eye.x,z0=b.min.z-eye.z,z1=b.max.z-eye.z
    for(const q of cones){
      if(!(q.bit&rooms))continue
      if(q.l*(q.l>=0?x1:x0)+q.t*(q.t>=0?z1:z0)<-.06)continue
      if(q.r*(q.r>=0?x1:x0)+q.b*(q.b>=0?z1:z0)>=-.06)return true
    }
    return false
  }
  function walk(i:number,seen:number,left:number,right:number){
    const bit=1<<i
    mask|=bit;seen|=bit
    if(right-left>=Math.PI)open|=bit
    else cones.push({bit,l:-Math.sin(left),t:Math.cos(left),r:Math.sin(right),b:-Math.cos(right)})
    for(const p of edges[i]){
      if((seen&(1<<p.to))||!reflected&&(!frustum.intersectsBox(p.box)||limit&&!limit.intersectsBox(p.box)))continue
      if(reflected==='sun'&&submergedPortal(eye.y,list[i].id,list[p.to].id))continue
      const x=p.x-eye.x,z=p.z-eye.z
      // At a threshold the lens itself can swing through the door slab.
      if(Math.abs(x)<p.dx+.24&&Math.abs(z)<p.dz+.24){
        walk(p.to,seen,left,right);continue
      }
      const a=Math.atan2(z-p.dz,x-p.dx)
      let b=Math.atan2(z+p.dz,x+p.dx)
      if(b-a>Math.PI)b-=tau
      if(a-b>Math.PI)b+=tau
      const k=tau*Math.round(((left+right)-(a+b))/(2*tau))
      const lo=Math.max(left,Math.min(a,b)+k-.018),hi=Math.min(right,Math.max(a,b)+k+.018)
      if(hi>=lo)walk(p.to,seen,lo,hi)
    }
  }
  if(gates?.length){
    for(const m of gates){
      if(!frustum.intersectsBox(m.box)||limit&&!limit.intersectsBox(m.box))continue
      if(!passes(m,eye)||hidden&&stopped(m.door,hidden))continue
      openings.push(m)
      // Start horizontal portal propagation at the receiving room. The
      // support-plane test above also applies to downstream rooms, so no
      // approximation of the entrance cone by its horizontal centre.
      walk(m.entry,0,-tau,tau)
    }
  }else for(let i=0;i<list.length;i++){
    const r=list[i]
    // Optical rays start at the real illuminated surface. The virtual
    // eye may be below the courtyard slab or behind the lobby silvering.
    if(typeof reflected==='string'?r.id===reflected:eye.x>r.l-.18&&eye.x<r.right+.18&&eye.z>r.t-.18&&eye.z<r.b+.18)
      walk(i,0,-tau,tau)
  }
  return {mask,bits,within,threshold:!!gates?.length}
}

// Independently enclosed stairs share one streamed layer. Overlap is
// allowed: a wide structural batch can belong to several flights. The
// common C/D tower is always treated as a single enclosure.
const enclosures=new Map<string,T.Box3>()
const owner=(s:string)=>s==='D'?'C':s
for(const [k,link] of Object.entries(links)){
  if(/^[A-F]$/.test(k)){
    const box=new T.Box3()
    for(const p of link.path)box.expandByPoint(point.fromArray(p))
    box.min.add(new T.Vector3(-1.63,-.77,-1.63))
    box.max.add(new T.Vector3(1.63,3.65,1.63))
    const group=owner(k)
    if(enclosures.has(group))box.union(enclosures.get(group)!)
    enclosures.set(group,box)
  }
  // A direct line through two portals cannot follow a stair that bends
  // more than the clear corridor width plus both reveal margins. This
  // check applies only from an adjoining floor, never on the connector.
  const a0=new T.Vector3().fromArray(link.a.world),b0=new T.Vector3().fromArray(link.b.world)
  const segment=new T.Line3(a0,b0),closest=new T.Vector3()
  const folded=link.path.some(p=>{
    point.fromArray(p)
    return segment.closestPointToPoint(point,true,closest).distanceTo(point)>3.2
  })
  for(const [a,b] of [[link.a,link.b],[link.b,link.a]]){
    const floor=a.f as Floor,f=frame(floor)
    const [x,y,z]=a.local
    const along=a.side==='N'||a.side==='S'
    const dx=along?1.72:.325,dz=along?.325:1.72
    const box=new T.Box3()
    box.expandByPoint(point.set(...f.world(x-dx,y-.29,z-dz)))
    box.expandByPoint(point.set(...f.world(x+dx,y+2.94,z+dz)))
    const local=new T.Box3(new T.Vector3(x-dx,y-.29,z-dz),new T.Vector3(x+dx,y+2.94,z+dz))
    const index=(floors[floor].rooms as string[]).indexOf(a.room),room=index<0?0xffffffff:1<<index
    const apron=local.clone().expandByVector(new T.Vector3(along?1.5:.735,1.12,along?.735:1.5))
    const door=new T.Box3(),u=along?1.124:.019,v=along?.019:1.124
    door.expandByPoint(point.set(...f.world(x-u,y-.045,z-v)))
    door.expandByPoint(point.set(...f.world(x+u,y+2.516,z+v)))
    const m:Mouth={key:k,entry:index,acrossX:along,apron,door,feed:sections(k,floor,link.path),room,local,other:b.f as Floor,part:k==='H'?'lift':k==='J'?'J':'flights',box,folded}
    if(!mouths.has(floor))mouths.set(floor,[])
    mouths.get(floor)!.push(m)
  }
}
export function flightView(g:Game,eye:T.Vector3,frustum:T.Frustum,current?:ReturnType<typeof sight>,limit?:T.Box3){
  const cells=enclosures.get(owner(g.tag))
  if(g.tag&&!cells)return
  // A straight sightline runs from A, through both office doors, into
  // C. Keep any second shaft reached through an exposed distant mouth,
  // even when the capsule still belongs to an intermediate tread.
  const gates=cells?[...g.areas.active.keys()].flatMap(f=>mouths.get(f as Floor)??[]):mouths.get(g.floor)
  if(!gates?.length)return
  const cuts=gates.filter(m=>m.part==='flights'&&enclosures.get(owner(m.key))!==cells&&
    frustum.intersectsBox(m.box)&&(!limit||limit.intersectsBox(m.box))&&
    (cells||!current||current.within(m.local,m.room))).map(m=>({
      local:m.box,acrossX:m.box.max.x-m.box.min.x>m.box.max.z-m.box.min.z,
      apron:m.box.clone().expandByScalar(.35),region:enclosures.get(owner(m.key))!
    }))
  return (world:T.Box3)=>{
    if(cells?.intersectsBox(world))return true
    for(const cut of cuts)if(cut.region.intersectsBox(world)&&(cut.apron.intersectsBox(world)||enters(cut,eye,world)))return true
    return false
  }
}

// During an approach to F the hotel and car are already resident. A
// primary ray can only see that car through the hotel-side H landing.
// Test the full padded lift opening against the same angular windows as
// the receiving floor. The N+1 side also has to pass the dogleg at F.
export function visibleCar(hotel:ReturnType<typeof sight>,frustum:T.Frustum,limit:T.Box3){
  const h=mouths.get('H+2')?.find(m=>m.part==='lift')
  if(!h||!hotel.threshold)return true
  return frustum.intersectsBox(h.box)&&limit.intersectsBox(h.box)&&hotel.within(h.local,h.room)
}

export function fromFloor(g:Game,frustum:T.Frustum,layer:Zone,current?:ReturnType<typeof sight>,limit?:T.Box3){
  if(g.closedCar)return layer==='lift'
  if(g.tag||layer===g.floor||g.floor.startsWith('M'))return true
  const gates=mouths.get(g.floor)
  if(!gates)return true
  // The partner supplies its own internal circulation. Limit this decision
  // to known A–F, H and J openings, leaving other module types alone.
  let known=false
  for(const d of gates){
    if(d.other!==layer&&d.part!==layer)continue
    known=true
    if(layer===d.other&&d.folded)continue
    if(frustum.intersectsBox(d.box)&&(!limit||limit.intersectsBox(d.box))&&(!current||layer===d.other||current.within(d.local,d.room)))return true
  }
  return !known
}
