import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {rng,pi,side,up,out,paint} from '../craft/shop'
import {radius,top,foot,night} from './night'
import {oceanHeight as sea} from './apertures'
import {launch,berth} from './launch'
import {harbour} from './harbour'
import {landing,lightQuay,dolphinsAtWall} from './quay'
export {berth}
const dusk=(color:number,emit:number):Surface=>
  ({mat:'led',color,emit,density:0,circuit:9,shadow:false})
const weathered=(mat:Surface['mat'],color:number):Surface=>({...paint(mat,color,.654),density:3})
const jetty=weathered('paint',0x636d6a),tar=weathered('wood',0x554c43)
const timber=weathered('wood',0x80705c),truss=weathered('enamel',0x596564)
const salt=weathered('paint',0xb8baa9),rust=weathered('paint',0xb85137)
const red=dusk(0xff4c28,.818)

// Ocean, shore, moorings and ridges remain in world space. Only the
// sky cylinder and zenith cap follow the viewing and reflection origins.
function firmament(b:Kit){
  const position:number[]=[],uv:number[]=[],index:number[]=[]
  // Inward-facing custom cylinder. The upper cap closes the zenith even
  // when leaning over a low sill under the intrados.
  const n=136
  for(let i=0;i<=n;i++){
    const t=i/n,a=t*2*pi-pi
    const x=radius*Math.cos(a),z=radius*Math.sin(a)
    position.push(x,foot,z,x,top,z)
    uv.push(t,0,t,1)
    if(i<n){
      const v=2*i
      index.push(v,v+2,v+1,v+1,v+2,v+3)
    }
  }
  const sky=new T.BufferGeometry()
  sky.setAttribute('position',new T.Float32BufferAttribute(position,3))
  sky.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  sky.setIndex(index);sky.computeVertexNormals()
  b.mesh(sky,0,0,0,{mat:'sky',color:0xffffff,emit:.125,mark:night,circuit:9,density:0,shadow:false})
  b.mesh(new T.CircleGeometry(radius,96),0,top,0,{mat:'sky',color:0x0b1323,emit:.125,circuit:9,density:0,shadow:false},[pi/2,0,0])
  b.mesh(new T.CircleGeometry(radius+.061,136),0,sea,0,
    {mat:'water',color:0x315061,scale:3,emit:0,shadow:false,density:0},up)
}

// Two ridges at different distances. The moon path and the line off the
// stern of the moored boat remain open to sea. Lights follow the lower quay.
function coast(b:Kit){
  const rand=rng(56)
  const hill=(r:number,start:number,end:number,elevation:number,peak:number,shade:Surface)=>{
    const pos:number[]=[],tex:number[]=[],rgb:number[]=[],tris:number[]=[]
    const n=Math.ceil((end-start)*287)
    let jitter=0,grain=0
    for(let i=0;i<=n;i++){
      const t=i/n,theta=start+(end-start)*t
      jitter=.962*jitter+.181*(rand()-.48)
      grain=.36*grain+.183*(rand()-.519)
      const height=elevation+Math.sin(peak*t)*1.221+Math.sin(43*t)*.366+jitter+grain
      const h=.066+Math.max(0,height*Math.sin(pi*t)**.599)
      const x=r*Math.cos(theta),z=r*Math.sin(theta)
      // Far land receives the horizon radiance. Give separate atmospheric
      // bands to the cliff and its toe. Sampling a local light chart over
      // the bounding box of an 85 m arc would relay a shed's quay light
      // to the opposite side of the bay.
      const value=.807+.164*jitter+.243*grain+.063*Math.sin(theta*57)
      pos.push(x,sea-.106,z,x,sea+h,z)
      rgb.push(.428,.482,.56,value,value,value)
      tex.push(t,0,t,1)
      if(i<n){const k=i*2;tris.push(k,k+2,k+1,k+1,k+2,k+3)}
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    g.setIndex(tris);g.computeVertexNormals()
    b.mesh(g,0,0,0,shade)
  }
  hill(87.3,-1.93,-.782,5.149,14,dusk(0x415361,.108))
  hill(85.9,-.146,1.354,4.297,17,dusk(0x455568,.105))
  hill(86.2,1.754,3.45,5.612,15,dusk(0x415163,.103))
  hill(72.4,-1.785,-1.082,2.613,10,dusk(0x334554,.069))
  hill(70.8,.176,1.62,2.875,18,dusk(0x324553,.066))
  harbour(b)
}

// The older light is approached from the water. A short run
// of piles carries the supply line along its seaward edge. The riser at
// the last span feeds the isolator at the base of the light.
export function channelLight(b:Kit){
  b.group(47.5,0,-43.63,.34,k=>{
    const n=8,span=(n-1)*2.7+.785,random=rng(46304)
    k.light({x:1.734,y:6.792,z:1.923,w:15.353,d:6.891,normal:[0,-.94,-.338],
      transfer:true,id:'harbour:breakwater',color:0x91b5dd,circuit:9,power:4.001})
    k.box(0,-.493,0,span,.161,berth.pier,timber)
    for(const s of side){
      k.box(0,-.684,s*.897,span,.255,.22,jetty)
      k.box(0,-.527,s*1.117,span,.174,.122,tar)
      for(let i=0;i<n;i++){
        const u=2.7*(i-(n-1)*.5),z=s*1.017
        const h=.117+random()*.143-(i===4?.25:0)
        k.cyl(u,h*.5-1.002,z,.138,h+2.005,tar,9)
        k.cyl(u,h,z,.149,.093,(i+2*s)%5===0?truss:salt,9)
        k.cyl(u,-.624,z,.151,.153,jetty,9)
        if(i===n-1)continue
        k.rod(u,-1.784,z,u+2.7,-.683,z,.067,timber,6)
        if(s<0){
          k.rod(u,-.28,-.88,u+2.7,-.28,-.88,.052,truss,7)
          k.box(u,-.28,-.9,.16,.165,.118,jetty)
        }else if(i%2===0){
          k.cyl(u,-.842,1.211,.353,.194,jetty,12,out)
          k.cyl(u,-.842,1.31,.191,.039,tar,9,out)
        }
      }
    }
    // The feed turns across the last span into the service box.
    const x=7.596
    k.rod(x,-.28,-.88,x,-.28,-.24,.052,truss,7)
    k.box(x,-.201,-.418,.418,.424,.227,truss)
    k.box(x,-.146,-.538,.292,.195,.041,jetty)
    for(const s of side){
      k.cyl(x+s*.62,-.343,.274,.099,.14,rust,9)
      k.rod(x+s*.62,-.338,.274,x,1.397,0,.042,truss,7)
    }
    k.cyl(x,-.019,0,.29,.826,salt,11)
    k.cyl(x,.364,0,.319,.093,truss,11)
    k.cyl(x,1.256,0,.117,2.483,salt,12)
    for(const h of [.697,1.073,1.82,2.196])k.cyl(x,h,0,.127,.188,rust,12)
    k.cyl(x,2.333,0,.347,.078,jetty,12)
    k.cyl(x,2.423,0,.185,.135,truss,12)
    k.cyl(x,2.583,0,.147,.218,red,13)
    k.cyl(x,2.735,0,.188,.101,jetty,13)
    for(const s of side)k.cyl(x+s*.179,2.583,0,.016,.291,truss,6)
    k.cyl(x,2.836,0,.038,.16,truss,6)
    k.light({x,y:2.573,z:.163,normal:[0,-.141,1],color:0xff512d,w:.291,d:.212,
      circuit:9,id:'harbour:beacon',power:.036})
  })
}

function slip(b:Kit){
  const {x,z,yaw,offset:[along,out]}=berth
  b.group(x,0,z,yaw,k=>{
    landing(k)
    k.group(along,0,out,0,launch)
  })
  lightQuay(b)
}

export function horizon(b:Kit){
  firmament(b)
  coast(b)
  slip(b)
  channelLight(b)
  dolphinsAtWall(b)
}
