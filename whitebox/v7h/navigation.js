import {footprints,enters,nearest,sub,norm,mix} from './clearance.js'

// Project the settled model, in its own metre grid. A desk may be a barrier to
// feet without being tall enough to hide someone. A shutter at rest is solid.
export function survey(f,T){
 const obstacles=footprints(f,T)
 const blockers=obstacles.filter(o=>o.eye).map(o=>o.eye)
 function visible(a,b){
   return !blockers.some(p=>enters(a,b,p)!=null)
 }
 let grid
 return {visible,route:(p,q,snap=true)=>(grid??=routing(f,obstacles)).route(p,q,snap)}
}
const dist=(a,b)=>norm(sub(a,b))
function routing(f,obstacles){
 const step=.16,radius=.315,margin=radius+.055
 const left=f.cx-f.w/2-step,top=f.cz-f.d/2-step
 const W=Math.ceil(f.w/step)+3,H=Math.ceil(f.d/step)+3
 const N=W*H,walk=new Uint8Array(N)
 const pos=i=>[left+(i%W)*step,top+Math.floor(i/W)*step]
 const ix=x=>Math.round((x-left)/step),iz=z=>Math.round((z-top)/step)
 for(let i=0;i<N;i++){
   const [x,z]=pos(i)
   if(f.list.some(r=>!['ghost','wet'].includes(r.id)&&x>=r.l&&x<r.right&&z>=r.t&&z<r.b))walk[i]=1
 }
 // Don't accept a shortcut that needs the one-frame setup of a gate, or
 // that goes outside the current plate via a stair or open service lift.
 const rects=[]
 // A floor opening is empty geometry but cannot carry a route.
 if(f.id==='M1'){
   for(const [x,z,w,d] of [[-38.35,.20,7.85,2.20],[13.45,-4.70,3.20,5.60]])
     rects.push([[x,z],[x+w,z],[x+w,z+d],[x,z+d]])
 }
 for(const d of f.doors){
  if(f.id==='M1'&&d.tag==='K')continue
  if(!d.tag)continue
  const flat=['N','S'].includes(d.s)
  const rx=flat?d.width/2:.09,rz=flat?.09:d.width/2
  rects.push([[d.x-rx,d.z-rz],[d.x+rx,d.z-rz],[d.x+rx,d.z+rz],[d.x-rx,d.z+rz]])
 }
 const walls=[...rects,...obstacles.map(o=>o.enemy).filter(Boolean)].map(poly=>{
   const xs=poly.map(a=>a[0]),zs=poly.map(a=>a[1])
   const l=Math.min(...xs)-margin,r=Math.max(...xs)+margin,t=Math.min(...zs)-margin,b=Math.max(...zs)+margin
   for(let z=Math.max(0,iz(t));z<=Math.min(H-1,iz(b));z++)for(let x=Math.max(0,ix(l));x<=Math.min(W-1,ix(r));x++){
    let i=z*W+x
    if(!walk[i])continue
    const p=pos(i)
    if(nearest(p,p,poly).d<margin)walk[i]=0
   }
   return {l,r,t,b,poly}
 })
 function straight(a,b){
   const l=Math.min(a[0],b[0]),r=Math.max(a[0],b[0]),t=Math.min(a[1],b[1]),d=Math.max(a[1],b[1])
   return !walls.some(w=>!(l>w.r||r<w.l||t>w.b||d<w.t)&&nearest(a,b,w.poly).d<radius)
 }
 function cell(p,limit,safe){
   const x=ix(p[0]),z=iz(p[1]),R=Math.ceil(limit/step)
   let best=-1,d=limit
   for(let j=Math.max(0,z-R);j<=Math.min(H-1,z+R);j++)for(let k=Math.max(0,x-R);k<=Math.min(W-1,x+R);k++){
    const c=j*W+k
    if(!walk[c])continue
    const dst=dist(pos(c),p)
    if(dst<d&&(!safe||straight(p,pos(c)))){best=c;d=dst}
   }
   return best
 }
 // Eight-connected flood with no corner cutting. Simplification sweeps a
 // full cylinder, avoiding the temptation to shave a corner inside a shelf.
 const prev=new Int32Array(N),queue=new Int32Array(N)
 function route(a,b,snap=true){
   if(!snap&&straight(a,b))return [a,b]
   const start=cell(a,.62,true),goal=cell(b,snap?1.26:.62,!snap)
   if(start<0||goal<0)return null
   const dest=snap?pos(goal):b
   if(straight(a,dest))return [a,dest]
   prev.fill(-1);prev[start]=start;queue[0]=start
   let head=0,tail=1
   const take=(i,k)=>{if(walk[k]&&prev[k]===-1){prev[k]=i;queue[tail++]=k}}
   while(head<tail&&prev[goal]===-1){
     const i=queue[head++]
     for(const j of [-1,1]){
       take(i,i+j);take(i,i+j*W)
       for(const k of [-W,W])if(walk[i+j]&&walk[i+k])take(i,i+j+k)
     }
   }
   if(prev[goal]===-1)return null
   const raw=[dest]
   for(let i=goal;i!==start;i=prev[i])raw.push(pos(i))
   raw.push(pos(start),a);raw.reverse()
   let i=0
   const path=[a]
   while(i<raw.length-1){
     let j=i+1
     if(!straight(raw[i],raw[j]))return null
     while(j<raw.length-1&&straight(raw[i],raw[j+1]))j++
     if(dist(path.at(-1),raw[j])>.00001)path.push(raw[j])
     i=j
   }
   return path
 }
 return {route}
}

export function track(path,speed,stamps){
 const times=stamps||[0]
 if(!stamps)for(let i=1;i<path.length;i++)times.push(times[i-1]+dist(path[i-1],path[i])/speed)
 const end=times.at(-1)
 const index=t=>times.findIndex(u=>u>t)
 function at(t){
   if(t<=0)return path[0]
   if(t>=end)return path.at(-1)
   const i=index(t)
   return mix(path[i-1],path[i],(t-times[i-1])/(times[i]-times[i-1]))
 }
 function heading(t){
   const [x,z]=sub(at(t+.16),at(t-.16))
   if(Math.hypot(x,z)>.0001)return Math.atan2(x,z)
   // Resting at a centre key must not snap a crawler to world +Z.
   for(let i=times.length-1;i>0;i--)if(times[i-1]<=t){
     const [u,v]=sub(path[i],path[i-1])
     if(Math.hypot(u,v)>.0001)return Math.atan2(u,v)
   }
   return 0
 }
 function slice(t){
   const i=index(t)
   return i<0?path:[...path.slice(0,i),at(t)]
 }
 return {end,times,path,at,heading,slice}
}

// Add a stationary key at the centre instead of treating time spent still
// as extra metres travelled. The original floor coordinates stay immutable.
function itinerary(run,release=0){
 const stops=[],path=[run.player[0]],times=[0]
 const entries=new Map((run.stops||[]).map(s=>[s.enter,s]))
 function add(p,seconds){path.push(p);times.push(times.at(-1)+seconds)}
 for(let i=0;i<run.player.length-1;i++){
   const stop=entries.get(i)
   if(!stop){add(run.player[i+1],dist(path.at(-1),run.player[i+1])/4.3);continue}
   const start=times.at(-1),insideAt=start+1,locker=stop.kind==='locker'
   const leaveAt=insideAt+(locker?2.6:1),end=leaveAt+1
   const center=run.player[stop.inside],entry=run.player[i],exit=run.player[stop.exit]
   // Stop receiving sight/sound once the actor passes the front edge.
   const depth=locker ? .46 : .63
   const coveredAt=insideAt-depth/dist(entry,center),revealedAt=leaveAt+depth/dist(exit,center)
   stops.push({...stop,start,insideAt,leaveAt,end,entry,coveredAt,revealedAt})
   add(center,1);add(center,leaveAt-insideAt);add(exit,1)
   i=stop.exit-1
 }
 const arrival=times.at(-1)
 // At a landing you decelerate to turn onto the first tread. A hunter
 // within grabbing distance can still catch up during the transfer.
 if(release>0)add(path.at(-1),release)
 const player=track(path,4.3,times)
 const stopAt=t=>stops.find(s=>t>=s.start&&t<s.end)
 return {...player,stops,stopAt,arrival}
}
const covered=(s,t)=>s&&t>=s.coveredAt&&t<s.revealedAt

// If a trail went cold, carry on past the last known point. Choose a
// walkable continuation without access to the player's destination.
function investigate(e,trail,dir,nav){
 const approach=nav.route(e,trail,false)
 if(!approach)return []
 const yaw=Math.atan2(...dir)
 for(const radius of [6,3])for(const turn of [0,.79,-.79,1.57,-1.57]){
   const a=yaw+turn
   const target=[trail[0]+radius*Math.sin(a),trail[1]+radius*Math.cos(a)]
   const path=nav.route(trail,target,true)
   if(!path||dist(trail,path.at(-1))<radius*.65)continue
   const metres=path.slice(1).reduce((d,p,i)=>d+dist(p,path[i]),0)
   if(metres<radius*1.5)return approach.slice(1).concat(path.slice(1))
 }
 return approach.slice(1)
}

// All steering runs on the upright navigation mesh. Only the player can take
// a crawl-through. No target queries on the inside leg, or delayed queries
// of a silent point while the player is emerging on the far side.
function shadow(player,start,nav,speed){
 const points=[start],times=[0]
 let pursuit=[],next=0,lastSignal=0,trail=player.at(0),dir=sub(trail,start)
 const changes=player.stops.flatMap(s=>[s.start,s.coveredAt,s.revealedAt,s.end])
 let t=0
 while(t<player.end){
   const p=player.at(t),e=points.at(-1),stop=player.stopAt(t)
   const hidden=covered(stop,t),clear=!hidden&&nav.visible(p,e)
   if(stop&&t<stop.coveredAt&&clear)stop.witnessAt??=t
   if(hidden){
     if(!stop.searched){
       stop.searched=true
       if(stop.witnessAt!=null){
         // Checking a witnessed hiding place takes a physical trip to its
         // opening plus a short inspection. No capture through a solid wall.
         const path=nav.route(e,stop.entry,false)
         if(path){
           pursuit=path.slice(1)
           const d=pursuit.reduce((n,q,i)=>n+dist(q,path[i]),0)
           const check=t+d/speed+.3
           if(check<stop.revealedAt)stop.checkAt=check
         }
       }else pursuit=investigate(e,trail,dir,nav)
     }
   }else if(clear||t>=next){
     const sample=clear?t:Math.max(0,t-.95)
     // A delayed footfall must not overwrite a more recent sighting.
     if(clear||sample>lastSignal&&!player.stopAt(sample)){
       lastSignal=sample
       const q=player.at(sample)
       if(dist(q,trail)>.02)dir=sub(q,trail)
       trail=q
       const path=nav.route(e,q,false)
       if(path)pursuit=path.slice(1)
       next=t+(clear?.45:1.25)
     }
   }
   // Land on exact boundary times even on a very short approach. Check for
   // a witness more often here than during an ordinary foot chase.
   const interval=stop&&t<stop.coveredAt ? .05 : .28
   const until=Math.min(t+interval,player.end,changes.find(u=>u>t)??Infinity)
   while(pursuit.length&&t<until-1e-8){
     const a=points.at(-1),b=pursuit[0],d=dist(a,b)
     if(d<1e-6){pursuit.shift();continue}
     const step=Math.min(until-t,d/speed)
     points.push(mix(a,b,step*speed/d));t+=step;times.push(t)
     if(step*speed>=d-1e-8)pursuit.shift()
   }
   if(t<until-1e-8){points.push(points.at(-1));times.push(until)}
   t=until
 }
 return track(points,speed,times)
}
export function rehearsal(run,nav,speed=3.6,custom=false){
 const player=itinerary(run,custom?.8:0),enemy=custom?shadow(player,run.enemy[0],nav,speed):track(run.enemy,speed)
 let closest=Infinity,minAt=0,hidden=0,seen=[],caught=null,duration=player.end
 const stats=t=>{
   t=Math.min(t,duration)
   const a=player.at(t),b=enemy.at(t),stop=player.stopAt(t)
   const hiding=covered(stop,t)?stop.kind:false
   const clear=!hiding&&nav.visible(a,b)
   return {a,b,clear,d:dist(a,b),hiding,stop,witnessed:stop?.witnessAt<=t}
 }
 // Add the exact furniture transitions to the 25 Hz sightline strip.
 // Stop all metrics at first contact, even if the planned path continues.
 const events=new Set([duration])
 for(let k=0;k/25<duration;k++)events.add(k/25)
 for(const s of player.stops){
   events.add(s.coveredAt);events.add(s.revealedAt)
   if(s.checkAt!=null)events.add(s.checkAt)
 }
 let previous=0
 for(const t of [...events].sort((a,b)=>a-b)){
   const {clear,d,stop}=stats(t)
   if(seen.length&&!seen.at(-1).clear)hidden+=t-previous
   previous=t
   if(d<closest){minAt=t;closest=d}
   if(!seen.length||seen.at(-1).clear!==clear)seen.push({t,clear})
   if((clear&&d<.62)||stop?.checkAt===t){caught=t;duration=t;break}
 }
 const distance=player.slice(duration).slice(1).reduce((d,p,i)=>d+dist(p,player.path[i]),0)
 const exposed=player.stops.some(s=>s.witnessAt<=duration)
 return {player,enemy,duration,distance,exposed,seen,closest,minAt,hidden,caught,stats}
}
