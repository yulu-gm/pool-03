import { BufferGeometry, Float32BufferAttribute } from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, type, line, serviceLabel } from '../../../print'
import { api as a, side, pi, up, along, round, paint, small, label, screw, barrel, rng, lock } from './shop'
import { files } from './storage'
import { drawerPaint, transferPull } from './night-pulls'
import { clipboard, stockForm, note, pencil, pile, drape } from './paper'
import { trace } from './registry'
import { glaze, tape, rub, touch } from './occupation/wear'

const iron=small(a.iron), steel=small(a.steel)
const lintel=paint('enamel',0x163a41,.43), leaf=paint('enamel',0x24606b,.48)
const bronze=small(paint('brass',0xa48f64,.53))
const gasket=small(a.ink)

// The strip is a view through the undercut when the room changes. Let
// the door returns, two hanging ends of the weather seal and dirt along
// the floor break up the opening. Its amber return falls off on each rib.
const transom=graphic('filing:undercut',180,14,(g,w,h)=>{
  const r=rng(7409)
  for(let x=0;x<w;x++){
    const t=(x+.5)/w
    const cover=Math.min(1,t*5.6,(1-t)*8.2)
    const shadow=1-.29*Math.exp(-(((t-.67)*9)**2))-.16*Math.sin(t*8)**2
    const level=Math.floor(cover*shadow*(243+r()*11))
    const line='rgb('+level+','+level+','+level+')'
    const tilt=Math.round(.5+2.7*t+1.5*Math.sin(5.7*t)+r())
    fill(g,line,x,tilt,1,h-tilt-1-Math.round(r()**4*3))
  }
})
// A ribbed brass saddle with a straight support underneath. Its top
// sits 18 mm above the tile and the leading bevel ends at a 2 mm nosing.
function saddle(k:Kit){
  const profile=[[0,-.046],[.018,-.046],[.018,.082],[.002,.277],[0,.277]]
  const p:number[]=[],uv:number[]=[],faces:number[]=[]
  for(let i=0;i<profile.length-1;i++){
    const n=p.length/3
    for(const j of [i,i+1])for(const s of side){
      const [h,z]=profile[j]
      p.push(.595*s,h,z);uv.push(.5+.5*s,z+.046)
    }
    faces.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  for(const s of side){
    const n=p.length/3
    for(const [h,z] of profile){p.push(.595*s,h,z);uv.push(h/.018,z+.046)}
    for(let i=1;i<profile.length-1;i++){
      if(s>0)faces.push(n,n+i,n+i+1)
      else faces.push(n,n+i+1,n+i)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(faces);g.computeVertexNormals()
  k.mesh(g,0,0,0,bronze)
  k.box(0,.012,.007,1.157,.024,.013,gasket)
  for(const [i,z] of [.026,.046,.067].entries())
    k.box(0,.0188,z,1.171,.0016,.005,{...bronze,emit:[.027,.012,.004][i],circuit:7})
  for(let i=-2;i<=2;i++)k.cyl(i*.253,.0183,.056,.0052,.001,iron,8)
  const tilt=Math.atan(.016/.195)
  k.group(0,.010,.1795,0,f=>{
    f.print(0,.002,0,.947,.147,rub[0],[-pi/2+tilt,0,0],glaze)
    for(let i=0;i<8;i++){
      const u=(i-3.5)*.019
      f.box(0,-u*Math.sin(tilt)+.0008,u*Math.cos(tilt),1.17,.0016,.0029,bronze,[tilt,0,0])
    }
  })
}

// Both states occupy the old file bay. Use the door face as datum to keep
// the separately attached kick plate and latch wear in register.
export const dispatchCarrier={
  pivot:[.584,0,.012] as [number,number,number],
  carrier:{key:'dispatchSwing',rise:0,yaw:-pi/2}
}
export function nightDoor(b:Kit,x:number){
  b.group(x,0,-9.089,0,frame=>{
   frame.motion({key:'dispatch',show:true},k=>{
    // The inner jamb returns finish at the sorting room plane.
    for(const s of side){
      k.box(s*.652,1.175,-.295,.141,2.35,.464,lintel)
      k.block(s*.652,1.175,-.264,.141,2.35,.534,'dispatch-jamb')
      k.box(s*.579,1.151,-.299,.005,2.302,.458,iron)
      k.box(s*.576,.078,-.297,.002,.156,.445,steel)
    }
    k.box(0,2.399,-.295,1.445,.142,.464,lintel)
    k.box(0,2.321,-.295,1.166,.016,.464,iron)
    saddle(k)
    for(const s of side){
      k.box(.627*s,1.163,-.027,.079,2.326,.071,lintel)
      k.box(.694*s,1.188,-.045,.052,2.376,.035,iron)
      k.box(.649*s,1.169,.009,.012,2.313,.003,steel)
      k.box(.627*s,.109,.01,.078,.218,.006,iron)
      k.print(.617*s,.403,.0095,.038,.106,rub[1],[0,0,.04*s],glaze)
    }
    k.box(0,2.357,-.026,1.337,.062,.072,lintel)
    k.box(0,2.429,-.024,1.448,.081,.084,steel)
    k.box(0,2.392,.019,1.441,.005,.003,iron)
    for(const y of [.231,1.123,2.056]){
      k.box(.612,y,.01,.048,.114,.003,steel)
      barrel(k,.584,y,.012,.114,.011)
      for(const s of side)screw(k,.615,y+s*.037,.012,.0041,a.iron)
    }
   })
   frame.motion({key:'dispatch',show:true,...dispatchCarrier},k=>{
    k.box(0,1.17,-.060,1.174,2.34,.006,gasket)
    k.box(0,1.177,-.028,1.162,2.278,.056,round(leaf,.004))
    k.block(0,1.18,-.018,1.164,2.36,.102,'dispatch-door')
    k.print(0,1.774,.001,.56,.243,label('DISPATCH','M-1    SORTING','#c1b088','#203b3a'))
    // The only direct view of the room beyond is the narrow undercut.
    // Its source belongs to the same disappearing panel as the steelwork.
    k.box(0,.031,-.03,1.16,.014,.058,gasket)
    k.print(0,.031,-.00045,1.15,.013,transom,0,{mat:'paper',color:0xffcf89,emit:.342,circuit:7,density:0})
    for(const y of [.231,1.123,2.056]){
      k.box(.56,y,.001,.042,.114,.002,steel)
      for(const s of side)screw(k,.555,y+s*.037,.002,.0041,a.iron)
    }
    // Surface-mounted crash rail. The vertical rod follows the latch edge.
    k.box(0,1.042,.016,.916,.103,.032,iron)
    for(const s of side){
      k.box(.437*s,1.058,.064,.053,.082,.072,iron)
      k.cyl(.437*s,1.058,.09,.019,.079,steel,9,along)
      k.box(.433*s,1.059,.106,.033,.081,.013,steel)
    }
    for(const y of [1.203,1.756,2.264]){
      k.box(-.494,y,.014,.086,.037,.028,iron)
      k.cyl(-.494,y,.034,.014,.041,steel,8)
      for(const s of side)screw(k,-.494+s*.031,y,.029)
    }
    k.box(-.494,2.353,.025,.068,.039,.049,iron)
    k.box(.327,2.205,.03,.324,.092,.06,steel)
    k.box(.327,2.205,.061,.283,.07,.005,iron)
    k.cyl(.431,2.266,.04,.013,.037,iron,8)
    k.rod(.431,2.281,.04,.261,2.297,.138,.011,steel,8)
    k.rod(.261,2.297,.138,.102,2.352,.024,.009,iron,8)
    k.box(.102,2.352,.018,.062,.029,.033,steel)
   })
  })
}

// Motion keys cannot nest. Reserve [0,.5) for absence and [.5,1] for
// the two linked strokes. At .5 the contact face is on the original
// actuator, at 1 the plunger and its worn finish sit 28 mm further in.
export function crashRail(b:Kit,x:number){
  b.group(x,0,-9.089,0,k=>{
    k.motion({key:'dispatchPull',move:[0,0,-.056],show:true,...dispatchCarrier},moving=>{
      moving.box(0,1.064,.101,.84,.069,.084,round(bronze,.008))
      moving.box(.013,1.096,.139,.768,.004,.004,small(a.nickel))
      moving.print(-.194,1.063,.144,.386,.063,touch,0,glaze)
    })
    k.motion({key:'dispatchPull',move:[0,-.052,0],show:true,...dispatchCarrier},moving=>{
      moving.cyl(-.494,1.738,.034,.009,1.208,steel,8)
      moving.box(-.494,2.346,.034,.024,.039,.023,steel)
      moving.cyl(-.494,1.45,.034,.012,.053,iron,8)
    })
  })
}

// Each cubby has a metal stop for an index ticket. The two sets of tickets
// follow the administrative departments on the intake slips.
const traySlips=['GATE','FILES','OFFICE','CLAIMS','COPY','STORES','LINEN','ACCOUNTS','PLANT','NIGHT'].map(
  (name,i)=>graphic('filing:tray'+i,86,18,(g,w,h)=>{
    const red=i===9
    fill(g,red?'#823326':i%3?'#d8cdad':'#c4b383',0,0,w,h)
    line(g,'#584031',1,2,h-2,w-2,h-2)
    type(g,name,w/2,h*.49,13,red?'#f0e9cd':'#383829',w-9,'bold monospace')
  }))
const stocks=[a.manila,paint('paper',0xafac8f),a.paper,a.carbon,paint('paper',0xbaad97)]
const faded=paint('paint',0x919073,.54)
const autumn=paint('enamel',0x8f8b73,.52)

export function transferBay(b:Kit,x:number,i:number){
  const tint=i===2?faded:i===6?autumn:a.stone
  files(b,x,-9.58,1,2.49,0,{w:1.411,d:.852,n:4,simple:true,paint:tint,transferFace:(row,stock)=>drawerPaint(i,row,stock)})
  b.group(x,0,-9.154,0,k=>{
    lock(k,.595,2.443,.001)
    // All hardware follows the drawer, including the disappearing bay.
    for(let j=0;j<4;j++){
      const y=.116+(j+.5)*.5775
      transferPull(k,y,i,j)
      if(j===2&&i===5){
        // The one red file card in V7H is gone with the cabinet as soon
        // as the hall seals behind the player.
        k.box(.33,y+.057,.007,.342,.093,.012,small(a.red))
        k.print(.33,y+.057,.0138,.305,.064,traySlips[9])
      }
      if(j===2&&i!==5||j===1&&(i%3!==0)){
        const u=i%3===1?.438:-.443
        k.box(u,y+.038,.005,.292,.078,.008,iron)
        k.print(u,y+.04,.0097,.259,.055,traySlips[(i+3*j)%9])
        k.box(u,y+.004,.011,.282,.007,.004,steel)
      }
    }
    if(!(i%3))k.print(.21,.441,.002,.39,.068,rub[i%2],0,glaze)
    if(i===4||i===7)k.print(-.375,1.509,.002,.348,.245,tape,[0,0,-.037],glaze)
    if(i===1||i===7){
      const u=i===1?.341:-.328
      drape(k,[u,1.897,.003],.195,.251,stockForm(i%3),[0,0,.064],.013,true)
      k.box(u-.007,2.011,.007,.084,.017,.009,iron)
    }
  })
}

function packet(b:Kit,y:number,pair:number,n:number){
  const r=rng(495+47*n+35*pair)
  const h=.057+((pair+n*2)%4)*.041
  const c=stocks[(n+pair+2)%stocks.length],wrap=!!((pair+n)%3)
  // Independent reams, each lying on the previous compressed stack.
  // Small changes in edge position break the square shadow under a tie.
  const count=h>.13?5:3
  let base=y
  for(let i=0;i<count;i++){
    const size=i===count-1?y+h-base:(.74+.493*r())*h/count
    b.box((r()-.5)*.011,base+size/2,(r()-.5)*.007,.395+r()*.016,size,.51+r()*.008,
      i>0&&i%3===1?stocks[(n+pair+3)%stocks.length]:c)
    base+=size
  }
  b.box(0,y+h+.001,0,.422,.002,.526,small(n%3?a.paper:a.manila))
  if(wrap){
    const x=.04*Math.sin(17*n)
    b.box(x,y+h+.003,0,.034,.002,.535,small(a.stone))
    b.box(x,y+h/2+.001,-.266,.034,h+.004,.003,small(a.stone))
    b.box(x,y+h/2+.001,.266,.034,h+.004,.003,small(a.stone))
    if(n%2===0)b.print(-.125,y+h+.0027,-.116,.108,.14,stockForm((n+pair)%4),[-pi/2,0,pi+.025*n])
    if(h>.115)b.print(x,y+h*.64,-.268,.028,.067,rub[n%2],pi,glaze)
  }else{
    b.box(.097,y+h+.001,-.275,.123,.002,.033,small(a.manila))
    b.group(-.032,0,-.026,pi+(r()-.5)*.171,p=>drape(p,[0,y+h+.0026,0],.216,.279,stockForm(pair),up,.014))
  }
}

export function cubbies(b:Kit,x:number){
  const west=x<9
  b.group(x,0,-4.62,0,k=>{
    const tone=west?a.sage:a.lake
    const top=.9295
    k.box(0,.053,.01,2.706,.106,1.123,a.rim)
    k.box(0,.484,.019,2.74,.768,1.142,tone)
    k.box(0,.896,0,2.897,.067,1.28,{...round(a.formica,.005),contact:89})
    k.box(0,1.476,.482,2.854,1.093,.097,a.iron)
    k.block(0,.463,0,2.898,.926,1.28,'sorting-desk')
    k.block(0,1.477,.175,2.851,1.101,.709,'sorter')
    for(const s of side){
      k.box(s*.672,.484,-.571,1.336,.733,.038,round(tone,.004))
      k.box(s*.672,.145,-.591,1.334,.031,.006,iron)
      k.box(s*.094,.712,-.597,.043,.137,.014,iron)
      k.box(s*.094,.711,-.604,.027,.103,.004,steel)
      k.print(s*.094,.712,-.6062,.021,.086,touch,pi,glaze)
    }
    k.box(0,.875,-.641,2.892,.017,.005,small(a.walnut))
    k.print(west?.852:-.93,.905,-.641,.458,.03,rub[+west],pi,glaze)
    k.print(-.467,.131,-.594,.614,.062,rub[+!west],pi,glaze)
    // Nest the shelves between the uprights. Their front turned-down
    // flanges carry individual label clips with concentric return edges.
    for(let j=0;j<6;j++){
      const u=-1.363+j*.546
      k.box(u,1.49,.156,.042,1.114,.643,a.stone)
      k.box(u,.9313,.156,.062,.0036,.681,steel)
      if(j===5)continue
      const center=u+.273
      for(let l=0;l<4;l++){
        const y=1.034+l*.323
        k.box(center,y,.146,.504,.038,.584,a.shell)
        k.box(center,y-.006,-.15,.504,.047,.008,iron)
        if(l===3)continue
        k.box(center,y-.005,-.156,.201,.043,.005,steel)
        if(l===1)k.print(center,y-.004,-.159,.181,.035,traySlips[j+(west?0:5)],pi)
        else if((l+j)%3!==0)k.print(center,y-.004,-.159,.147,.026,rub[l%2],pi,glaze)
        if(l===1&&j%2===1)continue
        k.group(center,0,.095,.017*(l-j)+.01*(+west*2-1),p=>packet(p,y+.019,l,j+(west?0:5)))
      }
    }
    clipboard(k,.081,top,-.417,pi-.08,west?stockForm(2):note)
    trace(k,west?.532:-.46,top,-.414,!west)
    if(west){
      pile(k,.976,top,-.421,2,.052)
      pile(k,-.582,top,-.416,0,.041)
      pencil(k,.392,top,-.339,.907)
    }else{
      pencil(k,.311,top,-.414,pi-.23)
      pile(k,-.999,top,-.41,1,.021)
      k.group(.843,top,-.389,pi,p=>drape(p,[0,.001,0],.216,.279,stockForm(1),up,.008))
    }
  })
}

function caster(b:Kit,x:number,z:number){
  const r=.076
  // A U fork encloses each tyre and carries the axle right through both
  // cheeks. The flat of the wheel contacts tile, centreline 76 mm high.
  b.cyl(x,r,z,r,.044,a.ink,12,along)
  for(const s of side){
    b.cyl(x+s*.023,r,z,.044,.005,steel,10,along)
    b.box(x+s*.03,.116,z,.007,.108,.042,iron)
  }
  b.cyl(x,r,z,.011,.081,steel,7,along)
  b.box(x,.169,z,.067,.011,.058,iron)
  b.cyl(x,.178,z,.034,.011,steel,9)
}
function carton(b:Kit,i:number){
  const h=[.719,.77,.672][i+1],y=.2775,t=y+h
  const stock=[paint('paper',0xae8d5a),a.manila,paint('paper',0xa68d6a)][i+1]
  b.box(0,y+h/2,0,.549,h,.809,round(stock,.004))
  for(const s of side){
    b.box(.138*s,t+.0015,0,.272,.003,.81,small(stock))
    b.box(.25*s,t-.043,-.405,.037,.061,.002,small(a.stone))
    b.box(0,t-.041,.406*s,.084,.083,.003,small(a.stone))
    b.print(.107,t-.19,.4052*s,.185,.089,serviceLabel('S-'+(218+i),'SORT','1998'),s<0?pi:0)
  }
  b.box(0,t+.004,0,.084,.002,.812,small(a.stone))
  if(i===0){
    b.print(-.152,t+.0038,.115,.176,.091,serviceLabel('S-218','SORT','1998'),up)
    b.print(.146,t+.0038,-.234,.168,.064,rub[0],up,glaze)
  }else if(i===-1){
    b.box(0,t+.006,-.184,.548,.002,.046,small(a.stone))
    for(const s of side)b.box(.275*s,t-.041,-.184,.002,.093,.046,small(a.stone))
    b.group(.15,t+.0038,.132,pi+.071,k=>drape(k,[0,0,0],.183,.244,stockForm(1),up,.009))
  }else{
    b.print(-.129,t-.27,-.4056,.193,.072,rub[1],pi,glaze)
    b.print(.136,t+.0038,.143,.19,.16,tape,up,glaze)
  }
}
export function trolley(b:Kit,x:number,z:number,loaded:boolean){
  b.group(x,0,z,0,k=>{
    k.block(0,.588,0,2.044,1.176,.996,'parcel-cart')
    k.box(0,.23,0,2.04,.095,.99,a.iron)
    for(const s of side)for(const t of side){
      caster(k,.912*s,.39*t)
      k.cyl(.977*s,.709,.459*t,.019,.938,a.steel,7)
      k.cyl(.977*s,.291,.459*t,.029,.062,iron,8)
    }
    for(const s of side){
      for(const y of [.395,.777,1.155]){
        k.box(0,y,s*.461,1.991,.033,.031,a.steel)
        k.box(s*.984,y,0,.031,.033,.93,a.steel)
      }
      for(let i=-6;i<=6;i++)k.cyl(i*.138,.72,s*.461,.005,.867,steel,6)
      k.box(.984*s,.288,0,.031,.022,.931,iron)
      for(const t of [-.31,-.155,0,.155,.31])k.cyl(s*.984,.722,t,.005,.863,steel,6)
      k.box(0,.289,s*.461,1.939,.024,.031,iron)
      k.box(.982*s,1.155,0,.039,.039,.37,small(a.ink))
    }
    if(loaded)for(let i=-1;i<=1;i++)k.group(.585*i,0,0,.014*i,p=>carton(p,i))
    else{
      k.print(.278,.2789,-.214,.838,.123,rub[0],up,glaze)
      k.group(-.46,.278,.062,-.25,p=>drape(p,[0,.001,0],.216,.279,stockForm(3),up,.014))
    }
    k.box(-1.001,.777,.082,.003,.116,.317,a.rim)
    k.print(-1.003,.778,.082,.284,.07,traySlips[loaded?9:2],-pi/2)
  })
}
