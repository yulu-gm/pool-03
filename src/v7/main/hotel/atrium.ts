import type { Kit, Surface } from '../../shared/kit'
import { api as a, pi, side, paint, label, screw, rng } from '../craft/shop'
import { bronze } from './lamps'
import {lantern,roofBank} from './collector'
import { courtNumber } from './number188'
import { bench, lampPost } from './court-furniture'
import { planter } from './garden'
import { courtWindow } from './windows'
import { channel, dado, downpipe, recesses, runoff } from './court-detail'

// Sixteen 218 mm modules per storey, six courses on the glazed plinth.
const wall:Surface={...paint('tile',0xc7bfae,.633),scale:3.49/(16*.3048),density:10}
const sill=paint('stone',0xb6b8ac,.64)
const steel=paint('enamel',0x59645f,.4)
const pale=paint('enamel',0xb7c5c4,.51)
const sash=paint('enamel',0x37423f,.42)
const clear=paint('glass',0x91b6bf,.16)
export const courtHeight=14.45
const storey=3.49
function elevation(b:Kit,x:number,z:number,angle:number,length:number,count:number,seed:number,high=false){
  const step=length/count,random=rng(seed)
  // Reserve the tighter pitch for intersections of the sun and the casing.
  const faience=seed===188?{...wall,density:18}:seed===132?{...wall,density:14}:wall
  b.group(x,0,z,angle,k=>{
    if(!high)k.block(0,1.527,.158,length,3.054,.337,'court-window-wall')
    for(let row=high?1:0;row<4;row++){
      const y=row*storey
      if(!row){
        dado(k,length)
        k.box(0,.749,0,length,.058,.394,faience)
      }else k.box(0,y+.389,0,length,.778,.394,faience)
      k.box(0,y+3.113,0,length,.754,.394,faience)
      for(let i=0;i<count;i++){
        const u=step*(i+.5-count/2)
        for(const s of side)k.box(u+s*(step+2.04)/4,y+1.757,0,(step-2.04)/2,1.958,.394,faience)
        k.group(u,y+1.757,0,0,q=>courtWindow(q,i,row,random))
        // Runoff is local to selected sill ends, never spread over the facade.
        const salt=seed+row*3+i
        if(salt%4===0)runoff(k,u+.89*(salt%3-1),y+.70,.198,.255,.21+.07*(salt%5))
      }
      const edge=y+storey
      const L=high?length:length-.42
      k.box(0,edge-.013,.252,L,.123,.11,sill)
      k.box(0,edge+.061,.271,L+.018,.025,.148,pale)
      k.box(0,edge-.091,.233,L,.033,.072,steel)
    }
    // Box gutter, folded return and union straps below the roof kerb.
    // North ends die into the inside faces of the east and west returns.
    const rear=z===-7.869
    k.box(rear?-.001:0,14.188,.246,rear?17.9:length,.181,.098,steel)
    k.box(rear?-.001:0,14.113,.306,rear?17.856:length,.022,.022,sash)
    for(let i=1;i<count;i++)k.box(step*(i-count/2),14.19,.295,.052,.17,.013,pale)
    if(high)return
    for(const s of side)downpipe(k,s*(length/2-.14),(seed+s)%3!==0)
  })
}
function skylight(b:Kit){
  const y=courtHeight
  // A later insulated roof covers the original tall courtyard. The
  // glazing frames sit on the upper flanges, with an opaque return
  // over the rooms. Keep the glass, the opening and the bake in step.
  const dx=1.081,dz=1.037,rx=5*dx,rz=5*dz,Z=-dz
  const ex=rx+.0315,ez=rz+.031
  const eaves={...paint('enamel',0xb0b1a4,.63),density:5}
  lantern(b,y,Z,rx,rz)
  b.box(0,y+.039,Z,rx*2,.021,rz*2,clear)
  b.light({x:0,y:y+.066,z:Z,w:2*rx,d:2*rz,normal:[0,-1,0],fixedSun:true,sun:roofBank.aim,sunPower:roofBank.power,
    color:0xf1f4ff,power:14.97,circuit:8,id:'188 skylight'})
  for(const s of side){
    b.box(9.014*s,y-.035,0,.721,.273,16.05,sill)
    b.box(0,y-.035,s*7.629,17.307,.273,.716,sill)
    b.box((8.6535+ex)*s/2,y-.04,0,8.6535-ex,.197,14.542,eaves)
    b.box(0,y-.04,((7.271+ez)*s+Z)/2,ex*2,.197,7.271-ez-Z*s,eaves)
  }
  // The gutters bear on the original ring beam. Folded cover strips
  // return under the edge of each cut soffit panel. Stop at the beam
  // flanges so no strip intrudes through a web.
  for(const s of side){
    b.box(s*(rx+.024),y-.175,Z,.112,.073,2*rz+.148,steel)
    for(let j=-6;j<=6;j++){
      const u=rx+.08,v=8.66-.118
      b.box(s*(u+v)*.5,y-.1495,j*dz,v-u,.022,.041,pale)
    }
    for(const [a,c] of [[.118,4.212],[4.448,rx-.032]]){
      const v=Z+s*rz
      b.box(s*(a+c)/2,y-.175,v+s*.024,c-a,.073,.112,steel)
      b.box(-s*(a+c)/2,y-.175,v+s*.024,c-a,.073,.112,steel)
    }
  }
  // The two rails bear at different depths. Compression gaskets meet
  // the inner glass face 28.5 mm above the roof datum.
  for(let j=-5;j<=5;j++){
    const x=j*dx
    b.box(x,y-.091,Z,.063,.095,2*ez,pale)
    b.box(x,y-.017,Z,.046,.053,2*ez,steel)
    b.box(x,y+.019,Z,.046,.019,2*ez,sash)
    if(j===5)break
    for(let i=-6;i<=4;i++){
      const z=i*dz
      b.box(x+dx/2,y-.017,z,dx-.046,.053,.051,pale)
      b.box(x+dx/2,y+.019,z,dx-.046,.019,.062,sash)
    }
  }
  for(let i=0;i<=4;i++){
    const x=(i-2)*4.33
    b.box(x,y-.164,0,.236,.051,15.911,pale)
    b.box(x,y-.47,0,.195,.064,15.913,pale)
    b.box(x,y-.31375,0,.039,.2485,15.92,pale)
    for(const s of side){
      const wall=s<0?7.672:7.648
      b.box(x,y-.393,7.386*s,.273,.55,.251,steel)
      b.box(x,y-.65,(wall-.021)*s,.286,.48,.043,steel)
      b.box(x,y-.677,7.471*s,.316,.043,.381,pale)
      b.rod(x,y-.854,(wall-.039)*s,x,y-.694,7.335*s,.031,steel,8)
    }
    for(let j=-3;j<=3;j++)for(const sideSign of side)
      b.box(x+sideSign*.05075,y-.31375,j*2.07,.0625,.2485,.028,steel)
  }
  // An upper maintenance gangway spans the atrium. It is separated
  // vertically from the playable bridge in 07 beyond the glazed elevation.
  const base=7.028,z=-2.364
  b.box(0,base,z,18.51,.136,1.514,steel)
  for(const s of side){
    const u=z+s*.719
    b.box(0,base-.1885,u,18.52,.241,.058,steel)
    b.box(0,base-.333,u,18.52,.048,.175,sash)
    b.box(0,base+.144,u,18.52,.113,.047,pale)
    for(const y of [.473,.77,1.113])b.rod(-9.21,base+y,u,9.21,base+y,u,y===1.113?.042:.021,y===1.113?a.brass:pale,9)
    for(let j=-8;j<=8;j++)b.cyl(1.124*j,base+.592,u,.031,1.064,pale,9)
    for(const t of side){
      b.box(9.023*t,base-.504,u,.067,.423,.272,steel)
      b.box(8.725*t,base-.378,u,.59,.042,.216,steel)
      b.rod(8.996*t,base-.672,u,8.48*t,base-.392,u,.032,pale,8)
    }
  }
  for(let i=0;i<12;i++){
    const x=(i-5.5)*1.518
    b.box(x,base-.214,z,.146,.206,1.39,steel)
    // Stagger the two braces across the depth of the bottom flange.
    for(const s of side){
      const y=base-.321+.024*s
      b.rod(x-.732,y,z+.684*s,x+.732,y,z-.684*s,.024,pale,8)
    }
    b.cyl(x,base-.375,z,.034,.015,steel,8)
  }
}
export function court(b:Kit){
  skylight(b)
  recesses(b)
  elevation(b,0,-7.869,0,18.272,6,188)
  elevation(b,-9.248,-1.507,pi/2,12.186,4,132)
  elevation(b,-9.248,6.118,pi/2,3.062,1,121,true)
  elevation(b,9.246,0,-pi/2,3.508,1,82,true)
  elevation(b,0,7.845,pi,4.985,2,29,true)
  for(const s of side){
    elevation(b,9.246,s*4.68,-pi/2,5.848,2,1998+s)
    elevation(b,s*5.644,7.845,pi,6.299,2,45+s)
    for(const t of side){
      bench(b,6.25*s,3.509*t,pi*.5*s)
      lampPost(b,6.35*s,1.86*t)
    }
    planter(b,6.06*s,-5.966)
    channel(b,8.415*s,0,pi/2,14.149)
    channel(b,0,7.015*s,0,16.706)
  }
  b.group(0,0,-7.6385,0,courtNumber)
  // Mount on the inside face of the 200 mm header, clear of the
  // projecting door casing and the second-floor sill above it.
  b.group(0,0,7.95,pi,k=>{
    k.box(0,2.666,.036,1.354,.244,.072,steel)
    k.print(0,2.666,.073,1.306,.201,label('05   /   NIGHT DESK','','#20352f','#e1dbb8',326,50))
    for(const s of side)screw(k,.651*s,2.666,.073,.009,bronze)
  })
  for(const s of side){
    b.group(9.35*s,0,s<0?6.3:0,-s*pi/2,k=>{
      k.box(0,2.666,.041,1.207,.244,.071,steel)
      k.print(0,2.666,.077,1.151,.197,label(s<0?'ROOMS 501 – 508':'07   /   BRIDGE','','#20352f','#e1dbb8',267,49))
    })
  }
}
