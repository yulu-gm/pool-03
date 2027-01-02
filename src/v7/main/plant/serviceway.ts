// The two cable ladders run to the penetration plates on the actual wall
// faces. Positive local Z on a wall points into the room.
import type {Kit} from '../../shared/kit'
import {api as a,small,side,paint,pi,out,tube,screw} from '../craft/shop'
import {bulkhead,strip,zinc} from './fixtures'

const iron=small(a.iron),rubber=small(a.ink),bracket=small(paint('steel',0x858779,.51))
const rail=paint('enamel',0x707e79,.52,.0023)

function ladder(b:Kit,cx:number,z:number){
  const left=cx<0?-25.65:.1,right=cx<0?-.1:25.65
  const mid=(left+right)*.5,length=right-left
  for(const s of side){
    b.box(mid,2.96,z+s*.163,length,.109,.018,rail)
    b.box(mid,2.91,z+s*.145,length,.009,.018,iron)
  }
  // The lower flange carries the rungs. Every sheathed feeder touches
  // their top face. The beam crosses the second suspension point.
  for(let i=0;i<68;i++)b.box(left+(i+.5)*length/68,2.927,z,.045,.025,.301,a.iron)
  for(const s of [-1,0,1]){
    const r=s===0?.026:.022
    b.rod(left+.03,2.9395+r,z+s*.084,right-.03,2.9395+r,z+s*.084,r,
      s===1?small(paint('rubber',0x504e3e)):rubber,8)
  }
  for(let i=0;i<5;i++){
    const x=cx-9.833+4.56*i,cap=i===1?3.164:3.4
    b.box(x,2.883,z,.064,.045,.472,a.iron)
    for(const t of side){
      const at=z+t*.206
      b.box(x,cap-.012,at,.077,.024,.07,bracket)
      b.cyl(x,(cap+2.838)*.5,at,.008,cap-2.838,zinc,6)
      b.box(x,2.851,at,.031,.019,.031,bracket)
      b.box(x+.284,2.959,z+t*.176,.28,.083,.008,bracket)
      for(const u of side)b.box(x+.284+.102*u,2.96,z+t*.183,.019,.019,.007,iron)
    }
  }
  // Firestop and a capped side outlet for each emergency bulkhead.
  for(const dir of side)b.group(dir<0?left:right,0,z,-dir*pi/2,k=>{
    const u=(z< -10.85?-.427:.432)*dir
    k.box(0,2.96,.015,.518,.228,.03,iron)
    k.box(0,2.96,.033,.402,.141,.006,small(a.rim))
    for(const t of side)screw(k,t*.223,2.959,.03,.009)
    tube(k,[[.25*Math.sign(u),2.955,.018],[u*.87,2.955,.018],[u,2.899,.018],[u,2.395,.018]],.011,iron,8,5)
    k.box(u,2.633,.016,.058,.018,.034,bracket)
    k.cyl(u,2.423,.018,.017,.043,zinc,7)
  })
}

function panelFeed(b:Kit){
  for(const s of side){
    const x=-7.9+s*.935
    b.box(x,2.973,-12.757,.216,.161,.11,rail)
    b.rod(x,2.973,-12.702,x,2.973,-12.5,.03,bracket)
    for(const z of [-12.679,-12.523])b.cyl(x,2.973,z,.041,.046,iron,8,out)
  }
  // A capped take-off travels under the concrete rib to the entry light.
  b.box(-12.957,3.151,-6.866,.148,.026,.153,iron)
  tube(b,[[-12.965,2.976,-8.563],[-12.965,3.111,-8.491],[-12.965,3.117,-8.17],
    [-12.965,3.117,-7.067],[-12.965,3.09,-6.892],[-12.944,2.937,-6.867]],.013,bracket,12,6)
  b.box(-12.965,3.137,-7.635,.052,.054,.024,iron)
  b.box(-12.965,2.97,-8.524,.137,.146,.04,iron)
}

function consoleFeed(b:Kit){
  // Isolate power from the recorder patch. Both conduit bends terminate
  // on the existing recessed two-way junction, above the console drops.
  b.box(19.955,2.957,-12.749,.332,.192,.126,rail)
  for(const s of side){
    const x=19.955+.079*s
    tube(b,[[x,2.957,-12.695],[x,2.958,-12.549],[x,3.013,-12.38],[x,3.291,-12.06],
      [x,3.348,-11.916],[x,3.348,-11.53]],.016,s<0?iron:bracket,12,7)
    for(const [y,z] of [[2.957,-12.658],[3.348,-11.561]])b.cyl(x,y,z,.024,.059,zinc,8,out)
  }
  b.box(19.955,3.361,-11.752,.236,.078,.026,bracket)
}

export function tubing(b:Kit,cx:number){
  for(const s of side)ladder(b,cx,-10.85+s*2.134)
  for(let i=0;i<5;i++){
    const x=cx-10.19+i*5.019
    b.box(x,3.282,-10.85,.348,.236,10.948,paint('concrete',0x89877e,.77))
    strip(b,x,-10.85,true,(cx>0?[.348,.737,.214,.146,.689]:[.76,.323,.213,.748,.455])[i],cx>0?0xbfddea:0xe7edd8,2.853,3.163)
  }
  for(const z of [-8.284,-13.411])for(const s of side){
    const edge=cx+s*(s*cx>0?12.75:12.8)
    bulkhead(b,edge,2.304,z,-s*pi/2,.162)
  }
  if(cx<0)panelFeed(b)
  else consoleFeed(b)
}
