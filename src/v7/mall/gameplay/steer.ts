import type { XZ } from '../../shared/space.ts'
import type { Door, Room } from '../plan.ts'
import { angleDelta, at, dist, mix, type Site, type State } from './state.ts'

const directions:Record<Door['s'],XZ>={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]}
// Ordered nearest first. The wider offsets back out of tapering gaps
// (e.g. the snack counter against the east wall), still inside the
// player's 310 mm footprint. These are goals, never direct motion.
const offsets:XZ[]=Object.values(directions).map(([x,z])=>[.05*x,.05*z])
for(const x of [-1,1])for(const z of [-1,1])offsets.push([.05*x,.05*z])
for(const x of [-1,1])for(const z of [-1,1])offsets.push([.05*x,.27*z],[.27*x,.05*z])
const inside=([x,z]:XZ,r:Room)=>x>=r.l && x<=r.right && z>=r.t && z<=r.b

// The player fits closer to walls than the pursuit raster. At a
// concave corner both clearances may need to increase at once.
export function approach(nav:Site['nav'],end:XZ):XZ {
  if(!nav.clear(end,end))for(const [dx,dz] of offsets) {
    const alt:XZ=[end[0]+dx,end[1]+dz]
    if(nav.clear(alt,alt))return alt
  }
  return end
}

// A glass storefront can put a target one metre away by sight, but
// fifty metres by foot. Use the cheapest chain of actual openings and
// rasterise only the next leg, never the entire building every turn.
function portal(rooms:Room[],from:XZ,to:XZ,open:boolean) {
  const source=rooms.find(r=>inside(from,r)),dest=rooms.find(r=>inside(to,r))
  if(!source || !dest || source===dest)return to
  type Candidate={price:number;last:Door;first:Door}
  const options:Candidate[]=[]
  const seen=new Set<Door>()
  function add(room:Room,point:XZ,cost:number,first?:Door) {
    for(const d of room.doors) {
      if(d.tag || seen.has(d) || (!open && d.key==='foamstore'))continue
      options.push({price:cost+dist(point,at(d))+.22,first:first??d,last:d})
    }
  }
  add(source,from,0)
  let best:Door|undefined,min=Infinity
  while(options.length) {
    let i=0
    for(let j=1;j<options.length;j++)if(options[j].price<options[i].price)i=j
    const {last,first,price}=options[i]
    options[i]=options[options.length-1]
    options.pop()
    if(price>=min)break
    if(seen.has(last))continue
    seen.add(last)
    if(last.o===dest.id) {
      const cost=price+dist(at(last),to)
      if(cost<min){min=cost;best=first}
    } else add(rooms.find(r=>r.id===last.o)!,at(last),price,first)
  }
  if(!best || (best.o===dest.id && dist(from,to)<12))return to
  const [dx,dz]=directions[best.s]
  return [best.x+.37*dx,best.z+.37*dz] as XZ
}

export const facing=(a:XZ,b:XZ)=>Math.atan2(b[0]-a[0],b[1]-a[1])
export function steer(who:State['hunter'],map:Pick<Site,'ground'|'nav'>,rooms:Room[]) {
  const nav=map.nav
  let path:XZ[]=[],last:XZ|undefined,previousOpen=false
  function reset() {path=[];last=undefined}
  function plan(goal:XZ,open:boolean) {
    const from=at(who)
    if(path.length && last && dist(goal,last)<.3 && previousOpen===open)return
    previousOpen=open
    last=goal
    if(dist(from,goal)<.12){path=[];return}
    if(nav.clear(from,goal)){path=[goal];return}
    const end=approach(nav,portal(rooms,from,goal,open))
    const route=nav.route(from,end)
    if(route)path=route.slice(1)
  }
  function move(dt:number,speed:number) {
    let budget=speed*dt
    const before=who.distance
    while(path.length && budget>.00001) {
      const from=at(who),to=path[0],d=dist(from,to)
      if(d<.001){path.shift();continue}
      const turn=angleDelta(who.yaw,facing(from,to))
      const max=6.2*budget/speed
      who.yaw+=Math.max(-max,Math.min(max,turn))
      if(Math.abs(turn)>1.17)break
      const step=Math.min(budget,d)
      const dest:XZ=[mix(who.x,to[0],step/d),mix(who.z,to[1],step/d)]
      // A door may close mid-route. Sweep every stride.
      if(!nav.stride(from,dest)){reset();break}
      who.x=dest[0]
      who.z=dest[1]
      who.distance+=step
      budget-=step
      if(step===d)path.shift()
    }
    who.speed=(who.distance-before)/dt
    return !path.length
  }
  return {reset,plan,move}
}
