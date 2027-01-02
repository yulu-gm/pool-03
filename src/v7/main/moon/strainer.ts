import * as T from 'three'
import type { Kit } from '../../shared/kit'
import {api,paint,pi,side,small,turned} from '../craft/shop'
import {moonBasin} from './apertures'
import {seat,sockets} from './bed'

const inox=paint('steel',0x9cabad,.31)
const recess=small(paint('rubber',0x242f2b))
const cast=paint('steel',0x657773,.418)

// Four corners fit the four surrounding tile ends without T-junctions.
// The flange descends into the casting and the throat below the grating.
function frame(){
  const p:number[]=[],uv:number[]=[],indices:number[]=[]
  function vertex(x:number,y:number,z:number){
    p.push(x,y,z);uv.push(x/.452+.5,.5-z/.452)
  }
  for(const [x,z] of [[1,1],[1,-1],[-1,-1],[-1,1]])vertex(x*seat,0,z*seat)
  const n=40
  for(let i=0;i<n;i++){
    const a=pi/4+i*2*pi/n
    vertex(.203*Math.sin(a),.006,.203*Math.cos(a))
  }
  for(let k=0;k<4;k++){
    const other=(k+1)%4
    indices.push(k,other,4+k*10+5)
    for(let i=0;i<10;i++){
      const j=10*k+i
      indices.push(i<5?k:other,4+(j+1)%40,4+j)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  g.userData.lightFace=2
  return g
}

export function strainers(b:Kit){
  const {l,r,bottom}=moonBasin
  for(const [index,z]of sockets.entries())b.group((l+r)/2,bottom,z,0,k=>{
    k.mesh(frame(),0,0,0,cast)
    // The formed rim is a continuous skin. Its inner return hides the
    // cut ends of the cross bars and their concealed longitudinal seats.
    turned(k,[0,0,0],[[.204,.0052],[.201,.009],[.197,.011],[.189,.011],[.185,.009],[.182,.005],[.182,-.063]],inox,40)
    k.cyl(0,-.062,0,.193,.009,recess,40)
    for(const s of side){
      k.box(s*.084,-.018,0,.012,.028,.33,cast)
      for(const t of side){
        const x=s*.18,v=t*.18
        k.cyl(x,.006,v,.015,.009,recess,16)
        k.cyl(x,.01,v,.012,.004,small(api.steel),16)
        k.box(x,.0123,v,.02,.0011,.0023,small(api.ink),index*1.99+s*t*.52+s)
      }
    }
    for(let i=-8;i<=8;i++){
      const z=.0208*i,w=Math.sqrt(.186**2-z*z)
      k.box(0,.0019,z,2*w,.012,.0103,{...inox,bevel:.0023,shadow:false})
    }
  })
}
