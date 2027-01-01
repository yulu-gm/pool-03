import {fronts} from './shelters.js'

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const length=path=>path.slice(1).reduce((d,p,i)=>d+dist(path[i],p),0)

// The handles on a table may be on opposite sides of a partition. Compare
// the walking distance to both faces, not just the point-to-point distance.
function approach(nav,from,waypoint){
 const edges=fronts(waypoint.site)
 let best
 for(const [side,front] of edges.entries()){
   if(waypoint.side!=null&&waypoint.side!==side)continue
   const leg=nav.route(from,front,false)
   if(!leg)continue
   const metres=length(leg)
   if(!best||metres<best.metres)
    best={leg,metres,side,front,back:edges[edges.length-1-side]}
 }
 return best
}

export function throughName(stop){
 const dx=stop.front[0]-stop.back[0],dz=stop.front[1]-stop.back[1]
 return Math.abs(dx)>Math.abs(dz)?(dx>0?'东进西出':'西进东出'):(dz>0?'南进北出':'北进南出')
}

// Each visit gets its own direction. Switching the side on an early
// visit also recomputes later automatic visits from the new exit.
export function planRoute(nav,scene,waypoints){
 const player=[scene.start],stops=[],steps=[]
 let anchor=scene.start
 for(const [index,p] of [...waypoints,scene.dest].entries()){
   const access=p.site?approach(nav,player.at(-1),p):null
   const leg=p.site?access?.leg:nav.route(player.at(-1),p,false)
   if(!leg)return null
   for(let j=1;j<leg.length;j++)if(dist(player.at(-1),leg[j])>.0001)player.push(leg[j])
   if(access){
     const {front,back,side}=access,enter=player.length-1,h=p.site
     player.push([h.x,h.z],back)
     stops.push({id:h.id,kind:h.kind,enter,inside:enter+1,exit:enter+2})
     steps.push({front,back,side,site:h,index})
   }else if(index<waypoints.length)steps.push({front:p,index})
   if(index<waypoints.length)anchor=player.at(-1)
 }
 return {player,enemy:[scene.hunter],stops,marks:[],steps,anchor}
}
