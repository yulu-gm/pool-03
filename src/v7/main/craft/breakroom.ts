import type { Kit } from '../../shared/kit'
import { graphic, fill, border, line, type, stain } from '../../../print'
import { api as a, side, up, out, bail, ring, round, small, screw, skin, paint, tube, turned, lock, label, pi, nicks, barrel } from './shop'
import { seat } from './office'
import { pile } from './paper'
import { bottle, brewer, detergent, drainingBoard, jars, ringStain } from './pantry'
import { banquette } from './seatback'
import { lateMeal, tableTop } from './lunch'
import { timeCards } from './shift'
import { sink, baseUnits, knuckle } from './scullery'

export function mug(b:Kit,x:number,y:number,z:number,hue=a.crock,full=true){
  b.group(x,y,z,.6*Math.sin(x*16),k=>{
    turned(k,[0,0,0],[[0,.002],[.024,0],[.032,0],[.035,.003],[.039,.015],[.041,.089],
      [.04,.094],[.037,.095],[.036,.093],[.034,.015],[.032,.011],[0,.01]],hue,21)
    tube(k,[[.037,.072,0],[.064,.075,0],[.071,.061,0],[.065,.034,0],[.037,.021,0]],.006,hue,13,7)
    ring(k,[0,.078,0],.0403,.0018,a.teal)
    if(full)k.cyl(0,.058,0,.035,.002,paint('ceramic',0x492814,.17),19)
  })
}

const service=graphic('cooler-maintenance',127,168,(g,w,h)=>{
  fill(g,'#d9caa1',0,0,w,h)
  border(g,'#625334',4,4,w-8,h-8,1)
  type(g,'SANITIZED',w/2,21,19,'#33403a',w-12)
  for(let i=0;i<5;i++){
    const y=46+22*i
    line(g,'#726144',1,12,y+10,w-12,y+10)
    if(i<4)type(g,['Mar 12','Apr 20','May 8','June 18'][i],39,y,15,'#243651',52,'pen:gate')
    if(i<4)type(g,'L. Kim',91,y,13,'#243651',42,'pen:dan')
  }
  stain(g,w,h,.173)
})
function coldWater(b:Kit){
  b.group(21.811,0,14.53,pi,k=>{
    const blue=paint('plastic',0x6999ad,.24)
    k.block(0,.832,0,.544,1.664,.512,'water-cooler')
    k.box(0,.046,0,.448,.092,.427,a.iron)
    skin(k,[0,.079,0],[[.442,.409,.031,0],[.475,.451,.028,.019],
      [.475,.451,.026,.491],[.47,.441,.03,.506]],a.key)
    k.box(0,.277,.226,.376,.318,.006,round(a.abs,.003))
    for(let i=0;i<12;i++){
      const y=.141+.019*i
      k.box(0,y,.229,.318,.008,.002,a.rim)
      k.box(0,y+.004,.234,.325,.004,.011,a.key,[.3,0,0])
    }
    for(const x of [-.17,.17])for(const y of [.14,.413])screw(k,x,y,.229,.004)
    k.print(.092,.508,.227,.091,.119,service,[0,0,.034])
    nicks(k,-.096,.092,.224,.133,139)
    k.box(0,.757,-.069,.473,.367,.297,round(a.abs,.018))
    for(const s of side) k.box(s*.208,.756,.137,.054,.359,.169,round(a.key,.016))
    skin(k,[0,.919,0],[[.473,.45,.021,0],[.485,.458,.026,.009],
      [.485,.458,.026,.149],[.473,.438,.026,.166]],a.key)
    k.print(0,1.012,.23,.254,.069,label('CLEAR SPRING','PORT ALDER, OR','#2a5960','#d2ded3'))
    for(const s of side)k.print(s*.082,.94,.23,.069,.022,label(s<0?'COLD':'HOT','',s<0?'#2e5674':'#903629','#eeeacb',86,30))
    k.box(0,.587,.147,.39,.023,.182,round(a.stone,.009))
    k.box(0,.605,.141,.345,.015,.15,a.rim)
    for(const s of side)k.box(s*.178,.61,.152,.012,.024,.169,a.abs)
    for(let i=-6;i<=6;i++)k.box(i*.026,.615,.151,.006,.005,.127,small(a.abs))
    for(const s of side){
      k.cyl(s*.082,.854,.084,.034,.012,a.steel,15,out)
      k.cyl(s*.082,.854,.116,.019,.102,a.key,12,out)
      k.cyl(s*.082,.846,.167,.018,.067,a.key,11)
      k.cyl(s*.082,.812,.167,.011,.003,a.rim,11)
      for(const j of side)k.box(s*.082+j*.014,.847,.154,.003,.029,.018,a.abs)
      k.rod(s*.082-.023,.885,.174,s*.082+.023,.885,.174,.0035,a.steel,7)
      k.cyl(s*.082,.884,.167,.014,.014,a.ink,11)
      k.box(s*.082,.896,.183,.044,.046,.029,round(s>0?a.red:blue,.009),[.23,0,0])
      ring(k,[s*.082,.824,.167],.018,.0017,a.stone)
    }
    bottle(k)
    k.cyl(-.147,1.104,.173,.042,.038,a.steel,13)
    turned(k,[-.147,1.123,.173],[[.031,0],[.037,.104],[.039,.113],[.036,.115],
      [.033,.097],[.026,.027],[0,.027]],a.paper,16)
    for(let j=0;j<6;j++)ring(k,[-.147,1.18+j*.01,.173],.039,.002,a.paper,up,14)
    tube(k,[[0,.217,-.217],[.047,.024,-.263],[.127,.007,-.34],[.337,.007,-.627],
      [.413,.032,-.864],[.43,.213,-.887]],.006,a.ink)
    k.box(.43,.216,-.909,.075,.123,.022,a.abs)
    k.box(.43,.216,-.892,.035,.041,.013,a.ink)
    for(const s of side)screw(k,.43,.216+.045*s,-.898,.0034)
  })
}
const cleanUp=graphic('office-clean',216,258,(g,w,h)=>{
  fill(g,'#ded0aa',0,0,w,h)
  border(g,'#535b46',8,8,w-16,h-16,1.8)
  type(g,'PLEASE',w/2,38,23,'#49543e',w-32)
  type(g,'WASH',w/2,81,41,'#393c33',w-32)
  type(g,'YOUR MUG',w/2,118,30,'#393c33',w-38)
  line(g,'#8b4d34',2,19,146,197,146)
  type(g,'The night shift',w/2,178,22,'#414864',w-44,'pen:dan')
  type(g,'has gone home.',w/2,209,22,'#414864',w-44,'pen:dan')
  stain(g,w,h,.124)
})

function counter(b:Kit){
  // The 50 mm return starts beyond the full 2.18 m C-landing opening.
  const x=26.74,z=6.88,w=6.96
  b.group(x,0,z,0,k=>{
    const top={...paint('laminate',0xd1cab2,.38),contact:154}
    // Return panel hides the supply stack and carries the mounting rails
    // for the wall cabinets along this service chase.
    k.box(0,1.224,-.623,w-.03,2.448,.314,a.sage)
    for(const y of [1.718,2.333])k.box(0,y,-.453,w-.204,.088,.037,a.iron)
    k.block(0,1.224,-.623,w-.03,2.448,.314,'kitchen-services')
    baseUnits(k,w)
    k.block(0,.505,0,w,1.01,1.025,'sink')
    for(const s of side) {
      k.box(s*(w/4+.288),.962,0,w/2-.576,.086,1.016,round(top,.003))
      k.box(s*.586,.85,0,.016,.162,.626,a.iron)
      k.box(s*(w*.5-.059),.52,.007,.023,.811,.831,a.walnut)
    }
    k.box(0,.962,-.427,1.152,.086,.162,top)
    k.box(0,.962,.388,1.152,.086,.238,top)
    k.box(0,.957,.51,w,.049,.008,a.oak)
    k.box(0,1.315,-.441,w,.62,.053,top)
    k.box(0,1.031,-.41,w,.042,.024,a.stone)
    for(const y of [1.718,2.333])for(const s of side)screw(k,s*.616,y,-.4345,.006)
    k.group(0,1.005,0,0,sink)
    for(let i=0;i<8;i++){
      const u=(i-3.5)*.849
      if(i===3||i===4)continue
      k.box(u,2.047,-.182,.846,.803,.556,a.walnut)
      k.block(u,2.047,-.166,.846,.803,.641,'upper-cabinet')
      for(const s of side){
        const v=u+s*.211
        k.box(v,2.047,.111,.416,.767,.032,round(a.oak,.004))
        k.box(v,2.047,.131,.366,.721,.018,a.walnut)
        bail(k,u+s*.069,1.82,.14,.134,true)
        for(const y of [1.737,2.356])knuckle(k,u+s*.413,y,.13)
      }
      k.box(u,1.637,-.178,.847,.026,.577,a.oak)
    }
    k.print(-.112,1.352,-.4132,.221,.275,cleanUp,[0,0,-.019])
    for(const s of side)k.box(.079*s-.112,1.483,-.412,.048,.017,.002,a.manila,[0,0,-.235*s])
    k.group(-1.641,1.005,-.027,0,brewer)
    mug(k,-1.22,1.005,.16,a.crock,false)
    mug(k,-1.08,1.005,-.021,a.teal)
    mug(k,-.379,.839,.11,a.crock,false)
    ringStain(k,-1.059,1.005,.209)
    ringStain(k,-1.2,1.005,.183,.104)
    k.box(.947,1.018,.191,.154,.026,.097,round(a.moss,.009))
    k.box(.946,1.034,.19,.142,.007,.096,a.teal)
    k.group(.786,1.005,-.286,0,detergent)
    k.group(1.491,1.005,-.04,-.073,drainingBoard)
    jars(k)
    nicks(k,-1.271,.958,.514,.377,232,a.ash)
  })
}

export function tea(b:Kit){
  timeCards(b)
  coldWater(b)
  counter(b)
  // Three full-height steel storage cupboards shield the western aisle.
  b.group(23.872,0,9.75,-pi/2,k=>{
    k.box(0,.084,0,2.547,.168,.981,a.rim)
    k.box(0,1.05,0,2.661,1.854,1.121,a.iron)
    k.box(0,1.993,0,2.693,.049,1.161,a.sage)
    k.block(0,1.012,.03,2.697,2.024,1.231,'pantry')
    for(let i=-1;i<=1;i++){
      const x=i*.879
      k.box(x,1.05,.571,.863,1.788,.038,round(a.shell,.005))
      k.box(x,1.05,.592,.793,1.721,.008,a.sage)
      bail(k,x-.311,1.114,.599,.238,true)
      lock(k,x-.31,.936,.596)
      k.print(x,1.635,.597,.283,.068,label(['DRY GOODS','SERVICE','SUPPLIES'][i+1],'','#d7c195','#4c3d2b',183,48))
      for(const y of [.288,1.102,1.814])barrel(k,x+.417,y,.603,.088)
      nicks(k,x-.31,.953,.596,.074,12+i)
      nicks(k,x+.14,.206,.596,.199,42+i,small(a.oxide))
      for(let j=0;j<5;j++)k.box(x,.268+j*.026,.604,.418,.009,.017,a.iron,[.39,0,0])
    }
    // Knockout and riveted inspection hatch on the exposed cupboard end.
    k.group(1.331,0,0,pi/2,q=>{
      q.box(0,.481,0,.827,.413,.012,a.rim)
      q.box(0,.481,.006,.815,.399,.009,a.iron)
      for(const s of side)for(const t of side)screw(q,.383*s,.481+.171*t,.011,.006)
      q.print(-.29,.344,.0113,.122,.078,label('PA-15','ASSET 8411','#c9c19e','#45443c',86,51))
      for(const y of [.21,.248])nicks(q,-.28,y,0,.218,y*1e4,small(a.oxide))
    })
    nicks(k,-.333,1.031,.595,.051,5)
  })
  for(let i=0;i<2;i++){
    const x=25.95+i*2.257,z=9.474
    b.group(x,0,z,0,k=>{
      k.cyl(0,.035,0,.41,.07,a.iron,26)
      k.cyl(0,.071,0,.301,.028,a.steel,25)
      k.cyl(0,.398,0,.064,.649,a.steel,18)
      k.cyl(0,.712,0,.244,.024,a.iron,16)
      tableTop(k,i)
      // The short tangent boxes approximate a circular top without
      // consuming the route between the two tables.
      for(let j=0;j<6;j++)k.block(0,.393,0,.426,.786,1.617,'round-table',j*pi/6)
      for(const s of side)seat(k,.07*s,s*1.009,(s>0?0:pi)+.093*s,a.teal,false)
      if(i===0){
        mug(k,-.24,.788,.427)
        pile(k,.152,.788,.267,3,.006)
        ringStain(k,.307,.788,-.139)
        mug(k,.21,.788,-.496,a.crock,false)
      }else{
        k.group(-.239,.788,.388,-2.816,q=>mug(q,0,0,0,a.lake))
        k.group(0,.788,0,0,lateMeal)
      }
    })
  }
  banquette(b)
}
