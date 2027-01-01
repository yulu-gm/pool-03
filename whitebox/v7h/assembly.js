import * as T from 'three'
import {floors,rooms,links,motion} from './model.js'
import {stairConnections} from './stairConnections.js'
import {mallConnections,safeWalk} from './mallConnections.js'

// Common coordinates in metres. Keep local north in plan views. In the
// building, the west entrance to 00 opens out of the rear of the hotel car.
export const datum={
 'H+2':[-39.5,8.85,2.7,2], 'N+1':[-43,4.30,0,1],L0:[-43,0,0,0],
 'P−1':[-43,-5.45,-14.4,-1], 'B−2':[-35,-11.65,1,-2], '00':[-40.0125,-16.2,38.06,-3],
 M2:[51.7,-5.85,-8.8,-1], M1:[47,-11.65,6.25,-2], 'M−1':[55.4,-16.20,10.25,-3]
}
export const datumY=(id,gap=0)=>datum[id][1]+datum[id][3]*gap
function orient(g,id,gap){
 const [x,,z]=datum[id]
 g.position.set(x,datumY(id,gap),z)
 g.rotation.y=id==='00'?-Math.PI/2:0
 g.scale.x=id==='P−1'||id==='H+2'?-1:1
 g.updateMatrix()
}
export function place(f,gap){orient(f.group,f.id,gap)}
const pose=id=>{const o=new T.Object3D();orient(o,id,0);return o.matrix}
export const threshold=d=>new T.Vector3(d.x,d.up||0,d.z).applyMatrix4(pose(d.f))
export const endpoint=d=>floors[d.f].group.localToWorld(new T.Vector3(d.x,1.1+(d.up||0),d.z))

function shaft(b,x,z,size,bottom,top){
 const edge=0x50716d,pit=bottom-.52
 for(const s of [-1,1]){
  const u=x+s*size
  for(const t of [-1,1]){
    b.box(u,(pit+top)/2+1.29,z+size*t,.124,top-pit+2.58,.124,edge)
    b.box(u,pit+.11,z+size*t,.23,.22,.23,0x7ba393)
  }
  b.box(u,(bottom+top)/2+1.29,z,.105,top-bottom+2.58,.14,0xabbdbc)
  for(let y=bottom+1.21;y<top+2.5;y+=2.25)b.box(u,y,z,.11,.085,size*2,edge)
  // Place the cable and its brackets in side channels, outside both the
  // travelling cab and the through aisle. Neither line traverses the car.
  const cableX=u+s*.127
  b.rod(cableX,bottom+.12,z,cableX,top+2.51,z,.028,edge)
  for(const y of [bottom+.12,top+2.51])b.box(u+s*.077,y,z,.173,.064,.107,edge)
 }
 b.box(x,pit-.165,z,size*2,.33,size*2,0x9ea9a6)
 b.box(x,top+2.65,z,size*2+.1,.18,size*2+.1,0x78948e)
}
export const routes={}
const api={add(tag,path,build){
 const pair=links.find(l=>l.tag===tag)
 routes[tag]={...pair,path,build}
}}
stairConnections(api)
mallConnections(api)
const B=[[-53.4,-2.755,-31.68],[-53.4,-2.755,-33.22],[-54.6,-2.755,-33.22],[-59.4,0,-33.22],[-64.3,0,-33.22],[-64.3,0,-15.6]]
api.add('B',B,b=>safeWalk(b,B))
api.add('H',[[-41.25,8.85,18.1],[-41.25,8.85,20.33],[-41.25,-16.20,20.33],[-41.25,-16.20,22.46]],b=>{
 shaft(b,-41.25,20.33,2.13,-16.20,8.85)
 // Hotel side has its own sill and sliding car doors in rooms.js. The
 // opposite sill meets the travelling rear threshold exactly at z=22.18.
 b.box(-41.25,-16.32,22.32,2.6,.24,.28,0x72908e)
})
const J=[[-9.2,-11.65,12.2],[6.05,-11.65,12.2]]
api.add('J',J,b=>safeWalk(b,J))
export const routeTitles={A:'西梯',B:'高台回廊',C:'检修梯 · 车库',D:'检修梯 · 北楼',E:'后梯',F:'南梯',H:'贯通电梯',J:'卸货连廊',K:'喷泉厅扶梯',L:'影院东梯',M:'商街西梯',N:'百货双扶梯'}

const V=T.Vector3,Y=new V(0,1,0)
const cube=new T.BoxGeometry(),post=new T.CylinderGeometry(1,1,1,8)
const material=new T.MeshStandardMaterial({roughness:.78})
function buildGroup(items){
 const g=new T.Group()
 for(const shape of [cube,post]){
  const rows=items.filter(i=>i.shape===shape)
  if(!rows.length)continue
  const mesh=new T.InstancedMesh(shape,material,rows.length)
  for(const [i,r] of rows.entries()){
   mesh.setMatrixAt(i,r.matrix);mesh.setColorAt(i,new T.Color(r.col))
  }
  mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)
 }
 return g
}
function collect(spec){
 const items=[]
 function put(shape,x,y,z,w,h,d,q,col=0xf3f2ed){
   const center=new V(x,y,z)
   const matrix=new T.Matrix4().compose(center,q,new V(w,h,d))
   items.push({shape,matrix,center,col})
 }
 spec.build({
  box:(x,y,z,w,h,d,col,yaw=0)=>put(cube,x,y,z,w,h,d,new T.Quaternion().setFromAxisAngle(Y,yaw),col),
  rod(x,y,z,u,v,t,r,col){
    const dir=new V(u-x,v-y,t-z)
    put(post,(x+u)*.5,(y+v)*.5,(z+t)*.5,r,dir.length(),r,new T.Quaternion().setFromUnitVectors(Y,dir.normalize()),col)
  }
 })
 return items
}
import {landingCut} from './landingCut.js'
export function connect(scene,insert){
 const pieces={}
 for(const spec of Object.values(routes)){
   const {a,b,tag,path}=spec
   const objects=collect(spec),full=buildGroup(objects)
   full.name='core-'+tag;scene.add(full)
   const bottom=datum[a.f][1]<datum[b.f][1]?a:b,upper=bottom===a?b:a
   const endPoint=tag==='K'||tag==='N'?new V(...spec.path[2]):threshold(upper)
   const wire=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V(0,1,0)]),new T.LineDashedMaterial({color:0x538974,dashSize:.047,gapSize:.032}))
   wire.computeLineDistances();scene.add(wire)
   // Each plan carries its own landing, including the turn down into a
   // flight. These are slices of the assembled mesh, never a second stair.
   const ends=[a,b].map(d=>{
     const p=threshold(d)
     const stub=buildGroup(landingCut(spec,d,p,objects))
     if(insert&&d===upper&&(tag==='K'||tag==='N'))stub.add(insert(tag))
     stub.name='landing-'+tag+'-'+d.f
     stub.matrixAutoUpdate=false;scene.add(stub)
     return {d,stub}
   })
   pieces[tag]={bottom,upper,full,wire,endPoint,ends}
 }
 function update(active,gap,tag='',single='',plan=false){
   for(const [k,{bottom,upper,full,wire,endPoint,ends}] of Object.entries(pieces)){
    const lowerUp=floors[bottom.f].group.visible,upperUp=floors[upper.f].group.visible
    const both=lowerUp&&upperUp
    full.visible=tag?k===tag||tag==='CD'&&(k==='C'||k==='D'):active&&both
    const dy=tag?0:gap*datum[bottom.f][3],delta=gap*(datum[upper.f][3]-datum[bottom.f][3])
    full.position.y=dy
    if(k==='K')for(const mesh of floors.M1.group.getObjectByName('foam').children)
      if(mesh.userData.gallery)mesh.position.y=active&&both&&!tag?delta:0
    wire.visible=active&&both&&!tag&&delta>.02
    wire.position.copy(endPoint);wire.position.y+=dy;wire.scale.y=delta
    for(const {d,stub} of ends){
     const f=floors[d.f]
     stub.visible=!tag&&f.group.visible&&(single===d.f||plan||active&&(!both||delta>.02&&d===upper&&k!=='K'&&k!=='N'))
     if(!stub.visible)continue
     // Switching from stack to plan changes the local pose before the next render.
     f.group.updateMatrix()
     stub.matrix.multiplyMatrices(f.group.matrix,pose(d.f).invert())
     stub.matrixWorldNeedsUpdate=true
    }
   }
 }
 // y is the reference elevation at the traveller’s feet.
 update.cabin=(tag,y)=>{
   const lift=pieces[tag]
   const rise=y-datum[lift.upper.f][1]
   if(tag==='H'){
     motion('ride-H',rise)
     const gap=y-datum[lift.bottom.f][1]
     motion('rear',T.MathUtils.smoothstep(.5-gap,0,.5))
   }
 }
 update.parts=pieces
 return update
}
