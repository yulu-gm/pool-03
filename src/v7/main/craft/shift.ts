import type {Kit} from '../../shared/kit'
import {graphic, fill, line, type, stain, circle} from '../../../print'
import {api as a, pi, side, out, small, round, skin, screw, turned, tube, label, paint, nicks} from './shop'
import {glaze, touch, rub, moved} from './occupation/wear'

const dial=graphic('L0-timekeeper',176,176,g=>{
  circle(g,'#ded4b0',88,88,88)
  circle(g,'#393634',88,88,66)
  circle(g,'#e8ddbb',88,88,64.7)
  for(let i=0;i<60;i++){
    const t=pi*i/30,s=Math.sin(t),c=-Math.cos(t),r=i%5?73:70
    line(g,'#312d2a',i%5?1.1:2,88+r*s,88+r*c,88+78*s,88+78*c)
    if(i%5===0)type(g,String(i/5||12),88+54*s,88+54*c,16,'#302d28',16,'bold serif')
  }
  type(g,'TIME',88,62,10,'#78352a',40,'bold serif')
  type(g,'TYPE  18',88,118,6,'#453e2f',29,'bold monospace')
  g.beginPath();g.arc(88,88,88,0,pi*2);g.clip();stain(g,176,176,.134)
})
const names=['KIM, L','NOLAN, H','WHITT, G','SUN, P','REED, F','BRADY, M','WOOD, K','PARK, D','LEE, B','SILVA, S','DOUGLAS, T','MOSS, A']
const punches=['22:43','06:45','16:11','07:09','22:52','16:02','23:01','07:03','07:12','15:37','06:57','16:14']
const cards=names.map((name,i)=>graphic('L0-clock-'+i,113,38,(g,w,h)=>{
  fill(g,i%4===1?'#d9bd88':'#ddcda6',0,0,w,h)
  type(g,name,41,12,13,'#293f54',74,i%3?'bold monospace':'pen:dan')
  type(g,'7/17',93,12,10,'#82442b',29,'monospace')
  for(const x of [5,28,55,81,106])line(g,'#856a4a',1,x,23,x,38)
  line(g,'#856a4a',1,5,23,106,23)
  type(g,punches[i],42,31,8,'#644533',23,'monospace')
  stain(g,w,h,.12)
}))
function rack(b:Kit,s:number){
  const tin=paint('enamel',s<0?0x737866:0x89816e,.419)
  b.box(0,0,.009,.227,.76,.018,round(tin,.006))
  for(const t of side){
    b.box(t*.106,0,.028,.014,.759,.047,tin)
    for(const u of side)screw(b,t*.106,u*.363,.0515)
  }
  b.print(0,.324,.0186,.148,.063,label(s<0?'IN':'OUT','',s<0?'#285045':'#734132','#d4cdab',74,32))
  for(let i=0;i<8;i++){
    const y=.205-i*.071
    // Each slot has a bottom return and a folded edge. Late shift have
    // three cards left in the IN rack. The others are ready for collection.
    b.box(0,y-.039,.032,.203,.006,.032,a.iron)
    b.box(0,y-.022,.045,.207,.033,.005,tin,[.1,0,0])
    b.box(0,y-.006,.049,.207,.006,.009,a.steel)
    const ids=s<0?[0,6,-1,4,-1,-1,-1,-1]:[1,2,-1,5,7,8,10,11]
    const id=ids[i]
    if(id<0)continue
    b.group((.036*Math.cos(id*4)),y,.027,0,k=>{
      k.box(0,-.002,0,.099,.067,.002,small(a.manila))
      k.print(0,.015,.0013,.098,.032,cards[id])
    })
  }
  nicks(b,.045,-.351,.018,.087,1907+s)
}

// Flush card station on the blind end wall. Its dial shares the frozen
// minute in the registry, without introducing another interactable machine.
export function timeCards(b:Kit){
  b.group(30.75,1.424,11.417,-pi/2,k=>{
    const cast=paint('enamel',0x526257,.367)
    k.box(0,.019,.012,1.109,.896,.024,round(a.oak,.005))
    for(const s of side){
      k.group(s*.381,0,.024,0,q=>rack(q,s))
      for(const t of side)screw(k,.511*s,.018+.407*t,.024,.007)
    }
    k.print(.047,.392,.0249,.331,.085,moved,0,glaze)
    k.box(0,.055,.041,.386,.544,.034,a.rim)
    skin(k,[0,.068,.054],[[.37,.484,.036,0],[.379,.514,.033,.027],
      [.363,.503,.031,.089],[.346,.492,.035,.104],[.331,.474,.035,.108]],cast,0,4)
    for(const x of [-.14,.14])for(const y of [-.136,.271])screw(k,x,y,.162,.005)
    k.cyl(0,.146,.165,.137,.016,a.rim,30,out)
    k.print(0,.146,.174,.242,.242,dial)
    turned(k,[0,.146,.171],[[.136,-.005],[.137,.004],[.134,.012],[.13,.014],[.119,.013],[.117,.009],[.117,.002]],a.nickel,30,out)
    for(const [i,rate]of [(11+10/60)/12,10/60].entries()){
      const t=rate*2*pi,l=i?.09:.063
      k.box(.45*l*Math.sin(t),.146+.45*l*Math.cos(t),.176+i*.003,i?.006:.009,l*1.1,.002,small(a.black),[0,0,-t])
    }
    k.cyl(0,.146,.18,.007,.005,a.brass,10,out)
    k.cyl(0,.146,.185,.121,.002,a.glass,30,out)
    k.print(0,-.028,.1627,.222,.037,label('P A Y R O L L','','#29372e','#d7d0b0',147,27))
    k.box(0,-.089,.165,.18,.046,.011,a.rim)
    k.box(0,-.089,.171,.121,.011,.007,a.black)
    k.box(0,-.103,.185,.169,.009,.045,a.nickel)
    for(const s of side)k.box(s*.061,-.092,.19,.007,.015,.033,a.steel)
    k.print(.082,-.137,.163,.101,.028,rub[1],0,glaze)
    k.print(.111,-.28,.0248,.192,.109,touch,0,glaze)
    tube(k,[[0,-.184,.071],[.028,-.282,.068],[.02,-.433,.041],[.018,-.476,.03],
      [.016,-.681,.021],[.063,-.79,.036],[.124,-.831,.047],[.183,-.801,.044]],.005,a.ink,15,6)
    k.box(.184,-.802,.009,.076,.123,.018,round(a.abs,.002))
    k.box(.184,-.801,.026,.035,.041,.026,a.blacktop)
    k.cyl(.183,-.801,.043,.009,.012,a.ink,8,out)
    for(const s of side)screw(k,.184,-.802+.048*s,.018,.0037)
  })
}
