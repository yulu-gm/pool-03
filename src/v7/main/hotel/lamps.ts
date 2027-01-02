import * as T from 'three'
import type { Kit, Surface } from '../../shared/kit'
import { wallLamp,opal } from '../../../lampProfile'
import { graphic } from '../../../print'
import { api as a, pi, up, out, side, paint, small, turned, ring, tube, screw } from '../craft/shop'

export const bronze=paint('brass',0x9a6633,.36)
export const gold=paint('brass',0xd09a51,.25)
export const walnut=paint('wood',0x60453b,.45)
export const cherry=paint('wood',0x735441,.38)
export const dark=paint('wood',0x412e27,.47)
export const pearl=paint('marble',0xc8c1ad,.31)
export const brocade=paint('wallpaper',0xc4baa8,.79)
export const warm=0xffe2b6
const {projection,lift,hem,taper,height,bulbOffset,bulbWidth,bulbHeight}=wallLamp
const bulbRadius=hem*bulbWidth,bulbLength=height*bulbHeight
const photometry={distribution:'pleated',pleatSection:[hem,hem*taper,height,bulbOffset,bulbRadius,bulbLength]} as const
const glass=new T.SphereGeometry(1,16,10).scale(bulbRadius,bulbLength,bulbRadius)
const hoop=.0058,centre=(radius:number)=>radius*.965,clearance=(radius:number)=>centre(radius)-hoop
const folds=48
const cottonWeave=(lit:boolean)=>graphic(lit?'H-pleats':'H-muslin',folds*(lit?8:4),lit?144:72,(g,w,h)=>{
  // Back-light depends on distance to the bulb, the taper of the panel
  // and angle of incidence. Store the transmission in the shared atlas,
  // so mip filtering averages the 48 folds down the corridor.
  const pixels=g.createImageData(w,h),d=pixels.data
  let seed=1151
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const threads=Array.from({length:w},random),slub=Array.from({length:folds},random)
  const warp=Array.from({length:folds},random)
  for(let j=0;j<h;j++){
    const t=1-(j+.5)/h,r=hem*(1-t*(1-taper)),v=height*(t-.5)-bulbOffset
    const roll=(r+(hem*(1-taper)/height)*v)/Math.pow(r*r+v*v+.0019,1.5)
    const squeeze=T.MathUtils.smoothstep(t,.31,.75)
    const fade=lit?Math.sqrt(.272+.00768*roll)*(1-.282*squeeze):.792
    const weft=.973+.042*random(),pull=.033*Math.sin(pi*t)
    const edge=Math.min(t,1-t)
    const tape=edge<.041?.727:Math.abs(edge-.047)<.004?.754:1
    for(let i=0;i<w;i++){
      const uv=(i+.5)/w,cycle=uv*folds,n=Math.floor(cycle)
      const theta=2*pi*(cycle+pull*(warp[n]-.5)+.01*(threads[i]-.5))
      // Each pleat doubles back into its valley. At the narrow crown,
      // more of each repeat is covered by the second layer of fabric.
      const rib=Math.cos(theta)+.188*Math.sin(2*theta)
      const bias=1+(lit?.227+.236*squeeze:.091)*rib+(lit?.137:.052)*(slub[n]-.5)
      const web=1-.092*(Math.abs(cycle%8-4)<.15?1:0)
      const seam=Math.abs(i-.283*w)<1.56?.773:1
      const stain=.844+.16*threads[i]+.068*random()
      const light=Math.min(1,fade*bias*weft*web*seam*tape*stain)
      const u=4*(j*w+i)
      d[u]=255*light;d[u+1]=(lit?233+5*t:244)*light;d[u+2]=(lit?183+12*t:224)*light;d[u+3]=255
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
// The inner panel and unpowered lamps show the weave without a bulb hotspot.
const cotton=cottonWeave(true),muslin=cottonWeave(false)
const cottonOuter:Surface={mat:'fabric',color:0xffefd7,emit:1.48,rough:.87,mark:cotton,shadow:false}
const cottonInside:Surface={mat:'fabric',color:0xffd291,emit:2.12,rough:.84,shadow:false,mark:muslin,scale:.42}
const rolled=side.map(s=>new T.TorusGeometry(centre(hem*(s>0?taper:1)),hoop,6,folds))
function canopy(b:Kit,power:number,wall=false){
  const lamp=power>0
  const dim=wall&&power<.7?power/.7:1
  b.mesh(shade,0,0,0,lamp?{...cottonOuter,emit:1.48*dim}:{...cottonOuter,emit:0,mark:muslin})
  b.mesh(lining,0,0,0,{...cottonInside,emit:lamp?2.12*dim:0})
  // A single rolled binding captures both edges. Its inner radius is
  // the exact aperture used for rays, and every segment seats a pleat.
  for(const [i,s] of side.entries())b.mesh(rolled[i],0,s*height*.5,0,small(bronze),up)
  const wire:Surface={...bronze,density:0}
  for(let j=0;j<3;j++){
    const t=2*pi*j/3+.27
    b.rod(0,.101,0,.078*Math.sin(t),.115,.078*Math.cos(t),.0023,wire,6)
  }
  // Wire harp and top spider close the load path to the socket. Include
  // them as blockers, right up to the glass on each aperture ray.
  for(const s of side)tube(b,[[s*.019,-.084,0],[s*.052,-.058,0],[s*.058,.025,0],
    [s*.039,.086,0],[s*.007,.102,0]],.0024,wire,9,5)
  b.cyl(0,.103,0,.009,.017,wire,12)
  b.cyl(0,.117,0,.006,.011,small(gold),10)
  b.cyl(0,-.079,0,.023,.06,wire,18)
  b.cyl(0,-.049,0,.018,.021,{...a.iron,density:0},16)
  b.mesh(glass,0,bulbOffset,0,{mat:'led',color:0xffdc9e,emit:lamp?4.8*dim:0})
  if(!lamp)return
  if(wall){
    for(const sign of side){
      const width=2*clearance(hem*(sign>0?taper:1))
      b.light({...photometry,x:0,y:sign*height*.5,z:0,w:width,d:width,normal:[0,sign,0],
        power:power*.094,color:0xffd8a3})
    }
    b.light({...photometry,id:'shade',x:0,y:0,z:0,w:.18,d:height,normal:[0,0,-1],
      power:.026*power,color:0xffd79c})
    return
  }
  // Table lamps retain their broad two-sided exit approximation.
  b.light({x:0,y:.108,z:-.011,w:.144,d:.144,normal:[0,1,0],power:power*.044,color:0xffdbac})
  b.light({x:0,y:-.108,z:0,w:.237,d:.237,power:power*.057,color:0xffd9ab})
}
// Pressed outer bead, turned-in shoulder and centre dish. The front of
// the dish meets the nut, with both mounting screws inside the flat.
function oval(rows:number[][]){
  return new T.LatheGeometry(rows.map(([r,z])=>new T.Vector2(r,z)),40).scale(1,1,1.73)
}
const escutcheon=oval([[.098,0],[.104,.002],[.106,.007],[.106,.01],[.103,.012],
  [.101,.012],[.1,.014],[.099,.018],[.096,.022],[.091,.023],[.089,.022],[.087,.02]])
const dish=oval([[.087,.02],[.085,.02],[.083,.022],[.08,.029],[.077,.033],[.073,.035],
  [.066,.036],[.055,.036],[0,.036]])
export function sconce(b:Kit,x:number,y:number,z:number,angle=0,power=1){
  b.group(x,y,z,angle,k=>{
    const base:Surface={...bronze,color:0x795133,rough:.39,scale:.146,reflectShade:!!power,density:34}
    const polished:Surface={...base,color:0xb98a51,rough:.29,scale:.119,density:46}
    const arm:Surface={...polished,rough:.331,scale:.17,density:15}
    k.mesh(escutcheon,0,0,0,base,out)
    k.mesh(dish,0,0,0,polished,out)
    for(const s of side){
      ring(k,[0,s*.099,.0368],.0077,.00145,base,0,14)
      screw(k,0,s*.099,.036,.0066,arm)
    }
    turned(k,[0,-.041,0],[[.029,.036],[.032,.039],[.031,.042],[.025,.044],
      [.019,.051],[.018,.056],[.021,.059],[.021,.062],[.016,.063]],base,20,out)
    k.cyl(0,-.041,.067,.018,.009,arm,6,out)
    tube(k,[[0,-.041,.067],[0,-.043,.091],[0,-.069,.122],[0,-.131,.179],
      [0,-.143,.219],[0,-.134,projection]],.011,arm,22,11)
    turned(k,[0,0,projection],[[0,-.19],[.007,-.188],[.012,-.181],[.012,-.175],
      [.009,-.169],[.017,-.166],[.018,-.162],[.016,-.158],[.018,-.15],[.018,-.121],
      [.017,-.116],[.023,-.114],[.024,-.109],[.02,-.106],[.014,-.101],[.013,-.087],
      [.014,-.077],[.019,-.068],[.038,-.062],[.049,-.05],[.052,-.044],[.051,-.04],
      [.047,-.038],[.037,-.043],[.021,-.045],[.019,-.034]],arm,24)
    for(const [h,r] of [[-.15,.018],[-.122,.018],[-.045,.051]])
      ring(k,[0,h,projection],r,.0018,polished,up,24)
    k.cyl(0,-.017,projection,.021,.052,{...a.ink,density:0},18)
    ring(k,[0,-.025,projection],.022,.0021,a.ink,up,18)
    k.group(0,lift,projection,0,q=>canopy(q,power,true))
  })
}
export function tableLamp(k:Kit,x:number,y:number,z:number,power=1){
  k.group(x,y,z,0,b=>{
    turned(b,[0,0,0],[[0,0],[.116,0],[.126,.008],[.12,.019],[.094,.032],[.078,.047],
      [.042,.053],[.025,.075],[.015,.086],[.013,.238],[.024,.257],[.016,.286],[0,.297]],bronze,23)
    ring(b,[0,.023,0],.111,.0038,gold)
    b.group(0,.407,0,0,q=>canopy(q,power))
    b.cyl(0,.294,0,.012,.018,small(bronze),12)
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
    const filament=.644+.298*Math.exp(-((r-.38)**2)/.13)+.019*Math.cos(26*angle)*r
    const post=Math.max(0,Math.cos(3*angle))**24
    const glow=filament*(1-.587*lip)*(1-.398*post*r*r)*(.76+.24*T.MathUtils.smoothstep(r,.18,.34))
    c.push(glow,glow*(.986-.095*lip),glow*(.967-.155*lip))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return g
})()
export function pendant(b:Kit,x:number,z:number,H:number,stem:number,power:number,tint=warm,prismatic=false,crown=false){
  const y=H-stem
  turned(b,[x,H,z],[[.025,-.076],[.042,-.060],[.052,-.036],[.099,-.025],[.121,-.019],[.121,0]],bronze,20)
  b.cyl(x,H-.006,z,.124,.011,gold,24)
  b.cyl(x,y+(stem-.029)*.5,z,.013,stem-.103,gold,13)
  b.cyl(x,y+.047,z,.019,.067,bronze,12)
  b.cyl(x,y+.059,z,.023,.013,gold,14)
  // The spun gallery is open on top. Its perforated ring grips an
  // opaline crown. The same tube supplies the bowl and the ceiling return.
  if(crown){
    turned(b,[x,y,z],[[.228,-.141],[.235,-.132],[.231,-.111],[.206,-.087],[.182,-.079],[.176,-.076]],bronze,32)
    turned(b,[x,y,z],[[.177,-.077],[.164,-.063],[.10,-.042],[.057,-.028]],
      {mat:'lamp',color:tint,emit:power*1.39,shadow:false},32)
    turned(b,[x,y,z],[[.065,-.028],[.067,-.023],[.062,-.013],[.041,.011],[.018,.029]],bronze,22)
    ring(b,[x,y-.078,z],.178,.0041,small(gold),up,30)
    const plaster={mat:'plaster',color:0xd7d2c4,rough:.79,density:5} as const
    turned(b,[x,H,z],[[.119,-.019],[.207,-.019],[.221,-.014],[.228,-.011],[.242,-.014],
      [.256,-.021],[.265,-.017],[.274,-.003],[.279,0]],plaster,32)
    for(let i=0;i<3;i++){
      const t=i*2*pi/3,dx=Math.cos(t),dz=Math.sin(t)
      b.rod(x+.057*dx,y-.022,z+.057*dz,x+.184*dx,y-.079,z+.184*dz,.0041,small(bronze),7)
    }
    if(power)b.light({x,y:y-.018,z,w:.259,d:.259,color:tint,power:.074*power,normal:[0,1,0]})
  }else{
    turned(b,[x,y,z],[[.228,-.141],[.235,-.132],[.231,-.111],[.206,-.087],[.108,-.067],
      [.087,-.032],[.071,-.024],[.061,.011],[.047,.017],[.027,.029],[.018,.031]],bronze,28)
  }
  ring(b,[x,y-.111,z],.228,.0044,gold,up,34)
  b.mesh(bowl,x,y,z,power?{mat:'lamp',color:tint,emit:crown?.235+power*1.45:prismatic?power*2.52:.293+.57*power,shadow:false}:
    {mat:'enamel',color:0xe3dcc7,rough:.36,density:8})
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
  if(power)b.light({x,y:y-.182,z,w:.421,d:.421,color:tint,power,distribution:prismatic?'prism':undefined})
}
