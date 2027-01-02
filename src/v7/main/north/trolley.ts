import type { Kit } from '../../shared/kit'
import { api as a, paint, round, small, side, pi, tube, out, along, ring, nicks } from '../craft/shop'
import { screw } from './fastener'
import { trolleyBody } from '../hotel/furnish'
import { towel } from '../hotel/textiles'
import { oxide, rub, swivel } from './wear'

const steel=small(a.steel)
const nickel=small(a.nickel)
const cast=paint('enamel',0x414640,.46)
const slats=[0xb4936e,0xa38260,0xb08f68,0xa98b68,0xb3916c,0x9f7d5a].map(c=>paint('wood',c,.45,.006))

// Two cast pedestals are tied together under the seat. The laminated slats
// are through-bolted to them. All the screw heads face the waiting area.
function settle(k:Kit,alt:boolean){
  k.block(0,.483,.019,2.846,.966,.681,'bench')
  k.box(0,.339,.074,2.08,.087,.051,round(cast,.006))
  for(const s of side){
    const x=s*1.05
    k.box(x,.015,.016,.206,.03,.526,round(a.rim,.005))
    k.box(x,.04,.016,.182,.034,.499,round(cast,.012))
    k.box(x,.223,.035,.085,.354,.121,cast)
    k.box(x,.227,.052,.114,.359,.044,cast)
    k.box(x,.388,.008,.108,.049,.481,cast)
    k.box(x,.423,.002,.161,.032,.556,round(a.iron,.005))
    k.box(x,.448,.262,.069,.074,.094,cast)
    k.box(x,.674,.256,.059,.491,.044,round(cast,.005),[.125,0,0])
    for(const t of side){
      k.rod(x,.16,.035,x,.381,.042+t*.149,.022,cast,9)
      k.cyl(x,.059,.019+.189*t,.019,.005,a.steel,12)
      k.cyl(x,.066,.019+.189*t,.0125,.01,a.iron,6)
    }
    k.cyl(x,.341,-.026,.015,.011,a.iron,7,out)
    // A bent armrest bolts through the frame at the two outer slats.
    tube(k,[[x,.411,-.237],[x,.523,-.237],[x,.632,-.237],[x,.661,-.211],
      [x,.674,-.162],[x,.674,-.127],[x,.674,.096],[x,.674,.149],[x,.674,.244]],.015,cast,20,9)
    k.cyl(x,.502,-.237,.027,.011,a.iron,14)
    k.box(x,.685,-.031,.064,.037,.347,round(a.walnut,.012))
    k.cyl(x,.674,.185,.026,.013,a.iron,13,out)
    for(const u of side)screw(k,x,.7035,-.031+.142*u,.0047,a.steel,-pi/2)
  }
  for(let j=0;j<6;j++){
    const z=(j-2.5)*.096
    k.box(0,.468,z,2.84,.058,.084,slats[(j+(alt?3:1))%6])
    for(const s of side){
      const x=1.05*s+(j===0||j===5?.043*s:0)
      screw(k,x,.497,z,.006,a.steel,-pi/2)
    }
  }
  for(let j=0;j<4;j++){
    const y=.57+.098*j,z=.199+.0123*j
    k.box(0,y,z,2.84,.091,.046,slats[(j+Number(alt))%6],[.125,0,0])
    for(const s of side){
      k.group(1.05*s,y,z-.023/Math.cos(.125),pi,q=>screw(q,0,0,0,.0065,a.steel,-.125))
      k.cyl(1.05*s,y,z+.068,.011,.004,a.iron,12,out)
      k.cyl(1.05*s,y,z+.073,.0065,.007,steel,6,out)
    }
  }
  rub(k,alt?-.439:.132,.4978,-.239,.527,.061,true)
  rub(k,alt?.174:.574,.4978,-.145,.612,.067,true)
  k.group(alt?-1.105:1.048,.468,-.282,pi,q=>nicks(q,0,-.016,0,.217,alt?314:99,small(a.ash)))
}

function wheel(k:Kit,brake:boolean){
  // The fork trails its swivel bearing by 22 mm. The tread is tangent
  // to y=0, and the two races just meet the trolley apron at 135 mm.
  k.cyl(0,.056,0,.056,.035,small(a.ink),18,out)
  k.cyl(0,.056,0,.037,.043,steel,16,out)
  k.cyl(0,.056,0,.017,.054,small(a.rim),12,out)
  for(const s of side){
    k.box(.012,.083,.027*s,.035,.073,.006,steel,[0,0,-.373])
    k.cyl(0,.056,.033*s,.009,.01,nickel,6,out)
  }
  k.cyl(.022,.117,0,.036,.01,steel,13)
  k.cyl(.022,.1245,0,.033,.006,small(a.rim),13)
  k.box(.022,.131,0,.088,.008,.084,steel)
  if(!brake)return
  k.box(-.009,.089,.034,.036,.013,.01,small(a.rim))
  k.box(-.037,.082,.047,.069,.009,.023,steel,[0,0,.184])
  k.box(-.061,.078,.048,.027,.006,.031,small(cast),[0,0,.184])
  for(const t of side)k.box(-.061+t*.006,.081+t*.001,.048,.003,.002,.029,nickel)
}

function handle(k:Kit){
  for(const s of side){
    const z=.279*s
    k.cyl(.665,.601,z,.015,.761,a.steel,11)
    for(const y of [.237,.788]){
      k.box(.628,y,z,.07,.034,.042,cast)
      k.cyl(.665,y,z,.022,.04,a.iron,10)
      k.cyl(.687,y,z,.007,.007,nickel,6,along)
    }
    // Keep the bends local to the top. A single spline down to the
    // lower socket bows into the shelf at 875 mm.
    tube(k,[[.665,.975,z],[.665,1.003,z],[.661,1.041,.27*s],
      [.649,1.062,.248*s],[.631,1.069,.208*s],[.614,1.069,.16*s]],.015,a.steel,10,10)
    k.cyl(.618,1.069,.177*s,.023,.018,a.rim,13,out)
  }
  k.cyl(.614,1.069,0,.021,.351,small(a.ink),15,out)
  for(const s of side)k.cyl(.665,.977,.279*s,.017,.018,steel,11)
  for(const s of side)for(let i=0;i<3;i++)
    ring(k,[.614,1.069,s*(.141+i*.008)],.021,.0017,small(a.black),0,12)
}

function linen(k:Kit,full:boolean){
  for(const s of side)for(const t of side){
    k.group(s*.503,0,t*(s<0?.275:.292),full?-.21+.43*s*t:.341-.25*s,q=>wheel(q,s===-1))
  }
  trolleyBody(k,true)
  handle(k)
  // Rolled shelf lips carry the end fasteners. Put paint loss on the
  // opening and rim, away from the folded laundry.
  for(const y of [.431,.675]){
    k.box(0,y-.007,.33,1.143,.039,.008,round(a.sage,.003))
    for(const s of side){
      screw(k,s*.546,y-.006,.334,.0048)
      k.box(s*.565,y-.024,.014,.014,.023,.623,a.rim)
    }
  }
  oxide(k,full?.33:-.479,.65,.3347,.181,.021,full?3:0)
  for(const s of side){
    k.box(s*.602,.842,0,.049,.037,.688,round(a.steel,.006))
    k.box(0,.84,.363*s,1.227,.023,.012,round(a.iron,.003))
    k.box(s*.608,.191,0,.011,.017,.677,a.ink)
  }
  for(const s of side)for(const t of side){
    k.cyl(s*.592,.216,t*.331,.025,.038,cast,11)
    k.cyl(s*.592,.799,t*.331,.024,.039,cast,11)
  }
  for(const s of side){
    k.group(.5965*s,0,0,pi*s/2,q=>{
      for(const t of side)for(const y of [.219,.432,.673,.79])screw(q,.221*t,y,0,.005)
      if(s<0)rub(q,full?-.118:.214,.276,.0006,.187,.077)
    })
    for(let i=0;i<2;i++){
      if(full||s<0||!i)towel(k,s*.275,.196+i*.108,.008,.517,.107,.589,i+Number(full))
      if(full||s>0||!i)towel(k,s*.273,.445+i*.107,.017,.514,.105,.593,3-i)
    }
  }
  if(full){
    towel(k,-.269,.875,.013,.504,.144,.54,0)
    towel(k,-.267,1.019,.022,.472,.133,.506,2)
    towel(k,.268,.875,.019,.484,.147,.536,1)
    towel(k,.273,.689,-.008,.494,.112,.536,0)
  }else{
    towel(k,-.261,.875,-.029,.474,.138,.486,2)
    towel(k,.269,.875,.011,.511,.124,.511,0)
    towel(k,.263,.999,.023,.473,.125,.502,0)
  }
}

export function bay(b:Kit,s:number){
  b.group(-.78*s,0,4.497*s,s>0?0:pi,q=>settle(q,s>0))
  b.group(3.63*s,0,3.66*s,pi/2,q=>{
    q.block(.037,.591,0,1.338,1.182,.743,'trolley')
    // The pushing handle shifts the centre of the footprint. Seat the
    // opposite edge of the common 1.272 m deck inside the original solid.
    q.group(.004,0,0,0,k=>linen(k,s<0))
  })
  swivel(b,3.625*s-.303,3.151*s,.291,s>0?.417:2.52)
}
