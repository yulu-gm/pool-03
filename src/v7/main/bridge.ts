import type {Kit,Surface} from '../shared/kit'
import {links} from '../shared/world'
import {api as a,paint,side,small} from './craft/shop'
import {passageRail,ceilingRun,emergency,passageWall,saddle} from './plant/passage'
import {drain,tracks} from './plant/fixtures'

// J belongs to the main building and ends at the west wall plane. The two
// external collars fit the main side of either opening without depending on
// a return or a shutter supplied by the retail module.
export function build(b:Kit){
  const [[x,y,z],[end]]=links.J.path,len=end-x
  const dust:Surface={mat:'concrete',color:0x9c9b90,rough:.81}
  const skirt=paint('paint',0x506960,.5),floor=paint('concrete',0x898579,.56)
  const panel=paint('enamel',0x595c51,.49,.002)
  b.group(x,y,z,0,q=>{
    q.box(len/2,-.103,0,len,.206,2.17,floor)
    q.walk(len/2,0,0,len,2.17,'J')
    q.box(len/2,2.478,0,len,.11,2.17,dust)
    for(const s of side){
      q.box(len/2,.548,s*1.02,len-.126,1.096,.13,skirt)
      q.box(len/2,1.76,s*1.02,len-.126,1.328,.13,dust)
      q.block(len/2,1.212,s*1.02,len,2.424,.13,'J:wall')
      q.block(len/2,.88,s*.875,len,.13,.11,'J:rail')
      q.group(len/2,0,.955*s,s>0?Math.PI:0,w=>{
        passageRail(w,len,s)
        passageWall(w,len,s)
        if(s>0)emergency(w,len/2-3.547)
      })
    }
    for(const e of [0,len]){
      const direction=e===0?1:-1
      const u=e+direction*.0315
      // A closed solve sees no flux on the outer returns. Incoming
      // diffuse at the two actual openings: warmer loading dock, pale
      // west vestibule. Exclude these from reflective lamp highlights.
      q.light({x:e-direction*.87,y:1.43,z:0,w:2.14,d:2.31,
        normal:[direction,0,0],transfer:true,circuit:9,id:'opening:'+(e?'phone':'ramp'),
        color:e?0xeaf3e7:0xe8e0cf,power:e?.235:.163})
      for(const s of side){
        // Each 63 mm folded jacket closes the whole jamb up to the host
        // plane, with a 52 mm cover over a 2.24 m west opening.
        q.box(u,1.175,s*1.058,.063,2.48,.228,panel)
        q.box(u+direction*.08,1.214,s*.955,.097,2.419,.025,panel)
        q.box(u+direction*.131,1.214,s*.955,.008,2.418,.013,small(a.rim))
        q.box(u,1.211,s*.942,.05,2.419,.008,small(a.steel))
        for(const h of [.29,1.178,2.227])
          q.cyl(u+direction*.08,h,s*.936,.014,.014,small(a.steel),6,[Math.PI/2,0,0])
      }
      q.box(u,2.472,0,.063,.117,2.344,panel)
      q.box(u,.001,0,.063,.009,1.89,small(a.iron))
      saddle(q,u,direction)
    }
    for(const i of [1,2,3,4,5]){
      const u=i*len/6
      q.box(u,.0004,0,.009,.002,1.885,small(a.ink))
      q.box(u,2.422,0,.014,.003,1.909,small(a.ink))
    }
    drain(q,5.912,-.584)
    // The marks terminate inside the state-independent thresholds.
    tracks(q,[[.19,.237],[2.609,.186],[5.42,.104],[8.231,.169],[10.788,.046],[13.121,-.107],[len-.21,-.037]],undefined,.078,true)
    ceilingRun(q,len)
  })
}
