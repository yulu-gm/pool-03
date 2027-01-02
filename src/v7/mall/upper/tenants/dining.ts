import { k, cos, sin, PI, TAU, type Joinery } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import { type Fit, sides, counter, brass, black, buff, belt, chalk, steel, grey, bronze, sea, walnut, garnet } from '../../shops/millwork.ts'
import { rounded } from '../../concourse/hardware.ts'
import { frame, marquee, print, round, sheet, till } from './fixtures.ts'
import { timeCards } from './clock.ts'
import { booth, dinerTable, stud } from './dining-booth.ts'
import { settings } from './settings.ts'
import { warmer, freezer, workShelf } from './dining-service.ts'

const burgundy=0x8a3931, pale=0x9da392, trim=0x9b8468, inox=0xb2b1a9
function chair(f:Fit,colour:number) {
  const {g}=f
  f.solid('chair',0,0,.428,.419,.518)
  f.solid('back',0,.192,.425,.071,.874,.47)
  // The cantilever shell is bolted to a four-leg tubular steel frame.
  for(const s of sides){
    for(const t of sides){
      g.rod([s*.176,.017,t*.167],[s*.152,.429,t*.136],.0136,steel,k.stainless,6)
      g.rod([s*.176,0,t*.167],[s*.176,.037,t*.167],.016,belt,k.rubber,6)
    }
    g.rod([s*.152,.401,-.169],[s*.152,.401,.174],.014,steel,k.stainless,6)
    g.rod([s*.158,.401,.149],[s*.176,.803,.201],.013,steel,k.stainless,6)
    g.rod([s*.166,.182,-.153],[s*.166,.182,.164],.01,steel,k.steel,5)
  }
  g.box(0,.438,0,.414,.05,.407,0x403937,k.enamel)
  rounded(g,0,.483,0,.422,.063,.409,.043,colour,k.vinyl,.012)
  g.box(0,.451,0,.423,.008,.411,trim,k.steel,15)
  g.box(0,.715,.193,.418,.305,.044,colour,k.vinyl)
  g.box(0,.868,.194,.421,.019,.048,colour,k.vinyl)
  g.box(0,.712,.217,.355,.228,.017,colour,k.vinyl,61)
  g.box(0,.719,.167,.4,.294,.018,colour,k.vinyl,62)
  for(const t of sides){
    stud(g,.175*t,.782,.213,.228,.008,.007,steel,k.steel)
    g.front(0,.722+t*.089,.227,.286,.012,0x664d3c,k.vinyl)
  }
}

function soda(g:Joinery){
  g.lathe(0,0,[[0,.032],[.003,.032],[.132,.044],[.132,.046],[.137,.046],[.138,.04]],chalk,k.cloth,12)
  g.lathe(0,0,[[.031,.036],[.103,.0425]],sea,k.cloth,12)
  g.lathe(0,0,[[.04,.037],[.049,.038]],0xdf9037,k.cloth,12)
  g.lathe(0,0,[[.132,.047],[.142,.047],[.145,.04],[.151,.038],[.151,.0001]],0xc8bda1,k.resin,12)
  g.rod([0,.148,0],[.018,.248,0],.0038,0xbd5638,k.vinyl,6,.0038,true)
}
function ware(g:Joinery,colour:number){
  g.lathe(0,0,[[0,.073],[.007,.073],[.012,.089],[.024,.122],[.026,.12],[.02,.106],[.012,.081],[.012,0]],colour,k.resin,14)
  g.lathe(0,0,[[.024,.113],[.025,.117]],sea,k.enamel,14)
}

function squeeze(g:Joinery,s:number){
  const colour=s>0?garnet:0xc49645
  g.lathe(0,0,[[0,.031],[.006,.036],[.018,.037],[.126,.037],[.14,.033],[.153,.022],[.161,.018]],colour,k.resin,12)
  g.lathe(0,0,[[.154,.023],[.157,.025],[.172,.025],[.175,.018],[.2,.006],[.217,.005],[.218,0]],
    0xdbc297,k.resin,10)
  g.lathe(0,0,[[.158,.0255],[.161,.0255]],bronze,k.enamel,10)
  // A half-wrap label leaves the fill level visible to the server.
  g.place(0,0,0,-.78*s-1.208,()=>{
    g.lathe(0,0,[[.043,.0376],[.112,.0376]],0xd9c49c,k.cloth,7,2.416)
    g.lathe(0,0,[[.083,.0382],[.1,.0382]],colour,k.resin,7,2.416)
  })
}

function shakers(g:Joinery){
  for (const s of sides) {
    g.place(.04*s,0,0,0,()=>{
      g.lathe(0,0,[[0,.027],[.008,.032],[.066,.027],[.081,.019]],s>0?0xb9ac8f:0x563c26,k.resin,8)
      g.lathe(0,0,[[.078,.023],[.09,.024],[.101,.013],[.102,0]],steel,k.stainless,8)
      for(let j=-1;j<=1;j++)g.flat(j*.006-.0014,j*.006+.0014,-.002,.002,.1024,black,k.enamel)
    })
  }
  g.box(0,.065,-.081,.141,.122,.07,steel,k.stainless,15)
  g.box(0,.004,-.081,.146,.008,.074,belt,k.rubber,31)
  g.box(0,.13,-.081,.148,.01,.076,inox,k.stainless)
  // Both directions along the booth have a folded napkin to pull.
  for(const s of sides)g.place(0,0,-.081,s<0?PI:0,()=>{
    for(const t of sides)g.box(.068*t,.067,.036,.008,.12,.006,inox,k.stainless,15)
    g.front(0,.07,.036,.118,.039,grey,k.steel)
    g.front(0,.07,.0367,.113,.033,black,k.rubber)
    g.front(0,.071,.0374,.109,.023,buff,k.cloth)
    g.panel([-.05,.045,.046],[.049,.038,.049],[.054,.077,.038],[-.054,.077,.038],chalk,k.cloth)
    g.panel([-.05,.045,.046],[.047,.042,.0495],[.049,.05,.047],[-.051,.051,.045],buff,k.cloth)
  })
}

function leftovers(g:Joinery,i:number,receipt='dinerSlip') {
  if(i%5===2)return
  if(i%5===1){
    g.box(0,.007,0,.291,.014,.411,0xa88767,k.wood)
    sheet(g,'menu',0,.015,0,.282,.401,228,324)
    return
  }
  if(i%5===0){
    // A dried coffee ring with a break at the join and a folded receipt.
    g.lathe(-.173,-.081,[[.0004,.036],[.0004,.032]],0x8f6d4d,k.trace,16,5.02)
    sheet(g,receipt,.138,.001,.036,.075,.09,80,96)
    if(!i)g.place(.216,0,-.178,0,()=>soda(g))
    return
  }
  if(i%5===3){
    g.box(0,.006,0,.419,.012,.322,sea,k.resin)
    for(const s of sides) {
      g.box(0,.017,s*.159,.421,.024,.009,sea,k.resin)
      g.box(.206*s,.017,0,.009,.024,.306,sea,k.resin)
    }
    g.place(-.056,.012,0,-.03,()=>ware(g,buff))
    g.place(.129,.012,-.086,.7,()=>soda(g))
    g.box(.11,.013,.053,.054,.002,.094,chalk,k.cloth)
    return
  }
  shakers(g)
}

function cafeTable(f:Fit,s:Survey,x:number,z:number,i:number,diner=false){
  const {g}=f
  g.place(x,0,z,0,()=>{
    round(f,s,'table-'+i,0,0,.527,.799,.72)
    round(f,s,'post-'+i,0,0,.067,.726)
    g.lathe(0,0,[[0,.32],[.035,.32],[.057,.277],[.066,.13],[.11,.066]],grey,k.steel,18)
    g.rod([0,.096,0],[0,.702,0],.061,steel,k.stainless,10)
    g.lathe(0,0,[[.66,.066],[.672,.123],[.72,.189]],grey,k.steel,12)
    g.lathe(0,0,[[.72,.0001],[.72,.51],[.724,.527],[.793,.527],[.799,.519]],diner?brass:steel,k.stainless,26)
    for(const y of [.738,.767])g.lathe(0,0,[[y,.528],[y+.007,.528]],diner?bronze:grey,k.steel,26)
    g.lathe(0,0,[[.796,.52],[.799,.52],[.799,0]],diner?0xbb997a:0xc8baa0,k.laminate,26)
    g.place(.01,.799,0,i*.78+.67,()=>leftovers(g,i,diner?'dinerSlip':'grillSlip'))
    for(let j=0;j<3;j++){
      const a=j*TAU/3+.26,r=.818+(i%3===j?.041:0)
      const stain=diner?burgundy:j===2&&!(i%2)?pale:i%4===1?burgundy:sea
      g.place(r*sin(a),0,r*cos(a),a+sin(i*19+j*12)*.074,()=>chair(f,stain))
    }
  })
}

function dispenser(g:Joinery,ice:boolean){
  g.box(0,.029,0,.585,.058,.432,belt,k.rubber)
  g.box(0,.214,-.081,.551,.313,.224,grey,k.steel)
  g.box(0,.536,0,.608,.332,.442,steel,k.stainless)
  g.box(0,.703,0,.615,.036,.449,ice?sea:burgundy,k.enamel)
  g.box(0,.514,.211,.589,.224,.046,belt,k.rubber)
  print(g,ice?'soda':'coffee',0,.519,.236,.558,.192,252,86,.81)
  for(const s of [-1,0,1]){
    const x=s*.182
    g.rod([x,.366,.116],[x,.272,.116],.025,black,k.rubber,8,.015,true)
    g.box(x,.347,.117,.126,.047,.161,grey,k.steel)
    g.box(x,.231,.089,.021,.159,.018,steel,k.stainless)
  }
  for(let j=0;j<8;j++)g.box(0,.061,.059+j*.021,.559,.008,.013,steel,k.stainless)
}

function stall(f:Fit,x:number,i:number){
  const {g}=f,ice=i===1,colour=ice?sea:burgundy
  g.place(x,0,-5.09,0,()=>{
    counter(f,0,0,3.292,.91,.96,colour,brass,0xc3b591)
    till(f,ice?1.23:-1.059,.96,.002,ice?'iceSlip':'grillSlip')
    // The letter boards are bolted to a shallow soffit with a task
    // diffuser over the pass. A service gap is kept behind both tills.
    for(const s of sides){
      f.solid('stall-post',1.666*s,-.429,.098,.146,2.964)
      g.box(1.666*s,1.482,-.429,.098,2.964,.146,bronze,k.enamel)
      g.box(1.666*s,.089,-.429,.114,.178,.158,black,k.enamel,31)
      for(const y of [.871,2.088,2.771])g.box(1.666*s,y,-.429,.104,.044,.152,brass,k.brass,15)
      g.box(1.44*s,2.644,-.654,.036,.036,.418,grey,k.steel)
    }
    g.box(0,2.992,-.393,3.452,.174,1.37,colour,k.enamel)
    g.box(0,2.901,.279,3.459,.031,.057,brass,k.brass)
    g.box(0,3.067,.279,3.459,.041,.057,brass,k.brass)
    // The coloured upper panel is independently replaceable. Above the
    // disused till the faded amber acrylic catches light from the aisle.
    g.place(0,3.279,.102,0,()=>marquee(g,ice?'ice':'grill',3.418,.417,680,77,colour))
    // The upper tube is concealed behind the lettering. It grazes the
    // slab above the counter without exposing another bare strip in view.
    const wash=ice?0xe4f5f1:0xffddb4
    g.box(0,3.101,-.245,2.97,.044,.118,grey,k.steel,15)
    g.flat(-1.456,1.456,-.298,-.189,3.124,wash,k.bulb,false,.78)
    for(const u of [-.96,0,.96])g.lamp(u,3.157,-.245,wash,.083,.214,0)
    for(let j=-5;j<=5;j++) {
      const length=1-Math.abs(j)/8
      g.box(j*.24,2.982,.297,.126*length,.014,.009,brass,k.brass,61)
    }
    for(const j of [-1,0,1]){
      const u=j*1.035
      g.place(u,2.506,-.928,0,()=>marquee(g,'dish'+(j+1+i*3),1.012,.789,276,216,colour))
      g.box(u,2.879,-.165,.936,.047,.14,steel,k.steel)
      g.flat(u-.433,u+.433,-.225,-.101,2.854,wash,k.bulb,true,1.97)
      g.lamp(u,2.841,-.165,ice?0xe4efea:0xffdeb3,.887,.412,-2)
    }
    if(ice)freezer(f)
    else warmer(f)
    // The dispenser is on the operator's rear work shelf.
    g.place(0,0,-1.519,0,()=>{
      counter(f,0,0,3.173,.506,.894,0x766d55,steel,0xb29f7d)
      workShelf(f,ice)
      const spout=ice?.974:-.474
      f.solid('beverage',spout,0,.616,.45,1.616,.894)
      g.place(spout,.894,0,0,()=>dispenser(g,ice))
      for(let n=0;n<(ice?2:3);n++){
        const x=ice?.15+.149*n:.083+.148*n, layers=8+2*n, h=1.041+(layers-1)*.017
        g.lathe(x,0,[[.894,.036],[.903,.048],[1.031,.047],[h,.051],[h,.046],[h-.079,.042],[h-.079,0]],chalk,k.resin,10)
        for(let j=0;j<layers;j++)g.lathe(x,0,[[1.036+j*.017,.052],[1.041+j*.017,.052]],colour,k.resin,10)
      }
    })
  })
}

export function* food(f:Fit,s:Survey){
  const {g}=f
  g.place(-21.15,2.966,3.6,0,()=>{
    marquee(g,'food',6.802,.768,832,92,sea)
    for(const t of [-1,0,1])g.lamp(t*2.327,-.399,.114,0xffe7bf,.28,.496,-2)
  })
  for(let j=0;j<2;j++){ stall(f,-22.542+j*3.48,j);yield }
  const x=[-25.47,-22.46,-19.43,-16.617]
  for(const [j,u] of x.entries()){
    cafeTable(f,s,u,-2.133,j)
    if(j<3)cafeTable(f,s,u,1.183,j+4)
    yield
  }
}

function pendant(g:Joinery) {
  g.rod([0,3.808,0],[0,3.901,0],.089,bronze,k.brass,12,.132,true)
  // Continuous dark strain relief through the clamp. The metal retaining
  // ring returns underneath to capture the edge of the opal diffuser.
  g.rod([0,2.48,0],[0,3.824,0],.014,black,k.enamel,8)
  g.lathe(0,0,[[2.284,.082],[2.311,.083],[2.33,.042],[2.378,.042],[2.408,.024],[2.494,.023],[2.506,.012]],black,k.rubber,12)
  g.lathe(0,0,[[2.344,.043],[2.359,.043]],brass,k.brass,12)
  g.lathe(0,0,[[2.08,.317],[2.093,.324],[2.127,.316],[2.257,.148],[2.293,.067]],0x295852,k.enamel,28)
  g.lathe(0,0,[[2.077,.298],[2.077,.318],[2.095,.325],[2.103,.323]],brass,k.brass,28)
  g.lathe(0,0,[[2.055,0],[2.064,.161],[2.079,.306]],0xffdda6,k.bulb,28)
  g.lamp(0,2.043,0,0xffcd92,1.11,.211)
}

export function* diner(f:Fit,s:Survey){
  const {g}=f
  for(const [j,{x,z,rack,ketchup,mustard}] of settings.entries()){
    const atTable=(draw:()=>void)=>g.place(x,0,z,0,draw)
    atTable(()=>{
      for(const t of sides)booth(f,t,j)
      dinerTable(f)
      for(const sign of sides) {
        const u=sign*.628
        f.solid('stand',u,0,.115,.611,.68)
        g.box(u,.334,0,.115,.668,.611,walnut,k.wood)
        g.box(u,.668,0,.227,.047,.687,grey,k.steel)
        g.box(u,.033,0,.178,.065,.69,bronze,k.steel)
      }
    })
    yield
    atTable(()=>{
      g.place(rack[0],.798,rack[1],rack[2],()=>shakers(g))
      g.place(ketchup[0],.798,ketchup[1],ketchup[2],()=>squeeze(g,1))
      g.place(mustard[0],.798,mustard[1],mustard[2],()=>squeeze(g,-1))
      g.place(-.692,.798,-.071,.24+.09*j,()=>leftovers(g,(j+1)%4))
      if(j===1)g.place(-.25,.798,.19,-PI/2+.133,()=>{
        g.lathe(.061,.03,[[.0004,.042],[.0004,.038]],0x906e50,k.trace,22,4.8)
        sheet(g,'dinerSlip',-.095,.001,-.045,.078,.094,80,96)
      })
      pendant(g)
    })
    yield
  }
  for(const [i,x] of [-23.18,-19.762,-11.79].entries())cafeTable(f,s,x,-17.575,i+8,true)
  yield
  counter(f,-16.027,-17.48,2.469,.91,.96,0x69402e,brass,0xac9a7b)
  till(f,-16.76,.96,-17.41,'dinerSlip')
  g.place(-15.487,.96,-17.53,0,()=>dispenser(g,false))
  f.solid('coffee',-15.487,-17.53,.621,.454,1.681,.96)
  g.place(-18.325,1.921,-24.9,0,()=>{
    frame(g,'mural',7.231,1.716,1332,316,walnut)
    for(const x of [-2.344,0,2.344]){
      g.box(x,1.092,.023,.16,.125,.046,bronze,k.brass,61)
      for(const t of sides)
        g.rod([x+.048*t,1.083,.044],[x+.048*t,1.047,.512],.011,brass,k.brass,7)
      g.box(x,1.016,.51,1.083,.085,.14,bronze,k.brass)
      g.flat(x-.512,x+.512,.451,.571,.971,0xffdca3,k.bulb,true,1.4)
      g.lamp(x,.952,.51,0xffdba7,.488,.46,-2)
    }
  })
  for(const i of [-1,1])g.place(-18.325+6.139*i,1.867,-24.9,0,()=>frame(g,'special'+(i<0?0:1),1.126,1.544,204,284))
  yield
}

export function pantry(f:Fit) {
  const {g}=f
  timeCards(f)
  for (let j=0;j<3;j++)g.place(-27.55,1.57,-13.65+j*2.24,PI/2,()=>{
    frame(g,'special'+j,1.071,1.623,204,284,bronze)
    f.solid('poster',0,.031,1.155,.062,.856,-.856)
  })
}
