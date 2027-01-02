import type { Kit } from '../../shared/kit'
import { graphic, line, type, fill, border, stain, type Mark } from '../../../print'
import { api as a, side, pi, paint, round, small, barrel, out, lock } from '../craft/shop'
import { screw } from './fastener'
import { drape } from '../craft/paper'
import { mint, pale, graphite, southFittings } from './ceiling'
import { oxide, rub } from './wear'
import { handover } from './duty'
import { thresholds } from './threshold'
import { bay } from './trolley'

const wall=paint('plaster',0xc4c2af)
const felt=paint('fabric',0x475c52,.925)
const rail=paint('vinyl',0x7d9184,.52,.009)
const alloy=small(a.steel)
const ink='#343f37',yellow='#dcd0ac'
const directory=graphic('N-landing-directory',410,161,(g,w,h)=>{
  fill(g,'#d5d0bd',0,0,w,h)
  border(g,'#756451',4,4,w-8,h-8,2)
  type(g,'SOUTH STAIR',w/2,31,32,'#384e43',w-32,'bold serif')
  line(g,'#6e644d',2,33,56,w-33,56)
  type(g,'ROOMS   501 – 508',234,83,23,ink,284,'bold monospace')
  type(g,'188   /   GARDEN COURT',234,124,20,ink,294,'bold monospace')
  // Seen facing south, east (F) is on the left.
  for(const s of side)line(g,ink,6,29,103,50,103+22*s)
  line(g,ink,6,29,103,71,103)
  stain(g,w,h,.08)
})

// Original work orders face the south stair directory. The two smaller
// notices at the directory are a different size and on older paper.
const memos=[
  ['LINEN', 'Upper rooms','First delivery','at seven'],
  ['CLEANING','Polish brass','and mirrors','Wed. only'],
  ['WORK ORDER','Guest wing','replace worn','bed frames'],
  ['LAUNDRY','Wash colours','separately','Warm rinse'],
  ['STORES','Low stock','pillow cases','white only'],
  ['PORTERS','Keep carts','clear of','the stair'],
  ['ENQUIRIES','Please call','the front desk','for service']
]
const notes=memos.map(([name,...lines],i)=>graphic('N-duty-board-'+i,i<5?141:114,i<5?185:148,(g,w,h)=>{
  const R=i===2,col=i===4||i===5?'#7a3c2c':ink
  fill(g,[yellow,'#c6d7d3','#e2cab3','#d5d6b3','#dec8ab','#dbd2b4','#c4d4c3'][i],0,0,w,h)
  type(g,'PORT ALDER',w/2,17,13,ink,w-30,'bold serif')
  line(g,ink,1,12,29,w-12,29)
  type(g,name,w/2,42,i<5?16:13,col,w-24,'bold monospace')
  if(i<5){
    type(g,(12+i)+' JUL 98',w/2,61,11,'#764635',w-25,'bold monospace')
    border(g,'#958368',9,71,w-18,h-98,1)
  }
  for(const [j,str]of lines.entries()){
    const y=j*(i<5?26:23)+(i<5?88:66)
    line(g,'#978467',.85,12,y+10,w-12,y+10)
    type(g,str,w/2,y,i<5?16:13,i<5?'#2c4b62':col,w-26,i===1||R?'pen:gate':i===4?'pen:dan':'monospace')
  }
  type(g,R?'FACILITIES':i<5?'HOUSEKEEPING':'HOTEL SERVICES',w/2,h-14,9,col,w-19,'bold monospace')
  stain(g,w,h,.148)
}))

function pin(k:Kit,x:number,y:number,w:number,h:number,t:number,art:Mark){
  drape(k,[x,y,.149],w,h,art,[0,0,t],.013)
  const u=x-(h/2-.022)*Math.sin(t),v=y+(h/2-.022)*Math.cos(t)
  k.cyl(u,v,.15,.004,.013,alloy,9,out)
  k.cyl(u,v,.159,.011,.007,t<0?a.key:a.red,10,out)
  k.cyl(u,v,.163,.003,.002,alloy,9,out)
}

function board(k:Kit,directions:boolean){
  const y=1.573
  k.box(0,y,.137,2.356,.68,.018,graphite)
  k.box(0,y,.146,2.294,.629,.004,felt)
  if(directions){
    k.box(0,y,.152,1.457,.598,.008,a.walnut)
    k.print(0,y,.157,1.416,.565,directory)
    for(const s of side){
      pin(k,.923*s,1.578,.257,.335,.074*s,notes[s<0?5:6])
      for(const t of side)screw(k,.717*s,y+.277*t,.156,.0053,a.brass)
    }
  }else{
    for(let j=0;j<5;j++)pin(k,(j-2)*.438,1.573+.056*Math.sin(11*j),.3,.394,
      .063*Math.sin(7*j-.3),notes[j])
  }
  // A left-hand hinge, a right-hand cam and a continuous glass rebate.
  k.box(0,y,.179,2.282,.61,.005,a.glass)
  for(const s of side){
    k.box(1.157*s,y,.164,.051,.685,.038,round(mint,.003))
    k.box(1.134*s,y,.184,.022,.616,.009,a.iron)
    k.box(0,y+.321*s,.164,2.263,.043,.038,mint)
    k.box(0,y+.298*s,.184,2.246,.018,.009,a.iron)
    barrel(k,-1.173,y+.193*s,.183,.094,.006)
    for(const j of [-1,0,1])screw(k,1.15*s,y+j*.314,.183,.0046)
  }
  lock(k,1.156,y+.089,.183)
}

// Freestanding screens. Fold the perimeter channel over the rear face.
// The floor shoe and upper cap both stop within the V7H collision.
function screen(k:Kit,directions:boolean){
  k.block(0,1.209,.016,4.397,2.419,.359,'landing-screen')
  k.box(0,1.245,0,4.36,2.222,.257,wall)
  k.box(0,2.362,0,4.385,.017,.302,graphite)
  k.box(0,2.394,0,4.394,.05,.318,round(pale,.004))
  k.box(0,.084,0,4.391,.104,.298,graphite)
  k.box(0,.017,0,4.392,.034,.322,a.rim)
  for(const s of side){
    const x=s*2.172
    k.box(x,1.25,0,.048,2.228,.273,mint)
    for(const t of side){
      k.group(x,0,.136*t,t<0?pi:0,q=>{
        q.box(0,1.25,.003,.05,2.226,.013,mint)
        for(const y of [.213,1.375,2.274])screw(q,0,y,.0095)
      })
    }
    k.group(0,0,0,s<0?pi:0,q=>{
      q.box(0,.137,.146,4.387,.012,.016,a.iron)
      for(const u of [-2.114,0,2.114])screw(q,u,.094,.149,.005)
      for(const u of [-1.962,-.982,0,.982,1.962])screw(q,u,2.392,.159,.005)
    })
  }
  // A replaceable face on the aluminium crash rail. The cap is fastened
  // only at the ends. Scuffing follows the impact line of the steel strips.
  k.box(0,.692,.14,4.255,.186,.027,a.iron)
  k.box(0,.692,.162,4.179,.156,.047,rail)
  k.box(0,.684,.188,4.176,.042,.007,round(a.steel,.002))
  for(const s of side){
    k.box(2.11*s,.692,.17,.044,.169,.041,round(mint,.004))
    for(const j of side)screw(k,2.111*s,.692+j*.054,.1905,.0046)
    rub(k,(directions?.712:.452)*s,.687,.1922,s<0?.612:.419,.032)
  }
  oxide(k,directions?-2.02:1.609,.028,.15,.271,.043,directions?1:2)
  board(k,directions)
}

export function south(b:Kit){
  handover(b)
  for(const s of side){
    b.group(.35*s,0,2.365*s,s>0?pi:0,k=>screen(k,s>0))
    bay(b,s)
  }
  thresholds(b)
  southFittings(b)
}
