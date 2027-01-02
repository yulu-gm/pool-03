import type { Kit, Surface } from '../../shared/kit'
import { graphic, fill, line } from '../../../print'
import { api as a, paint, pi, side, up, rng, small } from '../craft/shop'

const green={...paint('tile',0x426556,.28),scale:.72/(6*.3048),density:8}
const lip=paint('enamel',0x495e56,.39)
const curb=paint('stone',0x4a5041,.48)
const edge=paint('enamel',0xa0a28f,.47)
const enamel=paint('enamel',0x515b55,.43)
const shoe=paint('enamel',0x393f3e,.51)
const stain:Surface={mat:'trace',color:0x442f25,rough:.95}

const tide=graphic('188-runoff',96,193,(g,w,h)=>{
  const random=rng(811)
  for(let j=0;j<78;j++){
    const x=w/2+w*.41*(random()+random()-1)
    const y=.12*random()*h,l=(.057+.93*random()**2)*h
    const grad=g.createLinearGradient(0,y,0,y+l)
    grad.addColorStop(0,'rgba(132,98,50,0)')
    grad.addColorStop(.14,'rgba(139,115,86,.15)')
    grad.addColorStop(1,'rgba(110,100,69,0)')
    g.fillStyle=grad
    g.fillRect(x,y,random()*3+.4,l)
  }
  for(let j=0;j<281;j++)fill(g,'rgba(87,72,41,.23)',w/2+w*.42*(random()+random()-1),
    random()**2*h,random()*1.6,random()*4.1)
})

export function runoff(k:Kit,x:number,top:number,z:number,w:number,h:number){
  k.print(x,top-h/2,z,w,h,tide,0,stain)
}

// Run the same glazed dado around the recessed door returns. The existing
// bronze footing inside the wall opening stops just short of this stone cove.
export function dado(k:Kit,w:number,face=.197,depth=.394){
  k.box(0,.36,face-depth/2,w,.72,depth,green)
  k.box(0,.709,face+.0035,w,.022,.007,lip)
  k.box(0,.082,face+.008,w,.116,.016,curb)
  k.box(0,.144,face+.007,w,.008,.014,edge)
  k.box(0,.012,face+.011,w,.024,.022,shoe)
}
export function recesses(b:Kit){
  // Each return is measured to the outside edge of the corresponding V7H
  // jamb. No surface crosses the original clear opening or the sill.
  function run(x:number,z:number,angle:number,length:number){
    b.group(x,0,z,angle,k=>dado(k,length,.017,.018))
  }
  for(const s of side){
    run(s*1.84725,7.95,pi,1.2945)
    run(s*9.07175,7.95,pi,.5565)
    run(9.35,s*1.478,-pi/2,.556)
  }
  run(-9.35,4.843,pi/2,.514)
  run(-9.35,7.7055,pi/2,.411)
}

export function downpipe(k:Kit,u:number,old:boolean){
  // A cast shoe and sleeve bear on the kerb. The top socket is let into
  // the perimeter gutter. Each collar returns to a backplate in the pier.
  k.cyl(u,7.114,.256,.044,13.998,enamel,12)
  for(const y of [.065,14.085])k.cyl(u,y,.256,.061,.13,shoe,12)
  for(let j=0;j<8;j++){
    const y=.397+j*1.754
    k.box(u,y,.218,.128,.07,.049,enamel)
    k.cyl(u,y,.256,.053,.048,j%2?enamel:a.iron,10)
  }
  k.cyl(u,.141,.256,.055,.027,a.iron,11)
  if(old){
    runoff(k,u,.682,.198,.258,.513)
    runoff(k,u,3.22,.198,.252,.68)
  }
}

const grate=graphic('188-sump-lid',315,56,(g,w,h)=>{
  fill(g,'#808580',0,0,w,h)
  for(let j=0;j<21;j++){
    const x=8+j*15
    line(g,'#5d605e',10,x,6,x,h-5)
    g.clearRect(x-4,8,8,h-16)
    line(g,'#d0cbb6',1,x+5,7,x+5,h-7)
  }
  for(const x of [15,w-15]){
    fill(g,'#424541',x-3,23,6,9)
    fill(g,'#c0bcae',x-2,25,5,5)
    fill(g,'#4f504a',x-2,27,5,1)
  }
})
const channelSurface=paint('steel',0xb7bcb6,.52)
export function channel(b:Kit,x:number,z:number,yaw:number,length:number){
  // 610 mm removable grates sit inside a pair of continuous steel angles.
  // Keep the slots in a single reusable impression instead of 2,000 bars.
  b.group(x,0,z,yaw,k=>{
    k.box(0,.003,0,length,.006,.123,paint('rubber',0x141413,.84))
    for(const s of side)k.box(0,.012,s*.058,length,.008,.008,enamel)
    const count=Math.round(length/.61),pitch=length/count
    for(let i=0;i<count;i++)
      k.print((i+.5)*pitch-length/2,.014,0,pitch-.006,.108,grate,up,small(channelSurface))
  })
}
