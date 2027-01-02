import * as T from 'three'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import { waters } from './data'
import { hand, fingers } from './hand'
import { head } from './head'
import { shade } from './shade'

// Retain one staged result until the next measurement. Browser loading can
// split the two CPU jobs over frames. Tests and the baker remain synchronous.
let face:ReturnType<typeof head>|undefined,arm:T.BufferGeometry|undefined
let cycle=0
const next=()=>new Promise<void>(done=>typeof requestAnimationFrame==='function'
  ? requestAnimationFrame(()=>done()) : setTimeout(done,0))
export async function prepare(){
  const id=++cycle
  await next()
  if(id!==cycle)return
  face??=head()
  await next()
  if(id!==cycle)return
  arm??=hand()
  await next()
  if(id!==cycle)return
  shade(face.skin);shade(face.crown);shade(arm)
  await next()
}
export function clear(){
  cycle++
  face=undefined;arm=undefined
}
const PI=Math.PI,V=T.Vector3
const rock:Surface={mat:'plaster',color:0xcac8b3,rough:.789,density:5,scale:1.03}
const worn:Surface={...rock,color:0x898673,rough:.904,density:4}
const bottom=waters.abyss.bottom

// Fit stepped sections to both sides of the turned head. Account for the
// inclined jaw and nose, including near-frontal close swims.
function skinBlocks(b:Kit,g:T.BufferGeometry){
  const p=g.getAttribute('position')
  const slices=new Map<number,{x0:number;x1:number;y:number;z:number}>()
  const h=.93,d=.91
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),iy=Math.floor(p.getY(j)/h),iz=Math.floor(p.getZ(j)/d)
    const id=iy*64+iz,cell=slices.get(id)
    if(cell){cell.x0=Math.min(cell.x0,x);cell.x1=Math.max(cell.x1,x)}
    else slices.set(id,{x0:x,x1:x,y:h*(iy+.5),z:d*(iz+.5)})
  }
  for(const {x0,x1,y,z} of slices.values())
    b.block((x1+x0)/2,y,z,x1-x0+.08,h,d,'effigy-head')
}

export function effigy(b:Kit){
 const {skin,crown}=face??head(),sculpture=arm??hand()
 clear()
 const mesh=(g:T.BufferGeometry,c:Surface)=>b.mesh(g,0,0,0,c)
 mesh(shade(skin),rock)
 mesh(shade(crown),worn)
 mesh(shade(sculpture),rock)
 // Smaller, fully enclosed occluders let the face and fingers get side
 // light without allowing the arm's rectangular bounds to block the bay.
 const occluder={...worn,density:1,bakeOnly:true}
 b.box(-2.54,-6.21,-4.41,4.66,5.973,4.35,occluder,.23)
 b.box(4.61,-13.55,-3.81,2.866,14.341,2.41,occluder,[.357,0,-.158])
 b.box(5.686,-4.701,-.855,2.31,2.17,1.394,occluder)
 const post=(a:XYZ,b:XYZ,r:number,c:Surface,end=r,sides=10)=>{
   const from=new V(...a),to=new V(...b),delta=to.clone().sub(from)
   const tall=delta.length()>3
   // Give long shafts enough receivers to show the intervening pools of
   // light. The moulding still follows the tilted line of each V7H flute.
   const rings=tall?8:1
   const shape=new T.CylinderGeometry(end,r,delta.length(),sides,rings)
   if(tall&&sides===9){
     const p=shape.attributes.position
     const rgb=new T.BufferAttribute(new Float32Array(3*p.count),3)
     for(let j=0;j<p.count;j++){
       const h=p.getY(j),i=j%10
       const phi=Math.atan2(p.getX(j),p.getZ(j))
       const patch=.045*Math.sin(h*3.24+a[0]*17.093)+.081*Math.cos(phi*3+h*3.17+a[2])
       const edge=j<10?.067*Math.cos(phi*5.93+b[0]*22.72):0
       if(j<10)p.setY(j,h+edge)
       const scale=.861+patch-.182*Number(j<10&&i>3&&i<7)
       rgb.setXYZ(j,scale*.978,scale,scale*.94)
     }
     // Move the end-cap rim onto the same fractured edge.
     const cap=(rings+1)*(sides+1)+sides
     for(let j=0;j<=sides;j++)p.setY(cap+j,p.getY(j))
     shape.setAttribute('color',rgb)
     shape.computeVertexNormals()
   }
   shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),delta.normalize()))
   mesh(shape.translate(...from.lerp(to,.5).toArray()),r>1.47?{...c,shadow:true}:c)
 }
 // Broken, encrusted support. The chipped ends are irregular at the collar,
 // while both surviving drums remain concentric with the V7H foundation.
 for(let i=0;i<19;i++){
   const a=2*PI*i/19,w=2.97+.19*Math.sin(i*21.8)
   const fracture=.19*Math.sin(i*5+2.7)+.13*Math.sin(i*7.1+9.9)
   const top=-9.73+fracture-(i===5||i===13?.57:0)
   post([-2.52+w*Math.cos(a),-24.2,-5.08+w*Math.sin(a)],[-2.54+2.4*Math.cos(a),top,-5.15+2.27*Math.sin(a)],.49,rock,.412,9)
 }
 post([-2.53,-24,-5.13],[-2.53,-8.52,-5.13],2.71,worn,2.36,25)
 // The four head courses previously ended 18 mm short of each other.
 // Use the exact course pitch and a recessed, load-bearing bed joint.
 // Both parts continue into the fluted columns and the existing slab.
 for(const [x,z,base,steps,pitch,taper] of [[-2.52,-5.2,5,4,.46,.345],[3,-5.3,4,3,.48,.37]]){
   for(let i=0;i<steps;i++){
     const y=-24.24+i*pitch,r=base-i*taper
     if(i)post([x,y-.019,z],[x,y,z],r-.035,worn,r-.035,12)
     post([x,y,z],[x,y+pitch-.019,z],r,rock,r-.013,12)
   }
 }
 for(let i=0;i<36;i++){
    const a=i*2.41,r=4.4+Math.sin(i*23.13)*2.2
    const debris=new T.DodecahedronGeometry(.19+.073*(i%8))
      .scale(1,.53,1.29).rotateY(i).rotateX(.31*Math.sin(i*13.421))
    // The minima differ after both cutting and rotating the fragments.
    // Set each one into the silt; a common centre used to suspend the
    // smallest pieces above the tiles and bury the largest.
    debris.computeBoundingBox()
    const low=debris.boundingBox!.min.y
    const y=bottom-low-.037
    mesh(debris.translate(1.64+Math.sin(a)*r,y,-3.45+Math.cos(a)*r),rock)
 }

 // Preserve the swimmable opening between the two stone pedestals.
 function mass(x:number,low:number,top:number,z:number,rx:number,rz=rx){
   for(const j of [-1,0,1]){
     const w=j===0?2:.975
     b.block(x,(top+low)/2,z+j*rz*.697,w*rx,top-low,rz*(j===0?1.02:.506),'effigy')
   }
 }
 mass(-2.52,bottom,-22.33,-5.2,4.88)
 mass(-2.52,-22.33,-9.54,-5.13,3.31)
 skinBlocks(b,skin)
 mass(3,bottom,-22.79,-5.3,3.98)
 mass(3.61,-22.79,-16.67,-5.1,2.96)
 mass(4.36,-16.67,-10.63,-3.49,2.58)
 mass(5.04,-10.63,-6.3,-1.97,2.13,2.55)
 mass(5.58,-6.3,-3.41,-.866,1.986,1.51)
 for(const s of fingers)for(let i=1;i<s.length;i++){
   const a=s[i-1],c=s[i]
   const d=.83-.048*i
   b.block((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,
     d+Math.abs(a[0]-c[0]),d+Math.abs(a[1]-c[1]),d+Math.abs(a[2]-c[2]),'effigy-finger')
 }
}
