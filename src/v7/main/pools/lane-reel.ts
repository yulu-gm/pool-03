import {TorusGeometry} from 'three'
import type {Kit} from '../../shared/kit'
import {along,small} from '../craft/shop'
import {black,brass,dull,orange,paint,pi,sides,steel} from './construction'

// Transport reel for the retired racing lane. X is the spindle axis.
// The brake and folded crank stay inside the original cart footprint.
const frame={...paint,color:0x607974,rough:.491,bevel:.002}
const metal=small({...dull,color:0x8e9991,rough:.416})
const boss=small({...brass,color:0x9f8b5e,rough:.34})
const wheel=small({...black,color:0x343a3a})
const height=.86

function end(b:Kit,s:number){
  for(const t of sides){
    const z=.328*t
    b.cyl(.91*s,.102,z,.102,.091,wheel,12,along)
    b.cyl(.91*s,.102,z,.066,.098,metal,10,along)
    b.cyl(.915*s,.102,z,.017,.131,boss,7,along)
    b.box(.848*s,.149,z,.03,.129,.091,metal)
    b.box(.907*s,.211,z,.148,.017,.122,frame)
    b.box(.966*s,.149,z,.019,.129,.091,metal)
    b.box(.872*s,.23,z,.132,.021,.148,dull)
    b.box(.869*s,.511,.2*t,.049,.757,.049,frame,[t*-.545,0,0])
  }
  // Triangulated end frames, bearing housings and thrust collars.
  b.box(.869*s,.261,0,.056,.053,.878,frame)
  b.box(.869*s,.582,0,.045,.043,.34,metal)
  b.box(.869*s,.825,0,.068,.096,.184,dull)
  b.cyl(.869*s,height,0,.082,.077,frame,14,along)
  b.cyl(.914*s,height,0,.057,.017,boss,14,along)
  b.cyl(.94*s,height,0,.031,.039,dull,10,along)
  b.cyl(.969*s,height,0,.017,.021,boss,6,along)

  // Gusseted flange. A thin tyre holds the lane line in the drum.
  const face=.791*s
  b.cyl(face,height,0,.086,.059,dull,13,along)
  b.mesh(new TorusGeometry(.422,.018,5,28).rotateY(pi/2),face,height,0,steel)
  for(let i=0;i<6;i++){
    const a=pi*(i/3+.049),u=Math.cos(a),v=Math.sin(a)
    b.box(face,height+.243*u,.243*v,.029,.357,.046,frame,[a,0,0])
    b.cyl(.811*s,height+.34*u,.34*v,.013,.013,metal,6,along)
    b.cyl(.816*s,height+.34*u,.34*v,.007,.011,boss,6,along)
  }
  if(s>0)return
  b.box(-.934,height-.135,0,.021,.282,.041,frame)
  b.cyl(-.947,height-.274,0,.023,.039,boss,10,along)
  b.box(-.978,height-.187,0,.03,.191,.031,black)
}

export function laneReel(b:Kit){
  b.group(-35.946,0,-1.466,pi/2,k=>{
    for(const s of sides){
      end(k,s)
      k.box(0,.264,.37*s,1.693,.046,.041,frame)
    }
    // Open cage with bearing spiders at both ends. The floats
    // rest on longitudinal tubes and leave the axle visible.
    for(let i=0;i<6;i++){
      const a=pi*(i/3+.049)
      k.cyl(0,height+.283*Math.cos(a),.283*Math.sin(a),.025,1.56,metal,8,along)
    }
    k.cyl(0,height,0,.037,1.878,steel,11,along)
    for(let i=0;i<24;i++){
      const color=i%7<2?0xad562c:i%3===0?0x357975:0xc9c9ac
      const ring=new TorusGeometry(.34,.032,5,i===0||i===23?24:18).rotateY(pi/2)
      k.mesh(ring,(i-11.5)*.064,height,0,{...orange,mat:'plastic',color,rough:.49})
    }
    k.block(0,.667,0,2.001,1.334,1.01,'line-cart')
  })
}
