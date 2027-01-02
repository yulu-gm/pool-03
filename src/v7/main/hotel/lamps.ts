import * as T from 'three'
import type { Kit, Surface } from '../../shared/kit'
import { wallLamp,opal } from '../../../lampProfile'
import { graphic } from '../../../print'
import { api as a, pi, up, out, side, paint, small, turned, ring, skin, tube, screw } from '../craft/shop'

export const bronze=paint('brass',0x9a6633,.36)
export const gold=paint('brass',0xd09a51,.25)
export const walnut=paint('wood',0x60453b,.45)
export const cherry=paint('wood',0x735441,.38)
export const dark=paint('wood',0x412e27,.47)
export const pearl=paint('marble',0xc8c1ad,.31)
export const brocade=paint('wallpaper',0xc4baa8,.79)
export const warm=0xffe2b6
const {projection,lift,hem,taper,height,bulbOffset}=wallLamp
const folds=48
const cotton=graphic('H-pleats',folds*8,144,(g,w,h)=>{
  // Back-light depends on distance to the bulb, the taper of the panel
  // and angle of incidence. Store the transmission in the shared atlas,
  // so mip filtering averages the 48 folds down the corridor.
  const pixels=g.createImageData(w,h),d=pixels.data
  let seed=1151
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const threads=Array.from({length:w},random),slub=Array.from({length:folds},random)
  for(let j=0;j<h;j++){
    const t=1-(j+.5)/h,r=hem*(1-t*(1-taper)),v=height*(t-.5)-bulbOffset
    const roll=(r+(hem*(1-taper)/height)*v)/Math.pow(r*r+v*v+.0019,1.5)
    const fade=Math.sqrt(.19+.0117*roll)
    const weft=.963+.047*random()
    for(let i=0;i<w;i++){
      const uv=(i+.5)/w,cycle=uv*folds,n=Math.floor(cycle),theta=cycle*2*pi
      const hemDist=Math.min(j,h-1-j)
      const bias=1+.13*Math.cos(theta)+.045*Math.sin(2*theta)+.06*(slub[n]-.5)
      const foldsDarkened=1-.064*(Math.abs(cycle%8-4)<.15?1:0)
      const seam=Math.abs(i-.283*w)<1.56?.79:1
      const band=hemDist<4?.645:hemDist===6?.716:1
      const stain=.823+.169*threads[i]+.092*random()
      const light=Math.min(1,fade*bias*weft*foldsDarkened*seam*band*stain)
      const u=4*(j*w+i)
      d[u]=255*light;d[u+1]=(235+11*t)*light;d[u+2]=(196+22*t)*light;d[u+3]=255
    }
  }
  // putImageData bypasses the atlas transform. Copy the sample through
  // drawImage so it follows both the offset and low-tier scale.
  const cloth=document.createElement('canvas')
  cloth.width=w;cloth.height=h
  cloth.getContext('2d')!.putImageData(pixels,0,0)
  g.drawImage(cloth,0,0)
})

// Use the V6.3 pattern, including a separate cotton lining, framed here
// in metres rather than through a non-uniform transform on the light.
function shadeCloth(inner:boolean){
  const Y=[0,.043,.52,.957,1],n=folds*2
  const g=new T.CylinderGeometry(1,1,1,n,Y.length-1,true)
  const p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){
    const j=i%(n+1),y=Y[Y.length-1-Math.floor(i/(n+1))],theta=pi*j/folds
    const depth=inner?.0033:.021
    const pull=Math.min(1,y*14,(1-y)*14)
    const tapering=hem*(1-y*(1-taper))
    const ripple=Math.sin(pi*y)*(.008*Math.cos(7*theta)+.006*Math.cos(3*theta))
    const r=tapering*((inner?.942:.9795)+depth*(j%2?-1:1)*pull+ripple)
    p.setXYZ(i,r*Math.sin(theta),(y-.5)*height,r*Math.cos(theta))
    uv.setXY(i,j/n,y)
  }
  if(inner){
    const ix=g.index!
    for(let i=0;i<ix.count;i+=3){
      const u=ix.getX(i+1)
      ix.setX(i+1,ix.getX(i+2));ix.setX(i+2,u)
    }
  }
  g.computeVertexNormals()
  return g
}
const shade=shadeCloth(false),lining=shadeCloth(true)
const cottonOuter:Surface={mat:'fabric',color:0xffefd7,emit:1.48,rough:.87,mark:cotton,shadow:false}
const cottonInside:Surface={mat:'fabric',color:0xffd291,emit:1.45,rough:.84,shadow:false}
function canopy(b:Kit,power:number){
  const lamp=power>0
  b.mesh(shade,0,0,0,lamp?cottonOuter:{...cottonOuter,emit:0})
  b.mesh(lining,0,0,0,lamp?cottonInside:{...cottonInside,emit:0})
  for(const s of side){
    const r=hem*(s===1?taper:1)*.965
    ring(b,[0,s*height*.5,0],r,.0048,bronze,up,42)
    ring(b,[0,s*(height*.5-.006),0],r-s*.002,.0024,gold,up,42)
  }
  for(let j=0;j<3;j++){
    const t=2*pi*j/3+.27
    b.rod(0,.101,0,.078*Math.sin(t),.115,.078*Math.cos(t),.0023,small(bronze),6)
  }
  // Wire harp and top spider close the load path to the socket.
  for(const s of side)tube(b,[[s*.019,-.084,0],[s*.052,-.058,0],[s*.058,.025,0],
    [s*.039,.086,0],[s*.007,.102,0]],.0024,small(bronze),9,5)
  b.cyl(0,.103,0,.009,.017,small(bronze),12)
  b.cyl(0,.113,0,.005,.009,small(gold),8)
  b.cyl(0,-.077,0,.023,.06,small(bronze),18)
  b.cyl(0,-.044,0,.014,.037,small(a.iron),15)
  b.ball(0,bulbOffset,0,.041,{mat:'led',color:0xffdc9e,emit:lamp?5.7:0},16)
  if(!lamp)return
  // Two exits reproduce the upward and downward lobes on the wall. The
  // small exit source is deliberately closer to the wall than the bulb.
  b.light({x:0,y:.108,z:-.011,w:.144,d:.144,normal:[0,1,0],power:power*.044,color:0xffdbac})
  b.light({x:0,y:-.108,z:0,w:.237,d:.237,power:power*.057,color:0xffd9ab})
}
export function sconce(b:Kit,x:number,y:number,z:number,angle=0,power=1){
  b.group(x,y,z,angle,k=>{
    const base:Surface={...bronze,color:0x805934,rough:.365,reflectShade:!!power,density:34}
    const polished:Surface={...base,color:0xc99455,rough:.242,density:46}
    const arm:Surface={...polished,rough:.254,density:9,shadow:undefined}
    // Stepped escutcheon is machined on an ellipse. It carries the
    // threaded loop arm. The anchor screws seat outside the return.
    skin(k,[0,0,0],[[.205,.363,.102,0],[.217,.373,.108,.006],[.215,.376,.107,.016],
      [.204,.36,.102,.023],[.177,.342,.088,.027]],base,0,9)
    skin(k,[0,0,.027],[[.175,.34,.087,0],[.16,.321,.079,.009],[.149,.311,.074,.014]],polished,0,8)
    for(const s of side){
      ring(k,[0,s*.138,.042],.007,.0015,base,0,12)
      screw(k,0,s*.138,.043,.0059,arm)
    }
    tube(k,[[0,-.047,.032],[0,-.031,.083],[0,-.099,.164],[0,-.119,.211],[0,-.101,projection],
      [0,-.056,projection]],.012,arm,23,12)
    k.cyl(0,-.046,.055,.027,.034,arm,22,out)
    for(const z of [.045,.067])ring(k,[0,-.046,z],.026,.0029,arm,0)
    k.cyl(0,-.046,.074,.019,.009,base,17,out)
    turned(k,[0,-.115,projection],[[0,0],[.011,.008],[.014,.024],[.009,.044],
      [.018,.052],[.032,.062],[.038,.077],[.023,.092],[.021,.121]],arm,24)
    k.group(0,lift,projection,0,q=>canopy(q,power))
    if(power)k.light({id:'shade',x:0,y:lift,z:projection,w:.18,d:.22,normal:[0,0,-1],
      power:.0091*power,color:0xffdea8})
  })
}
export function tableLamp(k:Kit,x:number,y:number,z:number,power=1){
  k.group(x,y,z,0,b=>{
    turned(b,[0,0,0],[[0,0],[.116,0],[.126,.008],[.12,.019],[.094,.032],[.078,.047],
      [.042,.053],[.025,.075],[.015,.086],[.013,.238],[.024,.257],[.016,.286],[0,.297]],bronze,23)
    ring(b,[0,.023,0],.111,.0038,gold)
    b.group(0,.407,0,0,q=>canopy(q,power))
    b.cyl(0,.373,0,.005,.331,small(bronze),9)
    b.ball(0,.537,0,.012,gold,9)
  })
}
// V6 pressed-opal section. Retaining rim, spindle, three clips, a rolled
// crown and an opaque cap around the threaded centre of the diffuser.
const bowl=(()=>{
  const g=new T.LatheGeometry(opal.map(([x,y])=>new T.Vector2(x*.82,y*.82)),44)
  const a=g.attributes.position,c=[]
  for(let j=0;j<a.count;j++){
    const x=a.getX(j),z=a.getZ(j),r=Math.hypot(x,z)/.2255,angle=Math.atan2(z,x)
    const lip=T.MathUtils.smoothstep(r,.804,1)
    const filament=.751+.215*Math.exp(-((r-.38)**2)/.13)+.019*Math.cos(26*angle)*r
    const post=Math.max(0,Math.cos(3*angle))**24
    const glow=filament*(1-.43*lip)*(1-.25*post*r*r)*(.76+.24*T.MathUtils.smoothstep(r,.18,.34))
    c.push(glow,glow*(.986-.095*lip),glow*(.967-.155*lip))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return g
})()
export function pendant(b:Kit,x:number,z:number,H:number,stem:number,power:number,tint=warm){
  const y=H-stem
  turned(b,[x,H,z],[[.025,-.076],[.042,-.060],[.052,-.036],[.099,-.025],[.121,-.019],[.121,0]],bronze,20)
  b.cyl(x,H-.006,z,.124,.011,gold,24)
  b.cyl(x,y+(stem-.029)*.5,z,.013,stem-.103,gold,13)
  b.cyl(x,y+.047,z,.019,.067,bronze,12)
  b.cyl(x,y+.059,z,.023,.013,gold,14)
  turned(b,[x,y,z],[[.228,-.141],[.235,-.132],[.231,-.111],[.206,-.087],[.108,-.067],
    [.087,-.032],[.071,-.024],[.061,.011],[.047,.017],[.027,.029],[.018,.031]],bronze,28)
  ring(b,[x,y-.111,z],.228,.0044,gold,up,34)
  b.mesh(bowl,x,y,z,{mat:'lamp',color:tint,emit:power?.44+.58*power:0,shadow:false})
  ring(b,[x,y-.139,z],.224,.0065,bronze,up,36)
  ring(b,[x,y-.203,z],.138,.0024,small(gold),up,36)
  b.cyl(x,y-.229,z,.045,.012,bronze,20)
  b.cyl(x,y-.237,z,.031,.009,gold,18)
  b.ball(x,y-.246,z,.016,bronze,12)
  for(let i=0;i<3;i++){
    const t=i*2*pi/3,dx=Math.cos(t),dz=Math.sin(t)
    b.rod(x+.231*dx,y-.131,z+.231*dz,x+.19*dx,y-.19,z+.19*dz,.0042,small(bronze),7)
    b.ball(x+.19*dx,y-.19,z+.19*dz,.0078,small(gold),8)
  }
  if(power)b.light({x,y:y-.182,z,w:.421,d:.421,color:tint,power})
}
