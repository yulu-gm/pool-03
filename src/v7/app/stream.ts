import {nearby} from '../shared/dispatch'
import {frame,links,type Floor,type Pose,type Link,type Zone,type Flags} from '../shared/world'
import {Regions,type Instance} from '../shared/registry'
const neighbours:Record<string,Zone[]>={
  L0:['flights'],'P−1':['flights'],'B−2':['flights','J'],'N+1':['flights'],'H+2':['flights','lift'],'00':['lift'],M1:['J']
}
const passages=Object.keys(links) as Link[]
// C and D meet on a walkable apron outside L0. Crossing directly between
// them need not touch any office floor. Rebase to the common landing so
// the next link always has a meaningful near side, including old saves.
export function flightHome(f:Floor,tag:string):Floor{
  if(tag==='C'&&f===links.D.b.f||tag==='D'&&f===links.C.b.f)return links.C.a.f as Floor
  return f
}
// J has no bend. Through its two 1.91 m clear sections the opposite
// landing can be seen well before the player is close enough to cross.
// Extend the two diagonal sightlines onto the approach slab. Include
// camera drift and both ways of reaching the line before a quick turn.
export function throughJ(f:Floor,p:Pose,flags:Flags,pad=0):Floor|undefined{
  const {a,b}=links.J
  if(!flags.power||f!==a.f&&f!==b.f)return
  const [x,y,z]=a.world,end=b.world[0],fromRamp=f===a.f
  const d=fromRamp?x-p.x:p.x-end
  if(d<-.12||Math.abs(p.y-y)>.34)return
  const w=.955+1.91*Math.max(0,d)/(end-x)
  if(Math.abs(p.z-z)<=w+.125+pad)return (fromRamp?b.f:a.f) as Floor
}
export function streaming<T extends Instance>(regions:Regions<T>,ids:Set<Zone>,problem:(e:unknown)=>void){
  let last='',hold:Floor|undefined,until=0,peer:Floor|undefined
  const failed=new Set<Zone>()
  const group=(f:Floor)=>[f,...(neighbours[f]??[])]
  function prefetch(id:Zone){
    if(regions.wanted.has(id)||!ids.has(id)||failed.has(id))return
    regions.load(id).catch(e=>{failed.add(id);regions.release(id);problem(e)})
  }
  function ready(f:Floor){
    const dest=group(f)
    dest.forEach(prefetch)
    return dest.every(id=>regions.active.has(id))
  }
  async function load(f:Floor){
    for(const zone of group(f)){
      failed.delete(zone)
      if(!ids.has(zone))throw Error('尚未安装区域 '+zone)
      await regions.load(zone)
    }
  }
  function reset(){
    last='';hold=peer=undefined;until=0
  }
  function seek(f:Floor,p:Pose,flags:Flags,tag:string,now:number,dest?:Floor){
    // While the capsule is on a connector both landings are resident. Far
    // landings are staged only when approached, with hysteresis on a U turn.
    // Preload only the visible floor, without claiming the partner's
    // vertical connection slot. A sprint covers 3.9 m in 750 ms.
    const view=tag?undefined:f==='L0'&&nearby(p,flags)?'M−1':throughJ(f,p,flags,peer?4.88:3.9)
    const key=f+tag+(dest??'')+(view??'')
    if(key===last&&until>now)return
    const keep=new Set<Zone>(group(f))
    const home=flightHome(f,tag)
    let next=dest??(home===f?undefined:home)
    if(!next&&tag&&tag!=='H'){
      const sides=links[tag as Link]
      if(sides&&(tag!=='E'||flags.paper)&&(tag!=='D'||flags.power)&&(tag!=='C'||flags.l0C)){
        const a=sides.a.f===f?sides.a:sides.b
        next=(a===sides.a?sides.b.f:sides.a.f) as Floor
      }
    }
    if(!next){
      let near=3.25
      for(const name of passages){
        if(name==='H'||(name==='D'||name==='J')&&!flags.power||name==='C'&&!flags.l0C||name==='E'&&!flags.paper)continue
        const link=links[name],a=link.a.f===f?link.a:link.b.f===f?link.b:null
        if(!a)continue
        const d=Math.hypot(a.world[0]-p.x,a.world[1]-p.y,a.world[2]-p.z)
        if(d<near){near=d;next=(a===link.a?link.b.f:link.a.f) as Floor}
      }
    }
    if(!next){
      // A provider owns its internal vertical circulation. Local preload
      // radii are converted here, leaving J and the anomaly rules untouched.
      const q=frame(f).pose(p,true)
      let best=Infinity
      for(const hint of regions.active.get(f)?.def.approaches??[]){
        if(hint.when&&!hint.when(flags))continue
        const [x,y,z]=hint.at,d=Math.hypot(x-q.x,y-q.y,z-q.z)
        if(d<hint.radius&&d<best){best=d;next=hint.to}
      }
    }
    if(next&&next!==f&&ids.has(next)){
      hold=next;until=now+.35
    }else if(!hold||hold===f||now>until){hold=undefined;until=now+.11}
    if(hold)for(const id of group(hold))keep.add(id)
    peer=view&&ids.has(view)?view:undefined
    if(peer)keep.add(peer)
    for(const id of keep)prefetch(id)
    for(const id of regions.wanted)if(!keep.has(id))regions.release(id)
    last=key
  }
  // A restored visit can begin only one input frame outside the aperture.
  // Finish the queued sightline before the cut releases control.
  const readyView=()=>peer&&regions.wanted.has(peer)?regions.load(peer):undefined
  return {seek,load,ready,reset,readyView}
}
