import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { api as a, pi, paint, round, side, small, rng } from '../craft/shop'
import { graphite } from './ceiling'
import { screw } from './fastener'
import { swivel, rub, oxide } from './wear'

const anodised=paint('steel',0x909180,.49)
const brass=paint('brass',0x987c51,.43)
const runner={...paint('rubber',0x393c33,.63),shadow:false}
const porcelain={...paint('enamel',0xd2d2bb,.43),density:13,shadow:false}

function fixing(k:Kit,x:number,y:number,z:number,r=.006,coat=a.steel){
  screw(k,x,y,z,r,coat,-pi/2)
}

function nosing(k:Kit,x:number,s:number){
  // An extruded bevel, from the carpet surface to the retaining lip.
  // Use a contiguous section so neither the corner nor the leading
  // edge can expose a dark gap when viewed from crouching height.
  const shape=new T.Shape()
  shape.moveTo(-.029*s,0)
  shape.lineTo(-.029*s,.0017)
  shape.lineTo(-.001*s,.0134)
  shape.lineTo(.027*s,.0134)
  shape.lineTo(.027*s,.007)
  shape.lineTo(.01*s,.007)
  shape.lineTo(.01*s,0)
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:1.96,bevelEnabled:false})
  g.userData.lightFace=2
  g.userData.flatReceiver=true
  // A 13 mm profile is too shallow to cast a floor shadow on the
  // 83 mm lighting grid; retain the real-time contact term.
  k.mesh(g,x,0,-.98,{...(s>0?brass:anodised),shadow:false,density:9})
  for(const z of [-.917,-.631,-.324,-.041,.241,.535,.916])
    fixing(k,x+.013*s,.0134,z,.0066,s>0?a.brass:a.nickel)
}

// The 2.5 m runner is a removable strip of ribbed pile on a 7 mm
// rubber backing. The two wheel tracks compress the nap in the direction
// of travel. One chart carries the whole uneven top, including the grooves.
function runnerMat(k:Kit){
  k.box(3.468,.0035,0,2.54,.007,1.96,runner)
  const west=2.211,east=4.724,half=.943,N=48,M=10
  const p:number[]=[],rgb:number[]=[],ix:number[]=[]
  const r=rng(71998)
  for(let i=0;i<=N*4;i++){
    const ridge=i%4,z=(Math.floor(i/4)+[0,.17,.44,.83][ridge])*2*half/N-half
    const worn=Math.exp(-((Math.abs(z)-.269)**2)/.014)
    const fibre=.907-.084*r()-(ridge===0?.294:0)
    for(let j=0;j<=M;j++){
      const x=west+(east-west)*j/M
      const wear=worn*(.48+.52*Math.cos(x-2.9))+.42*Math.exp(-((x-2.34)**2+(z+.31)**2)/.029)
      const y=.0081+[0,.0037,.0043,.0036][ridge]*(1-.43*wear)+.0006*r()
      const v=fibre*(.94-.198*wear-.102*r()+.05*Math.sin(10*z+3.1*x))
      p.push(x,y,z);rgb.push(v,v*(1-.037*wear),v*(1-.082*wear))
      const u=p.length/3-1
      if(i&&j)ix.push(u-M-2,u-1,u,u-M-2,u,u-M-1)
    }
  }
  const mat=new T.BufferGeometry()
  mat.setAttribute('position',new T.Float32BufferAttribute(p,3))
  mat.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  mat.setIndex(ix);mat.computeVertexNormals()
  mat.userData.lightFace=2;mat.userData.flatReceiver=true
  k.mesh(mat,0,0,0,{mat:'carpet',color:0x828671,density:12,rough:.943,shadow:false})
  // Crimp the ends under shallow, sloping cover strips. The east end
  // stops just shy of the shared stair sill at x=4.781.
  nosing(k,2.185,1)
  nosing(k,4.75,-1)
  for(const s of side){
    k.box(3.468,.009,s*.953,2.511,.01,.022,runner)
    k.box(3.468,.009,s*.971,2.51,.008,.014,small(anodised))
    for(const x of [2.24,3.465,4.699])fixing(k,x,.013,s*.971,.004)
  }
  k.group(0,.012,0,0,q=>swivel(q,2.468,.456,.408,-.717))
}

function bumper(k:Kit,s:number){
  const start=1.212,end=4.613,x=(start+end)/2*s,w=end-start
  k.box(x,.855,.014,w-.045,.103,.028,a.walnut)
  k.box(x,.855,.031,w-.03,.089,.028,round(a.oak,.006))
  k.box(x,.855,.045,w-.026,.032,.003,brass)
  for(let j=0;j<6;j++){
    const u=s*(start+.067+(w-.134)*j/5)
    screw(k,u,.855,.0465,.0056,brass)
  }
  for(const t of side){
    const u=x+t*(w-.024)/2
    k.box(u,.855,.0255,.024,.106,.049,round(anodised,.004))
    screw(k,u,.855,.05,.005)
  }
  rub(k,s*1.571,.855,.0471,.421,.028)
  rub(k,s*(s<0?1.515:2.43),.774,.0011,.422,.051)
}

// Local +Z is into the room. Both wall faces already carry a 160 mm
// channel on the common opening. The kick and cart plates fold over
// this edge; the continuous central 2.08 m opening remains clear.
function lining(k:Kit,F:boolean){
  const head=F?2.4:2.29,wall=F?.15:.1,y=F?2.765:2.66
  k.box(0,y,wall+.004,1.348,.272,.008,a.rim)
  for(const s of side){
    k.box(.668*s,y,wall+.01,.019,.268,.018,anodised)
    for(const t of side)screw(k,.668*s,y+.102*t,wall+.019,.0048)
    const x=s*1.12
    // Solid packing at the deep reveal of the thinner internal wall.
    if(!F)k.box(s*1.207,head/2,.126,.016,head,.054,graphite)
    k.box(s*1.179,(head+.28)/2,.172,.013,head-.299,.006,anodised)
    for(const [base,h]of [[.003,.285],[.772,.166]]){
      // Return just a few mm inside the original 160 mm channel.
      const q=base+h/2
      k.box(x,q,.174,.154,h,.007,round(anodised,.0025))
      k.box(s*1.04,q,.006,.003,h,.334,anodised)
      for(const t of side)for(const j of side)screw(k,x+t*.052,q+(h/2-.022)*j,.1775,.004)
      if(F&&base<.1)oxide(k,x,base,.1783,.142,.048,s+1)
      if(F&&base>.1)rub(k,x,q,.1783,.147,.063)
    }
    for(const j of [.387,1.627,head-.057])screw(k,x,j,.173,.0054)
    // Pale 1.2 mm enamel return, interrupted by the heavier stainless
    // strike plates. Pick up the colour of the landing, rather than
    // leaving the dark bare metal of the structural C-section exposed.
    if(F)for(const [a,b]of [[.288,.772],[.938,head-.0012]]){
      k.box(s*1.0394,(a+b)/2,.001,.0012,b-a,.326,porcelain)
    }
    // Complete the 18 mm gap between the shell and the F stair
    // return. The far face still belongs to flights.
    if(F){
      k.box(s*1.089,1.2,-.171,.098,2.4,.018,anodised)
      k.group(0,0,wall,0,b=>bumper(b,s))
    }
    k.box(0,.0052,.052*s,2.05,.001,.005,a.rim)
    for(const j of side)fixing(k,j*(s<0?.897:.342),.005,0,.0062)
    k.box(s*1.112,head+.08,.182,.145,.146,.004,anodised)
    screw(k,s*1.112,head+.08,.184,.006)
  }
  k.box(0,head+.026,.183,2.071,.018,.006,graphite)
  if(F){
    k.box(0,head+.082,-.166,2.08,.154,.008,anodised)
    k.box(0,head-.0006,.008,2.08,.0012,.354,porcelain)
    k.box(0,head+.005,.184,2.077,.012,.003,small(a.steel))
  }
}

export function thresholds(k:Kit){
  runnerMat(k)
  for(const s of side)k.group(s*4.845,0,0,-s*pi/2,b=>{
    lining(b,s>0)
  })
}
