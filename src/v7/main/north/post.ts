import type { Kit } from '../../shared/kit'
import { graphic, fill, border, line, stain, type } from '../../../print'
import { api as a, up, out, pi, side, label, small, tube, screw, round, skin, ring, turned, paint } from '../craft/shop'
import { drape, stockForm, pencil, pile } from '../craft/paper'
import { phone } from '../craft/machines'
import { trace } from '../craft/registry'
import { graphite, pale, mint } from './ceiling'
import { rub, oxide, socket, waterRing } from './wear'

const schedule=graphic('N-collection-table',241,174,(g,w,h)=>{
  const c='#3d5247',ink='#823f31'
  fill(g,'#cdc7a9',0,0,w,h)
  border(g,c,6,6,w-12,h-12,1.8)
  type(g,'MAIL COLLECTION',w/2,30,22,c,w-32,'bold serif')
  for(const [i,s] of ['INTERNAL      8 AM','OUTGOING      3 PM','REGISTERED    4 PM'].entries()){
    const y=57+i*30
    type(g,s,122,y,16,c,w-34,'bold monospace')
    line(g,'#7b6943',1,27,y+15,w-27,y+15)
  }
  type(g,'MONDAY   –   FRIDAY',w*.5,149,15,ink,w-34,'bold monospace')
  stain(g,w,h,.163)
})
const indexCard=graphic('N-MAIL-007',180,141,(g,w,h)=>{
  fill(g,'#d6c9a1',0,0,w,h)
  border(g,'#513729',4,4,w-8,h-8,1.7)
  type(g,'REGISTERED',w*.5,24,21,'#873721',w-18,'bold monospace')
  type(g,'CITY  /  PARKS',w*.5,45,13,'#323420',w-21,'bold serif')
  line(g,'#6b5734',1,14,59,w-14,59)
  type(g,'First Aid',w*.5,81,24,'#3b4d68',w-14,'pen:gate')
  type(g,'Room 03',w*.5,110,23,'#3b4d68',w-18,'pen:gate')
  stain(g,w,h,.125)
})
const carbon=graphic('N-MAIL-hole',186,123,(g,w,h)=>{
  fill(g,'#c49859',0,0,w,h)
  type(g,'INTEROFFICE',93,14,13,'#64432d',166,'bold monospace')
  type(g,'CONFIDENTIAL',93,106,13,'#674a30',147,'bold serif')
  for(const s of side)line(g,'#6e482d',1,w*(.5+.472*s),17,w*.5,h*.52)
  border(g,'#92703f',3,3,w-6,h-6,.85)
  stain(g,w,h,.132)
})
const tape=paint('paper',0xbca77e,.64)

// The dispatch pile is cross-tied, with the clip at the free end.
// No loose loop reaches the 041 envelope on the neighbouring clip board.
function tied(q:Kit){
  q.box(0,.027,0,.219,.054,.274,round(a.manila,.004))
  for(let j=0;j<9;j++)q.box(0,.005+.0051*j,.001,.2198,.001,.276,j%3?a.paper:a.manila)
  q.box(.003,.058,0,.224,.009,.279,a.paper,.027)
  drape(q,[.005,.063,.001],.212,.269,stockForm(3),up,.002)
  for(const s of side){
    q.box(s*.114,.035,.052,.004,.068,.007,tape)
    q.box(-.026,.035,s*.142,.006,.069,.004,tape)
  }
  q.box(0,.067,.052,.229,.003,.007,tape)
  q.box(-.026,.069,0,.006,.003,.284,tape)
  tube(q,[[-.026,.072,.052],[-.043,.076,.033],[-.052,.071,.037],[-.034,.071,.051],
    [-.003,.072,.081],[.003,.073,.064],[-.024,.073,.051]],.002,small(a.manila),15,6)
  q.box(.043,.063,-.145,.078,.003,.017,a.red)
}
function parcel(k:Kit){
  k.box(0,.091,0,.257,.182,.322,round(a.manila,.006))
  k.box(0,.154,0,.262,.055,.327,round(tape,.005))
  k.box(0,.182,0,.25,.004,.203,a.manila)
  for(const s of side){
    const x=s*.093
    k.box(x,.093,0,.012,.186,.329,a.manila)
    k.box(x,.185,0,.009,.003,.327,a.paper)
  }
  k.box(0,.105,.164,.258,.067,.006,tape)
  k.group(.006,.185,-.031,.095,b=>drape(b,[0,0,0],.137,.104,indexCard,up,.003))
  k.print(-.013,.084,.168,.12,.047,label('DEPT. 03','','#c9b386','#3a2a1d',127,41),[0,0,-.03])
  k.print(.011,.124,.168,.122,.026,label('KEEP   DRY','','#a1804b','#763626',104,27),[0,0,.013])
  rub(k,.036,.051,.162,.11,.039)
}
export function inTray(k:Kit){
  k.group(-.354,0,-.029,-.123,tied)
  k.group(.374,0,-.031,.072,parcel)
  waterRing(k,.107,.0011,.159,.41,2)
  waterRing(k,.221,.0015,.054,.193,0)
  rub(k,-.387,.0012,.222,.264,.132,true)
  k.box(.001,-.014,.349,1.139,.013,.015,a.iron)
  for(const s of side){
    k.box(.571*s,-.016,.349,.074,.02,.021,a.nickel)
    k.cyl(.577*s,-.004,.348,.0055,.007,a.iron,8)
  }
  oxide(k,-.314,-.056,.368,.361,.024,3)
  oxide(k,.341,-.056,.368,.189,.026,0)
  k.group(.028,-.209,.318,0,p=>{
    p.box(0,0,.004,.783,.047,.009,graphite)
    for(let i=0;i<8;i++)screw(p,-.351+i*.1,0,.009,.006)
  })
  k.print(-.454,-.251,.318,.151,.06,label('RUN  02','','#b69e73','#574129',103,34),[0,0,.036])
}

// Usual processing sequence, count, divide and stamp. Steel channel clamps
// pin the dividers to the trestles. Some desks still have work in progress.
export function pigeonholes(b:Kit,s:number,t:number){
  b.box(0,1.21,0,3.093,.015,.064,pale)
  for(const u of side){
    b.box(u*1.526,.984,.016,.035,.449,.054,a.steel)
    b.box(u*1.521,.773,.083,.041,.026,.107,graphite)
    b.cyl(u*1.521,.785,.115,.008,.009,a.steel,9)
    b.box(u*.966,.992,.032,.139,.031,.008,a.iron)
    b.print(u*.965,.991,.037,.12,.026,label((u>0?'PM':'AM')+'  RUN','','#bdb08c','#3d3729',91,24))
    b.group(u*1.18,.76,.202,u*(.1+s*.05),q=>{
      q.box(0,.08,-.043,.33,.16,.131,graphite)
      q.box(0,.155,-.046,.304,.021,.106,a.ink)
      for(let j=0;j<(s===t?3:2);j++)q.box(.018*Math.cos(j),.165-.012*j,-.079+.026*j,.231,.134,.012,
        j%2?a.manila:a.paper,[-.123+.082*j,0,.022*j])
      q.box(0,.126,.024,.166,.041,.009,a.iron)
      q.print(0,.126,.029,.158,.033,label('INCOMING','','#cdbb90','#373122',104,29))
    })
    if(s*t*u<0)b.group(u*1.24,.76,.466,.078*t,k=>{
      k.box(0,.006,0,.23,.012,.152,a.manila)
      k.print(0,.0127,0,.229,.15,carbon,up)
      for(const q of side)k.cyl(0,.015,.024*q,.011,.005,a.red,12)
      k.box(0,.018,0,.003,.002,.047,a.paper)
    })
  }
  if(s===t){
    b.group(.372,.76,.337,.011*s,q=>{
      q.box(0,.024,0,.147,.048,.209,a.steel)
      q.box(0,.043,0,.122,.019,.172,a.ink)
      q.box(0,.076,-.016,.062,.044,.194,round(a.rim,.009),[-.135,0,0])
      q.box(0,.099,-.017,.061,.008,.145,a.sage,[-.135,0,0])
      q.cyl(0,.066,-.085,.011,.082,a.nickel,9,[0,0,pi/2])
    })
  }else b.group(.346,.76,.36,.152,q=>pile(q,0,0,0,2,.032))
  if(s===-1&&t===-1){
    b.print(-.231,.993,.029,.459,.332,schedule,[0,0,.024])
    b.cyl(-.189,1.131,.034,.009,.014,a.red,8,out)
    for(const j of side)b.box(.53*j,.783,0,.008,.048,.122,a.steel)
  }
}
export function mailWall(b:Kit){
  b.group(-5.55,0,-3.414,pi/2,q=>{
    q.box(0,1.694,.021,2.88,1.147,.042,a.oak)
    q.box(0,1.694,.048,2.821,1.09,.02,a.teal)
    for(let j=0;j<4;j++){
      if(j===1){
        q.print(-.413,1.703,.06,1.139,.806,schedule)
        continue
      }
      const x=j===0?-1.172:j===2?.503:1.037
      drape(q,[x,1.634,.06],.359,.502,stockForm(j+1),[0,0,.043*Math.sin(j)])
      q.cyl(x,1.862,.064,.017,.018,a.red,9,out)
    }
    q.box(0,.932,.043,8.147,.109,.086,mint)
    q.box(0,.939,.095,8.148,.056,.029,a.walnut)
    rub(q,-1.171,.938,.111,1.239,.048)
    q.group(-1.695,.47,.004,0,k=>socket(k,false))
  })
  b.group(-3.74,0,6.47,-.09,q=>{
    q.box(0,.545,.332,.367,.182,.009,a.walnut)
    q.print(0,.545,.337,.342,.161,label('OUTGOING','PORT ALDER','#684931','#e4cf98',175,78))
  })
}

// The training phone is wired to a practice key. This is a closed line,
// visually distinct from the telephone at a real room transition.
const messageSlip=graphic('N-practice-message',124,79,(g,w,h)=>{
  fill(g,'#d7c394',0,0,w,h)
  type(g,'LINE     TIME',w*.5,13,12,'#763f2f',109,'bold monospace')
  for(const y of [22,45,67])line(g,'#985842',1,7,y,w-7,y)
  line(g,'#985842',1,59,5,59,46)
  type(g,'TRAINING',w*.5,57,11,'#585444',w-27,'monospace')
})

export function practice(k:Kit){
  k.group(-.761,.76,-.042,.056,phone)
  k.group(.361,.76,-.071,.114,b=>{
    skin(b,[0,0,0],[[.308,.192,.013,0],[.306,.19,.016,.04],[.29,.171,.014,.056]],graphite)
    b.print(0,.057,-.054,.221,.041,label('PRACTICE  ONLY','','#cbb88d','#633d2a',136,32),up)
    for(const s of side){
      const x=s*.061
      b.cyl(x,.058,.026,.031,.018,a.rim,15)
      b.cyl(x,.073,.026,.021,.023,s>0?a.red:pale,13)
      ring(b,[x,.064,.026],.031,.0012,a.steel)
    }
  })
  tube(k,[[-.642,.792,-.117],[-.569,.767,-.141],[-.497,.766,-.162],[-.413,.766,-.212],
    [-.237,.766,-.29],[.064,.766,-.224],[.279,.778,-.146]],.0045,a.ink,21)
  // The trainer lead exits the base of the telephone, then clears
  // the instructor's file before entering the two-key box at the back.
  k.rod(-.654,.796,-.111,-.626,.784,-.124,.009,small(a.blacktop),9)
  k.rod(.253,.775,-.16,.281,.779,-.145,.008,small(a.ink),9)
  k.box(-.622,.763,-.209,.035,.006,.028,small(a.iron))
  pencil(k,.133,.76,.181,-.467)
  trace(k,-.86,.76,.229,true)
  k.group(.844,.76,-.189,-.171,q=>{
    turned(q,[0,0,0],[[.057,0],[.062,.004],[.061,.014],[.042,.022],[.031,.028]],a.ink,16)
    q.cyl(0,.076,0,.006,.109,a.steel,10)
    for(let i=0;i<3;i++)q.group(.014,.027+i*.0017,.007,.136*i-.15,p=>{
      p.box(0,0,0,.145,.0016,.098,a.manila)
      if(i===2)drape(p,[0,.0011,0],.142,.094,messageSlip,up,.004)
    })
    q.cyl(0,.126,0,.033,.014,a.steel,11)
  })
}
