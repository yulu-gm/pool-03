import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, type, fill, line, circle, border, stain } from '../../../print'
import { api as a, label, small, turned, tube, skin, up, out, pi, side, ring, paint, barrel, round } from '../craft/shop'
import { drape } from '../craft/paper'
import { trace } from '../craft/registry'
import { mint, pale, graphite } from './ceiling'
import { oxide, waterRing, rub } from './wear'

const linen=paint('fabric',0xd7d9ca,.85)
const glaze=paint('enamel',0xdbd7b9,.255)
const navy=paint('enamel',0x334d5a,.273)
const amber=paint('ceramic',0x755131,.219)
const wrapped=graphic('N-station-dressing',130,161,(g,w,h)=>{
  fill(g,'#d7cfb7',0,0,w,h)
  for(let i=0;i<5;i++)for(const y of [5,h-12])line(g,'#a1946d',.72,2,y+i*1.7,w-3,y+i*1.7)
  type(g,'GAUZE',w*.5,39,24,'#355457',111,'bold serif')
  line(g,'#355457',1,10,58,w-10,58)
  type(g,'STERILE',w*.5,78,19,'#355457',111,'bold monospace')
  type(g,'1   PAD',w*.5,102,16,'#355457',109,'bold monospace')
  type(g,'LOT  9514',w*.5,129,11,'#355457',102,'monospace')
  stain(g,w,h,.095)
})
const meter=graphic('N-aneroid',194,194,(g,w,h)=>{
  const c=w/2,ink='#30312c'
  circle(g,'#d8d2b8',c,c,c)
  for(let i=0;i<61;i++){
    const theta=i/60*5*pi/3-5*pi/6
    const pt=(r:number)=>[c+Math.sin(theta)*r,c-Math.cos(theta)*r]
    const t=pt(86),u=pt(i%4===0?74:80)
    line(g,ink,i%4===0?2.15:1.18,t[0],t[1],u[0],u[1])
    if(i%4===0)type(g,String(i*5),pt(61)[0],pt(61)[1],12,ink,25,'bold monospace')
  }
  type(g,'mmHg',c,67,17,ink,61,'bold serif')
  type(g,'ANEROID',c,127,12,ink,56,'monospace')
  circle(g,ink,c,c,9)
  line(g,ink,2.5,c,c,c-41,c+69)
  stain(g,w,h,.07)
})
const received=graphic('N-property-slip',193,141,(g,w,h)=>{
  fill(g,'#dbce9f',0,0,w,h)
  border(g,'#8d4933',4,4,w-8,h-8,1)
  type(g,'PATIENT PROPERTY',w*.5,22,18,'#8d4933',w-22,'bold serif')
  type(g,'17 JUL 98',w*.5,44,14,'#47402d',w-22,'bold monospace')
  type(g,'Camera 04',w*.5,77,28,'#314772',w-23,'pen:gate')
  type(g,'No patient',w*.5,112,22,'#314772',w-22,'pen:gate')
  for(let i=0;i<2;i++)line(g,'#93805f',1,13,93+i*32,w-12,93+i*32)
  stain(g,w,h,.193)
})

// The hose runs from the gauge across a rolled cuff to the squeeze bulb.
// Both open ends are trapped by brass ferrules and sit above the worktop.
function aneroid(k:Kit){
  k.box(.023,.008,-.01,.263,.016,.159,round(graphite,.007))
  k.box(-.027,.114,-.033,.071,.216,.027,pale)
  k.box(-.027,.194,-.015,.173,.157,.051,round(mint,.014))
  k.cyl(-.027,.195,.024,.086,.047,a.rim,24,out)
  k.cyl(-.027,.195,.05,.081,.014,a.steel,24,out)
  // A single sample at the dial pivot fell under its own shaft. The
  // paper now receives light across the entire face behind the glass.
  k.print(-.027,.195,.058,.149,.149,meter,0,{...a.paper,color:0xffffff,density:48})
  ring(k,[-.027,.195,.059],.076,.0049,a.rim,0,22)
  k.cyl(-.027,.195,.061,.073,.002,a.glass,27,out)
  k.cyl(-.027,.195,.064,.0048,.006,small(a.brass),9,out)
  k.cyl(-.027,.096,.029,.009,.036,a.brass,11)
  skin(k,[.106,.016,-.001],[[.081,.129,.014,0],[.103,.136,.031,.02],[.075,.129,.022,.058],[.053,.123,.021,.066]],a.teal)
  k.box(.104,.08,.033,.052,.007,.039,linen)
  k.box(.093,.032,.065,.014,.014,.019,a.brass)
  tube(k,[[-.027,.083,.029],[-.043,.046,.064],[-.012,.012,.123],[.039,.006,.132],[.084,.011,.117],[.093,.029,.067]],.0044,small(a.ink),21)
  tube(k,[[.121,.038,.065],[.12,.018,.103],[.109,.006,.156],[.052,.005,.201],[-.098,.005,.188],[-.146,.009,.143],[-.128,.017,.104]],.0043,small(a.ink),34)
  k.cyl(.121,.038,.063,.007,.023,a.iron,9,out)
  k.cyl(-.128,.017,.101,.007,.021,a.brass,9,out)
  k.cyl(-.12,.017,.098,.0048,.019,a.steel,9,[0,0,pi/2])
  turned(k,[-.128,.018,.094],[[0,0],[.008,.003],[.015,.021],[.017,.051],[.013,.069],[.005,.08],[0,.081]],a.ink,13,[-pi/2,0,0])
}

function jar(k:Kit,x:number,z:number,yaw:number,j:number){
  const tone=j?amber:glaze
  const w=j?.041:.049,h=j?.113:.084
  k.group(x,1.0755,z,yaw,b=>{
    turned(b,[0,0,0],[[0,.002],[w-.006,0],[w,.004],[w,h-.006],[w-.004,h],[w*.64,h+.017],
      [w*.65,h+.033],[0,h+.033]],tone,21)
    b.cyl(0,h+.029,0,w*.707,.025,j?a.blacktop:navy,18)
    b.cyl(0,h+.042,0,w*.604,.002,pale,20)
    for(let i=0;i<17;i++){
      const t=pi*2*i/17
      b.cyl(Math.sin(t)*w*.701,h+.029,Math.cos(t)*w*.701,.0013,.021,small(j?a.ink:a.steel),5)
    }
    // Keep the paper band in contact with the bottle, even at grazing angles.
    const g=new T.CylinderGeometry(w+.0007,w+.0007,.052,12,1,true,-1.075,2.15)
    b.mesh(g,0,h*.484,0,{mat:'paper',color:0xffffff,mark:label(j?'I O D I N E':'COTTON',j?'EXTERNAL USE':'FIRST AID',
      '#d7ca9b',j?'#873d2d':'#334d50',121,68)})
    b.cyl(0,h*.44,0,w*.9,h*.88,{...tone,bakeOnly:true,density:0},10)
  })
}

// Rolled blue rim over a stamped enamel pan. Kept clear of the registrar's
// book and index tabs so that the signed line remains readable from the door.
function pan(k:Kit){
  skin(k,[0,0,0],[[.443,.251,.03,0],[.459,.268,.034,.007],[.483,.287,.04,.042],
    [.479,.281,.039,.047],[.448,.25,.035,.011]],glaze,up,5,'last')
  skin(k,[0,.04,0],[[.484,.288,.04,0],[.489,.292,.042,.005],
    [.484,.289,.042,.008],[.478,.279,.039,.006]],navy,up,5,false)
  k.box(0,.0075,0,.436,.014,.245,{...glaze,bakeOnly:true,density:0})
  k.group(-.141,.011,-.014,.172,b=>{
    for(let j=0;j<3;j++){
      b.box(j*.003,j*.01+.005,0,.119,.009,.14,linen,j*.049)
    }
    drape(b,[.004,.0304,.001],.119,.139,wrapped,up,.004)
  })
  for(const s of side){
    k.group(.017,.0104,-.003,.22*s,q=>{
      const f=.052*s
      ring(q,[f,.006,.041],.016,.0024,a.steel,up,13)
      q.rod(f,.006,.027,-.027*s,.006,-.083,.0027,small(a.steel))
    })
  }
  k.cyl(.017,.018,-.039,.0037,.008,a.iron,8)
  k.cyl(.134,.029,-.012,.0175,.123,linen,12,out)
  k.cyl(.174,.029,-.016,.0175,.123,linen,12,out)
  for(const x of [.134,.174]){
    k.cyl(x,.029,.0498,.011,.003,a.paper,12,out)
    ring(k,[x,.029,.051],.008,.0016,a.manila,0,11)
  }
}

export function station(k:Kit,admit:boolean){
  // 72 mm between the backsplash and the masonry takes a coved return.
  k.box(0,1.289,-.457,4.22,.021,.073,pale)
  k.box(0,1.021,-.461,4.187,.082,.065,a.iron)
  k.box(0,1.019,.454,4.176,.009,.007,graphite)
  k.box(0,1.235,-.385,4.16,.006,.006,mint)
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.699
    const s=i<3?-1:1
    for(const y of [.289,.817])barrel(k,x+s*.328,y,.443,.083,.006)
    if((i===1||i===4)&&admit)oxide(k,x-.044,.131,.442,.428,.064,i)
    if(i===1||i===2||i===4)rub(k,x,.888,.444,.241,.084)
  }
  for(let i=0;i<3;i++){
    k.group(1.198+.261*i,1.317,-.168,0,q=>{
      q.box(0,.001,0,.041,.003,.278,a.manila)
      q.box(0,-.017,.14,.041,.036,.002,a.manila)
      q.print(-.069,.002,.024,.068,.052,wrapped,up)
    })
  }
  k.group(admit?.701:.861,1.0755,-.18,-.073,aneroid)
  k.group(admit?.669:.896,1.0755,.238,-.106,pan)
  k.group(-1.413,1.0755,-.172,.104,b=>{
    skin(b,[0,0,0],[[.233,.172,.011,0],[.249,.187,.015,.014],[.249,.187,.013,.124],
      [.236,.168,.012,.139]],navy)
    b.box(0,.094,0,.253,.004,.193,a.steel)
    b.box(0,.099,.102,.056,.029,.014,a.steel)
    b.print(0,.052,.095,.143,.049,label('FIRST AID','','#dde3d2','#30534d',106,37))
    b.rod(-.064,.147,0,.064,.147,0,.007,a.ink)
    for(const s of side)b.box(.063*s,.14,0,.011,.019,.023,a.steel)
    b.box(0,.069,0,.226,.135,.166,{...navy,bakeOnly:true,density:0})
  })
  if(!admit){
    k.group(-.499,1.0755,.039,.121,pan)
    return
  }
  jar(k,-.55,-.093,.258,0)
  jar(k,-.691,-.058,.498,1)
  waterRing(k,-.483,1.0763,.213,.414,1)
  k.group(-.391,1.0773,.19,-.182,b=>{
    drape(b,[0,0,0],.168,.12,received,up,.009)
    b.cyl(-.066,.0036,-.043,.0013,.041,a.steel,7,out)
  })
  rub(k,.173,1.0768,.322,.326,.143,true)
  trace(k,-.918,1.0755,.284,true)
  k.box(0,1.088,.089,.343,.025,.413,round(navy,.007))
  k.box(0,1.09,.293,.307,.009,.009,linen)
  k.box(0,1.086,.298,.311,.002,.002,a.manila)
  for(const s of side){
    k.box(.152*s,1.103,.089,.018,.004,.395,a.teal)
    k.cyl(.151*s,1.106,.272,.004,.003,a.brass,9)
    k.cyl(.983*s,2.691,-.472,.013,1.205,a.steel,10)
    for(const y of [2.34,3.17])k.cyl(.983*s,y,-.472,.021,.031,a.rim,9)
    k.box(1.209*s,1.624,-.455,.313,.337,.078,graphite)
    k.box(1.209*s,1.621,-.41,.296,.317,.015,mint)
    k.print(1.209*s,1.69,-.401,.234,.071,label(s>0?'CALL':'LIGHT','','#304e49','#e5dfbc',123,39))
    k.cyl(1.209*s,1.571,-.387,.036,.036,a.iron,15,out)
    k.cyl(1.209*s,1.571,-.368,.024,.023,s>0?a.red:a.key,13,out)
    k.box(1.082*s,1.666,-.456,.182,.037,.039,pale)
  }
  k.group(.022,1.538,-.392,0,p=>{
    p.box(0,0,.004,.557,.039,.008,a.iron)
    p.print(0,0,.0094,.533,.032,label('WRITE DOWN THE TIME','','#c0c4a7','#37362a',211,21))
  })
}

