import type {Kit,Surface} from '../../shared/kit'
import {small} from '../craft/shop'
import {edge, lensGain, pendants, ribLamps} from './fixtures04'
import {black,dull,overhead,paint,pi,sides} from './construction'

// Batten sets sit on the concrete ribs over the old changing aisles.
// The two replacement fittings hang on threaded stems to light the
// controls and the working side of the lockers. Values are relative
// to one 2 × 4 fluorescent pan, averaged over both tubes.
const clips=small({...dull,color:0x75766b})
const socket=small({...paint,color:0xbdbdad})
const casing=small({...paint,color:0xa6ada6})
const rubber=small(black)

function fitting(k:Kit,power:number,color:number,id:string,circuit:number){
  // Keep the emission of the two 40 mm returns separate from the
  // projection through the wider face. The emitter centres are just
  // clear of the lens and stay inside the line of the clips.
  const rim=power*edge,front=power-2*rim
  const lens:Surface={mat:'lamp',color,emit:front*lensGain,circuit}
  k.box(0,-.038,0,.236,.076,1.314,casing)
  k.box(0,-.08,0,.222,.01,1.274,rubber)
  k.box(0,-.108,0,.197,.048,1.222,power?lens:{...paint,color:0xbac2b7})
  for(const s of sides){
    k.box(0,-.103,s*.624,.218,.067,.038,socket)
    for(const a of sides){
      k.box(a*.11,-.067,s*.45,.011,.073,.038,clips)
      k.box(a*.106,-.108,s*.45,.018,.01,.038,clips)
    }
    if(!power)continue
    k.box(s*.099,-.108,0,.002,.04,1.201,{...lens,emit:rim*10.2})
    k.light({x:.101*s,y:-.108,z:0,w:1.201,d:.04,normal:[s,0,0],color,power:rim,circuit,id:id+' edge'})
  }
  if(power)k.light({x:0,y:-.136,z:0,w:.194,d:1.214,color,circuit,power:front,id,distribution:'strip'})
}

function pendant(b:Kit,x:number,y:number,z:number,power:number,color:number,id:string){
  const gap=4.3-y
  b.group(x,y,z,pi/2,k=>{
    fitting(k,power,color,id,0)
    for(const s of sides){
      const u=.476*s
      k.box(0,gap-.012,u,.134,.024,.113,clips)
      k.box(0,.011,u,.086,.022,.076,casing)
      for(const a of sides)k.cyl(a*.048,gap-.029,u,.007,.011,clips,6)
      k.cyl(0,.5*gap,u,.011,gap-.038,dull,9)
      for(const h of [.033,gap-.034])k.cyl(0,h,u,.022,.023,clips,6)
    }
    // A rigid drop feeds the sealed terminal through a compression gland.
    k.box(0,gap-.049,0,.172,.098,.179,paint)
    k.box(0,gap-.101,0,.166,.008,.173,casing)
    k.cyl(0,gap*.5-.049,0,.016,gap-.098,clips,10)
    for(const s of sides)k.cyl(0,gap-.055,s*.089,.021,.011,clips,8,[pi/2,0,0])
    for(const h of [.018,gap-.111])k.cyl(0,h,0,.027,.031,socket,8)
  })
}
export function changingLights(b:Kit){
  for(const row of ribLamps){
    b.box(row[0].x,4.149,11.495,.296,.302,11.27,overhead)
    for(const {x,y,z,power,color,circuit} of row)
      b.group(x,y,z,0,k=>fitting(k,power,color,'04 wet fitting',circuit))
  }
  for(const {x,y,z,power,color,id} of pendants)pendant(b,x,y,z,power,color,id)
}
