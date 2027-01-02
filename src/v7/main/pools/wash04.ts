import type {Kit, Surface} from '../../shared/kit'
import {rooms} from '../../shared/world'
import {nicks, screw, small} from '../craft/shop'
import {black, deck, dull, paint, pi, sides, steel, tile, trim} from './construction'
import {corrosion} from './wear'

const edge=small({...dull,color:0x48514f,rough:.416})
const grate=small({...steel,color:0x848d85,rough:.346})
const dark=small({...black,color:0x252721})
const course:Surface={...tile,color:0x78a49f,rough:.314,density:6}
const stripe:Surface={...course,color:0x316f72,rough:.244}
const cap=small({...trim,color:0x587d7a,scale:1.5})
const lip=small({...trim,color:0x4d7674,rough:.39,scale:1.5})

// Flush stainless heel guard. The two 600 mm lift-outs bear on a rebate
// below the tiled surface. The 11.5 mm slots expose the collector below.
function gully(b:Kit){
  // A 1:60 fall from each end leads to a 116 mm centre outlet.
  b.box(0,-.244,0,.121,.009,.121,dark)
  for(const s of sides){
    b.box(s*.345,-.128,0,.566,.018,.21,dark,[0,0,s/60])
    b.box(0,-.133,s*.083,.126,.018,.046,dark)
    b.box(s*.062,-.185,0,.008,.125,.126,edge)
    b.box(0,-.185,s*.062,.116,.125,.008,edge)
    b.box(0,-.062,s*.109,1.256,.124,.008,edge)
    b.box(s*.624,-.062,0,.008,.124,.21,edge)
    b.box(0,-.025,s*.096,1.24,.009,.018,edge)
    b.box(0,-.004,s*.105,1.254,.011,.016,grate)
    b.box(s*.615,-.004,0,.026,.011,.194,grate)
    b.box(s*.301,-.0225,0,.599,.009,.02,edge)
    for(const t of sides){
      b.box(s*.301,-.011,t*.086,.598,.019,.019,edge)
      b.box(s*.301+t*.291,-.011,0,.016,.019,.153,edge)
      b.cyl(s*.615,.002,t*.078,.008,.003,edge,7)
    }
    for(let i=0;i<18;i++)b.box(.301*s+.0315*(i-8.5),-.009,0,.02,.018,.154,i===2&&s<0?edge:grate)
  }
}

export function wetDeck(b:Kit){
  const r=rooms.lock
  // Eight inch quarry tiles, including the cut pieces around the outlet.
  const surface={...deck,color:0xa9b1a5,rough:.403,scale:2/3,density:8,contact:12}
  const run=(l:number,t:number,e:number,bottom:number)=>b.box((l+e)/2,-.125,(t+bottom)/2,e-l,.25,bottom-t,surface)
  const x=8.794,z=10.627,w=.628,h=.113
  run(r.l,r.t,r.right,z-h)
  run(r.l,z+h,r.right,r.b)
  run(r.l,z-h,x-w,z+h)
  run(x+w,z-h,r.right,z+h)
  b.group(x,0,z,0,gully)
  // A flush guard and a continuous support plane, also at the threshold.
  b.walk(r.x,0,r.z,r.w,r.d,r.id)
}

export function wetWalls(b:Kit){
  // Glazed six-inch courses continue around the two rear aisles. The
  // finish stops at the two solid jambs, short of the clear opening.
  for(const [x,z,w,yaw] of [[4.4,5.86,20.04,0],[4.4,17.13,20.04,pi],[-5.62,11.495,11.224,pi/2],
    [14.42,8.101,4.432,-pi/2],[14.42,14.925,4.361,-pi/2]]){
    b.group(x,0,z,yaw,k=>{
      k.box(0,.069,.011,w,.138,.022,lip)
      k.box(0,.145,.009,w,.014,.018,cap)
      k.box(0,.018,.026,w,.036,.018,lip,[-.385,0,0])
      k.box(0,.5334,.006,w,.762,.012,course)
      k.box(0,.9906,.006,w,.1524,.012,stripe)
      k.box(0,1.072,.009,w,.011,.018,cap)
      k.box(0,1.081,.006,w,.01,.013,cap,[.432,0,0])
    })
  }
  // Towel hooks on the wash side of each bank. One missing hook has left
  // its mounting holes in the rail. Everything clears the access aisle.
  for(const s of sides)b.group(.76,1.643,s<0?5.86:17.13,s<0?0:pi,k=>{
    const ivory=small({...paint,color:0xbdbfae})
    k.box(0,0,.009,5.03,.132,.018,paint)
    k.box(0,.061,.02,5.03,.01,.009,ivory)
    k.box(0,-.06,.019,5.03,.013,.006,edge)
    for(let i=-5;i<=5;i++){
      const x=.47*i
      if(s>0&&i===4){
        for(const a of sides)k.cyl(x,a*.033,.019,.005,.004,dark,6,[pi/2,0,0])
        corrosion(k,x,.032,.02,.076,.078,0,3)
        continue
      }
      k.box(x,0,.022,.036,.093,.008,grate)
      for(const a of sides)screw(k,x,a*.033,.026,.005,edge)
      k.rod(x,0,.022,x,-.003,.066,.008,grate,8)
      k.rod(x,-.004,.063,x,.032,.074,.008,grate,8)
      k.cyl(x,.033,.074,.011,.014,edge,9)
    }
  })
}

// A brake-formed back, with stiffeners folded over the joints. Rivets
// and a short oxide tail at a damaged lower return only face the aisle.
export function lockerBack(b:Kit,label:number,metal:Surface){
  b.group(0,1.052,-.46,pi,k=>{
    const folds=small({...metal,color:0x97aa9f})
    for(const s of sides){
      k.box(.493*s,0,.004,.047,1.833,.008,folds)
      k.box(.317*s,0,.008,.046,1.794,.016,folds)
      k.box(0,s*.903,.005,.944,.033,.009,folds)
      for(const y of [-.869,0,.869])k.cyl(.49*s,y,.009,.006,.004,edge,6,[pi/2,0,0])
    }
    if(label%5===2){
      nicks(k,.318,-.877,.016,.057,label)
      corrosion(k,.318,-.886,.0168,.068,.026,0,label%4)
    }
  })
}
