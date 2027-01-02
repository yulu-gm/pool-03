import * as T from 'three'
import {markers} from './markers'
import {portGain,portTint,depression} from './illumination'
import {stairRails} from './wading'
import {strainers} from './strainer'
import {channel,corner,depositsAt,porcelain,port} from './coping'
import {moonBasin} from './apertures'
import type {Kit} from '../../shared/kit'
import {side,pi,paint,up,round} from '../craft/shop'
import {graphic,fill,type,stain} from '../../../print'
import {deep,wet,white,seam,plaque,lantern,dado,bloom} from './fittings'

const {l:left,r:right,t:north,b:south,bottom,level:water}=moonBasin
const cx=7.2,cz=-4.2625,width=11.4,length=17.28
const rise=.151,run=.36
const liner=paint('poolTile',0x94bfb2,.34)
const border=paint('poolTile',0x31535c,.22)
const tread=paint('poolTile',0xb5d0bf,.248)
const level=graphic('00:depth',267,81,(g,w,h)=>{
  fill(g,'#cccab7',0,0,w,h)
  type(g,'0.70 m',w/2,h*.498,61,'#243c40',w-29,'bold serif')
  stain(g,w,h,.085)
})

// The slab is divided at the water line in plan. Each exposed inside face
// carries its own pool lining. The deck never covers the basin in physics.
function apron(b:Kit){
  for(const [name,x,z,w,d] of [
    ['W',.15,cz,2.7,22],['E',14.25,cz,2.7,22],
    ['N',cx,-14.0825,width,2.36],['S',cx,5.5575,width,2.36],
  ] as const){
    b.box(x,-.458,z,w,.916,d,white)
    b.walk(x,0,z,w,d,'moon:deck'+name)
  }
  b.box(cx,bottom-.114,cz,width,.228,length,liner)
  b.walk(cx,bottom,cz,width,length,'moon:bottom')
  for(const s of side){
    const x=cx+s*width*.5,z=cz+s*length*.5
    b.box(x-s*.004,-.395,cz,.008,.748,length,liner)
    b.block(x+s*.063,-.514,cz,.126,.48,length,'moon:edge')
    b.box(cx,-.395,z-s*.004,width,.748,.008,liner)
    b.block(cx,-.514,z+s*.064,width,.48,.128,'moon:edge')
    b.box(x-s*.011,-.122,cz,.007,.102,length,border)
    b.box(cx,-.122,z-s*.011,width,.102,.007,border)
    b.box(x-s*.011,-.257,cz,.007,.027,length,deep)
    b.box(cx,-.257,z-s*.011,width,.027,.007,deep)
    // One tile-width blue course encircles the perimeter. A dark shadow
    // joint separates the stone nosing from the raised, ribbed drain edge.
    b.box(x+s*.121,.016,cz,.272,.037,length+.036,round(wet,.008))
    b.box(cx,.016,z+s*.121,width-.031,.037,.272,round(wet,.008))
    b.box(x+s*.281,.002,cz,.044,.004,length+.605,border)
    b.box(cx,.002,z+s*.281,width+.518,.004,.044,border)
    for(const t of side){
      b.box(x+s*(.116+t*.055),.036,cz,.005,.003,length,porcelain)
      b.box(cx,.036,z+s*(.116+t*.055),width-.031,.003,.005,porcelain)
    }
    for(let i=1;i<36;i++)b.box(x+s*.12,.0353,north+i*.48,.267,.002,.003,seam)
    for(let i=1;i<24;i++)b.box(left+i*.475,.0353,z+s*.12,.003,.002,.267,seam)
    for(const t of side)corner(b,x,cz+t*length*.5,s,t)
    depositsAt(b,x,z,s)
    for(const k of [-1,0,1]){
      const v=cz+6.14*k
      b.box(x+s*.474,.0017,v,.2,.0034,.648,porcelain)
      b.print(x+s*.474,.004,v,.642,.194,level,[-pi/2,0,s*pi/2])
      const flux=portGain(k===0)
      port(b,x,v,s,flux)
      b.light({x:x-s*.132,y:-.384,z:v,w:.552,d:.126,color:portTint,
        power:flux,normal:[-s,-depression,0],distribution:'prism',circuit:9})
    }
    for(const v of [-9.05,.433])channel(b,x+s*.693,v)
  }
  strainers(b)
  b.mesh(new T.PlaneGeometry(width-.018,length-.018),cx,water,cz,
    {mat:'water',scale:1,color:0x74bfbf,shadow:false,emit:0,density:0},up)
}

function steps(b:Kit,x:number,z:number,direction:number,w:number,key:string){
  for(let i=0;i<4;i++){
    const y=-rise*(i+1),d=z+direction*(i+.5)*run
    // Resolve each little side throw across the glazed tread. Only
    // the first two steps need this tighter contact grid.
    const wetFace=i<2?{...tread,contact:44}:tread
    b.box(x,(y+bottom)/2,d,w,y-bottom-.0003,run,wetFace)
    if(i<2)markers(b,x,y,z+direction*i*run,direction,w,i)
    b.walk(x,y,d,w,run,'moon:tread'+key+i)
    b.box(x,y+.003,d+direction*.15,w,.005,.05,i<2?{...deep,contact:28}:deep)
    for(let j=0;j<3;j++)b.box(x,y+.002,d+direction*(.079-.027*j),w,.005,.007,i<2?{...porcelain,contact:25}:porcelain)
    // The low riser backs are recessed by two treads. They prevent the
    // player clipping the side of a step but leave 0.221 m for the motor.
    if(i<2)b.block(x,(y+bottom)*.5-.141,d,w-.01,y-bottom-.283,run-.005,'moon:riser')
  }
}

export function basin(b:Kit){
  apron(b)
  steps(b,2.61,north,1,2,'N')
  steps(b,cx,south,-1,2.719,'S')
  stairRails(b,2.61,north,1,1.842,false)
  stairRails(b,cx,south,-1,2.66,true)
  // The service pier on each side retains the aisle to the two doors.
  dado(b,-1.098,4.539,pi/2,4.14)
  dado(b,-1.098,-4.278,pi/2,8.51)
  dado(b,-1.098,-13.09,pi/2,4.17)
  dado(b,7.215,-15.109,0,16.224)
  dado(b,2.393,6.631,pi,7.118)
  dado(b,11.94,6.631,pi,7.049)
  plaque(b,-1.096,2.794,1.2375,pi/2,'WAITING ROOM','HOTEL LIFT')
  plaque(b,-1.096,2.794,-9.7625,pi/2,'CAMERA   04','NORTH BANK')
  plaque(b,7.2,2.795,6.632,pi,'SEAWARD WALK','SHALLOW WATER')
  lantern(b,-1.101,2.957,pi/2,.082)
  lantern(b,-1.101,-7.97,pi/2,.077)
  lantern(b,5.427,6.633,pi,.106)
  // Place the existing northern cage above the dry side of the return.
  // It picks up the first wet step and the sloping handrail. The 449 mm
  // enclosure is entirely above standing height and outside the tread.
  lantern(b,4.137,-15.111,0,.146,2.287)
  bloom(b,3.891,3.576,-15.106,0,1.284,1.884,2)
}
