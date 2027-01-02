import type {Kit,Surface,Motion} from '../shared/kit'
import {links} from '../shared/world'
import {plate} from './structure/finish'
import {side,small,paint,round,screw} from './craft/shop'
import {brass,bronze,nickel,gasket,landingSignal,cabinSwitches} from './lift-panel'
import {lightWell,interior,sill,approach,guides,kick} from './lift-car'
import {banks} from './lift-lamps'

const champagne:Surface={mat:'steel',color:0xb7ab97,rough:.337,density:21,bevel:.002}
const satin:Surface={mat:'steel',color:0x87887f,rough:.316,density:27,bevel:.002}
const trim:Surface={mat:'brass',color:0xbca062,rough:.28,bevel:.002}
const dark:Surface={mat:'rubber',color:0x272723,density:2}
const walnut:Surface={mat:'wood',color:0x704333}
const glass:Surface={mat:'mirror',color:0xbfc1b6}
const [[cx,top,north],[, ,cz], [,bottom],[,,south]]=links.H.path
export const car={x:cx,top,bottom,z:cz,north,south,drop:top-bottom}
const tracks=[-.107,-.067,-.027]
const keyAt=(s:number)=>s<0?'liftTop':'liftBottom'

// Each landing has a 3.10 m structural opening. Three linked runners
// per side let 1.14 m of mirror or steel telescope into a 400 mm pocket.
// Fixed wall panels start at x = ±1.55, well outside the longest stroke.
function landing(q:Kit,s:number){
  const lip=s<0?.245:.145
  q.walk(0,0,-.22,2.38,.44,'H')
  q.box(0,-.067,-lip/2,3.014,.106,lip,champagne)
  sill(q,tracks,-lip,-.0005,3.014)
  if(s<0)approach(q)
  q.box(0,3.083,0,3.10,1.466,.29,walnut)
  if(s<0)q.box(0,2.353,-.188,2.543,.104,.11,satin)
  q.box(0,2.382,.018,2.56,.172,.302,trim)
  q.box(0,2.294,.098,.573,.008,.087,gasket)
  q.box(0,2.29,.098,.531,.006,.067,{mat:'lamp',color:0xffe8c9,emit:1.47,circuit:9})
  for(const t of side){
    q.box(.273*t,2.289,.098,.015,.01,.084,round(nickel,.002))
    q.box(.134*t,2.286,.098,.004,.004,.08,bronze)
    q.box(0,2.289,.098+.038*t,.531,.009,.009,round(brass,.001))
    q.cyl(.273*t,2.283,.098,.0043,.002,bronze,9)
  }
  for(const t of side){
    // Butt the three steps of the return. The backs are visible in the
    // narrow gap between the two sets of doors during their stroke.
    q.box(1.38775*t,1.175,.075,.3245,2.35,.15,walnut)
    q.box(1.19125*t,1.148,.0845,.0685,2.296,.169,trim)
    q.box(1.151*t,1.148,.0825,.012,2.296,.165,bronze)
    q.box(1.534*t,1.151,-.07,.01,2.302,.139,gasket)
    q.block(1.37*t,1.17,.077,.44,2.34,.164,'lift:return')
    for(let i=0;i<3;i++){
      const x=t*(.1925+.38*i),z=tracks[2-i],w=i?.389:.382
      q.motion({key:keyAt(s),move:[.381*(3-i)*t,0,0]},m=>{
        guides(m,x,z)
        m.box(x,1.146,z,w,2.28,.026,s<0?glass:champagne)
        m.box(x-t*(w/2-.004),1.146,z+.01565,.007,2.278,.0053,i?nickel:gasket)
        // The rubber lips close both the meeting line and the two
        // stepped joints. The sill and outer pocket stay clear.
        if(i<2)m.box(x+.184*t,1.146,z-.0172,.019,2.278,.0084,gasket)
        if(!i&&t<0)m.box(0,1.146,z-.0165,.026,2.28,.007,gasket)
        m.box(x,.11125,z+.015,w-.02,.2005,.004,champagne)
        m.box(x,.214,z+.016,w-.02,.005,.005,brass)
        for(const h of [1.016,1.05])m.box(x,h,z+.015,w-.016,.013,.004,trim)
        m.block(x,1.145,z,.386,2.29,.03,'lift:door')
      })
    }
    if(s<0){
      q.box(1.37*t,.113,.154,.284,.226,.008,champagne)
      q.box(1.37*t,.227,.158,.283,.013,.012,bronze)
      for(const v of side)for(const h of [.03,.192])screw(q,1.37*t+v*.12,h,.158,.0056,brass)
    }
  }
  landingSignal(q,s>0)
  plate(q,0,2.65,.149,1.154,.23,s<0?'SERVICE LIFT':'HOTEL LOBBY','THROUGH CAR','H')
}

// The car doors have a smaller throw and a second set of two tracks.
// A compression strip meets on the centreline. A brush closes each
// stepped joint without extending into the fixed jamb when stacked.
function leaves(q:Kit,s:number,carrier:Motion['carrier']){
  for(const t of side)for(const i of [0,1]){
    const x=(.198+.386*i)*t,z=(1.907-.06*i)*s
    q.motion({key:keyAt(s),carrier,move:[(.766-.383*i)*t,0,0]},m=>{
      guides(m,x,z)
      m.box(x,1.144,z,.393,2.276,.044,champagne)
      m.block(x,1.144,z,.396,2.288,.051,'cab:door')
      m.box(x,1.144,z-.0235*s,.366,2.249,.003,satin)
      m.box(x-.19*t,1.144,z-.024*s,.01,2.274,.004,gasket)
      if(!i){
        if(t<0)m.box(0,1.144,z+.026*s,.028,2.276,.008,gasket)
        m.box(x+.186*t,1.144,z-.0298*s,.024,2.276,.0155,gasket)
      }
      m.box(x,.117,z-.0265*s,.371,.187,.003,round(nickel,.0015))
      kick(m,x,z,s,t,!i)
      m.box(x,.216,z-.027*s,.37,.008,.004,bronze)
      for(const h of [1.017,1.052])m.box(x,h,z-.0265*s,.37,.012,.003,brass)
    })
  }
}

export function build(b:Kit){
  const shift=cz-north
  for(const s of side)b.group(cx,s<0?top:bottom,s<0?north:south,s<0?Math.PI:0,q=>landing(q,s))
  // Close the shaft around the 30 mm running gaps. The asymmetric
  // landings are 2.23 m and 2.13 m from the car centre respectively.
  const roof=top+2.64,pit=bottom-.29
  for(const y of [roof+.08,pit-.08])b.box(cx,y,cz,3.078,.16,2*shift,dark)
  b.box(cx,(pit+bottom-.12)/2,south-.06,3.03,bottom-.12-pit,.12,dark)
  for(const s of side){
    b.box(cx+s*1.584,(roof+pit)/2,cz,.09,roof-pit,2*shift,dark)
    const lo=s<0?pit:bottom+3.30,hi=s<0?top-.12:roof
    // The car's rear pocket is exposed only at 00. Leave its 2.64 m
    // section of the shaft visible but open in the bake, so the lower
    // landing can be projected into the car's rest frame.
    const end=s>0?top-.01:hi
    b.box(cx,(lo+end)/2,cz+2.13*s,3.078,end-lo,.12,dark)
    if(s>0)b.box(cx,(end+hi)/2,cz+2.13*s,3.078,hi-end,.12,{...dark,shadow:false})
    b.rod(cx+s*1.4,pit,cz,cx+s*1.4,roof,cz,.048,small(paint('steel',0x756958,.57)))
  }
  b.walk(cx,top,cz,2.55,2*shift-.57,'H')
  b.walk(cx,bottom,cz,2.55,2*shift-.57,'H')
  b.group(cx,top,cz,0,q=>{
    const carrier={key:'liftTravel',rise:bottom-top}
    for(const s of side)leaves(q,s,carrier)
    q.motion({key:'liftTravel',move:[0,bottom-top,0]},interior)
    cabinSwitches(q,carrier)
    lightWell(q)
    banks(q)
  })
  for(const s of side){
    const y=s<0?top:bottom,z=s<0?north:south
    b.light({x:cx,y:y+2.286,z:z+.098*s,w:.531,d:.067,power:.047,color:0xffe8c9,circuit:9})
    // Spill from the warm lobby and cold plant landing across the module seam.
    b.light({x:cx,y:y+2.08,z:z+1.56*s,w:2.21,d:2.44,normal:[0,0,-s],
      power:s<0?.39:.165,color:s<0?0xffdbb6:0xcee1e0,circuit:9,transfer:true})
    b.box(cx,y+1.89,z+1.91*s,3.5,3.8,.051,{...walnut,bakeOnly:true})
    // The car is charted at the upper stop. Give the outward-facing pocket
    // covers their landing spill in this same rest frame.
    if(s>0){
      // Side openings of the two 00 clock hall cages cast grazing
      // light across the push plates. Project the return into the parked
      // car's bake only. The actual fixtures belong to the 00 module.
      for(const floor of [bottom,top])for(const t of side)
        b.light({x:cx+t*(2.074-.081),y:floor+1.936,z:z+.15+.145,w:.079,d:.284,
          normal:[-t,0,-.319],power:.089*.199,color:0xffd8ad,circuit:9,transfer:floor===top})
      b.light({x:cx,y:top+2.08,z:z+1.56,w:2.21,d:2.44,normal:[0,0,-1],transfer:true,
        power:.165,color:0xcee1e0,circuit:9})
      b.light({x:cx,y:top+2.286,z:z+.098,w:.531,d:.067,power:.047,color:0xffe8c9,circuit:9,transfer:true})
      b.box(cx,top+1.89,z+1.91,3.5,3.8,.051,{...walnut,bakeOnly:true})
    }
  }
}
