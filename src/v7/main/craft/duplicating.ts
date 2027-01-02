import * as T from 'three'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import { graphic, fill, line, type, stain, serviceLabel } from '../../../print'
import { api as a, side, pi, up, along, round, small, paint, label, screw, tube, skin } from './shop'
import { stockForm, drape } from './paper'
import { keyboard } from './machines'
import { keyDrawer } from './controls'
import { glaze, touch, rub } from './occupation/wear'

// The terminals share a tube blank, moulds, vents and key tops. The office
// shifts the entire desks. Nothing plugs into a wall or crosses a return aisle.
const vent=graphic('L0:terminal-slots',109,57,(g,_w,h)=>{
  for(let i=0;i<12;i++){
    const x=2+i*9
    line(g,'#3c3a31',4,x,3,x,h-3)
    line(g,'#fff1cc',1,x+2.6,4,x+2.6,h-3)
  }
})
const phosphor=(()=>{
  const g=new T.PlaneGeometry(.279,.211,8,6)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,.011-.318*p.getX(i)**2-.355*p.getY(i)**2)
  g.computeVertexNormals()
  return g
})()
const darkGreen=paint('plastic',0x293732,.188)
const face={...glaze,rough:.95}
export function proofTerminal(b:Kit,i:number){
  const shell=i===2?a.shell:a.abs
  b.cyl(0,.014,-.019,.132,.028,a.rim,14)
  b.cyl(0,.045,-.019,.11,.035,a.stone,12)
  b.box(0,.071,-.012,.244,.042,.254,round(shell,.006))
  skin(b,[0,.235,0],[
    [.247,.221,.025,-.217],[.26,.235,.023,-.21],[.279,.257,.019,-.103],
    [.395,.301,.019,-.034],[.402,.31,.019,.164]
  ],shell,0,2)
  skin(b,[0,.235,0],[
    [.4,.308,.017,.163],[.411,.316,.021,.171],[.411,.316,.022,.204],
    [.404,.31,.017,.212],[.311,.25,.017,.212],[.291,.226,.013,.201]
  ],a.key,0,2,false)
  skin(b,[0,.235,0],[[.292,.229,.014,.202],[.275,.207,.012,.192]],a.rim,0,2,false)
  b.mesh(phosphor,0,.235,.193,{...darkGreen,shadow:false})
  b.box(.148,.097,.213,.029,.019,.009,a.stone)
  b.box(.118,.097,.213,.011,.006,.005,small(a.ink))
  b.print(-.103,.097,.213,.068,.018,label('VDT   14','','#555c52','#e9e1cc',109,28))
  b.print(.03,.3907,.029,.176,.079,vent,up,face)
  for(const s of side)b.print(s*.2013,.318,.057,.147,.069,vent,s*pi/2,face)
  b.group(0,0,-.217,pi,k=>{
    k.print(0,.289,.0006,.215,.065,vent,0,face)
    k.print(-.045,.209,.0007,.116,.039,label('TERMINAL','120V   60Hz','#332e29','#d3c8a6',110,42))
    k.box(.014,.148,.002,.171,.027,.004,a.iron)
    k.box(.063,.148,.01,.038,.022,.013,a.ink)
    tube(k,[[.063,.148,.016],[.063,.145,.038],[.063,.113,.049],[.068,.001,.09]],.004,small(a.ink),7,5)
    k.cyl(.068,.001,.09,.022,.003,a.rim,9)
  })
  b.box(.04,.01,.35,.336,.02,.135,round(a.abs,.004))
  keyboard(b,.04,.021,.351,0,true)
  b.box(.201,.153,.012,.007,.034,.028,a.iron)
  tube(b,[[.156,.011,.292],[.229,.0037,.252],[.245,.0037,.124],
    [.235,.042,.051],[.242,.142,.012],[.204,.153,.012]],.003,small(a.iron),13,5)
}

const lcd=graphic('office-copier',356,90,(g,w,h)=>{
  fill(g,'#95a88d',0,0,w,h)
  for(let i=0;i<22;i++)line(g,'#454b3b18',1.5,0,2+i*4,w,2+i*4)
  const text='#2d362b',ink='bold monospace'
  type(g,'READY',13,26,35,text,188,ink,'left')
  type(g,'01',304,38,51,text,78,ink)
  type(g,'100%   AUTO   LETTER',13,68,21,text,228,ink,'left')
  line(g,text,1.5,251,9,251,h-9)
  stain(g,w,h,.06)
})
const modes=graphic('L0:copy-modes',379,51,(g,w,h)=>{
  fill(g,'#373933',0,0,w,h)
  for(let i=0;i<3;i++)type(g,['PAPER','DENSITY','ZOOM'][i],61+i*127,26,23,'#ebdeb9',119,'bold monospace')
  stain(g,w,h,.11)
})
const ivory=paint('plastic',0xe1dac0,.32)
const keypad=paint('plastic',0xb0af9e,.41)
function capMark(text:string,dark=false){
  return graphic('L0:repro/'+text,38,32,(g,w,h)=>{
    type(g,text,w/2,h*.493,22,dark?'#ece0c2':'#222622',w-4,'bold monospace')
  })
}
function fascia(k:Kit){
  // All tops share the tilted console datum. v increases towards the drawer.
  const angle=.161,s=Math.sin(angle),c=Math.cos(angle)
  const p=(x:number,v:number,n:number):XYZ=>[x,1.146+n*c-v*s,.657+n*s+v*c]
  const flat:XYZ=[-pi/2+angle,0,0],tilt:XYZ=[angle,0,0]
  k.box(...p(0,0,0),.82,.098,.196,round(a.abs,.009),tilt)
  k.box(...p(-.076,0,.049),.605,.005,.174,round(a.blacktop,.0019),tilt)
  k.box(...p(-.205,-.029,.052),.29,.009,.085,round(a.ink,.003),tilt)
  k.print(...p(-.205,-.029,.057),.275,.069,lcd,flat)
  k.print(...p(-.205,.067,.0523),.281,.031,modes,flat)
  const button=(x:number,v:number,w:number,h:number,mark:string,color:Surface)=>{
    k.box(...p(x,v,.052),w+.004,.003,h+.004,small(a.black),tilt)
    k.box(...p(x,v,.056),w,.007,h,round(color,.0023),tilt)
    k.print(...p(x,v,.06),.022,.018,capMark(mark,color===a.red),flat)
  }
  for(let i=0;i<6;i++)button(-.324+.047*i,.031,.039,.029,['▲','▼','−','+','−','+'][i],keypad)
  for(const [i,key]of [...'123456789*0C'].entries())button(-.012+i%3*.045,(Math.floor(i/3)-1.5)*.038,.039,.032,key,ivory)
  k.print(...p(.177,-.012,.052),.092,.021,label('STOP','','#373933','#ede7cf',91,23),flat)
  button(.177,.031,.071,.043,'■',a.red)
  k.box(...p(.177,-.049,.053),.085,.003,.016,small(a.ink),tilt)
  for(const t of [-1,0,1])k.cyl(...p(.177+t*.026,-.049,.055),.005,.002,small(t===-1?a.lake:a.blacktop),8,tilt)
  k.cyl(...p(.315,0,.05),.067,.008,a.ink,24,tilt)
  k.cyl(...p(.315,0,.058),.059,.014,a.lake,24,tilt)
  k.cyl(...p(.315,0,.066),.052,.004,paint('plastic',0x577763,.295),24,tilt)
  k.print(...p(.315,0,.0686),.069,.026,label('START','','#506d5c','#e9dcc3',81,32),flat)
}

const feedStrip=graphic('L0:feed-rail',250,32,(g,w,h)=>{
  fill(g,'#c3be9f',0,0,w,h)
  for(let i=0;i<5;i++)line(g,'#2d302a',2,9+i*58,1,9+i*58,10)
  type(g,'8½ × 11    ▲    FACE UP',125,20,15,'#303631',223,'bold monospace')
})
function feed(k:Kit){
  // Rubber strip on the platen, swing cover and twin lift hinges.
  k.box(0,1.21,0,.968,.021,1.12,a.iron)
  k.box(0,1.226,-.031,.941,.011,1.062,a.ink)
  k.box(0,1.27,-.034,.948,.079,1.046,{...round(a.abs,.012),contact:68})
  for(const s of side){
    k.box(s*.326,1.235,-.566,.081,.067,.061,a.rim)
    k.cyl(s*.326,1.27,-.56,.027,.157,a.iron,12,along)
    k.box(s*.326,1.281,-.517,.147,.028,.096,a.stone)
    for(const t of side)k.cyl(s*.326+t*.081,1.27,-.56,.009,.008,small(a.nickel),8,along)
  }
  skin(k,[.157,1.309,-.087],[
    [.514,.858,.031,0],[.543,.89,.029,.014],[.535,.884,.026,.026],[.486,.801,.024,.052]
  ],a.stone,up,3)
  k.box(.137,1.363,-.008,.409,.011,.594,round(a.rim,.005))
  for(const s of side){
    k.box(.137+s*.193,1.382,-.005,.016,.033,.586,round(a.abs,.003))
    k.box(.137+s*.142,1.371,.054,.059,.007,.346,a.iron)
    k.box(.137+s*.118,1.388,-.047,.014,.042,.36,round(a.key,.004))
    for(let j=0;j<6;j++)k.box(.137+s*.118,1.409,.064+.008*j,.014,.0023,.002,small(a.stone))
  }
  k.print(.137,1.369,.216,.236,.033,feedStrip,up)
  // The first sheet runs into the nip between the rubber pinch rollers.
  // Remaining Letter stock rests directly between the adjustable guides.
  k.box(.137,1.374,-.081,.216,.011,.279,a.paper)
  for(let i=0;i<3;i++)k.box(.138,1.371+i*.003,.0587,.215,.001,.0013,small(a.manila))
  drape(k,[.137,1.38,-.087],.216,.279,stockForm(0),up,.003)
  for(const s of side){
    k.box(.137+s*.164,1.39,-.293,.075,.061,.164,round(a.abs,.006))
    k.box(.137+s*.202,1.407,-.293,.019,.049,.142,a.iron)
    k.cyl(.137+s*.214,1.403,-.234,.027,.033,a.rim,12,along)
    k.cyl(.137+s*.232,1.403,-.234,.017,.011,a.stone,12,along)
  }
  k.box(.137,1.391,-.346,.3,.051,.108,a.ink)
  k.cyl(.137,1.4,-.227,.006,.29,a.steel,10,along)
  for(const s of side)k.cyl(.137+s*.064,1.4,-.227,.02,.05,a.ink,12,along)
  skin(k,[.137,1.418,-.299],[
    [.432,.197,.027,0],[.438,.201,.024,.01],[.409,.173,.022,.04],[.377,.147,.019,.046]
  ],a.abs)
  k.print(.137,1.4647,-.29,.219,.043,label('DOCUMENT FEEDER','','#d2c5a5','#303b34',161,33),up)
}

function service(k:Kit){
  for(const s of side){
    k.group(s*.48,0,0,s*pi/2,b=>{
      b.box(0,.497,.002,1.016,.584,.008,round(a.stone,.003))
      b.box(.003,.496,.008,1.002,.574,.009,round(a.abs,.004))
      b.box(0,.674,.013,.645,.159,.005,a.rim)
      for(let i=0;i<18;i++)b.box((i-8.5)*.035,.674,.016,.026,.162,.005,small(a.abs))
      for(const t of side)for(const h of [.236,.756])screw(b,t*.47,h,.013,.006)
      b.box(-.341,.472,.014,.142,.04,.005,small(a.rim))
      b.box(-.341,.489,.02,.147,.022,.014,a.key)
      b.box(0,1.022,.018,.824,.104,.013,round(a.iron,.004))
      b.box(0,1.032,.025,.721,.032,.006,a.ink)
      if(s<0)b.print(-.033,.466,.013,.221,.107,serviceLabel('RP-6240','COPIER','1994'))
      if(s>0)b.print(.184,.226,.0133,.322,.032,rub[1],0,glaze)
    })
  }
  k.group(0,0,-.5645,pi,b=>{
    b.box(-.064,.498,.003,.713,.604,.009,round(a.stone,.004))
    b.box(-.064,.498,.008,.702,.59,.006,round(a.shell,.003))
    for(const s of side)for(const h of [.227,.771])screw(b,-.064+s*.32,h,.011,.0065)
    b.box(-.064,.654,.012,.635,.124,.006,a.ink)
    for(let j=0;j<10;j++)b.box(-.064,.6+j*.012,.018,.643,.008,.009,small(a.steel),[.2,0,0])
    b.print(-.149,.467,.012,.238,.104,label('CAUTION','HOT SURFACE','#bd943b','#252821',136,60))
    b.box(-.32,.245,.014,.146,.051,.011,a.iron)
    b.box(-.32,.239,.025,.032,.031,.014,a.ink)
    b.print(.376,.471,.0008,.061,.23,touch,0,glaze)
    b.box(.371,.712,.002,.048,.068,.009,a.iron)
    b.box(.371,.714,.009,.028,.047,.015,a.blacktop,[.21,0,0])
  })
  tube(k,[[.32,.239,-.595],[.354,.194,-.608],[.357,.032,-.649],[.296,.008,-.74],
    [.181,.007,-.729],[.13,.012,-.703]],.007,a.ink,18)
  k.box(.13,.003,-.711,.093,.006,.111,a.rim)
  k.cyl(.13,.012,-.703,.019,.013,a.ink,9)
}

export function copier(b:Kit){
  // The original paper and C-key trays still face the centre standing point.
  b.group(-10.46,0,-9.6,-pi/2,k=>{
    k.block(0,.687,.071,1.014,1.374,1.39,'copier')
    for(const s of side)for(const t of side){
      k.cyl(s*.391,.049,t*.467,.049,.067,a.ink,11,along)
      k.cyl(s*.391,.049,t*.467,.019,.075,small(a.steel),10,along)
      k.box(s*.391,.084,t*.467,.057,.062,.078,a.iron)
    }
    k.box(0,.127,0,.909,.083,1.023,a.rim)
    k.box(0,.501,0,.96,.689,1.129,round(a.abs,.012))
    k.box(0,.883,0,.986,.095,1.16,a.iron)
    k.box(0,1.016,-.049,.986,.181,1.091,a.stone)
    k.box(0,1.151,0,1.005,.097,1.209,a.key)
    for(let j=0;j<3;j++){
      const y=.279+j*.211
      k.box(0,y,.567,.921,.201,.023,round(a.key,.003))
      k.box(0,y+.048,.582,.283,.057,.017,a.rim)
      k.box(0,y+.064,.598,.272,.022,.031,round(a.iron,.003))
      k.print(-.326,y+.033,.58,.107,.052,label(['LETTER','LEGAL','BYPASS'][j],'','#a2a28d','#2b2d22',93,39))
    }
    fascia(k)
    feed(k)
    for(const s of side){
      k.box(s*.292,1.001,.67,.217,.14,.327,a.iron)
      k.box(0,1.001+s*.0665,.67,.368,.007,.327,a.iron)
    }
    k.group(0,1.003,.831,0,q=>keyDrawer(q,true))
    k.print(-.288,1.005,.835,.18,.052,label('REPRO','','#3f4d42','#dbcfa2',154,44))
    service(k)
  })
}
