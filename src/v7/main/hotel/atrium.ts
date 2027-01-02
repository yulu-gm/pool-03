import type { Kit, Surface } from '../../shared/kit'
import { api as a, pi, side, paint, label, screw, rng } from '../craft/shop'
import { bronze } from './lamps'
import { bench, lampPost } from './court-furniture'
import { planter } from './garden'
import { courtWindow } from './windows'
import { channel, dado, downpipe, recesses, runoff } from './court-detail'

const plaster:Surface={...paint('plaster',0xd4d5ca),density:10}
const sill=paint('stone',0xb6b8ac,.64)
const steel=paint('enamel',0x59645f,.4)
const pale=paint('enamel',0xb7c5c4,.51)
const sash=paint('enamel',0x37423f,.42)
const clear=paint('glass',0x91b6bf,.16)
export const courtHeight=14.45
const storey=3.49
function elevation(b:Kit,x:number,z:number,angle:number,length:number,count:number,seed:number,high=false){
  const step=length/count,random=rng(seed)
  b.group(x,0,z,angle,k=>{
    if(!high)k.block(0,1.527,.158,length,3.054,.337,'court-window-wall')
    for(let row=high?1:0;row<4;row++){
      const y=row*storey
      if(!row){
        dado(k,length)
        k.box(0,.749,0,length,.058,.394,plaster)
      }else k.box(0,y+.389,0,length,.778,.394,plaster)
      k.box(0,y+3.113,0,length,.754,.394,plaster)
      for(let i=0;i<count;i++){
        const u=step*(i+.5-count/2)
        for(const s of side)k.box(u+s*(step+2.04)/4,y+1.757,0,(step-2.04)/2,1.958,.394,plaster)
        k.group(u,y+1.757,0,0,q=>courtWindow(q,i,row,random))
        // Runoff is local to selected sill ends, never spread over the facade.
        const salt=seed+row*3+i
        if(salt%4===0)runoff(k,u+.89*(salt%3-1),y+.70,.198,.255,.21+.07*(salt%5))
      }
      const edge=y+storey
      k.box(0,edge-.02,.157,length,.094,.189,sill)
      k.box(0,edge-.094,.202,length,.025,.048,steel)
    }
    // Box gutter, folded return and union straps below the roof kerb.
    k.box(0,14.188,.196,length,.181,.198,steel)
    k.box(0,14.113,.297,length,.022,.022,sash)
    for(let i=1;i<count;i++)k.box(step*(i-count/2),14.19,.295,.052,.17,.013,pale)
    if(high)return
    for(const s of side)downpipe(k,s*(length/2-.14),(seed+s)%3!==0)
  })
}
function skylight(b:Kit){
  const y=courtHeight
  // The diffusing roof and the solar aperture share their four edges. Bolts,
  // main trusses, the catwalk and the secondary grid can all cast shadows.
  b.box(0,y+.121,0,19.26,.088,16.48,{mat:'sky',color:0xe3edf7,emit:4.47,circuit:8})
  b.box(0,y+.039,0,18.82,.021,15.929,clear)
  b.light({x:0,y:y+.066,z:0,w:17.914,d:14.86,normal:[0,-1,0],fixedSun:true,sun:[.328,1,.374],
    color:0xe3f1ff,power:42.5,circuit:8,id:'188 skylight'})
  for(let s of side){
    b.box(9.014*s,y-.035,0,.721,.273,16.05,sill)
    b.box(0,y-.035,s*7.629,17.309,.273,.716,sill)
  }
  // Compression gaskets sit on two depths of glazing bar.
  for(let j=0;j<=16;j++){
    const x=(j-8)*1.081
    b.box(x,y-.055,0,.057,.134,14.59,pale)
    b.box(x,y+.021,0,.067,.018,14.59,sash)
  }
  for(let i=0;i<=14;i++){
    const z=(i-7)*1.037
    b.box(0,y-.038,z,17.354,.114,.044,pale)
    b.box(0,y+.024,z,17.354,.011,.052,sash)
  }
  for(let i=0;i<=4;i++){
    const x=(i-2)*4.33
    b.box(x,y-.164,0,.236,.051,15.911,pale)
    b.box(x,y-.47,0,.195,.064,15.913,pale)
    b.box(x,y-.314,0,.039,.283,15.92,pale)
    for(const s of side){
      const wall=s<0?7.672:7.648
      b.box(x,y-.393,7.386*s,.273,.55,.251,steel)
      b.box(x,y-.65,(wall-.021)*s,.286,.48,.043,steel)
      b.box(x,y-.677,7.471*s,.316,.043,.381,pale)
      b.rod(x,y-.854,(wall-.039)*s,x,y-.694,7.335*s,.031,steel,8)
    }
    for(let j=-3;j<=3;j++)b.box(x,y-.316,j*2.07,.164,.283,.028,steel)
  }
  // An upper maintenance gangway spans the atrium. It is separated
  // vertically from the playable bridge in 07 beyond the glazed elevation.
  const base=7.028,z=-2.364
  b.box(0,base,z,18.51,.136,1.514,steel)
  for(const s of side){
    const u=z+s*.719
    b.box(0,base-.169,u,18.52,.286,.058,steel)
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
    channel(b,0,7.015*s,0,16.709)
  }
  b.group(0,0,-7.638,0,k=>{
    k.box(0,3.091,0,1.658,.512,.067,sash)
    k.print(0,3.091,.035,1.621,.476,label('188','GARDEN COURT','#234640','#e1d9b9',412,174))
    for(const s of side)for(const t of side)screw(k,s*.756,3.091+t*.207,.036,.012,bronze)
  })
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
