import type { Kit } from '../../shared/kit'
import {apronPair} from './landing-pair'
import {bendWear} from './stair-use'
import {footLight} from './stair-light'
import {inwardWall} from './stair-window'
import {closure,luminaire,stairWall as wall} from './stair-finishes'
import {bracket,serviceDrop,serviceRun,sealLanding} from './stair-services'
import { ink, trim, sides, nickel, reveal } from './finish'

const soffit=ink('concrete',0xbfbbaa,.74)
const rough=ink('concrete',0x918d81,.75)
const base=trim('rubber',0x655f52)
const tint:Record<string,number>={A:0xe1ffff,B:0xd3efed,C:0xffdeb6,D:0xd8ecff,E:0xf9e5c3,F:0xffe1b1}
const clear=2.805

// The first two fittings on the common apron have matching transfer
// sources in L0. Keep both their flux and their open glass distribution.
type Feed=[power:number,color?:number,side?:number,spread?:boolean]
function strip(b:Kit,id:string,x:number,y:number,z:number,anchor:number,feed:Feed,angle=0){
  const [power,shade,side=0,spread=false]=feed
  const color=shade??tint[id]
  const watt=side?power*2:power
  luminaire(b,x,y,z,color,anchor,angle,Math.min(5.32,6.98*watt),side)
  b.light({x:x+side*.04,y:y-.001,z,w:side?.087:.174,d:1.121,color,power,circuit:9,id:'flight:'+id,
    distribution:spread?undefined:'prism'})
}
// Lamps are listed from the original threshold towards the destination.
// A warm end-of-life tube and a cool replacement bracket a transfer.
const feeds:Record<string,Feed[]>={
  A:[[.343,0xfdf4d7,-1],[.074,0xb7cec6,1],[.181,0xf5eed2,-1],[.096,0xcfe2cf,1]],
  B:[[.253,0xd6ece2,-1],[.053,0xfbdcaa,1],[.125,0xe1eff7,-1],[.344,0xd0e9db,0,true]],
  D:[[.528,0xdaebea],[.103,0xf1e3c5,-1],[.318,0xd4e6ff,1]],
}
function feed(id:string,grade:number,bays:number,i:number,start:boolean):Feed{
  if(grade){
    if(id==='A')return [.482,0xd2ebe8]
    if(id==='B')return [.558,0xe0faf6]
    if(id==='F')return grade>0?[.343,0xffd99a,-1]:[.366,0xffdeb5,1]
    if(id==='E')return [.469,0xffe5bc,0,true]
  }
  switch(id){
    case 'A':return feeds.A[i+(start?0:2)]
    case 'D':return feeds.D[i]
    case 'B':return bays>1?feeds.B[i]:[.506,0xc1e5f2]
    case 'E':return [.52,undefined,0,true]
    default:return [.474]
  }
}

// Keep the outer shell separate from the walkable deck. The cross wall
// at a threshold belongs to the destination room. Only the small gap from
// the jamb to the narrower stair run is infilled on this side.
// Imported diffuse at real landing apertures, just inside the other room.
// The two modules have separate light transport solves. A landing cut is
// neither an opaque black void nor a directly visible strip light. Fluxes
// below distinguish pool daylight, office panels and the service corridors.
const spill:Record<string,[number,number]>={
  west:[0xfff0cb,.374],sun:[0xdaf8ff,.786],wet:[0xe3ead4,.249],deck:[0xdbf5f9,.42],
  gate:[0xf8ecc8,.332],pipe:[0xe6e2cb,.193],back:[0xe0eadb,.317],
  pbx:[0xcfe2d9,.324],stair:[0xffefd2,.322],south:[0xf0f5e3,.402],guest:[0xffd797,.267]
}
export function portal(b:Kit,half:number,room:string,apron=0){
  const [color,power]=spill[room]
  b.light({x:-.632,y:1.39,z:0,w:1.91,d:2.013,normal:[1,0,0],circuit:9,
    transfer:true,power,color,id:'opening:'+room})
  closure(b,half,room)
  if(half>=1.04)return
  const lip=half-.014
  for(const s of sides){
    // The 2.08 m jamb opening flares beyond the 1.72 m stair deck.
    // Carry its floor to the return, leaving C/D's shared apron intact.
    // Extend to the back of the return. Stopping at the clear opening
    // exposed the lower storey through the last 18 mm beside the jamb.
    if(s!==apron)b.box(.09,-.129,s*(half+1.117)/2,.18,.258,1.117-half,rough)
    b.box(.238,1.353,s*((lip+1.117)/2),.116,2.706,1.117-lip,wall)
    b.block(.238,1.353,s*((lip+1.117)/2),.116,2.706,1.117-lip,'jamb:stair')
    // A folded stainless-steel guard protects the short exposed return.
    b.box(.1765,.175,s*(lip+.089),.007,.344,.178,nickel)
    b.box(.235,.174,s*(lip-.003),.121,.342,.006,nickel)
    b.box(.178,1.372,s*(lip+.009),.004,2.05,.018,reveal)
    for(const y of [.036,.316])b.rod(.171,y,s*(lip+.15),.174,y,s*(lip+.15),.006,reveal,9)
  }
}

export function enclose(b:Kit,id:string,length:number,h:number,s:number,first:boolean,last:boolean,turn:number){
  const y=Math.min(0,h), top=Math.max(0,h)
  const dx=first?.151:0,stop=last?.151:0,span=length-dx-stop
  const r=Math.atan2(h,length)
  if(span>.001){
    for(const n of sides){
      // The outgoing wall owns the entire inside corner. Trim the end
      // of the incoming return, preserving the visible line of the base.
      const width=span-(n===turn?.11:0)
      if(width>.001)inwardWall(b,id,n,dx,dx+width,s,y-.36,top+clear+.22,h?{...wall,density:14}:wall)
      if(!h){
        const a=first&&s<1?.296:dx, end=length-(last&&s<1?.296:stop)
        if(end>a)b.box((a+end)/2,.077,n*(s-.006),end-a,.154,.012,base)
      }
    }
  }
  // Pitch the soffit, leaving a constant vertical clearance above the
  // nosing line. The two ends tuck into the landing slab.
  b.box(length/2,clear+h/2+.09,0,Math.hypot(length,h)+(h?.021:0),.18,2*s,soffit,[0,0,r])
  if(length>2.75){
    const bays=Math.ceil(length/(h?5.9:4.95))
    if(!h)serviceRun(b,id,length,bays,clear,s,first,last)
    for(let i=0;i<bays;i++){
      const k=(i+.5)/bays
      strip(b,id,length*k,h*k+(h?2.55:2.638),0,h*k+clear+.09-.09/Math.cos(r),feed(id,h,bays,i,first),r)
    }
  }
}
export function landingShell(b:Kit,id:string,s:number,turn:number,feed:boolean){
  b.box(s+.055,1.26,0,.11,3.415,2*s,wall)
  b.box(.055,1.26,-turn*(s+.055),2*s+.11,3.415,.11,wall)
  b.box(0,clear+.09,0,2*s,.18,2*s,soffit)
  b.box(s-.006,.077,0,.012,.154,2*s,base)
  b.box(-.006,.077,-turn*(s-.006),2*s-.012,.154,.012,base)
  bendWear(b,id,s,turn)
  const bend:Record<string,Feed>={A:[.169,0xe9e3c1,1],B:[.358,0xd7ebf4],D:[.28,undefined,0,true],
    E:[.191,0xf8d4a7,1],F:feed?[.28,undefined,0,true]:[.123,0xffd495,1]}
  strip(b,id,0,2.632,0,clear,bend[id])
}

// A purpose-built combined C/D shaft. The east return passes over the
// descending feeder; isolated tubes here would cut across one another.
// Envelopes stop at P−1's south wall, under F and over the J passage.
export function shaft(b:Kit){
  function xWall(x:number,z0:number,z1:number,low:number,high:number){
    b.box(x,(low+high)/2,(z0+z1)/2,.112,high-low,z1-z0,wall)
  }
  function zWall(z:number,x0:number,x1:number,low:number,high:number,finish=wall){
    b.box((x0+x1)/2,(low+high)/2,z,x1-x0,high-low,.112,finish)
  }
  function flat(x0:number,x1:number,z0:number,z1:number,y:number,top=false){
    b.box((x0+x1)/2,y,(z0+z1)/2,x1-x0,.148,z1-z0,top?soffit:rough)
  }
  const low=-11.908
  // Outer stair tower. At the bottom a full-height opening admits C
  // from the east garage door. The last landing floats over J's roof.
  // Keep the same stepped perimeter. Carry the long walls continuously
  // across the return, and put the lower joint inside the landing slab.
  // A vertical joint at z=11.07 split both rail shadows in the close view.
  for(const x of [34.034,37.966]){
    xWall(x,3.14,11.07,low,-9.09)
    xWall(x,3.14,11.79,-9.09,-.437)
    xWall(x,3.252,11.79,-.437,2.931)
  }
  zWall(11.846,33.978,38.022,-9.09,2.931)
  flat(34.09,37.91,11.07,11.79,-9.07)
  zWall(11.014,34.09,37.91,low,-8.9955)
  flat(34.09,37.91,3.14,10.958,-11.982)
  flat(34.09,37.91,3.14,11.79,2.857,true)
  zWall(3.084,34.09,36.19,low,-8.879)
  zWall(3.084,33.978,38.022,-8.731,-.487)
  // The sunlit face opposite the high windows has the grey washable
  // finish used on the service side, including the lower return.
  const lining={...ink('paint',0x908d80,.741),density:19}
  zWall(3.084,35.81,37.91,-.339,2.931,lining)
  // Lower corridor between the pipe room threshold and the shaft.
  xWall(37.966,.49,3.14,low,-8.879)
  zWall(.434,33.94,38.022,low,-8.879)
  zWall(2.266,33.94,36.19,low,-8.879)
  xWall(36.134,2.322,3.028,low,-8.879)
  // Give both slabs 28 mm of bearing on the north and east walls.
  // Edge contact alone can expose the sky at the pipe-room header.
  flat(33.8,37.938,.462,3.14,-11.982)
  flat(33.8,37.938,.462,3.14,-8.805,true)
  // Shared landing and north tower above the training pool plate.
  flat(30.9,38.46,-2.76,3.14,-.413)
  flat(30.9,38.46,-2.76,3.14,7.196,true)
  inwardWall(b,'D',-1,30.9,38.572,2.76,-.437,7.23,wall,true)
  // The far cheek receives the oblique shadow of the upper sash.
  // Extra resolution is confined to this face of the return.
  b.box(38.516,3.3965,.19,.112,7.667,5.9,{...wall,density:24})
  // The shaft mouth remains 1.72 m wide and 2.931 m high. The lining
  // above is set back a wall thickness from the lower return. Carry
  // both leaves over the opening on one 224 by 252 mm lintel with
  // 112 mm bearing either side, not a line of contact at z = 3.14.
  zWall(3.196,30.9,34.09,-.437,2.931,lining)
  zWall(3.196,37.91,38.572,-.437,2.931,lining)
  b.box(36,3.057,3.14,4.044,.252,.224,{...ink('concrete',0x888477,.756),density:20})
  zWall(3.196,30.9,33.978,2.931,3.183,lining)
  zWall(3.196,38.022,38.572,2.931,3.183,lining)
  zWall(3.196,30.9,38.572,3.183,7.23,lining)
  // C and D have a 258 mm apron. Beyond the last tread the west
  // return meets the thinner 250 mm office slab. Step up the rebate
  // here so a grazing view under the rail cannot reach the ramp roof.
  xWall(30.956,-2.76,2.06,-.339,-.258)
  // Bear 28 mm under the office slab. Edge contact at x=30.9 alone
  // leaves single-pixel cracks between independently clipped faces.
  b.box(30.942,-.2945,2.6,.14,.089,1.08,wall)
  xWall(30.956,-2.76,3.14,3.15,4.041)
  xWall(30.956,-2.76,.09,4.041,7.122)
  xWall(30.956,1.81,3.14,4.041,7.122)
  // Behind the office's independent door frames a closed steel pier
  // and the stair-side lining of the two returns catch the shaft light.
  for(const [z0,z1] of [[-.783,.083],[2.317,3.14]])
    b.box(31.138,1.575,(z0+z1)/2,.116,3.15,z1-z0,wall)
  for(const [z0,z1] of [[-1.054,-.783],[.083,.354],[2.046,2.317],[-2.76,-2.746]])
    b.box(31.138,2.928,(z0+z1)/2,.116,.444,z1-z0,wall)
  // The west feeder covers only one side of this opening. Carry the
  // hanging C fitting on ledgers bolted between the two tower walls.
  for(const s of sides){
    const z=4+s*.425
    b.box(36,-.325,z,3.82,.134,.132,ink('enamel',0x615e51,.51))
    for(const side of sides)b.box(36+side*1.901,-.342,z,.018,.168,.219,rough)
  }
  serviceDrop(b,-2.9125,2.783)
  serviceDrop(b,-8.7375,-3.1705)
  // Small landing seats carry the exposed edges of the returns. At
  // -8.7375 the bottom angle is still above the roof of the J passage.
  for(const [z,t] of [[10.93,-2.9125],[4,-5.825],[10.93,-8.7375]]){
    if(t>-8)sealLanding(b,t-.258,z)
    for(const side of sides){
      const top=t-.258
      b.box(36,top-.034,z+side*.783,3.82,.068,.124,rough)
      if(t>-8)for(const sign of sides)bracket(b,36-sign*1.91,top-.068,z+side*.734,sign)
    }
  }
  for(const x of [36.82,38.386]){
    b.box(x,1.824,-.475,.143,.136,4.57,rough)
    b.box(x,1.894,-.475,.172,.011,4.57,reveal)
  }
}

export function cabinLights(b:Kit){
  for(const [id,x,y,z,color,power,anchor] of apronPair)
    strip(b,id,x,y+.001,z,anchor,[power,color,0,true])
  strip(b,'D',37.602,5.197,-.447,7.122,[.179,0xd9ebe1,1])
  strip(b,'C',34.95,2.562,4.55,2.783,[.536,0xffdea3])
  strip(b,'C',36,.013,10.93,2.783,[.687,0xffe5ba])
  strip(b,'C',36,-3.179,4,-.392,[.298,0xcadacf,1,true])
  strip(b,'C',36,-6.088,10.93,-3.1705,[.674,0xffe3ac,0,true])
  strip(b,'C',37.05,-9.093,1.95,-8.879,[.488,0xe4ecd6,0,true])
  footLight(b)
}
