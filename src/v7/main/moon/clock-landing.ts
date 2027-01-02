import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {trolleyGauge} from '../continuity'
import {graphic,line} from '../../../print'
import {api as a,pi,up,side,rng,paint,small,round,screw,ring,out} from '../craft/shop'
import {deep,faience,plaque,pin,seam} from './fittings'

const north=-4.1625,south=6.5875,west=-15.45,east=-1.30,axis=1.2375
const brass=paint('brass',0xb49b6b,.362)
const worn=paint('brass',0x866d4b,.448)
const satin=paint('steel',0x9c9d91,.461)
const joint=small(paint('rubber',0x323932,.9))
const trace=small(paint('trace',0xffffff,.91))
const transfer=(index:number)=>graphic('00:tracks:'+index,448,56,(g,w,h)=>{
  const rand=rng(6147+index)
  // Common run and contact width. The tyres do not pick up identical dirt.
  for(let i=0;i<490;i++){
    const x=rand()*w,d=rand()-.5,s=2.3*Math.sin(x*.018)
    const y=(.5+d*.778)*h+s
    g.globalAlpha=(.11+.55*rand())*(1-2.32*d*d)*Math.min(1,(w-x)/82)
    line(g,['#322d20','#695c46','#635a48'][i%3],rand()*2.447+.55,x,y,x+rand()**2*30+2,y+rand()-.553)
  }
  g.globalAlpha=1
})
const knock=graphic('00:cart-impact',112,132,(g,w,h)=>{
  const r=rng(11447)
  for(let i=0;i<106;i++){
    const x=r()**1.6*w,y=h*(.5+r()*.48)
    g.globalAlpha=r()*.34
    line(g,i%5?'#493d2e':'#ffffec',.59+r()*.87,x,y,x+27*r()**2,y-2+r()*6)
  }
  g.globalAlpha=1
})

// Butt each end run to the actual projection of the adjacent course.
// The room has three different wall offsets, none at the survey axes.
function dado(b:Kit){
  const mid=(west+east)/2,span=east-west,pitch=.6096
  function course(y:number,h:number,d:number,m:Surface,grout=false){
    function set(k:Kit,l:number,r:number,phase:number){
      const centre=(l+r)/2,w=r-l
      k.box(centre,y,d/2,w,h,d,m)
      if(!grout)return
      // A joint every six tiles. Keep the exposed grout on the same grid
      // as the 4 inch tile shader. One receiver per run, no hidden boxes.
      const points:number[]=[],indices:number[]=[]
      const low=y-h/2+.003,high=y+h/2-.003
      for(let x=Math.ceil((l+.1+phase)/pitch)*pitch-phase;x<r-.1;x+=pitch){
        const i=points.length/3,a=x-.00135,b=x+.00135
        points.push(a,low,0,b,low,0,b,high,0,a,high,0)
        indices.push(i,i+1,i+2,i,i+2,i+3)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(points,3))
      g.setIndex(indices);g.computeVertexNormals()
      g.userData.lightFace=4
      k.mesh(g,0,0,d+.001,{...seam,density:6})
    }
    b.group(mid,0,north,0,k=>set(k,-span/2,span/2,mid))
    b.group(mid,0,south,pi,k=>set(k,-span/2,span/2,-mid))
    b.group(west,0,axis,pi/2,k=>{
      set(k,axis-south+d,-1.55,-axis)
      set(k,1.55,axis-north-d,-axis)
    })
    b.group(east,0,axis,-pi/2,k=>{
      set(k,north-axis+d,-1.2,axis)
      set(k,1.2,south-axis-d,axis)
    })
  }
  course(.013,.026,.056,round(faience,.005))
  course(.069,.086,.042,round(faience,.004),true)
  course(.505,.786,.024,deep)
  course(.934,.072,.037,round(faience,.006),true)
  course(.974,.008,.031,small(paint('ceramic',0xa5b5a3,.29)))
}

// A single stationary extension on the 00 side of H. No shaft, buttons,
// labels or leaves are duplicated. Depth is positive into the waiting room.
function jamb(k:Kit){
  k.box(0,3.293,.151,3.05,.031,.012,round(worn,.003))
  k.box(0,2.65,.147,1.196,.269,.004,joint)
  for(const s of side){
    k.box(0,2.65+s*.126,.156,1.19,.014,.016,small(brass))
    k.box(s*.586,2.65,.156,.017,.239,.016,small(brass))
    for(const t of side)screw(k,s*.586,2.65+.082*t,.164,.005,pin)
    k.box(s*1.535,1.8,.163,.03,3.6,.026,round(worn,.004))
    k.box(s*1.4,2.343,.083,.24,.036,.148,round(worn,.003))
    k.box(s*1.188,1.153,.173,.035,2.286,.008,round(brass,.002))
    k.box(s*1.373,.126,.154,.293,.252,.008,round(satin,.002))
    k.box(s*1.373,.26,.157,.293,.016,.014,small(worn))
    k.print(s*1.373,.126,.159,.288,.246,knock,0,trace)
    for(const t of side){
      for(const y of [.029,.227])screw(k,s*1.373+t*.122,y,.158,.005)
      k.box(s*1.352,1.132+t*.196,.16,.191,.013,.02,small(worn))
      k.box(s*1.352+t*.089,1.132,.16,.012,.38,.02,small(worn))
      for(const u of side)screw(k,s*1.352+t*.061,1.132+u*.161,.188,.005)
    }
    k.cyl(s*1.352,1.125,.19,.059,.004,joint,28,out)
    ring(k,[s*1.352,1.125,.193],.057,.004,pin,0,32)
  }
  k.box(0,2.389,.174,2.56,.124,.01,round(brass,.003))
  k.box(0,2.32,.174,2.56,.012,.01,small(worn))
  // A ribbed threshold on the slab, clear of the opening leaves.
  k.box(0,.0009,.08,2.292,.0018,.16,small(satin))
  for(let i=0;i<5;i++)k.box(0,.0021,.026+i*.027,2.289,.0009,.004,small(a.rim))
  for(const s of side)for(const t of [.221,.725,1.09])k.cyl(t*s,.0026,.08,.006,.0016,pin,9)
}

function poolReveal(k:Kit){
  for(const s of side){
    const x=s*1.12
    k.box(x,1.145,.168,.138,2.29,.012,round(worn,.003))
    k.box(s*1.187,1.145,.181,.026,2.29,.014,round(brass,.003))
    k.box(s*1.063,1.145,.177,.013,2.29,.006,small(brass))
    k.box(s*1.119,.136,.18,.104,.272,.012,round(satin,.002))
    for(const y of [.025,.248])screw(k,s*1.119,y,.186,.005)
    k.box(s*1.119,.281,.178,.104,.018,.008,small(brass))
    for(const t of [.255,.669,.972])k.cyl(t*s,.0057,0,.006,.0014,pin,9)
  }
  k.box(0,2.37,.184,2.4,.116,.008,round(worn,.002))
  k.box(0,2.434,.188,2.398,.012,.016,small(brass))
}

function border(b:Kit){
  const x0=-15.014,x1=-1.787,z0=-3.572,z1=6.007,h=.0315
  const strip=(x:number,z:number,w:number,d:number)=>b.box(x,.0016,z,w,.0032,d,small(faience))
  for(const z of [z0,z1])strip((x0+x1)/2,z,x1-x0+2*h,2*h)
  for(const [x,half,edge] of [[x0,1.55,west],[x1,1.2,east]]){
    for(const s of side){
      const turn=axis+s*(half+h),corner=s<0?z0+h:z1-h
      strip(x,(turn+corner)/2,2*h,Math.abs(turn-corner))
      const end=x+Math.sign(edge-x)*h
      strip((edge+end)/2,turn+s*h*.5,Math.abs(end-edge),h)
    }
  }
}

export function landing(b:Kit){
  dado(b)
  b.group(-15.6,0,axis,pi/2,jamb)
  b.group(-1.2,0,axis,-pi/2,poolReveal)
  plaque(b,east,2.773,axis,-pi/2,'MOON POOL','LEVEL   00')
  border(b)
  for(const s of side)b.print(-13.76,.004,axis+s*trolleyGauge/2,3.581,.076,transfer(s),up,trace)
}
