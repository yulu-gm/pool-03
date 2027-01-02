import { type Joinery, k, type V, TAU } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import { solid } from '../../shell/fabric.ts'
import { cable, both, rounded, rivet, bronze, alloy, ivory, ink, coal, bone } from '../../concourse/hardware.ts'
import { stampedFace } from './pressed.ts'

export const ruby=0x79322e,plum=0x50232a,shell=0xdec69d,patina=0x395b58,brass=0xb4955e
export function pillar(g:Joinery,s:Survey,x:number,z:number,cinema=false) {
  g.place(x,0,z,0,()=>{
    solid(g,s,'pillar',0,0,.435,.435,0,3.9)
    g.box(0,1.951,0,.378,3.9,.378,cinema?0xad856e:0xcac1ac,k.pier,15)
    g.box(0,.121,0,.436,.242,.436,cinema?0x53483e:0x4f5852,k.stone,31)
    g.box(0,.24,0,.443,.028,.443,bronze,k.brass,47)
    g.box(0,3.80,0,.54,.20,.54,cinema?plum:patina,k.enamel,47)
    for(let i=0;i<4;i++)g.place(0,0,0,i*Math.PI/2,()=>{
      g.box(.181,1.986,.191,.022,3.465,.012,bronze,k.brass,15)
      g.front(0,3.775,.273,.531,.013,brass,k.brass)
      if(cinema){
        g.box(0,2.26,.2,.155,2.1,.024,plum,k.enamel)
        for(const t of both)g.front(t*.064,2.26,.213,.008,2.05,brass,k.brass)
        g.sign('f2:reed',0,1.936,.215,.098,.312,64,186,k.print)
      }
    })
    g.box(0,3.664,0,.445,.081,.445,bronze,k.brass,47)
  })
}

// Heavy upholstered waiting benches were fitted in short lengths so the
// worn-out pads could be replaced without lifting the iron frame.
export function bench(g:Joinery,s:Survey,x:number,z:number,w:number,turn=0,hue=0x6d473d) {
  g.place(x,0,z,turn,()=>{
    solid(g,s,'waiting:seat',0,0,w,.732,0,.516)
    solid(g,s,'waiting:back',0,-.287,w,.148,.5,.95)
    const n=Math.max(2,Math.round(w/.826))
    g.detail(6,()=>{
      g.box(0,.27,0,w-.138,.148,.606,0x54413a,k.wood)
      g.box(0,.365,0,w-.062,.063,.666,0x886343,k.wood)
      g.box(0,.656,-.312,w-.091,.527,.08,0x62473a,k.wood)
      for(let i=0;i<n;i++){
        const span=(w-.139)/n,u=(i+.5-n/2)*span
        const tint=i%3===1?hue+0x060704:hue
        rounded(g,u,.45,.044,span-.012,.125,.626,.044,tint,k.vinyl,.019)
        rounded(g,u,.706,-.251,span-.009,.447,.154,.044,hue,k.vinyl,.016)
        g.front(u,.491,.3574,span-.092,.004,bronze,k.vinyl)
        for(const q of both){
          g.rod([u+q*span*.19,.697,-.176],[u+q*span*.19,.697,-.169],.013,plum,k.vinyl,6,.011,true)
        }
      }
      for(const q of both) {
        const u=q*(w*.5-.057)
        g.box(u,.617,-.312,.089,.59,.095,alloy,k.steel)
        g.box(u,.476,.172,.062,.336,.09,bronze,k.brass)
        rounded(g,u,.653,0,.11,.064,.654,.042,0x855f41,k.wood,.011)
        solid(g,s,'waiting:arm',u,0,.103,.654,.47,.683)
        rivet(g,u,.653,.327,.008)
      }
      for(const u of w>3?[-w*.4,0,w*.4]:[-w*.355,w*.355]){
        g.box(u,.132,0,.187,.22,.45,0x514539,k.steel)
        g.box(u,.023,0,.252,.046,.584,coal,k.rubber,31)
        for(const q of both)g.rod([u,.044,q*.258],[u,.054,q*.258],.021,alloy,k.steel,6,.02,true)
      }
    })
  })
}

export const posterNames=['lowwater','signal','blind','check','shore','orbit']
export function casework(g:Joinery,s:Survey,x:number,z:number,turn:number,name:string,
    w=1.148,h=1.743,y=1.62,on=true) {
  g.place(x,y,z,turn,()=>{
    solid(g,s,'poster:'+name,0,.083,w,.166,-h/2,h/2)
    g.box(0,0,.052,w,.999*h,.104,0x3f3632,k.steel)
    g.sign('f2:poster-'+name,0,0,.108,w-.107,h-.118,398,588,
      on?k.neon:k.print,on?0xffeddd:0xffffff,on?.686:1)
    for(const q of both) {
      g.box(q*(w/2-.024),0,.119,.051,h,.063,bronze,k.brass)
      g.box(0,q*(h/2-.027),.12,w-.046,.052,.063,alloy,k.enamel)
      for(const b of both)rivet(g,q*(w/2-.024),b*(h/2-.069),.151,.005)
      g.box(q*(w/2-.026),-.167,.153,.022,.131,.015,0x4c473a,k.steel)
    }
    g.front(0,0,.135,w-.053,h-.08,0x91b1a9,k.glass)
    g.box(.061,-h*.5+.062,.156,w*.466,.084,.025,ink,k.enamel)
    g.sign('f2:'+(['lowwater','signal'].includes(name)?'now':'soon'),.061,-h*.5+.061,.170,w*.411,.057,308,44,k.print)
    if(on)g.lamp(0,.03,.218,0xffdda9,.177,.287,0)
  })
}

export function advert(g:Joinery,x:number,y:number,z:number,w:number,h:number,key:string) {
  g.place(x,y,z,0,()=>{
    g.box(0,0,0,w,h,.037,0x775538,k.wood)
    g.sign(key,0,0,.020,w-.047,h-.047,224,286,k.print)
    for(const q of both)g.box(0,q*(h/2-.009),.021,w+.004,.02,.013,bronze,k.brass)
  })
}
export function register(g:Joinery,stamp:number) {
  const putty=stamp===1?0xbcab86:0xc5bda6
  rounded(g,0,.055,0,.371,.11,.328,.022,0x3e3b33,k.steel)
  g.box(0,.081,-.161,.339,.046,.016,0x948565,k.steel)
  g.box(0,.087,-.177,.168,.013,.019,bronze,k.brass)
  g.box(0,.164,.066,.338,.121,.183,putty,k.enamel)
  g.box(0,.261,.059,.063,.112,.057,coal,k.steel)
  rounded(g,0,.34,.054,.331,.13,.096,.014,putty,k.enamel)
  g.box(0,.344,.102,.305,.093,.009,ink,k.rubber)
  g.sign('f2:price'+stamp,0,.342,.108,.269,.066,184,45,k.neon,0xffffff,.43)
  g.box(0,.138,-.068,.333,.07,.163,putty,k.enamel)
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const u=(i-3)*.041,v=-.127+j*.036
    g.box(u,.18,v,.034,.017,.026,i===0?ruby:i<3?0x4b5144:bone,k.enamel,31)
  }
  g.box(.08,.231,.064,.121,.014,.025,ink,k.steel)
  g.panel([.025,.239,.057],[.135,.239,.057],[.135,.301,.041],[.025,.301,.041],ivory,k.paint)
  g.rod([.277,0,-.131],[.277,.006,-.131],.024,alloy,k.steel,12,.022,true,true)
  g.rod([.277,.005,-.131],[.277,.009,-.131],.017,coal,k.rubber,9,.016,true)
  cable(g,[[.158,.129,.04],[.207,.061,.04],[.227,.005,.036],[.257,.005,-.043],
    [.274,.011,-.102],[.277,.016,-.118],[.277,.008,-.131]],.005,coal,k.rubber,7)
}

// The barrel clamps through a 154 mm bore. The two rubber washers sit
// against opposite sides of the 12 mm glass. Keep the actual aperture
// clear of the glass so its specular pass cannot cross the intercom.
function talkPort(g:Joinery) {
  const sides=32,half=.2305,bore=.077
  const point=(i:number,r:number,z:number):V=>{
    const a=TAU*(i%sides)/sides
    const u=Math.sin(a),v=-Math.cos(a)
    const length=r||half/Math.max(Math.abs(u),Math.abs(v))
    return [u*length,v*length,z]
  }
  const pane=0x64918d
  g.front(0,(-.247-half)/2,0,2*half,.247-half,pane,k.glass)
  g.front(0,(.755+half)/2,0,2*half,.755-half,pane,k.glass)
  for(let i=0;i<sides;i++)
    g.panel(point(i,bore,0),point(i,0,0),point(i+1,0,0),point(i+1,bore,0),pane,k.glass)
  g.rod([0,0,-.012],[0,0,0],bore,coal,k.rubber,sides,bore)
  for(const q of both)g.place(0,0,q>0?0:-.012,q>0?0:Math.PI,()=>{
    const lip=q>0?.024:.020
    g.rod([0,0,0],[0,0,.004],.091,coal,k.rubber,sides,.091,false,true)
    g.rod([0,0,.004],[0,0,lip-.005],.088,alloy,k.stainless,sides,.088,false,true)
    // Rolled outside bevel and a recessed dark acoustic membrane.
    for(let i=0;i<sides;i++) {
      const n=(j:number):V=>point(j,Math.SQRT1_2,Math.SQRT1_2)
      g.panel(point(i,.088,lip-.005),point(i+1,.088,lip-.005),point(i+1,.083,lip),point(i,.083,lip),
        0xb0a78f,k.stainless,[n(i),n(i+1),n(i+1),n(i)])
      g.panel(point(i,.066,lip),point(i+1,.066,lip),point(i+1,.066,lip-.009),point(i,.066,lip-.009),
        bronze,k.brass)
    }
    g.detail(q>0?126:48,()=>{
      stampedFace(g,0,0,.004,.091,sides,coal,k.rubber,true,.088)
      stampedFace(g,0,0,lip,.083,sides,0xb0a78f,k.stainless,true,.066)
      stampedFace(g,0,0,lip-.009,.066,sides,ink,k.cloth,true)
    })
    for(const t of both)for(const h of both)rivet(g,t*.053,h*.053,lip,.0043,0x666358)
    // Cast slats terminate inside the edge of the faceplate. A separate
    // chord for each edge keeps the end slots from clipping the rim.
    for(let j=-4;j<=4;j++){
      const a=j*.014-.003,b=a+.006
      const chord=(t:number)=>Math.sqrt(.0666**2-t*t)
      const x=chord(a),u=chord(b),z=lip-.001,w=lip-.006
      g.panel([-x,a,z],[x,a,z],[u,b,z],[-u,b,z],alloy,k.steel)
      g.panel([-u,b,z],[u,b,z],[u,b,w],[-u,b,w],alloy,k.steel)
      g.panel([-x,a,w],[x,a,w],[x,a,z],[-x,a,z],bronze,k.steel)
    }
  })
}

// Currency slot and talk port have distinct openings in the safety glass.
export function ticketPane(g:Joinery,i:number) {
  const rail=0x847760
  const pane=(x:number,y:number,w:number,h:number)=>{
    g.front(x,y,0,w,h,0x64918d,k.glass)
    // A single bonded panel has no cut edge above the tray.
    if(y<1.7)g.place(Math.sign(x)*.23,1.143,-.006,-Math.sign(x)*Math.PI/2,
      ()=>g.front(0,0,0,.012,.174,0x47605a,k.glass))
  }
  for(const t of both) {
    pane(t*.667,1.643,.873,1.174)
    g.box(t*1.096,1.645,-.018,.058,1.392,.083,rail,k.brass)
    g.box(t*1.092,1.652,.028,.029,1.392,.022,brass,k.brass)
    // Bonded rubber glazing strip in a folded brass sill. The brass
    // legs sit on the stone, clear of the central currency tray.
    g.box(t*.6595,1.046,-.016,.847,.022,.039,coal,k.rubber)
    g.box(t*.677,1.004,-.015,.817,.078,.044,rail,k.brass)
    g.box(t*.679,1.039,.008,.813,.012,.009,brass,k.brass)
    for(const u of [.309,1.016])rivet(g,t*u,1.015,.008,.005)
  }
  g.place(0,1.475,0,0,()=>talkPort(g))
  g.box(0,2.239,-.026,2.198,.036,.082,alloy,k.steel)
  // The stainless tray bears on a pressed skirt with a rubber gasket.
  // At the public edge expose 6 mm of lip, not a deep black undercut.
  rounded(g,0,.97,.018,.542,.01,.39,.016,coal,k.rubber,.001)
  rounded(g,0,1.001,.018,.53,.055,.378,.015,0x756552,k.stainless)
  rounded(g,0,1.043,.018,.548,.041,.395,.017,bronze,k.brass,.006)
  rounded(g,0,1.064,.01,.487,.006,.321,.008,0x625c52,k.steel,.001)
  for(const t of both){
    rivet(g,t*.216,.996,.208,.007)
    g.box(t*.246,1.069,.011,.009,.013,.317,alloy,k.steel)
    for(const q of both)
      g.rod([t*.247,1.063,q*.171+.018],[t*.247,1.065,q*.171+.018],.006,alloy,k.steel,8,.005,true)
  }
  for(const t of both)g.box(t*.237,1.148,0,.02,.179,.026,alloy,k.steel)
  g.box(0,1.235,.001,.49,.026,.029,alloy,k.steel)
  g.sign('f2:admit',-.78,1.32,.004,.271,.287,174,182,k.print)
  if(i!==1)g.sign('f2:closed',.38,1.713,.004,.486,.138,278,82,k.print)
  g.box(0,2.507,-.005,2.302,.522,.495,plum,k.enamel)
  g.box(0,2.496,.241,2.135,.367,.056,brass,k.brass)
  g.sign('f2:window'+i,0,2.493,.271,2.078,.32,594,96,k.neon,0xfff2d7,i===1?1.122:.685)
  const open=i===1
  const cct=open?0xe2f2fa:0xffdfa9
  g.flat(-.9,.9,-.145,.142,2.242,cct,k.bulb,true,open?2.27:1.11)
  // Matched pair in the working window. The closed bays each retain
  // one warm tube. Keep the glass, sill and brass stile between them.
  g.lamp(0,2.216,-.08,cct,open?.779:.381,.849,-2)
  if(open)g.lamp(0,2.216,.076,0xf5f5eb,.482,.851,-2)
}

export function coil(g:Joinery,a:V,b:V,drop:number,n=18) {
  const path:V[]=[]
  for(let i=0;i<=n;i++){
    const t=i/n,h=4*t*(1-t)
    path.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-drop*h,a[2]+(b[2]-a[2])*t])
  }
  cable(g,path,.016,ruby,k.cloth,6)
}
