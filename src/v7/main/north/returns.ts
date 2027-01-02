import type { Kit } from '../../shared/kit'
import { graphic, type, fill, line, stain } from '../../../print'
import { api as a, side, pi, out, along, paint, screw, lock, bail, label, barrel, small, round } from '../craft/shop'
import { mint, pale, graphite } from './ceiling'
import { oxide, rub } from './wear'

const ammeter=graphic('N-service-ammeter',154,101,(g,w,h)=>{
  fill(g,'#dfd3ad',0,0,w,h)
  const ink='#373832'
  for(let i=0;i<=25;i++){
    const t=(i-12.5)*.056,s=Math.sin(t),c=Math.cos(t),r=i%5?77:70
    const color=i>20?'#943a2a':ink
    line(g,color,i%5?.89:1.66,77+s*84,96-c*84,77+r*s,96-r*c)
    if(i%5===0)type(g,String(i),77+59*s,96-59*c,11,ink,15,'bold monospace')
  }
  type(g,'A',77,61,18,ink,25,'bold serif')
  type(g,'AC   60 Hz',32,84,9,ink,56,'monospace')
  stain(g,w,h,.129)
})
function starter(k:Kit,i:number){
  // Individual ammeter, pilot and non-player disconnect. The pointer
  // pivots in front of the scale, behind a separate protective window.
  k.box(-.102,1.335,.433,.212,.152,.03,round(a.blacktop,.009))
  k.box(-.102,1.338,.45,.192,.126,.006,a.iron)
  k.print(-.102,1.338,.4536,.183,.119,ammeter)
  const t=[-.071,.381,-.413][i]
  k.rod(-.102,1.284,.456,-.102+.092*Math.sin(t),1.284+.092*Math.cos(t),.456,.0012,a.ink,7)
  k.cyl(-.102,1.284,.456,.008,.003,a.rim,15,out)
  k.cyl(-.102,1.284,.458,.004,.001,a.steel,12,out)
  k.box(-.102,1.284,.459,.006,.0012,.001,a.ink,[0,0,-.431])
  for(const s of side)for(const v of side)screw(k,-.102+s*.099,1.335+v*.067,.448,.0035)
  k.box(-.102,1.338,.462,.191,.128,.003,a.glass)
  k.box(.13,1.16,.425,.147,.302,.014,graphite)
  k.cyl(.13,1.221,.437,.036,.018,a.steel,24,out)
  k.cyl(.13,1.221,.448,.03,.006,a.ink,24,out)
  k.cyl(.13,1.221,.455,.021,.011,{mat:'led',color:0xf7bd6b,emit:1.043},24,out)
  k.cyl(.13,1.221,.462,.018,.003,a.glass,24,out)
  for(const s of side){
    k.box(.13,1.11+s*.039,.434,.048,.007,.005,s>0?a.red:pale)
    for(const v of side)screw(k,.13+s*.059,1.158+.132*v,.432,.0041)
  }
  k.cyl(.13,1.104,.442,.036,.018,a.rim,14,out)
  k.box(.13,1.104,.454,.022,.062,.018,round(a.blacktop,.004),[0,0,.39])
  k.box(.122,1.123,.463,.004,.014,.002,a.abs,[0,0,.39])
  lock(k,.261,.844,.425)
  bail(k,.261,1.037,.424,.19,true)
  for(const y of [.397,1.773])barrel(k,-.411,y,.428)
  for(const s of side)screw(k,.149*s,1.592,.432,.004)
  if(i===1){
    rub(k,.299,1.085,.424,.154,.208)
    oxide(k,.093,.186,.424,.297,.062,0)
  }
  // Folded louvres project from the dark slots in the cabinet door.
  for(let j=0;j<7;j++){
    const y=.342+j*.047
    k.box(0,y,.425,.549,.027,.004,a.ink)
    k.box(0,y+.007,.435,.553,.006,.028,mint,[.603,0,0])
  }
}
const conduit=paint('steel',0x86867f,.57)
export function motor(k:Kit,access:boolean){
  k.block(0,1,0,2.653,2,.931,'service-rack')
  k.box(0,.078,0,2.604,.156,.777,a.rim)
  k.box(0,1.054,0,2.645,1.868,.771,graphite)
  k.box(0,1.971,0,2.653,.058,.857,mint)
  // Above each bank the cable trunk is visible over the partition.
  // Keep the five locked backs inexpensive below the sight line.
  k.box(0,2.214,-.102,2.376,.176,.331,graphite)
  k.box(.014,2.217,.073,2.33,.147,.019,conduit)
  k.box(.564,2.802,-.171,.316,1.001,.168,conduit)
  k.box(.564,3.254,-.171,.368,.073,.214,a.iron)
  for(const t of side)k.box(.564+.095*t,2.745,-.083,.018,.887,.014,a.steel)
  for(let j=-1;j<=1;j++){
    const x=j*.864
    k.cyl(x,2.066,-.097,.057,.149,conduit,12)
    k.box(x,1.051,.404,.838,1.731,.039,mint)
    if(!access)continue
    for(const s of side)k.cyl(x,2.063+s*.047,-.097,.069,.031,a.iron,14)
    k.box(x,1.592,.422,.329,.167,.019,graphite)
    k.print(x,1.592,.432,.284,.131,label(['RETURN','FAN  2','EXHAUST'][j+1],'208 V','#d5cfb8','#234034',139,57))
    k.group(x,0,0,0,b=>starter(b,j+1))
  }
  if(access){
    for(const s of side)k.box(s*1.288,.081,.408,.067,.142,.044,conduit)
    for(let i=0;i<7;i++)screw(k,(i-3)*.362,2.215,.083)
  }
}

export function grille(k:Kit){
  k.block(0,.77,.052,.892,.577,.105,'air-return')
  k.box(0,.77,.019,.887,.578,.038,graphite)
  k.box(0,.772,.043,.84,.538,.012,a.ink)
  for(let j=0;j<7;j++){
    const y=.551+j*.073
    k.box(0,y,.071,.819,.008,.061,a.steel,[.494,0,0])
    k.box(0,y-.017,.096,.817,.009,.008,graphite)
  }
  for(const s of side){
    const x=.423*s
    k.box(x,.77,.063,.036,.546,.061,mint)
    k.box(.222*s,.77,.055,.008,.513,.017,a.iron)
    k.box(0,.77+.268*s,.064,.881,.035,.064,mint)
    for(const t of side)screw(k,x,.77+.214*t,.094,.006)
  }
  k.box(-.393,.77,.076,.018,.417,.032,a.steel)
  k.box(-.393,.787,.096,.021,.049,.014,a.blacktop)
}

export function warning(k:Kit){
  // Duct fault lamp on its original emergency feed. Frosted front and
  // the lower lens both light the surface. The steel cage clears the lens.
  k.block(0,1.88,.076,.451,.193,.153,'fault-lamp')
  k.box(0,1.88,.05,.443,.171,.1,round(graphite,.009))
  k.box(0,1.887,.104,.368,.134,.022,a.ink)
  k.box(0,1.887,.122,.327,.105,.038,{mat:'led',color:0xe15532,emit:2.78,circuit:7,bevel:.014})
  // The amber underside is a narrow spill window. Give it less output
  // than the red face so the wall does not clip to a brighter red than
  // the warning lens on the 8-bit fallback.
  k.box(0,1.822,.11,.317,.013,.048,{mat:'led',color:0xe59948,emit:.812,circuit:7})
  k.light({x:0,y:1.812,z:.117,w:.313,d:.041,power:.047,color:0xf2964d,circuit:7})
  k.light({x:0,y:1.887,z:.144,w:.315,d:.093,power:.037,color:0xf1863a,circuit:7,normal:[0,0,1]})
  for(const s of side){
    const x=s*.193
    k.box(x,1.883,.11,.032,.161,.024,mint)
    for(const v of side){
      screw(k,x,1.883+v*.06,.122,.0055)
      k.cyl(s*.169,1.887+v*.043,.129,.0045,.042,a.steel,7,out)
    }
    k.cyl(0,1.887+.043*s,.15,.0038,.341,small(a.steel),7,along)
  }
  for(let j=-2;j<=2;j++)k.cyl(.063*j,1.887,.15,.003,.086,small(a.steel),7)
  k.cyl(0,2.166,.031,.013,.402,conduit,10)
  for(const y of [1.973,2.353])k.cyl(0,y,.031,.02,.033,a.iron,9)
  k.box(0,2.384,.022,.092,.078,.051,graphite)
  screw(k,0,2.384,.048)
}

// The reverse side of each accessible short wall carries the return-air
// riser. A split inlet at the fourth partition clears the crossing wall.
// Slip joints break the sheet into lengths that can fit through the doors.
export function returnDuct(k:Kit,x:number,wide:boolean){
  const w=wide?.863:.669
  k.group(x,0,-1.18,pi,b=>{
    b.block(0,1.877,.112,w+.039,2.838,.225,'return-duct')
    b.box(0,1.877,.094,w,2.838,.188,conduit)
    b.box(0,3.245,.102,w+.044,.087,.211,graphite)
    for(const y of [.521,1.326,2.232,3.117]){
      b.box(0,y,.103,w+.027,.038,.211,graphite)
      b.box(0,y,.211,w+.018,.025,.009,a.steel)
      for(const s of side)screw(b,(w*.5-.029)*s,y,.215,.0051)
    }
    for(const s of side){
      b.box((w*.5-.013)*s,1.85,.189,.019,2.729,.014,a.steel)
      b.box((w*.5+.005)*s,2.438,.085,.012,.124,.176,a.iron)
    }
    b.box(0,.909,.197,w-.152,.44,.018,a.iron)
    b.box(0,.909,.209,w-.184,.408,.008,conduit)
    for(const s of side)for(const t of side)screw(b,s*(w*.5-.128),.909+.169*t,.213,.006)
    if(wide)rub(b,-.153,.834,.214,.242,.136)
  })
}
