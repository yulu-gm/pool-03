import * as T from 'three'
import type { Kit,Surface } from '../../shared/kit'
import { screw,small } from '../craft/shop'
import { black,dull,orange,paint,pi,pipe,sides,steel } from './construction'
import { corrosion } from './wear'

const faded:Surface={...orange,mat:'plastic',color:0xc45829,rough:.57,density:17}
const strip:Surface={mat:'fabric',color:0xeaddbf,density:15,rough:.88}
const line:Surface={...strip,color:0xe2d2ae,rough:.91,density:13,shadow:false}
const shoe=small({...dull,rough:.41,color:0x939787})

function rope(b:Kit,points:[number,number,number][],radius:number){
  const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  // The tight return at the foot of an oval needs more points per metre
  // than its straight sides. Preserve the equal-angle spacing of the coil.
  path.getPointAt=(u,p)=>path.getPoint(u,p)
  path.getTangentAt=(u,p)=>path.getTangent(u,p)
  const g=new T.TubeGeometry(path,points.length-1,radius,6)
  g.userData.lightFace=4
  b.mesh(g,0,0,0,line)
}

// A continuous surface partitioned at the ends of the cloth sleeves.
// The previous stretched bands crossed the orange float at shallow angles.
function ring(b:Kit){
  const part=new T.TorusGeometry(.31,.085,12,4,pi/8).rotateZ(-pi/16).scale(1,1,.96)
  for(let i=0;i<16;i++){
    const a=i*pi/8-.022
    b.mesh(part,0,0,.134,i%4===2?strip:faded,[0,0,a])
    if(i%4!==2)continue
    // Four weighted loops. Each passes through two stitched eyes on
    // the sleeves and drapes between them under its own weight.
    const path:[number,number,number][]=[]
    for(let k=0;k<=12;k++){
      const u=k/12,t=a+u*pi/2,v=Math.sin(u*pi),r=.388+.054*v
      path.push([r*Math.cos(t),r*Math.sin(t)-.014*v,.134+.008*Math.sin(2*t)])
    }
    rope(b,path,.0073)
  }
}

function cradle(b:Kit){
  b.box(0,.183,.012,.356,.217,.024,{...paint,color:0xa3a394,density:22})
  b.box(0,.183,.027,.302,.061,.009,dull)
  b.box(0,-.302,.025,.084,.078,.052,black)
  for(const s of sides){
    const x=.113*s
    b.box(x,.175,.133,.028,.024,.218,steel)
    b.box(x,.19,.134,.029,.006,.085,black)
    b.box(x,.209,.235,.029,.079,.022,steel)
    b.rod(x,.104,.026,x,.167,.104,.008,dull)
    screw(b,s*.149,.105,.024,.008,shoe)
    screw(b,s*.149,.259,.024,.008,shoe)
  }
  corrosion(b,-.149,.088,.002,.046,.107,0,1)
}

function coil(b:Kit){
  // The throwing line has its own wall hook. First and last turn are
  // joined to the float and a loose tail rather than separate rigid hoops.
  const x=.428,y=-.255
  b.box(x,y-.026,.007,.038,.106,.014,dull)
  screw(b,x,y+.011,.014,.006,shoe)
  pipe(b,[[x,y-.015,.014],[x,y-.015,.161],[x,y+.017,.161]],.0094,shoe,.017,8)
  pipe(b,[[.26,-.245,.198],[.325,-.303,.165],[.369,-.283,.09],[x,y,.078]],.006,line,.037,6)
  const points:[number,number,number][]=[]
  for(let i=0;i<=96;i++){
    const a=pi*i/12,u=i/96
    points.push([x+(.093+.01*u)*Math.sin(a)+.011*(Math.cos(a)-1),
      y+(.271+.027*u)*(Math.cos(a)-1),.078+.062*u])
  }
  points.push([x-.052,y-.015,.155],[x-.099,y-.084,.157],[x-.117,y-.182,.166])
  rope(b,points,.0062)
  b.box(x-.015,y,.109,.024,.023,.087,small({...strip,color:0xc6b282}))
}

export function lifering(b:Kit,x:number,y:number,z:number,yaw:number){
  b.group(x,y,z,yaw,k=>{
    cradle(k)
    ring(k)
    coil(k)
    k.block(.052,-.196,.127,.993,1.33,.254,'lifebuoy')
  })
}
