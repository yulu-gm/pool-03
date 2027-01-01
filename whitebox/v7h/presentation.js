import * as T from 'three'
import {floors,rooms} from './model.js'
import {createFigure} from './figure.js'
export const foam=rooms.foam
const V=T.Vector3
export function visitor(scene){
 const figure=createFigure()
 const mark=new T.Mesh(new T.RingGeometry(.52,.57,64),new T.MeshBasicMaterial({color:0xf27122,side:T.DoubleSide}))
 mark.rotation.x=-Math.PI/2
 const node=new T.Group()
 node.add(figure,mark)
 const body=new T.Group();scene.add(body);body.add(node)
 function align(f){
   body.rotation.y=f?.group.rotation.y||0
   body.scale.x=f?.group.scale.x||1
 }
 const places={L0:['desk',1,.8],'P−1':['sun',-9.35,2],'N+1':['post',0,0],'B−2':['bay',-1,.4],
  'H+2':['front',1,4.45],'00':['camera',1.62,2],M1:['foam',4.5,2.2],M2:['promenade',-16,0],'M−1':['market',-1,.1]}
 function preset(id,detail,anchor){
  if(!id){node.visible=false;return}
  const [key,dx,dz]=places[id],r=rooms[key]
  let x=r.x+dx,z=r.z+dz,a=-.86
  if(detail==='phase'){x=8.1;z=1.14;a=1.56}
  if(detail==='weight'){x=11;z=5.95;a=-1.57}
  if(detail==='room'){x=rooms.copy.x+1.8;z=rooms.copy.z+2.03;a=-1.9}
  if(detail==='drain'){x=rooms.lock.x+5.9;z=rooms.lock.z-1.24;a=-1.1}
  if(detail==='trace'){x=-7.99;z=.38;a=1.66}
  if(detail==='shutter'){x=-4.33;z=11.43;a=1.57}
  if(detail==='rear'){x=rooms.front.x+.6;z=16.6;a=-.33}
  if(anchor==='entry'){x=foam.x+15;z=foam.z-3.7;a=-1.3}
  if(anchor==='stairs'){x=foam.x-5.1;z=foam.z-7.3;a=.66}
  if(anchor==='bridge'){x=foam.x-9.37;z=foam.z-2.65;a=1.35}
  node.position.set(x,anchor==='bridge'?5.85:.051,z);figure.rotation.y=a
  mark.position.y=.01
  node.visible=true
 }
 // Raycast only on pointer release. Project onto the actual tread / floor, even
 // when it is a mezzanine, and reject walls, cabinets and low-clearance points.
 function place(ray,id){
  const hit=ray.intersectObject(floors[id].group,true).find(c=>{
    for(let o=c.object;o;o=o.parent)if(!o.visible)return false
    return c.object.isInstancedMesh
  })
  if(!hit||Math.abs(hit.face.normal.y)<.97)return false
  const {x,y,z}=floors[id].group.worldToLocal(hit.point.clone())
  if(!floors[id].list.some(r=>r.l<x&&x<r.right&&r.t<z&&z<r.b))return false
  const landings=[0,5.8,2.72,-2.13,-1.96]
  if(!landings.some(v=>Math.abs(y-v)<.18))return false
  node.position.set(x,Math.max(y+.022,Math.abs(y)<.18?.05:-10),z);return true
 }
 return {node,figure,preset,place,align}
}
export function effects(scene,key,hemi){
 const add=(color,d)=>{const p=new T.PointLight(color,0,d,1.74);scene.add(p);return p}
 const a=add(0xffffff,13),b=add(0xffffff,18),c=add(0xffffff,24)
 const h0=new T.Color(0xf4fbff),key0=new T.Color(0xfff8ef)
 const office=new T.Color(0x5895ad),atrium=new T.Color(0x648794)
 const day=new T.Color(0xe7ede9),night=new T.Color(0x223639)
 function lamp(l,x,y,z,color,v){
   l.position.set(x,y,z);l.color.setHex(color);l.intensity=v
 }
 return function update(id,current,mode,view,assembled){
  const atMall=id==='M1',atOffice=id==='L0'
  const power=mode==='mission'?0:atOffice?(current.phase||0):atMall?(current.weight||0):0
  const v=(atOffice?1:atMall?.93:0)*power
  key.color.copy(key0).lerp(atMall?new T.Color(0xa2d7e2):new T.Color(0x91bbc4),v)
  hemi.color.copy(h0).lerp(atMall?atrium:office,v)
  key.intensity=(assembled?2.33:2.10)*(1-v*(atOffice?.88:.76))
  hemi.intensity=(assembled?1.69:1.51)*(1-.51*v)
  if(atOffice){
    lamp(a,14.13,1.72,-2.17,0xff3419,13.2*v)
    lamp(b,7.75,2.6,1.1,0xb2e8ff,8.8*v)
    lamp(c,18,3.7,.3,0x8cc0cd,9.2*v)
  }else if(atMall){
    const {x,z}=foam
    lamp(a,x+16.6,2.7,z,0xff8033,8.25*v)
    lamp(b,x+11.3,4.3,z+3.8,0xc2eeff,14*v)
    lamp(c,x-2,6.2,z-2.2,0xaad9ff,64*v)
  }else a.intensity=b.intensity=c.intensity=0
  if(mode==='mission'){
     const {power,flicker,player,hunter}=current
     key.intensity=power?1.24:.79;hemi.intensity=power?1.22:.84
     key.color.setHex(power?0xeef6ec:0xb1d7f5);hemi.color.setHex(0xbed5e6)
     lamp(a,player.at[0],2.55,player.at[1],0xfcffd8,18*(1-.65*flicker))
     lamp(b,hunter.at[0],2.3,hunter.at[1],0xff542e,26+flicker*14)
     lamp(c,0,6,0,0xb0f3db,power?34:8)
  }
  scene.background=v>0?day.clone().lerp(night,Math.pow(v,.34)):null
  view.classList.toggle('nocturne',v>.32)
 }
}
