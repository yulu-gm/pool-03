import type {Kit} from '../../shared/kit'
import { graphic, type, line, circle, fill, border, stain } from '../../../print'
import { api as a, side, pi, out, ring, label, barrel, lock, screw, small } from '../craft/shop'
import { mint, pale, graphite } from './ceiling'
import { rub, oxide } from './wear'

const gauge=graphic('N-damper',146,146,(g,w,h)=>{
  circle(g,'#c4bd9d',73,73,72)
  const ink='#252e2a'
  for(let j=0;j<=30;j++){
    const t=(j-15)*pi/20
    line(g,j>24?'#a43a22':ink,j%5===0?2:.93,73+64*Math.sin(t),73-64*Math.cos(t),
      73+(j%5===0?55:59)*Math.sin(t),73-(j%5===0?55:59)*Math.cos(t))
    if(j%5===0)type(g,String(j),73+44*Math.sin(t),73-44*Math.cos(t),12,ink,22,'monospace')
  }
  type(g,'AIR',73,94,14,ink,61,'bold serif')
  type(g,'IN. WG',73,116,11,ink,56,'monospace')
  circle(g,ink,73,73,6)
  line(g,'#7d7e7067',2,76,77,42,28)
  stain(g,w,h,.14)
})
const notice=graphic('N-pair-fault',151,212,(g,w,h)=>{
  fill(g,'#d3c8ac',0,0,w,h)
  border(g,'#453729',4,4,w-8,h-8,1.1)
  type(g,'WORK ORDER',w/2,24,19,'#4d3926',123,'bold serif')
  type(g,'14  JUL  98',w/2,46,14,'#733728',128,'bold monospace')
  for(const [i,t] of ['Fan room','check return','on night','shift'].entries()){
    const y=79+i*29
    line(g,'#9a835a',1,14,y+12,w-13,y+12)
    type(g,t,w/2,y,17,'#27456a',w-22,'pen:gate')
  }
  stain(g,w,h,.134)
})
function monitor(k:Kit){
  k.block(0,1.806,.062,.388,.58,.125,'duct-pressure')
  k.box(0,1.806,.03,.376,.575,.062,graphite)
  k.box(0,1.792,.061,.361,.521,.027,mint)
  k.cyl(0,1.86,.092,.124,.043,a.rim,22,out)
  k.print(0,1.86,.114,.223,.223,gauge)
  ring(k,[0,1.86,.114],.114,.006,a.steel,0,19)
  k.rod(.006,1.851,.116,-.051,1.931,.116,.0018,a.ink,7)
  k.cyl(0,1.86,.117,.009,.004,a.iron,10,out)
  k.cyl(0,1.86,.121,.108,.004,a.glass,27,out)
  for(const s of side)for(const t of side)screw(k,.148*s,1.81+.218*t,.075,.0055)
  lock(k,.151,1.763,.075)
  k.print(0,1.64,.076,.263,.089,label('RETURN AIR','','#cec9a9','#343830',151,47))
  for(const s of side){
    barrel(k,-.177,1.777+.174*s,.074)
    k.cyl(.093*s,2.42,.026,.012,.65,a.steel,8)
    for(const y of [2.117,2.652]){
      k.cyl(.093*s,y,.026,.018,.032,graphite,9)
      k.box(.093*s,y,.008,.073,.025,.019,a.iron)
      screw(k,.12*s,y,.018,.004)
    }
  }
  // Return at the top of the open partition and cap the vertical race.
  k.box(0,2.744,-.077,.281,.054,.24,a.iron)
  k.box(.439,1.694,.012,.367,.505,.026,a.walnut)
  k.print(.44,1.695,.026,.322,.441,notice,[0,0,-.047])
  k.cyl(.459,1.894,.031,.013,.018,a.red,10,out)
}
// A sealed equipment bay still needs a means of service. Indicate the
// bolted removable section with narrow metal joints across the face.
// No latch, opening prompt or gap in the original partition collider.
function accessPanel(k:Kit,id:number){
  const x=id===7||id===9?.134:id===6?-1.175:1.227
  const w=id===7||id===9?.863:1.09
  for(const s of side){
    const u=x+w*.5*s
    k.box(u,1.189,.0015,.013,2.046,.004,a.iron)
    k.box(u-.013*s,1.191,.004,.018,2.043,.009,a.stone)
    for(const y of [.301,1.073,1.567,2.076]){
      k.cyl(u-.014*s,y,.009,.011,.006,small(a.iron),6,out)
    }
    k.box(u,1.262,.031,.028,.107,.037,graphite)
  }
  k.box(x,2.217,.003,w+.013,.013,.006,a.iron)
  k.box(x,.213,.005,w-.037,.093,.012,graphite)
}

export function corridorDetails(k:Kit,width:number,id:number){
  if(width>2)accessPanel(k,id)
  // Carrier under the coffer cladding terminates at each opening. Scuffs
  // align to the rail height and do not cross the gap into the next bay.
  k.box(0,2.396,.013,width-.049,.063,.027,a.stone)
  k.box(0,2.392,.028,width-.063,.013,.008,a.iron)
  for(const s of side){
    const x=s*(width*.5-.089)
    k.box(x,2.395,.032,.051,.077,.014,graphite)
    screw(k,x,2.395,.04,.005)
    k.box(x,1.265,.039,.042,.102,.031,a.iron)
    screw(k,x,1.266,.055,.006)
  }
  if(id===4)monitor(k)
  // Cart turns into the D stair from the adjacent south bay. Keep its
  // rub on the approach rail, leaving the blind end bay undisturbed.
  if(id===2||id===7||id===9||id===10)rub(k,.047,1.282,.031,.877,.028)
  if(id===10||id===3)rub(k,-.116,.331,.001,.873,.234)
  if(id===1||id===8)oxide(k,.135,.021,.021,.413,.106,id)
  if(id===10||id===6){
    k.box(.316,1.454,.021,.124,.175,.042,graphite)
    k.box(.316,1.454,.047,.095,.143,.016,pale)
    k.box(.316,1.457,.063,.049,.071,.022,a.ink,[.08,0,0])
    for(const s of side)screw(k,.316,1.454+.054*s,.055)
  }
}
