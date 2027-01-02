import { type Joinery,k,type V } from '../../../../galleria/kit.ts'
import { obstacle,type Survey } from '../../../shared/space.ts'
import { field,solid } from '../../shell/fabric.ts'
import { cable,both, rounded, rivet, bronze, alloy, ivory, ink, coal, bone } from '../../concourse/hardware.ts'
import { brass,plum,ruby,patina,shell,bench,pillar,ticketPane,register,coil,casework } from './furnish.ts'
import { boothGlass,boothCentre as centre,phone } from '../plan.ts'
import { popcornParts } from './popcorn.ts'
import { placed } from '../assembly.ts'

const gold=0xd3a862
// Continuous folded metal ribbon with a rolled corner at each end.
function cornice(g:Joinery,x:number,y:number,z:number,span:number,h:number,reach:number,tint:number) {
  const half=span*.5, radius=reach*.87,back=reach-radius
  g.box(x,y,z+reach/2,span,h,reach,tint,k.enamel,51)
  for(const q of both) {
    const cx=x+q*half
    g.box(cx+q*radius/2,y,z+back/2,radius,h,back,tint,k.enamel,60)
    for(let i=0;i<10;i++){
      const point=(j:number,k:number):V=>{
        const a=j*Math.PI/20
        return [cx+q*Math.sin(a)*radius,y+k*h*.5,z+back+Math.cos(a)*radius]
      }
      const a=q>0?i:i+1,b=q>0?i+1:i
      g.panel(point(a,-1),point(b,-1),point(b,1),point(a,1),tint,k.enamel)
      const lid:V=[cx,y+h/2,z+back],base:V=[cx,y-h/2,z+back]
      g.panel(lid,point(a,1),point(b,1),point(b,1),tint,k.enamel)
      g.panel(base,point(b,-1),point(a,-1),point(a,-1),tint,k.enamel)
    }
  }
}
function marquee(g:Joinery) {
  g.group('upper:boxOffice:marquee')
  // The ticket stand is free of the overhead beam. This sign is carried
  // on the masonry header on the opposite side of the waiting area.
  const y=3.097
  cornice(g,centre,y,3.596,12.743,1.085,.566,plum)
  for(const q of both){
    cornice(g,centre,y+q*.473,3.595,12.75,.066,.608,brass)
    cornice(g,centre,y+q*.364,3.595,12.75,.031,.59,0xb6713e)
    g.box(centre+q*4.948,y,4.164,2.736,.598,.038,bronze,k.brass)
    g.sign('f2:programme'+q,centre+q*4.948,y,4.185,2.644,.54,606,124,k.neon,0xffdec6,.888)
    g.box(centre+q*3.446,y,4.188,.028,.752,.045,brass,k.brass)
  }
  g.sign('f2:cinema',centre,y,4.165,6.767,.692,1232,128,k.neon,0xffefd8,1.52)
  g.detail(4,()=>{
    for(let i=-25;i<=25;i++){
      const x=centre+i*.254
      g.rod([x,2.529,3.929],[x,2.566,3.929],.055,bronze,k.brass,8,.053,false)
      const out=i===-19||i===16||i===14||i===-8
      g.rod([x,2.489,3.929],[x,2.53,3.929],.036,out?0x796956:0xffc679,out?k.enamel:k.bulb,8,.045,true)
      if(!out&&i%3===0)g.lamp(x,2.481,3.929,0xffbd7c,.135,.068,1)
    }
  })
}

// A Bakelite counter phone, including a moulded hook switch on either side.
// The handset is separate. The one in the print lifts off its actual cradle.
export function cradle(g:Joinery) {
  rounded(g,0,.039,0,.258,.075,.214,.031,0x2a2824,k.rubber,.009)
  rounded(g,0,.079,-.028,.224,.020,.164,.022,0x37332b,k.rubber,.004)
  for(const q of both){
    // The bottom of each cup slopes 1 in 10. Seat it on a matching
    // plunger pad, with the guides outside the sweep of the 96 mm bell.
    g.rod([q*.089,.088,-.051],[q*.089,.092,-.051],.016,ink,k.rubber,12,.014,true)
    g.rod([q*.0883,.09075,-.051],[q*.089,.09775,-.051],.012,0x524b3f,k.rubber,12,.013,true)
    for(const t of both){
      const x=q*.070,z=-.051+t*.055
      g.rod([x,.082,z],[x,.125,z],.006,0x312b28,k.rubber,10,.006,false,true)
      g.rod([x,.125,z],[x,.129,z],.006,coal,k.rubber,10,.004,true,true)
      g.rod([q*.092,0,.073*t],[q*.092,.003,.073*t],.012,ink,k.rubber,10,.012)
    }
  }
  g.rod([0,.074,.043],[0,.090,.043],.062,ink,k.rubber,32,.059,true)
  g.rod([0,.0895,.043],[0,.102,.043],.059,alloy,k.brass,32,.057,true)
  g.rod([0,.101,.043],[0,.105,.043],.032,bone,k.paint,26,.032,true)
  g.rod([0,.105,.043],[0,.106,.043],.027,ivory,k.enamel,26,.027,true)
  g.flat(-.016,.016,.04,.046,.1065,0x675954,k.paint)
  g.box(.05,.108,.085,.014,.012,.034,0xa2946e,k.brass)
  for(let i=0;i<10;i++){
    const a=i*.545-.9,x=Math.cos(a)*.044,z=.043+Math.sin(a)*.044
    g.rod([x,.102,z],[x,.106,z],.0083,ink,k.rubber,7,.008,true)
  }
}
export function receiver(g:Joinery) {
  const tint=0x26241f
  const start=g.q.pos.length
  g.rod([-.101,0,0],[.101,0,0],.022,tint,k.rubber,24,.022,true,true)
  for(const q of both){
    g.rod([q*.071,0,0],[q*.124,-.01,0],.023,tint,k.rubber,24,.034,true,true)
  }
  // Window light has bleached the exposed crown of the phenolic
  // moulding. Keep the recessed underside and the caps dark.
  for(let j=start;j<g.q.pos.length;j+=3){
    const crown=Math.max(0,g.q.normals[j+1])
    for(let c=0;c<3;c++)g.q.material[j/3*4+c]*=1+2.14*crown*crown
  }
  for(const q of both){
    g.rod([q*.114,-.003,0],[q*.1,-.061,0],.033,tint,k.rubber,28,.046,true,true)
    g.rod([q*.101,-.055,0],[q*.1,-.06,0],.044,ink,k.rubber,28,.046,true)
    g.rod([q*.1,-.06,0],[q*.098,-.071,0],.048,0x353029,k.rubber,30,.047,true,true)
    g.rod([q*.098,-.068,0],[q*.097,-.078,0],.039,ink,k.rubber,26,.036,true)
  }
}
function till(g:Joinery,s:Survey) {
  g.group('booth2:base')
  g.place(centre,0,boothGlass,0,()=>{
    g.box(0,.069,-.07,7.4,.138,.678,0x494437,k.steel)
    g.box(0,.519,-.07,7.497,.789,.758,0x846044,k.wood)
    g.box(0,.87,.322,7.53,.027,.026,bronze,k.brass)
    for(let i=-5;i<=5;i++){
      const u=i*.674
      g.box(u,.503,.328,.657,.652,.041,i%3===0?0x64463b:0x72513b,k.wood)
      g.box(u,.503,.351,.582,.589,.012,0x855f47,k.wood)
      g.box(u,.658,-.453,.651,.431,.027,0x9b7653,k.wood)
      g.box(u,.788,-.481,.205,.018,.043,brass,k.brass)
    }
    // One continuous worktop island at approximately 14 mm per texel.
    // Resolve the gasket and each 20 mm stile separately from the shelf.
    g.detail(72,()=>rounded(g,0,.93,-.07,7.596,.07,.927,.048,0xbcb09a,k.stone,.008))
    solid(g,s,'ticket-counter',0,-.07,7.596,.927,0,.966)
    solid(g,s,'ticket-fanlight',0,0,6.98,.022,.965,2.24,true)
    for(const i of [-1,0,1]){
      const x=i*2.325
      for(const t of both)solid(g,s,'ticket-post',x+1.097*t,0,.064,.084,.965,2.25)
    }
    g.box(0,2.758,.013,7.439,.061,.794,brass,k.brass)
    g.box(0,2.891,-.028,7.874,.23,1.227,0x927448,k.brass)
    g.box(0,2.903,.565,7.747,.142,.061,plum,k.enamel)
    g.sign('f2:till',0,2.905,.599,6.75,.136,864,36,k.neon,0xffefd2,.837)
    for(const q of both){
      g.box(3.587*q,1.86,.011,.204,1.805,.362,patina,k.enamel)
      g.front(3.587*q,1.878,.193,.051,1.661,brass,k.brass)
      solid(g,s,'ticket-cap',3.587*q,.011,.205,.362,.965,2.764)
    }
    // Back wall pegboard and the four slots for seat tally cards.
    g.box(0,1.833,-3.229,6.97,1.19,.122,0x613d30,k.wood)
    g.box(0,1.833,-3.158,6.826,1.072,.037,0x354444,k.enamel)
    for(const t of both){
      g.sign('f2:tariff'+t,t*2.336,1.842,-3.138,1.907,.88,472,224,k.print)
      g.box(1.211*t,1.849,-3.131,.017,1.064,.02,alloy,k.brass)
    }
    g.sign('f2:seal',0,1.836,-3.137,1.885,.948,504,252,k.print)
    solid(g,s,'ticket-schedule',0,-3.216,6.97,.18,1.238,2.435)
  })
}
function windowBay(g:Joinery,s:Survey,i:number) {
  g.group('booth2:window:'+i)
  g.place(centre+(i-1)*2.325,0,boothGlass,0,()=>{
    g.detail(i===1?34:19,()=>ticketPane(g,i))
    g.place(-.57,.965,-.235,.17,()=>register(g,i))
    for(let j=0;j<3;j++){
      g.place(-.135+.003*j,1.068+j*.002,.078,-.113*j,()=>{
        g.box(0,0,0,.16,.0018,.061,0xd0bb86,k.paint)
        g.panel([-.078,.0012,.029],[.078,.0012,.029],[.078,.0012,-.029],[-.078,.0012,-.029],
          ivory,k.print,undefined,g.card('f2:ticket',300,106))
      })
    }
    if(i!==1){
      g.place(.67,.966,-.261,0,()=>{
        for(let j=0;j<4;j++){
          const x=(j%2-.5)*.149,z=(Math.floor(j/2)-.5)*.137
          g.rod([x,0,z],[x,.072,z],.064,j%2?bone:0xca9b76,k.paint,12,.064,true)
          g.rod([x,.072,z],[x,.074,z],.019,0x655236,k.wood,10,.019,true)
        }
      })
    }
    // Service stools leave the 1.6 m work aisle behind the windows open.
    const x=i*.068-.121,z=i===1?-.886:-.971
    g.rod([x,0,z],[x,.068,z],.254,coal,k.rubber,12,.221,true)
    g.rod([x,.067,z],[x,.552,z],.039,alloy,k.stainless,10)
    g.lathe(x,z,[[.532,0],[.532,.225],[.551,.243],[.623,.24],[.654,.222],[.655,0]],plum,k.vinyl,16)
    solid(g,s,'ticket-chair',x,z,.474,.474,0,.655)
  })
}
function* queues(g:Joinery,s:Survey) {
  g.group('upper:queue')
  for(let i=0;i<4;i++){
    const x=-6.31+i*2.32
    const front=-.18,back=-2.33
    for(const z of [front,back]){
      // Weighted shoe with rubber floor pad, spun brass cover, narrow
      // retaining collars and a polished turned finial on a threaded rod.
      g.rod([x,0,z],[x,.018,z],.181,coal,k.rubber,24,.184,true,true)
      g.lathe(x,z,[[.016,.177],[.021,.188],[.034,.185],[.047,.17],[.056,.11],[.063,.081],
        [.091,.053],[.121,.041],[.129,.041],[.133,.032]],bronze,k.brass,24)
      // Both ends lie within the turned collars. Sample the exposed
      // length too, otherwise vertex lighting only sees the dark sockets.
      const stem=[.144,.176,.336,.609,.881,.924,.951]
      for(let j=1;j<stem.length;j++)
        g.rod([x,stem[j-1],z],[x,stem[j],z],.026,0x9d824f,k.brass,16,.026,false,true)
      g.lathe(x,z,[[.13,.031],[.145,.032],[.151,.027],[.154,.025]],0x63503a,k.brass,16)
      g.lathe(x,z,[[.932,.025],[.943,.042],[.953,.042],[.962,.036],[.998,.036],
        [1.006,.044],[1.019,.044],[1.032,.027],[1.038,.027]],0x897040,k.brass,16)
      g.lathe(x,z,Array.from({length:11},(_,i)=>{
        const t=(i/10-.5)*Math.PI
        return [1.086+Math.sin(t)*.057,Math.cos(t)*.057]
      }),0xb8965f,k.brass,20)
      s.block({...obstacle('stanchion',x,z,.381,.381,1.151),radius:.19})
    }
    const sag=i===0?.176:i===3?.249:.192
    coil(g,[x,.984,back+.097],[x,.984,front-.097],sag)
    for(const q of both){
      const z=q>0?back:front
      // Hinged dog clip and a brass ferrule swaged over the rope.
      g.rod([x,.984,z+q*.028],[x,.984,z+q*.067],.011,bronze,k.brass,10,.011,true,true)
      for(const t of both)
        g.rod([x,.984+t*.012,z+q*.051],[x,.984+t*.008,z+q*.09],.005,brass,k.brass,6)
      g.rod([x,.984,z+q*.086],[x,.979,z+q*.13],.013,brass,k.brass,10,.022,true,true)
    }
    solid(g,s,'queue:velvet',x,(front+back)/2,.039,front-back,.93-sag,1.017)
    yield
  }
}
// Glass popcorn warmer on the north-east concession counter.
function* concessions(g:Joinery,s:Survey) {
  g.group('upper:concession')
  const counter=(draw:()=>void)=>g.place(6.697,0,-3.096,0,draw)
  const kettle=(draw:()=>void)=>g.place(.413,.96,0,0,draw)
  counter(()=>{
    solid(g,s,'refreshments',0,0,3.13,.91,0,.962)
    solid(g,s,'kettle',.413,0,1.669,.69,.959,1.92)
    g.box(0,.09,0,2.99,.18,.755,ink,k.steel)
    g.box(0,.53,0,3.05,.782,.782,patina,k.enamel)
    for(let i=-6;i<=6;i++)g.front(.229*i,.51,.392,.206,.637,i%2?0x556f5c:0x658172,k.enamel)
    for(const t of both)g.box(0,.521+t*.267,.395,3.055,.029,.021,brass,k.brass)
    rounded(g,0,.921,0,3.13,.078,.91,.048,bone,k.laminate)
    g.place(-1.073,.962,.047,.095,()=>register(g,2))
    kettle(()=>{
      g.box(0,.054,0,1.61,.108,.66,ruby,k.enamel)
      g.box(0,.118,0,1.523,.022,.614,0xc2954b,k.brass)
      for(const t of both)for(const q of both){
        g.box(t*.781,.462,q*.313,.051,.757,.045,brass,k.brass)
        rivet(g,t*.782,.083,q*.33,.009)
      }
      // Six millimetre tempered plates. The front pair have separate
      // cut edges where the two handles meet. One sheet of glass accounts
      // for both surface reflections, with the cut ends modelled in full.
      function glass(x:number,z:number,w:number,a:number) {
        g.place(x,.457,z,a,()=>{
          const half=w/2
          g.panel([-half,-.337,0],[half,-.337,0],[half,.337,0],[-half,.337,0],
            0x93b5aa,k.glass,undefined,[-1,0,-2,0,-2,1,-1,1])
          for(const q of both)g.wall(half*q,0,-.003,.006,.674,q*Math.PI/2,0x33665f,k.glass)
        })
      }
      for(const t of both){
        glass(.777*t,0,.597,t*Math.PI/2)
        glass(.373*t,.311,.742,0)
        g.box(.005*t,.457,.312,.008,.651,.012,0x847965,k.steel)
        for(const y of [.123,.781]){
          g.box(0,y,.312*t,1.518,.027,.021,0x8e7a59,k.brass)
          g.box(.774*t,y,0,.021,.025,.607,0x8e7a59,k.brass)
        }
        for(const y of [.238,.689]){
          g.box(.748*t,y,.33,.051,.076,.013,alloy,k.stainless)
          g.rod([.762*t,y-.045,.342],[.762*t,y+.045,.342],.009,bronze,k.brass,10,.009,true,true)
          rivet(g,.736*t,y,.339,.005)
        }
        for(const y of [.266,.372])g.rod([.043*t,y,.308],[.043*t,y,.355],.008,bronze,k.brass,8)
        g.rod([.043*t,.254,.355],[.043*t,.384,.355],.009,0x4a3020,k.rubber,8,.009,true,true)
      }
      g.box(0,.888,0,1.664,.208,.723,ruby,k.enamel)
      g.sign('f2:corn',0,.887,.363,1.562,.178,508,64,k.neon,0xffcf83,1.21)
      g.flat(-.617,.617,-.154,.163,.782,0xffbd5b,k.bulb,true,1.68)
      // The centre of the heating pan screens the middle of the tube.
      // Model each end separately to retain the pools on the brass bed.
      for(const side of both)g.lamp(.426*side,.765,.012,0xffd594,.174,.177,-2)
      for(const t of both){
        g.rod([t*.244,.792,0],[t*.196,.524,0],.011,alloy,k.steel,9)
        g.box(t*.242,.772,0,.064,.039,.038,bronze,k.brass)
        rivet(g,t*.242,.771,.019)
      }
      g.lathe(0,0,[[.378,.001],[.393,.184],[.402,.199],[.423,.209],[.495,.21],[.556,.211],
        [.562,.216],[.567,.23],[.574,.231],[.577,.224],[.579,.231],[.586,.001]],alloy,k.stainless,28)
      for(const q of both){
        g.rod([.191*q,.525,.019],[.216*q,.525,.019],.014,bronze,k.brass,9,.014,true)
        g.rod([.198*q,.525,-.023],[.198*q,.525,.026],.01,alloy,k.stainless,9,.01,true)
      }
      g.rod([.12,.537,.157],[.391,.552,.208],.019,coal,k.rubber,7,.023,true)
    })
  })
  yield
  yield* placed(popcornParts(g),draw=>counter(()=>kettle(()=>g.detail(4,draw))))
  counter(()=>{
    for(let i=0;i<9;i++){
      const y=1.086+i*.011
      g.rod([-.47,i?y-.012:.96,-.057],[-.47,y,-.057],i?.052:.042,i%3?bone:ruby,k.paint,20,.054,false,true)
      g.rod([-.47,y,-.057],[-.47,y+.002,-.057],.055,ivory,k.paint,20,.055,true,true)
    }
    g.rod([-.47,1.176,-.057],[-.47,1.177,-.057],.051,0x7c5e3f,k.paint,20,.051,true)
    // Letter slides in a folded pair of rails above the service station.
    g.place(.015,2.19,-3.802,0,()=>{
      solid(g,s,'counter:prices',0,.065,2.896,.15,-.473,.473)
      g.box(0,0,.062,2.892,.94,.126,0x4d463b,k.enamel)
      g.box(0,0,.128,2.812,.874,.029,bronze,k.brass)
      g.sign('f2:menu',0,0,.144,2.769,.827,736,220,k.neon,0xffe6c4,.605)
      for(const t of both){
        g.box(0,t*.426,.141,2.883,.034,.032,brass,k.brass)
        g.lamp(.834*t,.043,.21,0xffd68e,.147,.32,0)
        for(const q of both)rivet(g,1.419*q,.425*t,.158,.007)
      }
    })
  })
}
export function* boxOffice(g:Joinery,s:Survey) {
  marquee(g)
  yield
  till(g,s)
  for(let i=0;i<3;i++){windowBay(g,s,i);yield}
  g.group('booth2:cradle')
  g.place(...phone,0,()=>g.detail(37,()=>cradle(g)))
  g.group('upper:booth-cord')
  g.place(...phone,0,()=>{
    const lead:V[]=[[.121,.046,-.046],[.199,.011,-.016]]
    for(let i=0;i<=72;i++){
      const a=i*Math.PI/3,t=i/72
      lead.push([.199+.099*Math.sin(t*Math.PI)+.006*Math.cos(a),.011+.006*Math.sin(a),-.016+.196*t])
    }
    lead.push([.177,.016,.175],[.15,.059,.115],[.159,.107,.002],[.136,.137,-.051])
    cable(g,lead,.0032,coal,k.rubber,5)
  })
  g.group('upper:foyer')
  for(const x of [-8.35,2.78])pillar(g,s,x,-3.75,true)
  for(const [j,x] of [-9.13,3.47].entries()){
    bench(g,s,x,-5.954,2.81,0,0x883d36)
    for(const t of both)casework(g,s,x+t*.61,-6.895,0,
      j?t>0?'signal':'check':t>0?'lowwater':'blind',1.11,1.62,1.716,true)
  }
  yield
  yield* queues(g,s)
  yield* concessions(g,s)
  yield
}
