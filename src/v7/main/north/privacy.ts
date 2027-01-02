import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { api as a, pi, side, small, out, paint, round } from '../craft/shop'
import { pale, graphite } from './ceiling'

const rows=[0,.013,.021,.036,.245,.59,.91,.965,.975,1]
const panels=18,pitch=.223,subdivisions=7
const cloth=paint('fabric',0xa7bdb4,.92)
const oxide=paint('fabric',0x687f74,.9)
const stop=small(paint('enamel',0x6e766a,.51))
const yTop=2.004,h=1.82

// The carriers bear on opposed ledges in a slotted rail. The bend of each
// wire passes through a short tape loop. Both tape legs are snap-riveted
// into the folded edge, so the fabric has a positive fixing on either face.
function glider(q:Kit,x:number){
  q.box(x,2.078,0,.027,.01,.032,small(a.abs))
  q.box(x,2.059,0,.012,.034,.009,small(a.steel))
  q.box(x,2.054,0,.024,.011,.017,small(a.abs))
  const hook=new T.TorusGeometry(.0148,.00245,3,9)
  q.mesh(hook,x,2.031,0,small(a.steel))
  q.box(x,2.023,0,.015,.004,.016,small(oxide))
  for(const s of side)q.box(x,2,s*.006,.015,.043,.004,small(oxide))
  q.cyl(x,1.987,0,.0053,.019,small(a.nickel),6,out)
}

// One continuous receiver per side. Selecting charts independently from
// the vertex normal used to sample remote edge lighting on the steep
// cheeks. The actual folds still occlude the bed, window and floor rays.
function textile(variant:number,front:boolean){
  const n=panels*subdivisions+2,dir=front?1:-1
  const g=new T.PlaneGeometry(1,1,n,rows.length-1)
  const {position:p,uv}=g.attributes
  const color=new Float32Array(p.count*3)
  const {sin,cos,abs}=Math
  const seed=variant*3.53
  for(let i=0;i<p.count;i++){
    const a=(i%(n+1)-1)/subdivisions,t=rows[Math.floor(i/(n+1))]
    const r=2*pi*a,ph=r+t*.473*sin(a*2.373+seed)+.39*t*sin(7*t+seed)
    const warp=sin(.733*a+seed)+.67*cos(1.672*a+.742*seed)
    const set=.018+.027*Math.sin(t*1.468)**.6+.004*warp
    const flute=sin(ph)+.111*sin(2*ph)+.057*sin(3*r+seed)*t
    const slip=.013*sin(2.031*a+seed-.45*t)+.017*sin(7.97*a+seed+.923*t)
    const x=(a-panels*.5)*pitch+t*slip*.43
    const sag=(1-cos(r))*(.0047*(1-t)**3+.003*t)
    const y=yTop-t*h-sag+t*t*(.0045*warp+.0043*sin(3.75*a+seed))
    const z=set*flute+.0052*t*sin(6*t+1.141*a+seed)
    const seam=(t<=.023||t>=.965||a<0||a>panels)
    const crease=t===.021||t===.975
    const bias=dir*flute
    // Occlusion inside a deep fold, fade at the lower hem and a narrow
    // strip of doubled cloth reinforced at the top.
    const wash=1-.052*t**9-.024*abs(warp)
    const diffuse=(.82+.111*bias+.041*abs(flute))*wash
    const light=diffuse*(crease?.644:seam?.902:1)
    color[3*i]=light*(seam?1.06:1)
    color[3*i+1]=light;color[3*i+2]=light*(seam?.963:1)
    p.setXYZ(i,x,y,z+dir*(seam?.0017:.00068))
    uv.setXY(i,(i%(n+1))/n,1-t)
  }
  g.setAttribute('color',new T.BufferAttribute(color,3))
  if(!front){
    const ix=g.index!
    for(let i=0;i<ix.count;i+=3){const q=ix.getX(i);ix.setX(i,ix.getX(i+1));ix.setX(i+1,q)}
  }
  g.userData.lightFace=front?4:5
  g.computeVertexNormals()
  return g
}

export function screen(k:Kit,variant:number){
  // The nominal assembly and clear lower edge are the V7H lands.
  k.block(0,1.142,0,.118,1.902,4.136,'privacy-curtain')
  k.group(0,0,0,pi/2,q=>{
    q.box(0,2.11,0,4.156,.042,.068,round(pale,.004))
    q.box(0,2.087,0,4.137,.004,.056,graphite)
    for(const s of side){
      q.box(0,2.077,.023*s,4.144,.023,.021,round(pale,.002))
      q.box(2.081*s,2.098,0,.025,.065,.071,stop)
      q.cyl(1.892*s,2.697,0,.012,1.137,a.steel,9)
      q.cyl(1.892*s,2.149,0,.023,.036,pale,11)
      q.cyl(1.892*s,3.261,0,.025,.049,pale,10)
      q.cyl(1.892*s,3.289,0,.061,.022,pale,12)
    }
    for(let i=0;i<=panels;i++)glider(q,(i-panels*.5)*pitch)
    const tint=[0xa8bfb6,0xa3b7ad,0x9db4a9,0xabc3b9][variant]
    for(const face of [true,false])q.mesh(textile(variant,face),0,0,0,{...cloth,color:tint,density:14})
  })
}
