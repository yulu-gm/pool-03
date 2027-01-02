import { type Joinery, type V, k } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import { brass, bronze, dark, ivory, rubber, sides, solid, steel } from '../../shell/fabric.ts'
import { cable, rivet } from '../../concourse/hardware.ts'
import { pendant } from './signs.ts'
import { riser } from './maintenance.ts'

const signal=0x97372e, nickel=0xa19c8b

// Shallow surface-mount fire cabinet. The canister sits in a welded saddle
// and straps to its back, with handle, pressure dial and a loop of hose.
function extinguisher(g:Joinery,s:Survey,inspection:boolean) {
  const red=inspection?0x98382b:0x893a2b
  solid(g,s,'promenade:fire',0,.163,.5,.326,.528,1.462)
  // The case stands proud of the wainscot on two welded cleats.
  for(const t of sides)g.box(0,.995+.308*t,.011,.399,.042,.022,steel,k.steel,61)
  g.box(0,.995,.031,.479,.923,.022,0x746f61,k.steel,61)
  for(const t of sides) {
    g.box(t*.233,.995,.141,.023,.923,.233,red,k.enamel,15)
    g.box(0,.995+.453*t,.141,.488,.022,.244,red,k.enamel,63)
    g.box(t*.217,.995,.266,.034,.913,.021,nickel,k.steel,15)
    g.box(0,.995+t*.43,.266,.4,.053,.021,nickel,k.steel,63)
    g.rod([-.239,.968+t*.323,.27],[-.239,1.022+t*.323,.27],.011,steel,k.stainless,8,.011,true)
    g.box(-.222,.995+t*.323,.271,.037,.048,.013,steel,k.steel)
  }
  g.box(0,.619,.137,.196,.057,.184,0x4f5049,k.steel)
  g.lathe(0,.14,[[.647,.069],[.659,.078],[1.061,.078],[1.092,.071],[1.119,.033],[1.134,.03]],
    0xb83424,k.enamel,14)
  g.rod([0,1.13,.14],[0,1.186,.14],.032,bronze,k.brass,9,.027,true)
  g.box(.042,1.186,.137,.167,.016,.036,dark,k.steel)
  g.box(.048,1.207,.137,.136,.016,.027,red,k.enamel)
  g.rod([0,1.151,.14],[0,1.151,.195],.022,brass,k.brass,10,.024,true)
  g.rod([0,1.151,.193],[0,1.151,.20],.018,ivory,k.enamel,8,.018,true)
  g.front(-.003,1.151,.201,.013,.002,dark,k.steel)
  cable(g,[[-.022,1.165,.127],[-.066,1.19,.112],[-.117,1.183,.112],[-.142,1.146,.112],
    [-.145,1.098,.118],[-.117,.887,.132],[-.124,.846,.149]],.011,rubber,k.rubber)
  g.rod([-.122,.855,.15],[-.137,.775,.16],.014,dark,k.rubber,9,.023,true)
  for(const y of [.692,.975]){
    g.lathe(0,.14,[[y,.081],[y+.023,.081]],steel,k.steel,12)
    g.box(0,y+.013,.064,.214,.031,.067,steel,k.steel)
  }
  const label=.844
  g.box(0,label,.219,.114,.188,.006,0xc9c3ac,k.enamel)
  for(let j=0;j<9;j++)g.front(0,label+.068-j*.015,.223,j%3?.081:.059,.005,j%3?0x535045:red,k.enamel)
  if(inspection){
    g.box(.119,1.04,.169,.106,.18,.008,0xc5b796,k.paint)
    g.sign('u2:inspect',.119,1.04,.174,.099,.171,118,198,k.print)
    g.rod([.109,1.132,.169],[.111,1.19,.139],.0021,bronze,k.brass,5)
  }
  g.front(0,.995,.259,.411,.817,0x9ca59b,k.glass)
  g.box(.213,1.016,.286,.038,.159,.021,dark,k.steel)
  g.rod([.215,1.074,.294],[.215,1.074,.304],.012,bronze,k.brass,7,.011,true)
  g.box(.217,1.001,.31,.014,.113,.028,nickel,k.stainless)
  g.box(0,1.642,.012,.305,.133,.024,steel,k.steel,61)
  g.box(0,1.642,.039,.361,.174,.031,0xd7c3a2,k.enamel)
  g.sign('u2:fire',0,1.642,.056,.343,.158,212,98,k.print)
  for(const sign of sides) rivet(g,sign*.171,1.642,.057,.004)
}

function alarm(g:Joinery,s:Survey) {
  solid(g,s,'fire:pull-station',0,.078,.148,.156,1.134,1.331)
  g.box(0,1.234,.008,.139,.183,.016,steel,k.steel,61)
  g.box(0,2.327,.008,.158,.146,.016,steel,k.steel,61)
  g.box(0,1.234,.055,.144,.188,.082,0x5e3d33,k.steel)
  g.box(0,1.234,.09,.133,.176,.036,signal,k.enamel)
  g.box(0,1.224,.113,.103,.109,.014,0x201f1c,k.rubber)
  g.box(0,1.243,.127,.084,.082,.029,0xa3412f,k.enamel)
  g.sign('u2:pull',0,1.244,.143,.08,.068,86,72,k.print)
  g.box(0,1.204,.142,.096,.014,.023,ivory,k.enamel)
  g.box(0,2.327,.052,.161,.151,.078,signal,k.enamel)
  g.rod([0,2.327,.08],[0,2.327,.149],.124,0x943b30,k.enamel,16,.116,true)
  g.rod([0,2.327,.149],[0,2.327,.168],.111,0x813027,k.enamel,16,.07,true)
  g.rod([0,2.327,.166],[0,2.327,.175],.018,nickel,k.steel,7,.019,true)
  for (const [a,b] of [[1.325,2.252],[2.402,3.9]]) {
    g.rod([0,a,.042],[0,b,.042],.012,steel,k.steel,7)
    for(const y of [a+.052,b-.061]){
      g.box(0,y,.029,.066,.021,.056,0x767367,k.steel)
      for(const sign of sides)g.front(sign*.023,y,.058,.008,.008,dark,k.steel)
    }
  }
}

// Steel-union strips catch the four edges of a tiled mural on a cement
// board backing. Matching drilled caps are tied into the existing wall.
function headland(g:Joinery,s:Survey) {
  g.place(-3.7,2.211,6.886,Math.PI,()=>{
    const w=9,h=1.95
    solid(g,s,'promenade:headland',0,.022,w+.07,.053,-h/2-.042,h/2+.042)
    g.box(0,0,.017,w+.054,h+.057,.033,0x585141,k.stone,60)
    g.sign('u2:headland',0,0,.035,w,h,1440,312,k.print)
    for(const t of sides) {
      g.box(0,(h+.034)*t/2,.033,w+.063,.037,.039,bronze,k.stainless,49)
      g.box(0,(h+.019)*t/2,.055,w+.06,.012,.011,brass,k.brass,49)
      g.box((w+.034)*t/2,0,.035,.036,h,.039,bronze,k.stainless,15)
      for(let i=0;i<7;i++) rivet(g,(w-.062)*(i/6-.5),(h+.044)*t/2,.054,.005)
    }
  })
}

function socket(g:Joinery) {
  g.box(0,.339,.008,.091,.134,.019,0xb3a999,k.enamel,61)
  for(const t of sides) {
    g.box(0,.339+t*.03,.017,.054,.046,.012,0x9d9889,k.enamel)
    for(const q of sides)g.front(.012*q,.345+t*.03,.024,.004,q===1?.015:.019,dark,k.rubber)
    g.front(0,.328+t*.03,.024,.009,.007,dark,k.rubber)
  }
  rivet(g,0,.339,.019,.004)
}

function servicePanel(g:Joinery, s:Survey) {
  solid(g,s,'filmStore:distribution',0,.112,.558,.224,.684,1.926)
  for(const t of sides)g.box(0,1.305+t*.51,.013,.454,.054,.026,steel,k.steel,61)
  g.box(0,1.305,.106,.558,1.24,.164,0x5a605a,k.steel)
  g.box(0,1.307,.189,.516,1.192,.026,0x7d8377,k.enamel)
  g.box(.187,1.16,.203,.074,.198,.013,dark,k.steel)
  g.box(.191,1.16,.214,.026,.159,.016,nickel,k.steel)
  g.box(0,1.67,.204,.224,.164,.006,0x463d2e,k.steel)
  g.front(0,1.67,.208,.207,.148,0xc59c52,k.enamel)
  const bolt:V[]=[[-.011,1.729,.209],[-.043,1.662,.209],[-.009,1.662,.209],[-.026,1.605,.209],
    [.041,1.686,.209],[.004,1.686,.209],[.027,1.729,.209]]
  g.panel(bolt[0],bolt[1],bolt[2],bolt[6],dark,k.steel)
  g.panel(bolt[3],bolt[4],bolt[5],bolt[5],dark,k.steel)
  for(const t of sides){
    g.rod([-.259,1.267+t*.424,.201],[-.259,1.357+t*.424,.201],.012,steel,k.steel,9,.012,true)
    for(const n of [0,1]) {
      const x=t*(.077+n*.094)
      g.rod([x,1.926,.12],[x,3.9,.12],n?.025:.018,steel,k.steel,7)
      for(const y of [1.945,3.77]) g.rod([x,y-.016,.12],[x,y+.016,.12],n?.033:.024,nickel,k.steel,7,.031,true)
    }
  }
  for (const y of [2.03,3.65]) {
    g.box(0,y,.063,.421,.029,.114,0x454b46,k.steel)
    g.box(0,y,.144,.422,.028,.018,nickel,k.steel)
    for(const t of sides)rivet(g,.197*t,y,.155,.005)
  }
}

export function equipment(g:Joinery,s:Survey) {
  headland(g,s)
  g.detail(6,()=>{
    pendant(g,-17.35,'west','east')
    pendant(g,14.3,'eastTurn','westTurn')
    for (const x of [-15.9,8.8]) {
      g.place(x,0,6.886,Math.PI,()=>extinguisher(g,s,x<0))
      g.place(x-.496,0,6.886,Math.PI,()=>alarm(g,s))
    }
    g.place(21.05,0,-5.167,-Math.PI/2,()=>alarm(g,s))
    g.place(15.86,0,-24.9,0,()=>servicePanel(g,s))
    // 130 mm between the pipe clamp and the OUT tray on the clock wall.
    g.place(-24.3,0,-12.14,-Math.PI/2,()=>riser(g,s))
    for(const x of [-26.87,-11.03,2.49,10.01,16.73,20.64])
      g.place(x,0,6.886,Math.PI,()=>socket(g))
    for(const z of [-9.43,-16.72,-22.93])
      g.place(-27.55,0,z,Math.PI/2,()=>socket(g))
  })
}
