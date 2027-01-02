import * as T from 'three'
import type {Kit,Surface,XYZ} from '../../shared/kit'
import {rng,small,tube} from '../craft/shop'
import {black,dull,pi,pipe,sides,steel} from './construction'
import {waters} from './data'
import {anchorX,anchorZ,markerPath,segments} from './marker-path'

const angle=-1.9226
const cord:Surface={mat:'fabric',color:0xab7434,density:4}
const knot={...cord,color:0x9a682c,density:22}
const ferrule=small({...dull,color:0x8b8368,rough:.51})
const end=small({...black,color:0x3b2a17})
const pin=small({...steel,color:0xb4ab8e,rough:.37})
const yAxis=new T.Vector3(0,1,0)
const depth=waters.abyss.level

// A forged U on the coping, two threaded legs and a turned eye splice.
// Local +Z heads out across the pool. The running part exits below the
// crown of the U. The short end comes over it and into the binding.
function anchor(b:Kit){
  b.group(anchorX,0,anchorZ,angle,f=>{
    f.cyl(0,.018,0,.068,.004,black,21)
    f.cyl(0,.027,0,.065,.014,{...dull,density:23},22)
    for(const side of sides){
      const x=side*.042
      f.cyl(x,.036,0,.018,.004,pin,15)
      f.cyl(x,.044,0,.015,.012,ferrule,6)
      f.cyl(0,.036,side*.046,.009,.004,pin,12)
      f.box(0,.0384,side*.046,.014,.001,.003,end,.56*side)
    }
    pipe(f,[[-.042,.035,0],[-.042,.106,0],[.042,.106,0],[.042,.035,0]],.0095,{...steel,density:28},.023,13,4)
    const tail:XYZ[]=[]
    for(let j=0;j<=12;j++){
      const a=pi*j/12
      tail.push([0,.106-.0215*Math.cos(a),-.0215*Math.sin(a)])
    }
    const curve=new T.CatmullRomCurve3(tail.map(v=>new T.Vector3(...v)))
    f.mesh(new T.TubeGeometry(curve,12,.012,8),0,0,0,knot)
    tube(f,[[0,.1275,0],[0,.124,.024],[0,.1005,.084],[0,.093,.122],[0,.079,.179]],.012,knot,11,8)
    // Flattened oval whipping binds both strands around the thimble.
    for(let i=0;i<2;i++){
      const z=.094+.041*i
      f.mesh(new T.CylinderGeometry(.0139,.0139,.037,13).scale(1,1,1.99).rotateX(1.357),
        0,.087-.0086*i,z,i?ferrule:pin)
    }
  })
}

// Rounded moulding, end roll, through bore, welded rim at the parting.
// The recurring tide stain follows the water, even on a tilted float.
const profile=[
  [.024,-.114,.38],[.041,-.123,.91],[.088,-.114,.85],
  [.101,-.094,.99],[.103,0,.902],
  [.101,.094,.97],[.088,.114,.93],[.041,.123,.86],[.024,.114,.38],[.024,-.114,.32]
]
function float(b:Kit,path:T.CatmullRomCurve3,t:number,i:number){
  const start=path.getPointAt(t-.0072),finish=path.getPointAt(t+.0072)
  const center=start.clone().lerp(finish,.5),dir=finish.clone().sub(start).normalize()
  const cast=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),11)
  const random=rng(5319+i*127)
  cast.applyQuaternion(new T.Quaternion().setFromUnitVectors(yAxis,dir))
  const p=cast.attributes.position
  const rgb=new T.BufferAttribute(new Float32Array(3*p.count),3)
  const bright=(i%6)<3
  const fade=random()*.077
  for(let j=0;j<p.count;j++){
    const height=p.getY(j)+center.y-depth
    const shore=Math.abs(height+.01*(random()-.5))
    const stain=shore<.023?.31*(1-shore/.023):0
    const light=profile[j%profile.length][2]*(.985-random()*.102-fade)
    const pigment=bright&&height>.037?.22:0
    rgb.setXYZ(j,light*(1-stain*.84),light*(1-stain+.64*pigment),light*(1-stain*1.24+pigment))
  }
  // Both sides of the circumference seam share their pigment.
  for(let j=0;j<profile.length;j++)rgb.copyAt(p.count-profile.length+j,rgb,j)
  cast.setAttribute('color',rgb)
  b.mesh(cast,center.x,center.y,center.z,{mat:'plastic',color:bright?0xe97636:0xd8dbce,rough:.42,density:22})
}

// V7H leaves the other end loose. The split fibres protrude from a
// corroded swage between the fingers, with no fixing on the far deck.
function brokenEnd(b:Kit,path:T.CatmullRomCurve3){
  const a=path.getPointAt(.993),c=path.getPoint(1)
  const dir=c.clone().sub(a).normalize()
  const sleeve=new T.LatheGeometry([[.011,.0],[.019,.003],[.019,.01],[.015,.013],
    [.015,.016],[.019,.02],[.019,.085],[.016,.088],[.016,.091],[.019,.095],
    [.019,.103],[.011,.108],[.011,0]].map(([r,h])=>new T.Vector2(r,h)),11)
  const p=sleeve.attributes.position
  const rgb=new T.BufferAttribute(new Float32Array(3*p.count),3)
  for(let j=0;j<p.count;j++){
    const q=27*p.getY(j)+4*Math.sin(p.getX(j)*139)+2*Math.cos(p.getZ(j)*241)
    const pit=.5+.45*Math.sin(q+.62*Math.sin(5*q))
    rgb.setXYZ(j,.71+.22*pit,.94-.49*pit,.81-.49*pit)
  }
  sleeve.setAttribute('color',rgb)
  sleeve.applyQuaternion(new T.Quaternion().setFromUnitVectors(yAxis,dir))
  b.mesh(sleeve,a.x,a.y,a.z,ferrule)
  for(let j=0;j<5;j++){
    const theta=2*pi*j/5,x=Math.cos(theta),z=Math.sin(theta),len=.058+.041*Math.cos(4.735*j+1)
    const head=c.clone().addScaledVector(dir,-.009)
    tube(b,[[head.x+.006*x,head.y,head.z+.006*z],
      [c.x+.014*x,c.y-.024,c.z+.011*z-.01],
      [c.x+.017*x-.008*z,c.y-len-.014,c.z+.025*z-.02]],
      .0039,j%2?end:knot,5,5)
  }
}

export function floats(b:Kit){
  anchor(b)
  const path=markerPath()
  b.mesh(new T.TubeGeometry(path,170,.012,7),0,0,0,cord)
  for(let j=0;j<36;j++)float(b,path,.083+j*.01925,j)
  brokenEnd(b,path)
  for(const {x,y,z,w,h,d,yaw} of segments(path))b.block(x,y,z,w,h,d,'08-float',yaw)
}
