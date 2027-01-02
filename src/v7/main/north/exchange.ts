import type { Kit } from '../../shared/kit'
import { graphic, type, line, fill, border, stain, circle } from '../../../print'
import { api as a, label, barrel, screw, lock, bail, pi, side, along, out, paint, round, tube, small, ring, rng } from '../craft/shop'
import { drape } from '../craft/paper'
import { graphite, mint, pale } from './ceiling'
import { oxide, rub, socket, swivel } from './wear'

const phenolic=paint('plastic',0x352e21,.47)
const enamel=paint('enamel',0x52716a,.39)
const ceramic=paint('ceramic',0xbeb39a,.36)
const rearTag=graphic('N-exchange-trunk',163,61,(g,w,h)=>{
  fill(g,'#c3ba99',0,0,w,h)
  border(g,'#392c1e',3,3,w-6,h-6,1.4)
  type(g,'-48 V   BATTERY',w/2,21,17,'#493c27',w-15,'bold monospace')
  type(g,'BAY   /   MAIN',w/2,41,13,'#483821',w-14,'monospace')
  stain(g,w,h,.13)
})
const traceY=.145
// Rear service doors use a folded return and a separate toe plate. Set
// louvres into the front face, away from the live jumper patch panel.
export function rear(k:Kit,index:number){
  k.box(.258,1.144,.023,.061,.143,.023,graphite)
  k.box(.258,1.149,.038,.022,.106,.026,a.steel)
  lock(k,.258,1.01,.011)
  for(const y of [.375,1.932])barrel(k,-.357,y,.015,.101,.0085)
  k.box(0,.411,.019,.455,.24,.022,a.rim)
  for(let i=0;i<6;i++)k.box(0,.313+i*.039,.031,.473,.025,.023,mint,[.347,0,0])
  k.box(0,1.606,.021,.276,.111,.016,graphite)
  k.print(0,1.606,.03,.254,.094,rearTag)
  if(index%5===1||index%3===0){
    oxide(k,index%2?.11:-.141,.253,.016,.345,.077,index)
    rub(k,.229,1.144,.016,.204,.179)
  }
  if(index%5===2){
    k.print(-.153,1.311,.019,.184,.056,label('GROUND','','#c3a454','#302e23',101,37),[0,0,.017])
    k.cyl(-.153,1.248,.025,.017,.038,a.brass,7,out)
    ring(k,[-.153,1.248,.046],.018,.0025,a.steel,0,12)
  }
}

// These end covers face the cross aisle. Four return lines were added in
// 1994, leaving print shadows and a new mains tag on the edge of the steel.
export function endCover(k:Kit,index:number){
  const s=index===0||index===15?1:-1
  k.group(.431*s,0,-.018,s*pi/2,b=>{
    b.box(0,1.273,.003,.791,2.108,.006,a.rim)
    b.box(0,1.274,.009,.779,2.094,.01,index===10?mint:enamel)
    for(const j of side)for(const y of [.288,1.168,2.258])screw(b,.354*j,y,.014,.006)
    b.box(0,1.574,.017,.559,.291,.008,graphite)
    b.print(0,1.573,.022,.538,.27,label('0'+(Math.floor(index/5)+1),index>=10?'OUTGOING   •   TRUNKS':'INCOMING   •   LINES',
      '#2f4943','#e5dcbd',208,103))
    b.box(0,.511,.018,.567,.252,.009,a.rim)
    for(let j=0;j<6;j++)b.box(0,.414+j*.039,.035,.591,.027,.034,mint,[.411,0,0])
    b.box(0,1.215,.016,.241,.082,.005,a.iron)
    b.print(0,1.215,.0197,.224,.066,label(index===0?'00 — 24':index===5?'25 — 49':index===10?'50 — 74':'75 — 99','','#dacbaa','#372f20',150,42))
    oxide(b,index%2?.123:-.156,.228,.015,.436,.084,index/5)
    oxide(b,-.202,traceY,.001,.281,.062,index/5+2)
    rub(b,.073,.836,.015,.532,.194)
    if(index===0){
      b.print(.13,1.051,.016,.237,.11,label('JACK  00','DO NOT PATCH','#d3b998','#8b3923',153,71),[0,0,-.063])
      b.print(.169,.926,.015,.126,.044,label('SEP 94','','#bbac86','#665543',86,27))
    }
  })
  if(index===0||index===15)swivel(k,s*.69,.159,.398,index===0?1.34:-1.524)
}

const plan=graphic('N-pair-schedule',332,211,(g,w,h)=>{
  const c='#384e49',r=rng(636)
  fill(g,'#c0b492',0,0,w,h)
  border(g,c,6,6,w-12,h-12,1.6)
  type(g,'MAIN DISTRIBUTION',w*.5,25,20,c,w-25,'bold serif')
  type(g,'NORTH    /    EXTENSIONS',w*.5,44,12,c,w-25,'monospace')
  for(let j=0;j<3;j++){
    const x=66+j*97
    fill(g,'#6875614d',x-32,134,64,32)
    border(g,c,x-32,134,64,32,1.35)
    type(g,['03','05','06'][j],x,150,18,c,46,'bold monospace')
    line(g,c,1.7,x,128,x,105)
    for(let i=0;i<6;i++){
      const u=x+(i-2.5)*11
      line(g,c,1,u,105,u,65+21*r())
      circle(g,'#753624',u,67,2.3)
    }
    line(g,c,2,x-30,105,x+30,105)
  }
  type(g,'PAIRS  01 — 99      REV.  09/94',166,184,14,c,w-23,'monospace')
  stain(g,w,h,.201)
})
function distribution(k:Kit){
  k.box(0,1.707,.021,1.526,.999,.042,a.walnut)
  k.box(0,1.711,.051,1.443,.93,.025,graphite)
  k.print(0,1.71,.066,1.36,.873,plan)
  k.box(0,1.71,.078,1.401,.89,.005,a.glass)
  for(const s of side){
    k.box(.703*s,1.71,.076,.015,.91,.022,a.oak)
    k.box(0,1.71+s*.456,.073,1.415,.021,.031,a.oak)
  }
}
// Recessed pressure enamel returns to each door instead of continuing
// across it. PBX north, west and east partitions are 200 mm thick. The
// exposed south wall is 300 mm thick and shares the external E opening.
export function lines(b:Kit){
  for(const s of side){
    for(const t of side){
      const z=t>0?5.375:-5.425
      b.group(0,0,z,t>0?pi:0,q=>{
        q.box(3.821*s,.562,.004,5.238,.886,.008,enamel)
        q.box(3.821*s,1.022,.013,5.238,.034,.026,pale)
        if(s===1)q.group(3.386*s,0,0,0,distribution)
        q.group(5.393*s,.556,.008,0,p=>socket(p,false))
      })
      const a=t>0?5.375:5.425,d=a-1.201
      b.group(s*6.455,0,t*(a+1.201)*.5,-s*pi/2,q=>{
        q.box(0,.562,.004,d,.886,.008,enamel)
        q.box(0,1.022,.013,d,.034,.026,pale)
      })
    }
    // Short closed-run troughs bridge the four open west/east ends. The
    // actual elbow transitions lie under removable metal inspection covers.
    const z=s*2.62
    b.box(0,2.824,z,3.399,.052,.448,graphite)
    for(const j of side){
      b.box(0,2.891,z+j*.212,3.399,.158,.024,a.steel)
      b.box(j*1.664,2.9,z,.092,.173,.479,graphite)
      b.cyl(j*1.653,3.095,z,.011,.363,a.steel,9)
      b.cyl(j*1.653,3.274,z,.043,.05,a.rim,10)
    }
    b.box(0,2.967,z,3.266,.014,.426,mint)
    for(const j of side)b.box(j*6.02,2.966,z,.598,.033,.474,graphite)
  }
  // The battery isolator has separate risers and a small inspection lamp.
  b.group(4.13,0,5.375,pi,k=>{
    k.box(0,1.593,.081,.722,.914,.162,graphite)
    k.box(0,1.598,.166,.698,.879,.025,mint)
    k.print(0,1.754,.18,.393,.183,label('BATTERY','48   V  DC','#d9caa5','#372721',186,87))
    k.box(-.118,1.443,.194,.173,.083,.031,phenolic)
    for(let i=0;i<3;i++)k.cyl(-.167+i*.052,1.443,.224,.017,.037,ceramic,10,out)
    bail(k,.267,1.579,.176,.171,true)
    for(const s of side){
      barrel(k,-.342,1.65+s*.295,.184)
      k.cyl(.222*s,2.675,.086,.026,1.25,a.steel,11)
      for(const y of [2.066,2.567,3.252])k.cyl(.222*s,y,.086,.032,.031,graphite,11)
    }
    k.box(0,2.375,.18,.79,.057,.186,graphite)
    for(const s of side)k.box(.352*s,2.385,.102,.026,.117,.212,a.steel)
    k.box(0,2.346,.191,.709,.013,.151,pale)
    k.box(0,2.334,.206,.648,.018,.119,{mat:'lamp',color:0xfddaa2,emit:1.89,circuit:7})
    k.light({x:0,y:2.321,z:.212,w:.628,d:.109,power:.11,color:0xffdda4,circuit:7})
    k.block(0,1.58,.116,.736,.94,.225,'battery-disconnect')
  })
}

const inspection=graphic('N-inspection',156,101,(g,w,h)=>{
  fill(g,'#c6baa0',0,0,w,h)
  border(g,'#5f5543',3,3,w-6,h-6,1)
  type(g,'MAINTENANCE',78,17,17,'#393228',w-21,'bold monospace')
  for(let i=0;i<3;i++){
    line(g,'#78684f',1,9,30+i*21,w-9,30+i*21)
    type(g,['9 / 94  open','1 / 97  clean','4 / 98  reink'][i],74,41+i*21,15,'#32445b',124,i===0?'pen:dan':'pen:gate')
  }
  stain(g,w,h,.24)
})
export function service(k:Kit){
  // The wall is 0.750 m behind the console centre. Feed the shallow
  // luminaire and the printer through a screwed steel raceway.
  for(const s of side){
    const x=.917*s
    k.box(x,2.234,-.725,.048,.258,.048,a.iron)
    k.rod(x,2.115,-.706,x,2.271,-.217,.016,a.steel)
    for(const y of [1.398,2.171])screw(k,.987*s,y,-.721)
    k.box(1.13*s,.745,-.724,.025,1.054,.054,graphite)
  }
  k.box(0,1.227,-.716,2.747,.093,.063,mint)
  k.box(0,1.203,-.679,2.747,.018,.013,a.rim)
  k.group(-.816,1.239,-.686,0,q=>socket(q))
  k.group(.81,1.239,-.686,0,q=>socket(q,false))
  k.cyl(1.187,2.286,-.713,.018,2.015,a.steel,11)
  for(const y of [1.306,1.955,2.938])k.cyl(1.187,y,-.713,.024,.027,graphite,9)
  k.box(1.175,2.281,-.675,.128,.104,.122,graphite)
  k.box(1.152,2.279,-.612,.089,.044,.018,mint)
  k.group(1.191,1.683,-.731,0,b=>{
    b.box(0,0,.008,.265,.229,.038,a.iron)
    b.box(0,0,.029,.25,.222,.022,pale)
    b.print(0,.036,.041,.18,.068,label('STATION B','','#383d37','#d9cfa8',113,37))
    b.cyl(0,-.041,.055,.027,.032,a.rim,12,out)
    b.cyl(0,-.04,.077,.012,.021,a.steel,11,out)
  })
  tube(k,[[-.816,1.216,-.625],[-.821,1.149,-.592],[-.803,1.023,-.581],[-.712,.816,-.499],[-.64,.774,-.412],
    [-.562,.808,-.313]],.008,a.ink,28)
  tube(k,[[-.977,.712,-.16],[-.974,.604,-.176],[-1.183,.326,-.383],
    [-1.151,.449,-.649],[-1.129,.582,-.702]],.0048,small(a.ink),18)
  k.box(-1.129,.582,-.684,.111,.122,.071,a.iron)
  k.box(-1.129,.581,-.646,.084,.068,.022,a.key)
  drape(k,[1.411,1.675,-.742],.149,.099,inspection,[0,0,-.067],.008)
  k.cyl(1.389,1.715,-.73,.006,.029,a.red,9,out)
  for(const s of side){
    // The second pair of brackets supports the board.
    k.box(.839*s,2.146,-.7,.079,.287,.043,graphite)
    k.box(.839*s,2.24,-.5,.079,.048,.388,graphite)
  }
  for(const s of side){
    const x=1.27*s
    k.box(x,.458,-.052,.453,.506,.631,graphite)
    for(let i=0;i<3;i++){
      const y=.294+i*.163
      k.box(x,y,.274,.439,.154,.034,mint)
      k.box(x,y+.019,.294,.147,.035,.018,a.steel)
      k.box(x,y+.013,.302,.117,.016,.014,a.ink)
    }
  }
  k.box(0,.709,.446,3.115,.019,.023,phenolic)
  rub(k,.779,.761,.346,.313,.149,true)
  rub(k,-1.012,.761,.314,.412,.178,true)
}

// The old ribbon flaked against the keeper. The feed release latch drops
// as the strip is torn out and the line contactor closes behind the lens.
export function platen(k:Kit){
  k.box(0,.868,.329,1.217,.012,.019,graphite)
  for(const s of side){
    k.box(.641*s,1.04,-.013,.009,.123,.462,a.rim)
    k.box(.647*s,1.042,-.013,.012,.113,.451,pale)
    for(let i=0;i<7;i++)k.box(.654*s,1.008+i*.011,-.068,.005,.006,.283,a.iron)
    k.group(.654*s,.987,.157,pi*s/2,g=>g.print(0,0,.002,.125,.078,inspection))
    k.box(s*.428,1.288,.018,.028,.016,.119,graphite)
    for(const z of [-.031,.068])k.cyl(s*.428,1.297,z,.004,.002,small(a.steel),7)
  }
  k.box(0,1.146,.312,1.241,.008,.028,a.iron)
  k.box(-.447,1.084,.322,.299,.113,.007,round(phenolic,.005))
  k.box(-.406,.993,.323,.253,.037,.005,a.iron)
  k.box(-.41,.93,.323,.31,.078,.004,graphite)
  k.box(0,1.035,.404,.437,.022,.057,phenolic)
  k.box(.459,.919,.321,.223,.075,.009,graphite)
  rub(k,-.037,1.1919,.273,.329,.057,true)
  rub(k,.586,1.012,.326,.065,.113)
  for(const s of side){
    k.cyl(s*.234,1.107,.41,.009,.005,graphite,9,out)
    screw(k,.234*s,1.107,.413,.005)
  }
  k.motion({key:'paper',pivot:[.488,.942,.329],turn:[-.336,0,0],move:[0,-.003,-.011]},q=>{
    q.box(.488,.938,.343,.097,.033,.033,round(a.red,.007),[.16,0,0])
    q.box(.487,.938,.356,.064,.007,.006,small(pale),[.16,0,0])
  })
  k.motion({key:'paper',move:[-.385,0,0]},q=>{
    q.box(.184,1.253,.074,.119,.051,.054,graphite)
    q.box(.184,1.27,.098,.082,.019,.074,a.blacktop)
    q.box(.184,1.258,.117,.054,.018,.021,phenolic)
  })
  k.motion({key:'paper',pivot:[0,1.216,-.028],turn:[-1.04,0,0]},q=>{
    for(const s of side){
      q.cyl(.589*s,1.216,-.028,.048,.033,a.rim,15,along)
      for(let j=0;j<12;j++){
        const angle=j*pi/6
        q.cyl(.59*s,1.216+.048*Math.cos(angle),-.028+.048*Math.sin(angle),.002,.024,small(a.ink),6,along)
      }
      q.box(.589*s,1.257,-.028,.017,.016,.008,small(pale))
    }
  })
}
