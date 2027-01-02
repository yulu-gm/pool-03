import {BufferGeometry, Float32BufferAttribute} from 'three'
import type {Kit} from '../../shared/kit'
import {paint,small,pi,side,rng,api as a} from '../craft/shop'

// A 32 mm return bends in the YZ plane. The last straight section
// enters the second back slat normal to its pitched front face.
export const backAngle=.125
export const backCentre=(j:number)=>[.58+.102*j,.242+.0128*j] as const
export const seatSlot=(j:number)=>(j-2.5)*.091-.025
const [backY,z]=backCentre(1)
const rear=z-.021/Math.cos(backAngle),front=seatSlot(0)
const bend=.068,turn=pi/2+backAngle
const crownZ=front+bend-bend*Math.cos(turn)
const base=backY+Math.tan(backAngle)*(rear-crownZ)-bend*Math.sin(turn)
const top=base+bend*Math.sin(turn)
const pitch=backAngle-pi/2

// Constrain wear to the knuckles and the upper surface. Flanks retain
// dark bottle-green enamel, with a narrow polished strip where hands rest.
function returnArm(seed:number){
  const random=rng(seed)
  const pos:number[]=[],normal:number[]=[],ix:number[]=[],colour:number[]=[]
  const n=10
  function ring(y:number,z:number,a:number,wear:number){
    const first=pos.length/3,c=Math.cos(a),s=Math.sin(a)
    for(let i=0;i<n;i++){
      const angle=pi*2*i/n,u=Math.cos(angle),v=Math.sin(angle)
      pos.push(u*.016,y+.016*v*s,z-.016*v*c);normal.push(u,v*s,-v*c)
      const exposed=Math.max(0,v*.83+.17)
      const brassed=wear*exposed*(.24+.76*random())
      colour.push(.084+.61*brassed,.163+.425*brassed,.124+.228*brassed)
      const j=first+i,k=first+(i+1)%n
      if(first)ix.push(j-n,k-n,j,j,k-n,k)
    }
  }
  ring(.504,front,0,0)
  ring(.603,front,0,.06)
  for(let i=0;i<=7;i++){
    const ang=turn*i/7
    ring(base+bend*Math.sin(ang),front+bend*(1-Math.cos(ang)),ang,.14+.71*Math.sin(i*pi/8))
  }
  for(const t of [.08,.21,.55,.79,.971]){
    ring(top+(backY-top)*t,crownZ+(rear-crownZ)*t,turn,t<.45?.48*random():.037)
  }
  const g=new BufferGeometry()
  for(const [key,buffer] of [['position',pos],['normal',normal],['color',colour]] as const)
    g.setAttribute(key,new Float32BufferAttribute(buffer,3))
  g.setIndex(ix)
  return g
}
const cast={...paint('enamel',0x8c8e83,.355),density:11}
const edge=paint('enamel',0x3e4b45,.37,.0013)
const oxidised=small(paint('steel',0x827a62,.46))
const stem=small(paint('enamel',0x2d3431,.391))
const rails=[returnArm(4401),returnArm(9827)]

export function armrest(k:Kit,s:number){
  const x=s*1.241
  k.mesh(rails[s>0?1:0],x,0,0,cast)
  // A strap ties the through bolts to the pedestal. Both flanges bed
  // against the wood, with short ferrules overlapping the open tube.
  k.box(1.2265*s,.4305,front,.186,.009,.064,edge)
  k.box(x,.495,front,.118,.008,.064,edge)
  k.cyl(x,.505,front,.0217,.012,stem,12)
  k.cyl(x,.5115,front,.0201,.002,oxidised,12)
  for(const t of side){
    k.cyl(x+t*.043,.501,front,.0074,.004,oxidised,8)
    k.box(x+t*.043,.5031,front,.011,.00097,.0018,small(a.ink),s+t*.63)
    k.cyl(x+t*.043,.4225,front,.0082,.007,small(a.iron),6)
  }
  const mount=(d:number)=>[backY-d*Math.sin(backAngle),rear+d*Math.cos(backAngle)] as const
  k.box(x,...mount(-.004),.117,.063,.008,edge,[backAngle,0,0])
  k.box(x,...mount(.045),.117,.057,.006,stem,[backAngle,0,0])
  for(const t of side){
    k.cyl(x+t*.043,...mount(-.009),.0068,.004,oxidised,8,[pitch,0,0])
    k.box(x+t*.043,...mount(-.011),.009,.0017,.00091,small(a.ink),[backAngle,0,s*.47+t*.61])
    k.cyl(x+t*.043,...mount(.051),.008,.007,oxidised,6,[pitch,0,0])
  }
  k.cyl(x,backY+.015*Math.sin(backAngle),rear-.015*Math.cos(backAngle),.021,.016,stem,12,[pitch,0,0])
}
