// Flight coordinates are world metres from the original V7H route. Resolve
// an actual tread under the eye rather than the ramp through the nosings.
// node tools/v7/main/stair-detail-test.mjs --play --images switchbackC lampA
// --camera-list writes all positions, --one saves clean images only.
// Optional --profile and --recovery work on the local release HTML.
// --optics reads the clean framebuffer and turns 180 degrees on each
// flight in DV mode without cutting or resetting the exposure history.
// --win simulates the Win32 render path on the machine running Chrome.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {checkHardware,optics} from './stair-optics.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),flags=new Set(args),low=flags.has('--low'),win=flags.has('--win')
const selected=args.filter(a=>!a.startsWith('--'))
const outName=args.find(a=>a.startsWith('--out='))?.slice(6)??('stairs'+(win?'-win':'')+(low?'-low':''))
assert(/^[\w-]+$/.test(outName))
const target=args.find(a=>a.startsWith('--target='))?.slice(9)
const out='checks/v7/'+outName,file=target||(flags.has('--main-only')?'dist/main/POOL-03-V7.html':'dist/POOL-03-V7.html')
const {sunDir,build,measure,frame,links,rooms,floors,mainFloors,physics,charts,layout,pack,ShaderMaterial,Vector3,Box3}=await modules(`
 export {sunDir} from './src/v7/main/pools/data'
 export {build} from './src/v7/main/flights'
 export {measure} from './src/v7/shared/survey'
 export {links,frame,rooms,floors,mainFloors} from './src/v7/shared/world'
 export {physics} from './src/v7/shared/physics'
 export {charts} from './src/v7/shared/charts'
 export {layout} from './src/v7/shared/print-layout'
 export {pack} from './src/v7/app/pack'
 export {Vector3,Box3,ShaderMaterial} from 'three'
`)
const stairs=measure(build),rig=await physics(),open={l0C:1,l0Key:1,l0Fuse:1,copy:1,power:1,paper:1,record:1,tape:1}
rig.add('flights',stairs)
rig.sync({C:1,D:1,E:1})
const output={shots:{},shape:{}}
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const contract=digest([stairs.walks,stairs.solids,stairs.joints,stairs.lights])
console.log('Flight surfaces, solids, joints and lights',contract)
// The transport solver only sees this unit. Guard against borrowed sun
// through a neighbouring floor. Sweep each full opening to infinity,
// including the solar disk used in transport.cpp. Account for mirrored
// floors and leave space for the outside faces of the wall and slab.
function checkOutside(windows){
 const envelopes=[]
 for(const id of mainFloors)for(const key of floors[id].rooms){
   const {l,t,right,b,h}=rooms[key],f=frame(id)
   const a=f.world(l,0,t),c=f.world(right,h,b)
   envelopes.push({key,lo:a.map((x,i)=>Math.min(x,c[i])-.30),hi:a.map((x,i)=>Math.max(x,c[i])+.30)})
 }
 const clipped=new Set()
 let swept=0
 for(const l of windows){
   const p=frame('flights').world(l.x,l.y,l.z)
   const [nx,,nz]=l.normal
   const size=[Math.abs(nz)*l.w/2,l.d/2,Math.abs(nx)*l.w/2]
   const check=(d,spread,end)=>{
     for(const {key,lo,hi} of envelopes){
       let start=0,stop=end
       for(let i=0;i<3;i++)for(const s of [-1,1]){
         const slope=s*d[i]+spread
         const gap=s*((s===1?lo[i]:hi[i])-p[i])-size[i]
         if(slope>1.e-9)start=Math.max(start,gap/slope)
         else if(slope< -1.e-9)stop=Math.min(stop,gap/slope)
         else if(gap>0)stop=-1
       }
       if(start<=stop&&l.sunBlock&&spread>0){
         // The B clerestory looks across the perimeter of the wet file
         // room. Only this exact registered exterior may cut the disc.
         assert.equal(l.id,'daylight:B')
         assert.equal(key,'wet')
         const f=frame('flights')
         const block=[...f.world(...l.sunBlock.slice(0,3)),...f.world(...l.sunBlock.slice(3))]
         assert(block.every((v,i)=>Math.abs(v-[...lo,...hi][i])<1e-6))
         clipped.add(l)
       }else assert(start>stop,l.id+' at '+p+' blocked by '+key+' at '+start.toFixed(3)+' m')
       swept++
     }
   }
   check([-nx,0,-nz],0,2)
   if(l.sun)check(l.sun,.00465,Infinity)
 }
 assert.equal(clipped.size,2)
 return swept
}
// The sloping soffits require an oriented section, not a world AABB.
// Measure all joints in L0 metres, independent of the loaded neighbours.
function inspectStairs(data){
 const stock=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
 const parts=data.parts.filter(p=>p.moving<0).map(p=>({
   p,inv:p.matrix.clone().invert(),box:stock.clone().applyMatrix4(p.matrix),
   size:new Vector3().setFromMatrixScale(p.matrix),at:new Vector3().setFromMatrixPosition(p.matrix)
 }))
 const bounds=parts.filter(({p})=>p.kind==='box'||p.kind==='cyl')
 const fixed=bounds.filter(o=>o.p.kind==='box'&&o.size.x*o.size.z>.16)
 const masonry=fixed.filter(o=>['paint','concrete'].includes(o.p.mat.mat))
 const planes=(x,z,o)=>{
   const {inv:{elements:e},box:{min,max}}=o
   if(x<min.x||x>max.x||z<min.z||z>max.z)return
   let lo=-Infinity,hi=Infinity
   for(let i=0;i<3;i++){
     const a=e[i]*x+e[i+8]*z+e[i+12],d=e[i+4]
     if(Math.abs(d)<1e-8){if(Math.abs(a)>.50001)return;continue}
     const u=(-.5-a)/d,v=(.5-a)/d
     lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
   }
   if(lo<hi)return [lo,hi]
 }
 // From C looking west under the handrail, the last 1.08 m of the
 // return used to look straight through to the garage roof. Sweep its
 // full bearing, including both sides of the change in slab thickness.
 const curb=bounds.filter(o=>o.p.kind==='box'&&['paint','concrete','grout'].includes(o.p.mat.mat)&&
   o.box.min.y<-.25&&o.box.max.y<0&&o.box.max.x>30.9&&o.box.min.x<31.012)
 // The thin end of the curb must also bear under the office floor.
 for(const x of [30.8721,30.8999,30.9001,30.956,31.0119])for(let i=0;i<590;i++){
   const z=-2.755+i*.01,slab=z<2.06?-.258:-.25
   if(x<30.9&&z<2.06)continue
   const spans=curb.map(o=>planes(x,z,o)).filter(Boolean).sort((a,b)=>a[0]-b[0])
   let y=-.339
   for(const [lo,hi] of spans)if(lo<=y+1e-6)y=Math.max(y,hi)
   assert(Math.abs(y-slab)<1e-6,'C/D west edge gap or overlap '+[x,z,y,slab])
 }
 const rods=parts.filter(o=>o.p.kind==='cyl'&&Math.abs(o.size.x-.018)<.00001)
 const lights=data.lights.filter(l=>!l.transfer&&l.id?.startsWith('flight:'))
 const windows=data.lights.filter(l=>l.id?.startsWith('daylight:'))
 const markers=data.lights.filter(l=>l.id?.startsWith('marker:'))
 assert.deepEqual(markers.map(l=>l.id),['marker:C','marker:E'])
 assert.equal(data.lights.length,lights.length+windows.length+markers.length+12)
 assert.equal(windows.length,8)
 assert.equal(windows.filter(l=>l.sun).length,6)
 const exposureChecks=checkOutside(windows)
 assert.equal(lights.filter(l=>Math.min(l.w,l.d)<.1).length,20)
 assert.equal(lights.length,39)
 assert.equal(rods.length,lights.length*2)
 for(const {x,y,z,w,d,power,color} of lights){
   const centers=bounds.filter(o=>Math.abs(o.at.y-y-.0735)<.0001&&Math.abs(o.size.z-1.19)<.0001&&
     Math.abs(o.size.x-.208)<.0001&&Math.hypot(o.at.x-x,o.at.z-z)<.045)
   assert.equal(centers.length,1,'emitter without installed pan')
   const c=centers[0].at
   const narrow=Math.min(w,d)
   const offset=narrow<.1?.04:0
   assert.equal(narrow,offset?.087:.174)
   assert(Math.abs(Math.hypot(c.x-x,c.z-z)-offset)<.0001,'tube off axis')
   assert(Math.abs(w<d?c.z-z:c.x-x)<.0001)
   const glass=parts.filter(o=>o.p.kind==='mesh'&&o.p.mat.mat==='lamp'&&
     Math.abs(o.at.x-c.x)<.001&&Math.abs(o.at.z-c.z)<.001&&Math.abs(o.box.min.y-y-.001)<.0001)
   assert.equal(glass.length,1,'missing tube lens')
   assert.equal(glass[0].p.mat.color,color)
   assert.equal(glass[0].p.mat.mark?.key,'stairs:lens:'+(offset?1:0),'print must stay on the luminous cover')
   assert(Math.abs(glass[0].p.mat.emit-Math.min(5.32,6.98*(offset?2:1)*power))<1e-6)
   const stems=rods.filter(o=>Math.abs(o.box.min.y-y-.11)<.001&&Math.abs(Math.hypot(c.x-o.at.x,c.z-o.at.z)-.425)<.001)
   assert.equal(stems.length,2,'missing pendant at '+[x,y,z])
   for(const o of stems){
     let stop=Infinity
     for(const obj of fixed){
       const pair=planes(o.at.x,o.at.z,obj)
       if(pair&&pair[0]>o.box.min.y+.018)stop=Math.min(stop,pair[0])
     }
     assert(Math.abs(stop-o.box.max.y)<.0005,'pendant misses structure at '+o.at.toArray())
   }
 }
 const panes=new Set(bounds.filter(o=>o.p.mat.mat==='glass'))
 assert.equal(panes.size,40)
 const directions=new Map()
 for(const l of windows){
   const [nx,ny,nz]=l.normal
   assert.equal(ny,0)
   assert.equal(l.circuit,8)
   const sky=parts.filter(o=>o.p.mat.mat==='sky'&&o.p.mat.circuit===8&&
     Math.abs((o.at.x-l.x)*nx+(o.at.z-l.z)*nz+.004)<.0001&&Math.abs(o.at.y-l.y)<l.d*.5&&
     Math.hypot(o.at.x-l.x,o.at.z-l.z)<l.w*.5)
   assert.equal(sky.length,l.id==='daylight:D'?(l.d<1?3:10):l.id==='daylight:B'?4:6)
   for(const {p,size,at} of sky){
     // No doubled glass across a post, missing glass at a transom or
     // loose backplate out beyond the 15 mm space behind the wire.
     const backing=at.clone().addScaledVector(new Vector3(nx,ny,nz),.019)
     const pane=[...panes].find(o=>o.at.distanceTo(backing)<.0001)
     assert(pane,'missing pane at '+at.toArray())
     panes.delete(pane)
     assert(Math.abs(pane.size.z-.008)<.0001)
     assert(Math.abs(size.x-pane.size.x-.0016)<.0001&&Math.abs(size.y-pane.size.y-.0016)<.0001,'wire size mismatch')
     const g=p.geometry,{uv}=g.attributes
     const [u,v]=[p.mat.mark.w-1.2,p.mat.mark.h-1.2]
     // Physical wire pitch from the printed UVs, for both high and low sashes.
     for(let j=0;j<uv.count;j++)assert(uv.getX(j)>=0&&uv.getY(j)>=0&&uv.getX(j)<=1&&uv.getY(j)<=1)
     assert(Math.abs(3*size.x/(u*Math.abs(uv.getX(1)-uv.getX(0)))-.0127)<1.e-6)
     assert(Math.abs(3*size.y/(v*Math.abs(uv.getY(2)-uv.getY(0)))-.0127)<1.e-6)
   }
   if(l.sun){
     const [sx,sy,sz]=l.sun
     assert(sy>0&&sx*nx+sz*nz<0,'sun from inside '+l.id)
     const wing=l.id==='daylight:D'?'north':'pool'
     const v=new Vector3(sx,sy,sz)
     const axis=wing==='north'?[-.248,.344,-1]:[-sunDir[0],sunDir[1],sunDir[2]]
     assert(v.distanceTo(new Vector3(...axis).normalize())<1.e-6,'wrong world direction for '+wing)
     if(directions.has(wing))assert(v.distanceTo(directions.get(wing))<1.e-6,'inconsistent sunlight in '+wing)
     directions.set(wing,v)
   }
 }
 assert.equal(panes.size,0,'unpaired glass')
 const bases=parts.filter(o=>o.p.geometry?.name==='stair-base')
 const posts=parts.filter(o=>o.p.geometry?.name==='stair-post')
 const pos=(p,i)=>new Vector3().fromBufferAttribute(p.geometry.attributes.position,i).applyMatrix4(p.original)
 assert(bases.length>300&&posts.length===bases.length)
 for(const {p} of bases){
   for(let j=0;j<8;j++){
     const {x,y,z}=pos(p,j)
     assert(fixed.some(o=>Math.abs(planes(x,z,o)?.[1]-y)<.0005),'unseated foot '+[x,y,z])
   }
 }
 const cuts=new Map()
 let joints=0,stops=0
 for(const {p,box} of parts){
   if(p.geometry?.name!=='stair-rail')continue
   const n=p.geometry.userData.ring,length=p.geometry.attributes.position.count
   const obstructions=masonry.filter(o=>o.box.intersectsBox(box))
   for(let j=0;j<length;j+=n){
     const ring=Array.from({length:n},(_,i)=>pos(p,i+j))
     const mid=ring.reduce((p,q)=>p.add(q),new Vector3()).divideScalar(n)
     assert(!obstructions.some(o=>ring.some(v=>o.box.containsPoint(v)&&stock.containsPoint(v.clone().applyMatrix4(o.inv)))),
       'rail through masonry '+mid.toArray())
     if(j&&j+n<length)continue
     const key=mid.toArray().map(x=>Math.round(x*10000)).join()
     if(!cuts.has(key))cuts.set(key,[])
     cuts.get(key).push({mid,ring})
   }
 }
 for(const [a,b,...extra] of cuts.values()){
   const at=a.mid.toArray().map(x=>x.toFixed(4)).join()
   assert(!extra.length,'duplicate cut '+at)
   if(b){
     assert(a.ring.length===b.ring.length&&a.ring.every(v=>b.ring.some(w=>w.distanceTo(v)<.0001)),'unwelded cut '+at)
     joints++
   }else{
     const mounted=bounds.some(o=>o.box.distanceToPoint(a.mid)<.00001&&
       stock.distanceToPoint(a.mid.clone().applyMatrix4(o.inv))<.0001)
     assert(mounted,'open tube at '+at)
     stops++
   }
 }
 const inserts=parts.filter(({p})=>p.mat.mark?.key.startsWith('flight:nose:'))
 assert.equal(inserts.length,190)
 const fittings=checkHardware({parts,bounds,pos,cuts,markers,stock,windows})
 return {...fittings,lamps:lights.length,markers:markers.length,windows:windows.length,exposureChecks,pendants:rods.length,feet:bases.length,welds:joints,stops,nosings:inserts.length}
}
output.structure=inspectStairs(stairs)
console.log(output.structure)
const views={
 // route, X, approximate ground, Z, eye, target X/Y/Z, optional flags
 inductionA:['A',-76.91,0,1.22,1.58,-77.4,2.18,.32],
 trunkA:['A',-80.84,0,.97,1.58,-77.4,2.59,1.2],
 westFeed:['A',-75.44,0,1.15,1.58,-82.4,1.14,1.26],
 firstDrop:['A',-81.42,0,1.27,1.58,-86.8,-1.43,1.23],
 pushUp:['A',-85.65,-2.42,1.41,1.58,-81.3,.52,1.1],
 treadA:['A',-84.19,-1.51,1.53,.929,-83.49,-1.05,1.99],
 lampA:['A',-85.18,-2.11,1.54,1.58,-83.96,1.25,1.2],
 bendA:['A',-87.35,-2.725,1.16,1.58,-87.54,-1.48,-1.59],
 poolFeed:['A',-87.41,-5.45,-7.19,1.58,-80.31,-4.1,-7.18],
 grilleB:['B',-64.67,0,-29.02,1.58,-63.24,2.15,-28.376],
 bridgeB:['B',-57.91,-.878,-33.59,1.58,-54.5,-1.49,-33.32],
 stackB:['B',-64.29,0,-32.91,1.58,-64.2,1.4,-16],
 archiveB:['B',-64.02,0,-19.07,1.58,-64.2,1.36,-14.91],
 cornerB:['B',-63.25,0,-33.52,.929,-64.87,.74,-33.87],
 gateC:['C',-11.31,0,1.31,1.58,-7.82,1.21,1.49],
 roofC:['C',-10.87,0,1.18,1.58,-10.7,2.79,1.25],
 switchbackC:['C',-8.04,0,3.7,1.58,-7.38,-.18,10.48],
 guardC:['C',-7.76,-1.53,7.54,1.58,-5.99,-2.97,7.88],
 seatC:['C',-8.12,-1.88,8.27,.929,-8.81,-1.52,7.75],
 pullC:['C',-7.34,-2.91,10.86,1.58,-6.98,-1.41,11.72],
 beamC:['C',-7.81,-6.89,6.89,1.58,-8.79,-6.241,4.74],
 socketC:['C',-8.04,-8.74,10.67,.929,-8.734,-8.247,11.389],
 apronC:['C',-11.24,0,1.14,1.58,-10.19,.71,.31],
 platformC:['C',-7.89,-2.91,10.91,1.58,-6.97,-1.64,5.72],
 anchorC:['C',-7.67,-2.91,10.45,1.58,-6.39,-.31,10.87],
 crossC:['C',-6.07,-5.82,4.19,1.58,-7.42,-4.91,8.25],
 underC:['C',-8.02,-6.84,6.94,1.58,-6,-3.8,9.6],
 bottomC:['C',-5.92,-11.65,3.69,1.58,-6.42,-8.64,9.83],
 exitC:['C',-5.95,-11.65,1.35,1.58,-9.64,-10.17,1.42],
 throatD:['D',-11.61,0,-1.571,1.58,-10.22,2.37,-1.756,{power:0}],
 shutD:['D',-11.14,0,-1.91,1.58,-10.17,1.38,-1.87,{power:0}],
 riseD:['D',-11.46,0,-1.75,1.58,-6.38,2.84,-1.92],
 voidD:['D',-5.62,2.15,-1.72,1.58,-10.7,2.06,.73],
 meetD:['D',-7.63,2.86,.95,1.58,-11.85,4.75,.92],
 returnD:['D',-11.48,4.3,.93,1.58,-6.06,3.18,.8],
 longD:['D',-24.81,4.3,.86,1.58,-12.17,5.62,.98],
 reverseE:['E',-50.89,2.867,17.19,1.58,-49.43,3.262,17.113,{paper:0},'N+1'],
 // Last crouch view before the broken exchange returns the player to L0.
 deviceE:['E',-47.29,1.971,17.14,.929,-49.4,3.21,17.01,{paper:0}],
 foldE:['E',-45.98,1.13,16.87,1.58,-49.407,3.44,17.041,{paper:0}],
 repairedE:['E',-45.98,1.13,16.87,1.58,-49.407,3.44,17.041],
 shoeE:['E',-49.14,2.15,17.33,.929,-49.49,2.41,17.79],
 shoulderF:['F',-11.64,4.3,5.1,1.58,-6.94,7.367,5.02],
 rackF:['F',-5.23,6.575,6.31,1.58,-5.79,7.98,9.48],
 hotelF:['F',-8.51,7.73,9.22,1.58,-12.81,9.88,9.07],
 reverseF:['F',-12.26,8.85,8.86,1.58,-6.32,7.76,9.07],
}
// Cross-light through real exterior openings. Both frames land on
// the same flight. The texture atlas and exposure mode are unchanged.
Object.assign(views,{
 tieA:['A',-74.789,0,1.526,.929,-74.283,.993,2.045],
 tieF:['F',-12.044,8.85,9.282,1.58,-12.511,9.882,9.817],
 castD:['C',-9.71,0,1.237,1.58,-7.915,2.556,1.081],
 holdC:['C',-8.136,-7.97,8.646,1.58,-8.859,-6.301,4.727],
 shieldC:['C',-6.331,-10.64,6.937,1.58,-5.138,-8.917,6.714],
 castC:['C',-8.291,-7.32,7.64,1.58,-7.436,-4.188,9.193],
 sillA:['A',-77.87,0,1.481,1.58,-77.465,1.298,2.227],
 lockB:['B',-64.942,0,-28.128,1.58,-65.561,2.239,-28.44],
 gripC:['C',-7.845,-2.91,10.981,.929,-8.772,-1.963,11.662],
 grillD:['D',-20.652,4.3,.69,1.58,-20.184,6.48,-.072],
 workC:['C',-5.76,-10.966,6.188,1.58,-5.083,-8.884,6.735],
 sillF:['F',-5.289,6.575,7.192,1.58,-4.277,7.773,6.782],
 litesA:['A',-79.8,0,1.02,1.58,-77.65,1.79,2.06],
 spillA:['A',-75.7,0,1.65,1.58,-77.14,1.18,.34],
 grazingB:['B',-64.00,0,-26.65,1.58,-65.45,1.62,-24.2],
 hopperB:['B',-64.00,0,-26.65,1.58,-65.45,1.79,-28.68],
 railB:['B',-64.25,0,-23.01,1.58,-63.2,1.064,-21.04],
 backlightB:['B',-64.33,0,-17.61,1.58,-64.22,1.32,-29.32],
 sillD:['D',-8.05,1.24,-1.75,1.58,-7.091,4.39,-2.71],
 wallD:['D',-20.82,4.3,1.19,1.58,-21.96,6.62,.02],
 transomD:['D',-11.48,4.3,.93,1.58,-9.08,5.96,-2.92],
 crossD:['D',-17.56,4.3,.68,1.58,-20.99,5.73,1.85],
 jambF:['F',-5.49,6.575,6.88,1.58,-4.4,8.38,7.19],
 cornerLight:['C',-6.12,-10.98,6.09,1.58,-5.17,-8.92,6.723],
 catchE:['E',-47.39,1.99,17.02,1.58,-49.43,4.72,16.836,{paper:0}],
 ventF:['F',-5.36,6.575,8.92,1.58,-5.28,8.04,5.01],
})
const cameras={}
for(const tag of 'ABCDEF'){
 const link=links[tag]
 for(const key of ['a','b']){
   const [x,y,z]=link[key].world
   const [u,,v]=link.path[key==='a'?1:link.path.length-2],dx=Math.sign(u-x),dz=Math.sign(v-z)
   for(const [side,dist,across,eye] of [['left',.68,-.29,1.58],['right',.86,.293,.929],['door',.398,.06,1.58]]){
     const name=tag+key.toUpperCase()+'_'+side
     const X=x+dx*dist-dz*across,Z=z+dz*dist+dx*across
     views[name]=[tag,X,y,Z,eye,x-dx*1.84+dz*across*.67,y+(side==='door'?2.38:1.444),z-dz*1.84-dx*across*.67,{},link[key].f]
   }
 }
}
for(const [name,[tag,x,Y,z,eye,tx,ty,tz,story,origin]] of Object.entries(views)){
 const support=rig.support(x,Y,z,.28)
 assert.equal(support?.id,tag,name+' ground')
 const y=support.y
 const floor=origin??(tag==='E'?'L0':links[tag].a.f)
 const f=frame(floor)
 const q=[...f.local(x,y+eye,z),...f.local(tx,ty,tz),y-f.oy,{...open,...story}]
 cameras[name]={floor,q,tag}
 rig.sync({C:1,D:+!!q[7].power,E:+!!q[7].paper})
 assert(rig.canStand({x,y,z,yaw:0,pitch:0}),name+' clearance')
 assert(Math.abs(eye+y-(q[1]+f.oy))<1e-8)
}
for(const name of selected)assert(cameras[name],'Unknown camera '+name)
console.log(Object.keys(cameras).length,'cameras on supported treads')
if(flags.has('--camera-list')){
  mkdirSync(out,{recursive:true})
  writeFileSync(out+'/cameras.json',JSON.stringify(cameras,null,2))
}
rig.dispose()
globalThis.requestAnimationFrame=f=>queueMicrotask(f)
const a=charts(stairs),marks=new Map(stairs.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark]))
const {cells,w,h,scale}=layout([...marks.values()],low)
for(const [k,[l,t,d,b]] of cells)cells.set(k,[(l+.6)/w,1-(t+b-.6)/h,(d-1.2)/w,(b-1.2)/h])
const geom=await pack('flights',stairs,a,cells,[0,1,2].map(()=>new ShaderMaterial()))
let bytes=0,tris=0
geom.root.traverse(o=>{
 if(!o.isMesh)return
 for(const v of [o.geometry.index,...Object.values(o.geometry.attributes)])bytes+=v.array.byteLength
 tris+=o.geometry.index.count/3
})
geom.dispose()
output.shape={bytes,tris,parts:stairs.parts.length,marks:marks.size,print:[w,h,scale],atlas:[a.width,a.height,a.checksum],lights:stairs.lights.length,solids:stairs.solids.length,walks:stairs.walks.length,contract}
console.log(output.shape)
if(!['--images','--play','--profile','--recovery','--optics'].some(k=>flags.has(k)))process.exit()
mkdirSync(out,{recursive:true})
output.html=statSync(file).size
// Traverse each direction using input axes only after spawning inside
// the origin room. The camera list is independent of these trajectories.
const journeys=[]
for(const tag of 'ABCDEF')for(const reverse of [false,true]){
  const {path,a,b}=links[tag],origin=reverse?b:a,dest=reverse?a:b
  const track=reverse?[...path].reverse():[...path]
  const beyond=([x,y,z],[u,,v])=>[x+.824*Math.sign(x-u),y,z+.824*Math.sign(z-v)]
  const start=beyond(track[0],track[1])
  track.push(beyond(track.at(-1),track.at(-2)))
  const f=frame(origin.f),q=[...f.local(...start),...f.local(...track[0])]
  q[1]+=1.58;q[4]+=1.58
  journeys.push({tag,reverse,track,origin,dest,q})
}
async function traverse({apiFlags,journeys,cameras}){
  const a=poolQA,result=[]
  const {atan2,min,hypot,abs}=Math
  for(const {tag,reverse,track,origin,dest,q} of journeys){
    await a.place(origin.f,q,apiFlags)
    let s=await a.wait(),steps=0,peak=0,distance=0,frames=0,entry=false
    const check=(ok,reason)=>{
      if(!ok)throw Error(tag+' '+origin.room+' '+reason+' '+JSON.stringify([s.pose,s.room,s.floor,s.flags]))
    }
    check(s.room===origin.room,'start')
    for(const [i,[x,,z]] of track.entries()){
      const final=i===track.length-1
      for(let k=0;;k++){
        const p=s.pose,dx=p.x-x,dz=p.z-z,d=hypot(dx,dz)
        if(d<(final?.053:.112))break
        check(k<620,'blocked on waypoint '+i)
        const turn=p.yaw-atan2(dx,dz)
        s=await a.step(1,{forward:min(1,d*(final?1.75:3.47)),sprint:reverse,dx:turn,dy:p.pitch})
        if(s.tag&&!entry){
          check(s.tag===tag,'unexpected entrance')
          entry=true;s=await a.wait()
        }
        const h=abs(p.y-s.pose.y)
        peak=Math.max(peak,h);steps++
        distance+=hypot(dx-(s.pose.x-x),dz-(s.pose.z-z))
        check(h<.206&&s.ground,'lost footing')
      }
      a.renderFrame();frames++
    }
    s=await a.step(14)
    check(entry&&s.floor===dest.f&&s.room===dest.room&&!s.tag,'incorrect exit')
    result.push({tag,from:origin.room,to:dest.room,sprint:reverse,steps,frames,peak,distance})
  }
  const lock=journeys.find(p=>p.tag==='C'&&!p.reverse)
  await a.place(lock.origin.f,lock.q,{})
  await a.wait()
  const denied=await a.step(56,{forward:1})
  if(denied.tag||denied.room!==lock.origin.room||denied.pose.x>=-12.26)throw Error('C bypass before key')
  result.push({gate:'lockC',room:denied.room,at:denied.pose})
  // D still blocks from the common vestibule when the outer C gate
  // is open. E must return to L0 only while its circuit is broken.
  for(const name of ['shutD','foldE']){
    const {floor,q}=cameras[name]
    await a.place(floor,q.slice(0,6),q[7],4,q[1]-q[6])
    let s=await a.wait()
    if(name==='shutD'){
      s=await a.step(60,{forward:1})
      if(s.tag!=='D'||s.pose.x>=-10.26||s.motion.D>.001)throw Error('D shutter bypass')
    }else{
      for(let i=0;i<110&&!s.flags.fold;i++)s=await a.step(1,{forward:1})
      if(!s.flags.fold||s.floor!=='L0'||s.room!=='stair'||hypot(s.local.x,s.local.z-14.5)>.01)throw Error('E failed to fold')
    }
    result.push({gate:name,room:s.room,at:s.pose})
  }
  return result
}
// Meter fixed regions directly on the camera input before tape or clay.
// The paired small windows on each diffuser straddle the gap between tubes.
const fields={
 spillA:{sun:[695,180,754,239],cold:[301,309,328,342],mullion:[890,182,911,228]},
 // B's paired panes land on the same plaster on each side of the
 // centre mullion. Stay clear of the horizontal bar at y=437.
 stackB:{sun:[15,297,78,354],cold:[125,303,153,365],otherPane:[178,306,221,350]},
 returnD:{sun:[563,337,590,356],cold:[466,332,506,355]},
 bottomC:{step:[429,603,607,656],beam:[517,733,677,755]},
 catchE:{light:[548,414,610,447],leaf:[369,409,391,458]},
 ventF:{pane:[1037,289,1087,396],wall:[465,263,499,347]},
 lampA:{tube:[571,432,575,436],gap:[574,442,578,446],rim:[406,478,417,484]},
 roofC:{tube:[659,209,665,215],gap:[650,232,656,238],rim:[341,100,351,106]},
 archiveB:{return:[407,155,493,183],sign:[530,155,678,182]},
 switchbackC:{shade:[476,274,519,316],pool:[462,451,524,498],
   westHigh:[409,402,422,415],westLow:[417,481,426,490]},
 deviceE:{bar:[456,422,672,437],leaf:[391,601,673,634]}
}
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
 if(win)await page.addInitScript(low=>{
   Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
   Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
 },low)
 const faults=errors(page)
 const start=performance.now()
 await page.goto(local(file)+'?qa'+(low&&!win?'&low':''))
 await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
 output.startupMs=Math.round(performance.now()-start)
 output.profile=await page.evaluate(()=>{
   const {w,h,hdr,low,samples,programs,stats}=poolQA.state()
   return {w,h,hdr,low,samples,programs,platform:navigator.platform,flights:stats.find(o=>o.id==='flights')}
 })
 console.log(output.profile,'ready',output.startupMs,'ms')
 const historical=!!target&&output.profile.flights?.checksum!==a.checksum
 if(!historical)assert.equal(output.profile.flights?.checksum,a.checksum,'Build the offline release again')
 if(historical)output.reference=target
 if(win)assert.equal(output.profile.platform,'Win32')
 if(win||low)assert.equal(output.profile.samples,0)
 if(low)assert(output.profile.low&&!output.profile.hdr)
 if(flags.has('--play')){
   output.game=await page.evaluate(traverse,{apiFlags:open,journeys,cameras})
   console.log(output.game.map(p=>p.gate??(p.from+' → '+p.to+' '+p.steps+' steps, '+p.peak.toFixed(3)+' m')))
 }
 await page.evaluate(installMeter)
 if(flags.has('--optics')){
   output.optics=await page.evaluate(optics,cameras)
   console.log('Stair optics',JSON.stringify(output.optics))
   if(!historical){
     for(const [name,{p99,nearWhite,transmission}] of Object.entries(output.optics.display)){
       assert(p99>47&&p99<246&&nearWhite<.006,'Clipped or dark display at '+name)
       if(transmission){
         const [centre,edge]=transmission
         assert(edge>.045&&centre>edge*1.12,'Window reveal lost its falloff at '+name)
       }
     }
     for(const [name,{range,jump}] of Object.entries(output.optics.sweeps)){
       assert(jump<.17,'DV exposure jumped at '+name)
       if(name==='sillA'||name==='jambF')assert(range>.18,'DV meter stuck at '+name)
     }
   }
 }
 if(flags.has('--images'))for(const [name,{floor,q,tag}] of Object.entries(cameras)){
   if(selected.length&&!selected.includes(name))continue
   const s=await page.evaluate(async({floor,q,patches})=>{
     const a=poolQA
     await a.place(floor,q.slice(0,6),q[7],5,q[1]-q[6])
     await a.wait()
     let clay
     if(patches){
       a.draw('clay')
       clay=inspectLight(patches)
     }
     const s=a.draw('clean')
     return {clay,calls:s.gpu.calls,tris:s.gpu.triangles,pass:s.passCount,room:s.room,pose:s.pose,tag:s.tag,ev:inspectLight(patches)}
   },{floor,q,patches:fields[name]})
   output.shots[name]={name,floor,q,...s}
   console.log(name,s.room,s.calls,s.tris,s.ev.peak)
   assert.equal(s.tag,tag,name+' stair mismatch')
   const {peak,dark,hot,patch}=s.ev
   assert(!hot&&peak>.015&&dark<.12,name+' sensor peak '+peak+' dark fraction '+dark)
   if(!historical){
     // A real opening must light the wall before tone mapping. Check both
     // the finished surface and the neutral material at the same camera.
     if(s.clay)for(const p of [patch,s.clay.patch]){
       if(p.sun)assert(p.sun.mean>p.cold.mean*(name==='returnD'?1.23:2.02),name+' missing transmitted light')
       if(p.otherPane)assert(p.otherPane.mean>p.cold.mean*2.02,name+' second pane blocked')
       if(p.mullion)assert(p.sun.mean>1.5*p.mullion.mean,'A frame lost its shadow')
       if(p.step)assert(Math.min(p.step.mean,p.beam.mean)>.005,'C footlight lost the bottom treads')
       if(p.westHigh)assert(Math.max(p.westHigh.peak,p.westLow.peak)<p.pool.mean,'C solar spots returned')
       if(p.light)assert(p.light.mean>p.leaf.mean*5,'E interlock lamp')
       if(p.pane)assert(p.pane.mean>p.wall.mean*4,'F return blocked')
     }
     if(patch.tube)assert(patch.tube.mean>patch.gap.mean*1.5&&patch.gap.mean>patch.rim.mean*2,name+' diffuser lost contrast')
     if(patch.shade)assert(patch.pool.mean>patch.shade.mean*3,name+' landing light lost')
     if(patch.return)assert(patch.return.mean>.007,name+' dark portal reveal')
     if(patch.bar)assert(Math.min(patch.bar.mean,patch.leaf.mean)>.003,name+' unreadable door')
   }
   for(const mode of flags.has('--one')?['clean']:['clean','dv','clay']){
     const dest=out+'/'+name+'-'+mode+'.png'
     const png=await page.evaluate(mode=>{
       poolQA.draw(mode)
       return mode==='dv'?null:poolQA.image()
     },mode)
     if(png)writeFileSync(dest,Buffer.from(png.split(',')[1],'base64'))
     else await page.screenshot({path:dest})
   }
   // A paused inspection must also be a position a player can hold.
   // In particular, the landing beyond the last E step can fold to L0.
   if(flags.has('--play')){
     const live=await page.evaluate(async crouch=>{
       const s=await poolQA.step(5,{crouch})
       return [s.tag,s.pose.x,s.pose.y,s.pose.z]
     },q[1]-q[6]<1.25)
     assert(live[0]===tag&&Math.hypot(live[1]-s.pose.x,live[2]-s.pose.y,live[3]-s.pose.z)<.01,name+' moved on resume')
   }
 }
 if(flags.has('--profile')){
   output.timing={}
   const views=selected.length?selected:['firstDrop','poolFeed','switchbackC','voidD','repairedE','hotelF']
   for(const name of views){
     const data=await page.evaluate(async({floor,q})=>{
       const a=poolQA
       await a.place(floor,q.slice(0,6),q[7],5,q[1]-q[6]);await a.wait()
       a.draw('dv');a.play();a.resetTiming()
       for(let k=0;k<88;k++)await new Promise(requestAnimationFrame)
       a.pause()
       const {samplesMs,gpu,buffers,programs,passCount,lost,tag}=a.state()
       const times=samplesMs.slice(16).sort((a,b)=>a-b)
       const at=p=>+times[Math.floor(p*(times.length-1))]?.toFixed(2)
       return {frames:times.length,median:at(.5),p95:at(.95),max:at(1),gpu,buffers,programs,passCount,lost,tag}
     },cameras[name])
     assert(!data.lost&&data.frames>=64&&data.median>0&&data.tag===cameras[name].tag,'Unstable live camera '+name+' '+JSON.stringify(data))
     output.timing[name]=data
     console.log(name,data.frames,'DV frames',data.median,'ms p95',data.p95,'ms')
   }
 }
 if(flags.has('--recovery')){
   const before=await page.evaluate(async({floor,q})=>{
     const a=poolQA
     await a.place(floor,q.slice(0,6),q[7],5,q[1]-q[6]);await a.wait()
     const gl=document.getElementById('screen').getContext('webgl2')
     const ext=gl.getExtension('WEBGL_lose_context')
     const s=a.draw('clean')
     gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),255),{once:true})
     ext.loseContext()
     return {tag:s.tag,pose:s.pose,n:s.recoveries}
   },cameras.switchbackC)
   await page.waitForFunction(n=>poolQA.state().recoveries>n&&!poolQA.state().lost,before.n,{timeout:28000})
   const after=await page.evaluate(()=>{
     const s=poolQA.draw('clean')
     return {tag:s.tag,pose:s.pose,n:s.recoveries,field:inspectLight()}
   })
   assert.equal(after.tag,before.tag);assert.deepEqual(after.pose,before.pose)
   assert(after.field.peak>.02&&after.field.dark<.07&&after.field.hot===0)
   output.recovery={before,after}
   console.log('WebGL context restored on',after.tag)
 }
 assert.deepEqual(faults,[])
 writeFileSync(out+'/summary.json',JSON.stringify(output,null,2))
}finally{await browser.close()}
