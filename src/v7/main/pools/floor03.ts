import * as T from 'three'
import type {Part} from '../../shared/survey'
import type {Kit,Surface} from '../../shared/kit'
import {tileBed} from './tile-bed'
import {waters} from './data'
import {dull,sides,lining,trim,black} from './construction'

// One 4-inch glazed tile course. Dark tiles continue around each T, with
// the same joint origin and the same warped vertices as the white lining.
// A separate 2 mm sheet can drop below a refracted chord at grazing angles.
const bed=waters.sun,pitch=.1016
const first=198,last=329,lanes=[35,70,106]
const rimX=31.80,drains=[5.2,9.2]
const dye=[16,8,0].map(n=>(((trim.color>>n)&255)/((lining.color>>n)&255))**2.2)

export function floor03(){
  const {l,r,t,b}=bed
  const x=[l,first*pitch,(first+1)*pitch,rimX-.234,rimX+.234,(last-1)*pitch,last*pitch,r]
  const z=[t,...lanes.flatMap(i=>[i-4,i,i+1,i+5].map(j=>j*pitch)),
    ...drains.flatMap(v=>[v-.174,v+.174]),b]
  return tileBed(x,z,.38,.4065,dye,(u,v)=>{
    if(Math.abs(u-rimX)<.234&&drains.some(h=>Math.abs(h-v)<.174))return
    const course=u/pitch,span=course<first+1||course>last-1?4.5:.5
    return course>first&&course<last&&lanes.some(k=>Math.abs(v/pitch-k-.5)<span)
  },(u,v)=>u/pitch>first+1&&u/pitch<last-1&&lanes.some(k=>Math.abs(v/pitch-k-.5)<.501))
}

// The cover bears on a 6 mm rebate around the opening. A recessed sump
// and the supporting ties remain visible through two banks of 14 slots.
const iron:Surface={...dull,color:0x82837a,bevel:.0017,rough:.41,density:11}
const seat:Surface={...dull,color:0x565f5b,bevel:.0012,rough:.54}
const cover:Surface={...dull,color:0x939c90,bevel:.0016,rough:.38,density:11}
// These castings sit less than 7 mm above a solid floor. The camera
// cannot reach the bearing faces or the ends of a rib but the baker
// still needs closed solids. Never edit a shared cylinder or cube.
export function visibleCasting(p:Part,g:T.BufferGeometry){
  if(p.mat!==cover&&p.mat!==iron&&p.mat!==seat)return g
  const rib=p.mat===cover&&p.kind==='box'&&p.matrix.elements[10]>.1
  const n=g.attributes.normal,ix=g.index!.array,faces:number[]=[]
  for(let i=0;i<ix.length;i+=3){
    const k=ix[i]
    if(n.getY(k)<-.999||rib&&Math.abs(n.getZ(k))>.999)continue
    faces.push(k,ix[i+1],ix[i+2])
  }
  const cast=new T.BufferGeometry()
  cast.attributes=g.attributes
  cast.setIndex(faces)
  return cast
}
export function strainers03(b:Kit){
  for(const z of drains)b.group(rimX,bed.bottom,z,0,k=>{
    k.box(0,-.031,0,.476,.006,.357,{...black,color:0x222a28})
    for(const s of sides){
      k.box(.226*s,-.0135,0,.028,.017,.308,seat)
      k.box(0,-.0135,.167*s,.48,.017,.026,seat)
      k.box(.225*s,-.001,0,.03,.008,.3,iron)
      k.box(0,-.001,.165*s,.48,.008,.03,iron)
      k.box(0,-.0127,.093*s,.424,.009,.016,seat)
      for(const a of sides){
        const x=.225*s,v=.165*a
        k.cyl(x,.00355,v,.009,.0011,seat,14)
        k.cyl(x,.00465,v,.0062,.0011,cover,12)
        k.box(x,.00532,v,.009,.00028,.0017,black,(z+3*s+a)*.72)
      }
    }
    // A solid transverse spine stiffens the casting. Neither toe nor
    // suction hose bears on one long, unsupported rib. Mounting screws
    // sit on the two end lugs, clear of the return slots.
    k.box(0,-.0023,0,.42,.0118,.0762,iron)
    for(const s of sides){
      // Shallow raised beads on the cast spine keep the flat centre
      // and its two removable end fasteners from wearing against a hose.
      k.box(0,.00405,.027*s,.348,.0009,.0034,cover)
      const key=z*3.57+s*1.31
      k.cyl(.184*s,.0042,0,.0106,.0012,seat,16)
      k.cyl(.184*s,.0054,0,.0075,.0012,iron,6,key)
      k.box(.184*s,.00615,0,.011,.0003,.002,black,key)
      for(let j=-7;j<=7;j++)k.box(j*.028875,-.0023,.09405*s,.01575,.0118,.1119,cover)
    }
  })
}
