import type { Group, Mesh, Object3D, PerspectiveCamera } from 'three'
import { origin } from '../../shared/world'
import type { Frame } from '../../shared/contract'
import { rooms, roomAt, boothGlass } from './plan'

// Every sightline on this slab must cross all intervening door segments.
// Intersect their horizontal angular intervals, never the player's FOV.
// The latter belongs to Three and can differ for the reflected floor.
// Ignoring height and the internal partitions makes this conservative.
const bits=Object.fromEntries(rooms.map((r,i)=>[r.id,1<<i]))
const all=(1<<rooms.length)-1
const west=rooms.length,east=west+1
const graph=rooms.map(r=>r.doors.flatMap(d=>{
  const dest=d.tag==='K'?west:d.tag==='L'?east:rooms.findIndex(o=>o.id===d.o)
  if(dest<0)return []
  const along=d.s==='N'||d.s==='S'
  const w=d.width*.5+.11
  return [{dest,x:d.x,z:d.z,dx:along?w:0,dz:along?0:w}]
}))
const tau=2*Math.PI
export function visibleRooms(x:number,z:number,start:number) {
  let mask=0
  function cast(id:number,via:number,lo:number,hi:number){
    via|=1<<id
    mask|=via
    if(id>=rooms.length)return
    for(const d of graph[id]){
      if(via&(1<<d.dest))continue
      const a=d.x-x,b=d.z-z
      if(Math.abs(a)<=d.dx+.12 && Math.abs(b)<=d.dz+.12){
        cast(d.dest,via,lo,hi)
        continue
      }
      let left=Math.atan2(b-d.dz,a-d.dx),right=Math.atan2(b+d.dz,a+d.dx)
      if(right-left>Math.PI)left+=tau
      if(left-right>Math.PI)right+=tau
      const turn=Math.round((lo+hi-left-right)/(2*tau))*tau
      const m=Math.max(lo,Math.min(left,right)+turn)
      const n=Math.min(hi,Math.max(left,right)+turn)
      if(m<=n)cast(d.dest,via,m,n)
    }
  }
  // Extra half turn at either end keeps doorways crossing ±π intact.
  if(start<0)return all|(1<<west)|(1<<east)
  cast(start,0,-tau,tau)
  return mask
}

// A rectangular preload radius alone misses K through the kitchen and
// L from the open gallery. Include those endpoints in the same portal
// graph as the interior rooms, even for a player looking the other way.
export function seesLanding(id:string,x:number,z:number){
  const end=id==='K'?west:id==='L'?east:-1
  if(end<0)return false
  const room=rooms.indexOf(roomAt(x,z)!)
  return !!(visibleRooms(x,z,room)&(1<<end))
}

export function sightlines(root:Group,camera:PerspectiveCamera) {
  const panes=rooms.findIndex(r=>r.id==='boxOffice')
  const corridor=rooms.findIndex(r=>r.id==='promenade')
  const groups:{mesh:Object3D;mask:number}[]=[]
  for(const node of root.children){
    const mesh=node as Mesh
    // Moving items whose complete travel is confined to one room.
    // Keep the actor and swinging doors under gameplay control.
    const room=node.name.startsWith('projector:reel')?'film':
      node.name==='booth2:handset'?'boxOffice':node.name==='M2/bride/reader'?'bride':''
    if(room)groups.push({mesh:node,mask:bits[room]})
    if(!mesh.isMesh||mesh.matrixAutoUpdate)continue
    const {min,max}=mesh.geometry.boundingBox!
    let mask=0
    for(const r of rooms) {
      // Account for door returns and sign cases projecting into an aisle.
      if(max.x>=r.l-.02&&min.x<=r.right+.02&&max.z>=r.t-.02&&min.z<=r.b+.02)
        mask|=bits[r.id]
    }
    if(mask && mask!==all)groups.push({mesh,mask})
  }
  let last=all
  function prepareFrame(frame:Frame){
    let mask=all
    if(frame.pose.floor==='M2'){
      const x=camera.position.x-origin.M2[0],z=camera.position.z-origin.M2[2]
      const room=rooms.indexOf(roomAt(x,z)!)
      mask=visibleRooms(x,z,room)
      // The ticket window reverses Z. Cast from its virtual eye starting
      // inside the box office, omitting the first clip at the glass.
      if(!frame.clay && (room===panes||room===corridor) && Math.abs(z-boothGlass)<9.65)
        mask|=visibleRooms(x,2*boothGlass-z,panes)
    }else{
      // Neither K nor L looks through both doglegs to the seating bowl
      // or over the archive threshold. Keep all external shell batches.
      mask&=~(bits.film|bits.filmStore)
    }
    if(mask===last)return
    for(const {mesh,mask:overlap} of groups)mesh.visible=!!(overlap&mask)
    last=mask
  }
  return {prepareFrame,sees:(id:string)=>!!(last&bits[id])}
}
