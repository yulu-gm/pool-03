import { retiredBoard } from './retired'
import { bearings, highLight, waste } from './deck-services'
import { cove, jets, louvre, pier } from './rinse'
import type { Kit } from '../../shared/kit'
import { deck, dull, guard, notice, overhead, paintText,
  pi, sides, slab, solid, stairs, strip, surface, tile, trim, windowBay } from './construction'

export function colonnade(b:Kit){
  surface(b,'columns')
  // Nine pairs of tiled, load-bearing piers. Water stops at a kerbed
  // threshold, with the slight change of level carried under each arch.
  cove(b)
  jets(b)
  for(const x of [-29.685,-13.435]){
    louvre(b,x,3.278,-17.18,0)
    louvre(b,x,3.278,-5.86,pi)
  }
  const x0=-34.56,p=3.25
  for(let i=0;i<9;i++){
    const x=x0+i*p
    for(const s of sides)pier(b,i,s)
    b.box(x,4.205,-11.52,.672,.19,11.32,overhead)
    if(i===8)continue
    const spare=i===2||i===7
    strip(b,x+p/2,4.3,-11.52,0,'columns / '+i,[.245,.809,.217,0,.674,0,.164,.321][i],spare?7:0)
    if(i%3===1)for(const a of sides)strip(b,x+p/2,4.3,-11.52+a*4.578,pi/2,'columns perimeter',a<0?.514:.158)
  }
  for(const s of sides){
    const z=-11.52+2.62*s
    // Cast the tie beams between the full-width rafters. Avoid a second
    // face over the bottom of the crosshead at every bearing.
    let l=-37.25
    for(let j=0;j<=9;j++){
      const end=j===9?-5.82:x0+j*p-.336
      b.box((l+end)/2,4.205,z,end-l,.19,.742,overhead)
      l=end+.672
    }
  }
  solid(b,-37.4,1.24,-11.52,.3,2.48,11.52,tile,'shallow-sill')
  solid(b,-37.4,4.086,-11.52,.3,.428,11.52,tile,'shallow-head')
  for(let i=0;i<2;i++){
    const z=-14.4+i*5.76
    windowBay(b,-37.4,3.176,z,4.74,1.392,pi/2,5,'column borrowed light',4.668)
  }
  for(const [z,w] of [[-17.025,.51],[-11.52,1.02],[-6.015,.51]])
    solid(b,-37.4,3.176,z,.3,1.392,w,tile,'shallow-mullion')
  // A raised stone saddle contains the shallow hall. Its dry face
  // conceals the optical step where the submerged tile becomes mortar.
  const kerb=.074
  for(const z of [-17.08,-5.96]){
    const x=z<-10?-20:-21.56
    b.box(x,kerb/2,z,2.08,kerb,.238,trim)
    b.walk(x,kerb,z,2.08,.238,'column-saddle')
    for(let j=-3;j<=3;j++)b.box(x,kerb+.001,z+j*.028,2.06,.003,.011,dull)
  }
  b.box(-5.88,kerb/2,-11.52,.24,kerb,2.08,trim)
  b.walk(-5.88,kerb,-11.52,.24,2.08,'column-saddle')
  for(let j=-3;j<=3;j++)b.box(-5.88+j*.028,kerb+.001,-11.52,.012,.003,2.06,dull)
  notice(b,-18.023,1.752,-17.178,.81,.312,0,'08','DIVING HALL')
  notice(b,-5.821,1.682,-13.462,.77,.312,-pi/2,'01','HIGH BOARD')
  notice(b,-23.54,1.683,-5.862,.90,.29,pi,'25 m','TRAINING POOL')
}

export function platform(b:Kit){
  const y=2.695
  // V7H has a 160 mm intersection of the access stair with the upper
  // diving board. The projecting slab terminates behind the rail, 190 mm
  // narrower, preserving both stair width and the B landing centreline.
  slab(b,6.65,13.37,-17.13,-11.16,y,0,'01-landing',{...tile,contact:32})
  // The external wall owns the raised sill of B. Register its top once.
  b.walk(10.4,y,-17.205,2.4,.15,'01-B-sill')
  slab(b,-4.10,6.65,-17.03,-14.4,y,y-.31,'01-board',deck)
  stairs(b,1.23,-13.14,0,0,y,5.42,2.46,16,'01-steps')
  bearings(b)
  b.box(-4.108,2.537,-15.715,.016,.305,2.632,trim)
  for(let i=0;i<5;i++)b.box(-4.05+i*.062,2.697,-15.715,.033,.004,2.521,dull)
  guard(b,-3.60,y,-16.83,8.93,-16.83)
  guard(b,11.87,y,-16.83,13.19,-16.83)
  guard(b,13.19,y,-16.83,13.19,-11.297,{joined:true})
  guard(b,13.19,y,-11.297,6.81,-11.297,{joined:true})
  guard(b,6.81,y,-11.297,6.81,-11.933,{joined:true})
  guard(b,-3.60,y,-14.563,1.38,-14.563)
  retiredBoard(b,y)
  paintText(b,8.863,1.471,-11.156,1.719,1.178,'01',0)
  notice(b,8.422,y+1.47,-17.129,.957,.281,0,'STAIR B','ARCHIVE LEVEL')
  solid(b,14.52,1.555,-11.52,.30,3.11,11.52,tile,'01-sill')
  solid(b,14.52,5.132,-11.52,.30,.636,11.52,tile,'01-head')
  for(let i=0;i<2;i++)highLight(b,-14.4+i*5.76)
  louvre(b,-2.042,3.994,-5.86,pi)
  louvre(b,9.374,3.994,-5.86,pi)
  for(const [z,w] of [[-17.01,.54],[-11.52,1.08],[-6.03,.54]])
    solid(b,14.52,3.962,z,.30,1.704,w,tile,'01-window-pier')
  // Carry all four roof beams into solid walls, clear of B's lintel.
  for(const x of [-3.881,1.381,6.643,11.905]){
    b.box(x,5.255,-11.495,.351,.39,11.27,overhead)
    const spare=x>11
    for(const z of [-8.4,-15.5])strip(b,x,5.06,z,0,'01 board',spare&&z<-11?.233:x<0&&z<-11?.466:x<8?(z<-11?.808:.184):.455,
      spare&&z<-11?7:0)
  }
  waste(b)
}
