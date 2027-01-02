import { bedServices, wing } from './ward-fittings'
import { oxide, rub, waterRing } from './wear'
import { cot } from './cot'
import { screen } from './privacy'
import type { Kit } from '../../shared/kit'
import { graphic, fill, type, line, stain, border } from '../../../print'
import { api as a, pi, side, out, round, label, bail, lock, skin } from '../craft/shop'
import { clipboard, pile, penCup, pencil } from '../craft/paper'
import { mug } from '../craft/breakroom'
import { cart } from '../hotel/furnish'
import { towel } from '../hotel/textiles'
import { mint, pale, graphite, porcelain } from './ceiling'
import { drips } from './records'
import { station } from './dressing'

const report=graphic('N-Medical-admission',372,481,(g,w,h)=>{
  const ink='#3a4a4a',blue='#283e59',red='#9b4032'
  fill(g,'#c7c5ac',0,0,w,h)
  border(g,'#899378',13,14,w-26,h-29,1.4)
  fill(g,red,30,33,43,13);fill(g,red,45,18,13,43)
  type(g,'FIRST AID',216,42,31,ink,225,'bold serif')
  type(g,'ADMISSION REGISTER   /   1998',w/2,85,17,ink,w-56,'bold monospace')
  line(g,ink,2,32,109,w-32,109)
  for(const [i,s] of ['DATE','RECEIVED','ROOM','PATIENT','PROPERTY','SIGNED'].entries()){
    const y=134+i*45
    type(g,s,36,y,15,ink,98,'bold monospace','left')
    type(g,['17 JUL 1998','23.14','POOL  00','—','Camera 04 only','D. Mercer'][i],
      231,y,26,blue,183,'pen:dan')
    line(g,'#87876a',1.4,33,y+19,w-33,y+19)
  }
  g.save();g.translate(191,415);g.rotate(-.079)
  border(g,red,-113,-20,226,39,2)
  type(g,'NO ADMISSION',0,0,25,red,199,'bold monospace')
  g.restore()
  stain(g,w,h,.121)
})
const supply=graphic('N-ward-inventory',213,274,(g,w,h)=>{
  const ink='#3e504a',rule='#746c53'
  fill(g,'#d2d0b2',0,0,w,h)
  type(g,'FIRST AID',w/2,22,21,ink,167,'bold serif')
  type(g,'SUPPLY RETURN',w/2,44,15,ink,178,'bold monospace')
  for(const x of [14,122,159,199])line(g,rule,.95,x,58,x,224)
  for(const [j,title] of ['ITEM','GAUZE','COTTON','SHEETS','TAPE','TOWELS','ICE PACKS'].entries()){
    const y=58+j*23.7
    line(g,rule,.95,14,y,199,y)
    type(g,title,20,y+12,11,ink,97,'bold monospace','left')
    type(g,j?String([0,12,8,14,4,9,6][j]):'IN',141,y+12,j?16:11,ink,29,j?'pen:gate':'bold monospace')
    if(!j)type(g,'OUT',179,y+12,11,ink,33,'bold monospace')
  }
  line(g,rule,.95,14,224,199,224)
  type(g,'PORT ALDER BATHS',w/2,248,13,ink,177,'bold monospace')
  stain(g,w,h,.115)
})
const effects=graphic('N-patient-property',208,270,(g,w,h)=>{
  const ink='#324d51',red='#823e32'
  fill(g,'#ddd2b6',0,0,w,h)
  type(g,'FIRST AID',w/2,20,13,red,142,'bold monospace')
  type(g,'PERSONAL EFFECTS',w/2,39,18,ink,181,'bold serif')
  line(g,ink,1.7,13,57,w-14,57)
  for(const [i,title] of ['DATE','PATIENT','ROOM','ARTICLE','RECEIVED BY','RETURNED TO'].entries()){
    const y=69+i*28
    type(g,title,16,y,10,ink,96,'bold monospace','left')
    line(g,'#997f65',.95,16,y+13,w-17,y+13)
  }
  border(g,red,22,232,w-44,24,1.2)
  type(g,'ATTACH TO BAG',w/2,244,14,red,w-55,'bold monospace')
  stain(g,w,h,.122)
})
function bedside(k:Kit,index:number){
  k.block(0,.433,0,.578,.866,.637,'bedside-drawers')
  k.box(0,.059,0,.526,.118,.571,graphite)
  k.box(0,.461,0,.572,.693,.608,mint)
  skin(k,[0,.806,0],[[.588,.631,.018,0],[.597,.646,.022,.007],
    [.597,.646,.022,.049],[.58,.633,.019,.056]],{...a.formica,density:31})
  k.box(0,.821,.32,.553,.006,.008,graphite)
  k.box(0,.458,.304,.543,.667,.012,graphite)
  for(let j=0;j<2;j++){
    const y=.291+j*.332
    k.box(0,y,.32,.526,.313,.029,round(pale,.004))
    bail(k,0,y+.037,.3345,.173)
  }
  lock(k,.178,.675,.3345)
  if(index===2||index===3)oxide(k,-.125,.134,.3355,.235,.039,index)
  if(index===3||index===5)rub(k,-.031,.647,.3353,.225,.083)
  if(index%2){
    k.group(.029,.862,.076,.242*index,b=>mug(b,0,0,0,porcelain,false))
    if(index===1||index===5)waterRing(k,-.041,.8627,.113,.152,index)
  }
  else towel(k,.012,.862,.041,.374,.096,.36,1)
}
function counter(k:Kit,admission:boolean){
  station(k,admission)
  const front=admission?pale:{...pale,faceDensity:{4:54}}
  k.block(0,.535,0,4.246,1.07,.937,'medical-station')
  k.box(0,.052,0,4.11,.104,.711,a.rim)
  k.box(0,.549,0,4.21,.908,.84,mint)
  k.box(0,1.041,0,4.23,.069,.91,{...round(a.formica,.007),contact:admission?138:55})
  k.box(0,1.186,-.405,4.227,.223,.034,front)
  for(let i=0;i<6;i++){
    const X=(i-2.5)*.699
    k.box(X,.562,.429,.667,.863,.023,front)
    bail(k,X,.897,.442,.166)
    k.box(X,.712,.441,.183,.059,.007,a.iron)
    k.print(X,.712,.445,.162,.044,label(['BANDAGES','FORMS','TOWELS','COLD PACKS','SHEETS','SUPPLIES'][i],'','#d1ceb9','#334136',99,32))
  }
  if(admission){
    // Wall brackets carry a shallow steel canopy. Keep its working edge
    // well back of the public side of the counter.
    k.box(0,1.711,-.466,2.047,.704,.056,mint)
    k.box(0,1.724,-.419,1.992,.63,.05,graphite)
    k.print(0,1.741,-.393,1.053,.194,label('ADMISSIONS','FIRST AID   /   03','#dad8ba','#773a2c',308,59))
    for(const s of side){
      k.box(s*.783,1.741,-.389,.313,.415,.009,a.manila)
      k.print(s*.783,1.742,-.383,.286,.376,s<0?effects:supply)
      k.cyl(s*.783,1.916,-.376,.011,.023,a.red,10,out)
      k.box(.948*s,2.099,-.331,.061,.291,.217,mint)
      k.box(.948*s,1.975,-.47,.074,.944,.035,a.iron)
    }
    k.box(0,2.204,-.227,2.015,.112,.488,pale)
    k.box(0,2.142,-.101,1.692,.038,.194,graphite)
    k.box(0,2.118,-.108,1.645,.019,.158,{mat:'lamp',color:0xe0ede3,emit:2.81})
    k.light({x:0,y:2.105,z:-.108,w:1.64,d:.171,power:.131,color:0xf2f1d8})
    clipboard(k,0,1.101,.089,-.052,report)
    pencil(k,.298,1.0755,.126,.63,a.ink)
    penCup(k,-.411,1.0755,-.189)
    pile(k,-.986,1.0755,.013,0,.077,effects)
  }else{
    clipboard(k,0,1.0755,.035,.079,supply)
    pile(k,.467,1.0755,.129,3,.092,supply)
  }
  for(let i=0;i<3;i++){
    const x=1.198+.261*i
    k.box(x,1.196,-.168,.247,.241,.277,i%2?a.paper:a.manila)
    k.print(x,1.184,-.029,.201,.099,label(['COTTON','TAPE','GAUZE'][i],'MEDICAL','#ede7d4','#445754',107,58))
  }
}
export function med(b:Kit){
  bedServices(b)
  for(const s of side){
    const z=5.79*s
    for(let j=0;j<3;j++){
      const x=3.35-3.38*j
      b.group(x,0,z,s>0?pi:0,k=>cot(k,1+j+(s>0?3:0)))
      b.group(x+1.02,0,z+.74*s,s>0?pi:0,k=>bedside(k,j+(s>0?3:0)))
      if(j)b.group(x+1.68,0,z-.5*s,0,k=>screen(k,j-1+(s>0?2:0)))
    }
    b.group(5.341,0,3.59*s,-pi/2,k=>counter(k,s>0))
  }
  b.group(5.745,0,0,-pi/2,wing)
  cart(b,4.825,-.45,pi/2,true)
  for(let i=0;i<3;i++)drips(b,-5.948+i*.193,-.048,901+i)
}
