import {decodeSave,type Save} from '../shared/registry'
import {floors,frame,links,roomAt,rooms,type MainRoom} from '../shared/world'
import type {Game} from './game'

// The download is the same self-contained record as the offline slot.
// Unknown partner scene data stays inert and round-trips as JSON.
export const fileLimit=1024*1024
export function readRecord(text:string):Save|null{
  if(text.length>fileLimit)return null
  const value=decodeSave(text.replace(/^\uFEFF/,''))
  if(!value||value.elapsed<0||value.elapsed>1e10||Math.abs(value.pose.pitch)>Math.PI/2||
      typeof value.floor!=='string'||Array.isArray(value.pose)||
      Object.keys(value.pose).some(k=>!['x','y','z','yaw','pitch'].includes(k)))return null
  const unsafe=new Set(['__proto__','constructor','prototype'])
  function valid(v:unknown,depth:number):boolean{
    if(depth>32)return false
    if(!v||typeof v!=='object')return typeof v!=='number'||Number.isFinite(v)
    return Object.entries(v).every(([key,x])=>!unsafe.has(key)&&valid(x,depth+1))
  }
  return valid(value,0)?value:null
}

export function slotLocation(v:Save){
  const f=floors[v.floor],q=frame(v.floor).pose(v.pose,true)
  const k=roomAt(v.floor,q.x,q.z) as MainRoom
  if(k&&Math.abs(q.y)<.3)return rooms[k].title
  // Legacy C to D saves sometimes name the floor the visitor left.
  // Show the landing instead of describing the wrong floor as current.
  for(const [id,pair] of Object.entries(links)){
    for(const side of [pair.a,pair.b]){
      const [x,y,z]=side.world
      if(Math.abs(y-v.pose.y)<.25&&Math.hypot(x-v.pose.x,z-v.pose.z)<2.2)
        return id==='J'?'J 通道':id==='H'?'贯通电梯':id+' 梯'
    }
  }
  return f.name
}
export function fitsRecord(g:Game){
  if(!g.room||g.loading)return false
  if(g.event?.hidden)return !!g.event.hide&&g.floor==='L0'
  const {x,y,z}=g.p
  if(!g.flags.diving){
    const floor=g.rig.support(x,y,z)
    if(!floor||Math.abs(floor.y-y)>.035)return false
    if(g.tag){
      if(!Object.hasOwn(links,g.tag))return false
      const link=links[g.tag as keyof typeof links]
      if(link.a.f!==g.floor&&link.b.f!==g.floor)return false
    }
  }
  return g.rig.fits(g.p)
}
export function download(v:Save,stamp:string){
  const blob=new Blob([JSON.stringify(v)],{type:'application/json'})
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  link.download='POOL-03-V7-'+v.floor+'-'+stamp.replaceAll(':','-')+'.json'
  link.href=url
  document.body.appendChild(link)
  try{link.click()}finally{
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
}
