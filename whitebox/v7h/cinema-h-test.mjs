// Run from whitebox/v7h with node cinema-h-test.mjs. Test generated instances,
// not a parallel approximation of the room geometry.
import {build} from 'esbuild'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {survey} from './navigation.js'
import {circulation} from './revision.js'
import {footprints,nearest} from './clearance.js'
import {upperHides} from './upperHides.js'
import {fronts,hides} from './shelters.js'
import {circuits,ring} from './circuits.js'
const code=await build({stdin:{contents:"export {construct,floors,rooms,motion} from './model.js';export {Scene,Matrix4,Vector3,Raycaster} from 'three'",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,nodePaths:[resolve('../../node_modules')]})
const T=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene()
T.construct(scene)
scene.updateMatrixWorld(true)
const f=T.floors.M2,hall=f.group
const nav=survey(f,T)
const statistics=circulation('M2')
console.log('M2',statistics)
assert.equal(statistics.loops,6)
assert.equal(statistics.components,1)
assert.equal(T.rooms.film.h,6.2)
const total=f.list.reduce((s,r)=>s+r.w*r.d,0)
assert.ok(Math.abs(total-1584.2)<.0001)
for(const a of f.list)for(const b of f.list)if(a!==b){
 const overlap=(Math.max(0,Math.min(a.right,b.right)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t)))
 assert.ok(overlap<1e-5,'room overlap '+a.id+' '+b.id)
}
for(const [tag,x,z] of [['K',-19.25,7],['L',19.25,-7]]){
 const door=f.doors.find(d=>d.tag===tag)
 assert.ok(Math.abs(door.x-x)+Math.abs(door.z-z)<.001)
}
// Confirm the seat backs in the built scene coincide with the measured rows.
const actual=[]
hall.getObjectByName('film').traverse(obj=>{
 if(!obj.isInstancedMesh)return
 const m=new T.Matrix4()
 for(let i=0;i<obj.count;i++){
   obj.getMatrixAt(i,m)
   if(Math.abs(m.elements[0]-.612)<.0001&&Math.abs(m.elements[5]-1.082)<.0001&&Math.abs(m.elements[10]-.133)<.0001){
     actual.push(new T.Vector3().setFromMatrixPosition(m.premultiply(obj.matrixWorld)))
   }
 }
})
assert.equal(actual.length,96)
const seats=[]
for(let j=0;j<6;j++)for(let i=0;i<8;i++)for(const side of [-1,1]){
 const x=side*(1.05+.76*i),y=j*.3+(j>=3?.15:0),d=7.4+j*1.18+(j>=3?.8:0)
 const back=actual.find(p=>p.distanceTo(new T.Vector3(x,y+.631,d+.306-25))<.001)
 assert.ok(back,'missing seat '+[x,y,d])
 seats.push(new T.Vector3(back.x,back.y+1.15-.631,back.z-.306))
}
// Raycaster also hits hidden meshes by default. Test only the active setup.
function hitsInHall(ray){
 const parts=[]
 hall.traverseVisible(n=>{if(n.isMesh)parts.push(n)})
 return ray.intersectObjects(parts,false)
}
function sight(x,y,occupied=false){
 let count=0
 for(const eye of seats){
    const delta=new T.Vector3(x,y,-23.8).sub(eye)
    const ray=new T.Raycaster(eye,delta.clone().normalize(),occupied?.20:.01,delta.length()-.001)
    const hits=hitsInHall(ray)
    if(!hits.length)count++
    else console.log(eye.toArray(),hits[0].point.toArray(),hits[0].object.parent.name,hits[0].instanceId)
 }
 console.log('Visible seats',x,y,count)
 return count
}
for(const occupied of [false,true]){
// Rays start outside the observer's own head when testing a full house.
T.motion('audience',Number(occupied))
hall.updateMatrixWorld(true)
let heads=0
hall.getObjectByName('film').traverseVisible(n=>{if(n.isInstancedMesh&&n.geometry.type==='SphereGeometry')heads+=n.count})
assert.equal(heads,occupied?96:0)
console.log('Audience',occupied?96:0)
for(const [x,y] of [[0,3.45],[0,1.45],[-4.79,1.45],[4.79,1.45],[-4.79,5.44],[4.79,5.44]])assert.equal(sight(x,y,occupied),96)
for(const x of [-1.448,1.448])for(const u of [-4.79,4.79])for(const h of [1.45,5.45]){
 const lens=new T.Vector3(x,3.219,16.04-25),delta=new T.Vector3(u,h,-23.8).sub(lens)
 const ray=new T.Raycaster(lens,delta.clone().normalize(),.005,delta.length()-.001)
 assert.equal(hitsInHall(ray).length,0,'projection beam obstruction '+[x,u,h])
}
assert.ok(T.rooms.film.h>5.45)
}
T.motion('audience',0)
T.motion('dvMask',1)
hall.updateMatrixWorld(true)
assert.equal(sight(2.66,1.45),96)
assert.equal(sight(-2.66,5.44),96)
T.motion('dvMask',0)
const origin=[-19.25,6.1],ls=[19.25,-6.1],front=[0,-20],studio=[23.95,-2]
const obstacles=footprints(f,T).filter(p=>p.enemy)
function walk(a,b,name,log=false){
 const leg=nav.route(a,b,false)
 if(!leg){
    for(const dest of [a,b]){
      const hit=obstacles.map(p=>[nearest(dest,dest,p.enemy).d,p.name,p.at]).sort((u,v)=>u[0]-v[0])
      console.log('blocked?',name,dest,hit[0])
    }
 }
 assert.ok(leg,'unwalkable '+name+' '+[a,b])
 if(log)console.log(name,leg.map(p=>p.map(v=>+v.toFixed(2))))
 return leg
}
function pair(key){
 const d=f.doors.find(d=>d.key===key)
 assert.ok(d,key)
 return [d.x,d.z]
}
for(const d of f.doors.filter(d=>!d.tag)){
 walk(origin,[d.x,d.z],d.key)
}
const direct=walk(origin,ls,'K-L',true)
assert.ok(direct.every(([x,z])=>z>=3.5||x>17.35),'crosses leased zone')
walk(ls,studio,'L-bride',true)
for(const sequence of [
 [origin,'promenadeboxOffice','boxOfficelightTrap','lightTrapfilm',front],
 [front,'filmfilmExit','filmExiteastLink',ls],
 [ls,'eastLinkbride',studio,'eastLinkbride','promenadeeastLink',origin]
]){
 let old
 for(const key of sequence){
    const p=Array.isArray(key)?key:pair(key)
    if(old)walk(old,p,String(key),true)
    old=p
 }
}
for(const r of f.list){
 const local=survey({...f,list:[r]},T)
 const d=r.doors.filter(d=>!d.tag)
 assert.ok(d.length>=2,r.id+' lacks a second way out')
 for(let i=0;i<d.length;i++)for(const q of d.slice(i+1)){
   const leg=local.route([d[i].x,d[i].z],[q.x,q.z],false)
   assert.ok(leg,'no interior route in '+r.id+' '+d[i].key+' to '+q.key)
   assert(leg.every(([x,z])=>x>=r.l-.01&&x<=r.right+.01&&z>=r.t-.01&&z<=r.b+.01),r.id+' needs detour')
 }
}
for(const [name,,ids] of circuits.M2){
 const leg=ring(f,nav,ids)
 const length=leg.slice(1).reduce((n,[x,z],i)=>n+Math.hypot(leg[i][0]-x,leg[i][1]-z),0)
 console.log(name,length.toFixed(2)+' m')
}
assert.ok(!nav.visible(pair('boxOfficelightTrap'),pair('lightTrapfilm')),'west light leak')
assert.ok(!nav.visible(pair('filmfilmExit'),pair('filmExiteastLink')),'east light leak')
assert.equal(hides.M2?.length,upperHides.length)
for(const h of upperHides){
 const inside=[h.x,h.z],entries=fronts(h)
 for(const p of entries){
   walk(p,origin,h.name+' return')
   walk(origin,p,h.name+' entry')
 }
 for(let i=0;i<=(h.kind==='locker'?8:0);i++){
   T.motion('hide-'+h.id,i/8)
   scene.updateMatrixWorld(true)
   const current=footprints(f,T,true)
   for(const p of entries){
     const check=(mode,from,to)=>{
       for(const o of current)if(o[mode]){
         const gap=nearest(from,to,o[mode]).d
         assert.ok(gap>=.31,h.name+' blocked by '+o.name+' at '+o.at+' / '+mode+' '+gap.toFixed(3))
       }
     }
     check('player',p,p)
     if(h.kind==='desk')check('crawl',p,inside)
     else check('locker',i===8?p:inside,inside)
   }
 }
 T.motion('hide-'+h.id,0)
 scene.updateMatrixWorld(true)
 console.log(h.name,entries)
}
console.log('Verified V7H M2.')
