import * as T from 'three'
import type { Kit, Surface } from '../../shared/kit'
import { graphic, type, stain, fill, line, border, barcode } from '../../../print'
import { api, nicks, out, rng, screw, skin, small, tube } from '../craft/shop'
import { towel } from '../hotel/textiles'
import { black, brass, dull, glass, pi, sides, steel, up } from './construction'

const trace:Surface={mat:'trace',color:0xffffff,rough:.98}
const cord:Surface={mat:'fabric',color:0x8f261a,rough:.87,density:9}
const zinc=small(steel),ink=small(api.ink),gilt=small(api.brass)
const edge=small(api.manila),paper=small(api.paper)
const typeStyle='bold monospace'
const docket=graphic('pool:17 docket',349,184,(g,w,h)=>{
  const c='#2c4944'
  fill(g,'#e4d4ae',0,0,w,h)
  fill(g,'#e7d9b9',6,4,w-12,h-8)
  type(g,'OVERNIGHT TRANSFER',w/2,29,25,c,w-65,typeStyle)
  fill(g,c,14,46,w-28,3)
  const rows=['07/18/98    00.00','CAM  D     /    B1','04   LOCKER     17']
  for(let i=0;i<3;i++){
    const y=65+25*i
    type(g,['DUBBED','FROM','RETURN'][i],23,y,13,c,81,typeStyle,'left')
    type(g,rows[i],122,y,18,'#373f42',199,typeStyle,'left')
    line(g,'#9b936e',1,16,y+12,w-19,y+12)
  }
  line(g,'#9b936e',1,107,48,107,127)
  for(let i=0;i<12;i++)fill(g,'#8c775d',.7+29*i,h-8,9,1)
  barcode(g,19,142,95,22,718)
  type(g,'NO.  0718   /   2',183,151,12,c,109,typeStyle)
  g.save();g.translate(287,145);g.rotate(-.143)
  border(g,'#90442e',-41,-18,82,36,3)
  type(g,'VHS LP',0,0,21,'#90442e',74)
  g.restore();stain(g,w,h,.144)
})
const jacket=graphic('pool:17 jacket',408,226,(g,w,h)=>{
  fill(g,'#d9d4be',0,0,w,h)
  fill(g,'#653721',0,17,w,14)
  type(g,'07 / 18   00.00',147,67,29,'#323733',239,typeStyle)
  type(g,'B1   –   17',w*.49,147,79,'#653721',w-49,'italic bold serif')
  type(g,'VHS  •  LP     /     CH  2',w/2,202,14,'#564f45',w-36,typeStyle)
  stain(g,w,h,.149)
})
const spine=graphic('pool:17 spine',301,48,(g,w,h)=>{
  fill(g,'#e2d9b9',0,0,w,h)
  fill(g,'#973f30',14,5,9,h-10)
  g.save();g.translate(140,25);g.rotate(-.017)
  type(g,'B1   MEDIA ROOM',0,0,27,'#464137',209,'italic bold serif')
  g.restore()
  type(g,'17',263,25,34,'#8e432c',36)
  stain(g,w,h,.117)
})
const contact=graphic('pool:17 shelf load',127,44,(g,w,h)=>{
  for(let i=0;i<8;i++){
    g.fillStyle='rgba(36,30,21,.139)'
    g.fillRect(2+i*2,1+i*2,w-4-i*4,h-2-i*4)
  }
})

// The 206 by 116 mm slipcase arrives in the archive with the same date,
// punched corner and loose end. A carbon copy remains in the open locker.
export function transfer(b:Kit){
  const shelf=1.0385
  b.group(.104,shelf,.348,-.091,k=>{
    k.box(0,.0006,0,.239,.0012,.125,small(api.carbon))
    k.box(-.002,.0017,-.002,.238,.0011,.124,edge,.022)
    k.print(0,.0027,0,.238,.126,docket,up)
    k.rod(.096,.0035,-.048,.079,.0035,-.048,.00105,zinc,6)
  })
  b.motion({key:'tape',hide:true},k=>k.print(-.289,shelf+.0009,.381,.268,.088,contact,up,trace))
  // The door swings first. The recording clears the front fold, then
  // leaves the shelf just before the sleeve reaches the visitor.
  b.motion({key:'tape',hide:true,move:[.04,.155,.315]},f=>f.group(-.289,shelf,.381,0,k=>{
    for(const z of [-.0185,.0185])k.box(0,.058,z,.206,.116,.004,paper)
    for(const s of sides)k.box(s*.101,.058,0,.004,.116,.034,edge)
    k.box(0,.002,0,.199,.004,.034,edge)
    k.print(0,.058,.021,.204,.113,jacket)
    k.box(0,.066,-.001,.189,.109,.025,ink)
    k.box(0,.122,-.001,.187,.004,.023,small(api.blacktop))
    k.print(0,.1247,-.001,.157,.018,spine,up)
    for(const s of sides)k.box(.098*s,.116,0,.006,.002,.039,paper)
    k.cyl(-.085,.101,.022,.009,.003,gilt,11,out)
    k.cyl(-.085,.101,.024,.005,.002,ink,9,out)
    tube(k,[[-.085,.101,.024],[-.087,.108,.031],[-.081,.11,.033],[-.077,.099,.035],
      [-.092,.093,.031],[-.085,.101,.023]],.0028,cord,16,6)
    tube(k,[[-.085,.097,.029],[-.096,.065,.043],[-.108,.027,.059],[-.11,.006,.084],
      [-.111,-.058,.093],[-.108,-.123,.093],[-.116,-.171,.091]],.0037,cord,22,7)
    k.rod(-.116,-.171,.091,-.117,-.177,.091,.0043,{...cord,color:0x641713},7)
    for(let i=-1;i<=1;i++)k.rod(-.117,-.177,.091,-.117+i*.004,-.183+(i===1?.002:0),.091+.001*i,.0011,cord,5)
  }))
}

export function shelf(b:Kit){
  for(const s of sides){
    // Hole pairs and shelf clips share a 1-inch strip inside each stile.
    b.box(.467*s,1.176,.427,.03,.706,.009,small(dull))
    b.box(.491*s,1.176,.423,.022,.706,.017,small(dull))
    for(let i=0;i<19;i++){
      const y=.917+.0254*i
      if(Math.abs(y-1.027)<.034||Math.abs(y-1.379)<.034)continue
      b.box(.467*s,y,.432,.007,.013,.0013,ink)
    }
    for(const h of [1.027,1.379]){
      b.box(.455*s,h-.031,.421,.047,.04,.018,small(dull))
      screw(b,.456*s,h-.035,.431,.0066)
    }
  }
  const stainAt=graphic('pool:17 edge',353,104,(g,w,h)=>{
    const rnd=rng(226)
    for(let i=0;i<173;i++){
      const x=.44*w+Math.sqrt(rnd())*Math.cos(i*1.347)*w*.35,y=.08*h+rnd()**2*h*.86
      const a=Math.sin(i*8.16)
      fill(g,a<-.3?'rgba(75,56,28,.39)':'rgba(64,64,51,.25)',x,y,
        (a<0?2.93:7.89)*rnd()+.41,.5+.92*rnd())
    }
  })
  b.print(-.22,1.039,.264,.395,.191,stainAt,up,trace)
  nicks(b,-.231,1.019,.459,.299,113)
  nicks(b,.378,1.369,.459,.122,237)
  for(let j=0;j<3;j++)towel(b,.192-.013*j,.148+j*.067,.252+.011*j,.408-.007*j,.07,.318-.013*j,j)
  // The pin and bolt are seen from inside only when the door travels.
  b.box(-.472,1.166,.436,.04,.056,.01,small(dull))
  screw(b,-.472,1.166,.441,.009,gilt)
}

export function innerLatch(b:Kit){
  b.group(0,0,-.021,pi,k=>{
    for(const h of [.298,1.524])for(let i=0;i<3;i++){
      k.box(0,h+i*.064,.001,.537,.033,.002,ink)
      k.box(0,h+.018+i*.064,.003,.552,.004,.006,small(dull))
    }
    k.box(.385,1.067,.016,.082,.245,.031,small(api.iron))
    for(const s of sides)screw(k,.385,1.066+s*.097,.032,.007,dull)
    k.cyl(.385,1.155,.038,.017,.021,small(brass),11,out)
    k.box(.424,1.155,.052,.096,.026,.008,small(steel))
    k.box(.375,.636,.017,.015,.651,.012,small(steel))
    for(const y of [.388,.883])k.box(.375,y,.017,.035,.022,.034,small(dull))
    const slip=graphic('pool:staff key',169,116,(g,w,h)=>{
      fill(g,'#d3c79c',0,0,w,h)
      type(g,'SPARE  KEY',w/2,22,19,'#464a3c',w-22,typeStyle)
      fill(g,'#724438',11,39,w-22,2)
      type(g,'RETURN TO',w/2,60,16,'#343d32',w-19)
      type(g,'FRONT DESK',w/2,86,19,'#343d32',w-19)
      stain(g,w,h,.27)
    })
    k.print(.196,1.214,.001,.186,.128,slip,[0,0,.107])
    for(const s of sides)k.box(.196+s*.062,1.276+s*.006,.0017,.032,.016,.0008,
      small({...api.manila,color:0xb4a369}),[0,0,s*.108])
  })
}

function goggles(k:Kit){
  // Soft paired cups. An elastic strap has lost its tension on the wet
  // slats. Raised lenses clear the return lip; the strap touches the seat.
  const blue=small({...api.blacktop,color:0x354955})
  for(const s of sides){
    const x=.037*s
    skin(k,[x,0,0],[[.065,.044,.019,0],[.067,.047,.017,.005],[.059,.039,.016,.011]],blue,up,4,false)
    skin(k,[x,0,0],[[.059,.039,.016,.01],[.048,.032,.015,.022],[.046,.031,.014,.024]],ink,up,4,false)
    skin(k,[x,0,0],[[.047,.03,.014,.022],[.045,.028,.014,.024],[.034,.027,.012,.026]],{...glass,color:0x6790a2},up,4,'last')
    k.box(x,.02,0,.044,.003,.024,small({...api.teal,color:0x325258}))
    k.box(.071*s,.013,0,.016,.009,.023,blue)
  }
  tube(k,[[-.017,.017,0],[0,.019,0],[.017,.017,0]],.004,blue,7)
  const path=new T.CatmullRomCurve3([
    [-.073,.013,0],[-.108,.006,.027],[-.096,.005,.062],[-.033,.006,.079],
    [.026,.006,.059],[.102,.005,.082],[.151,.006,.042],[.091,.014,.027],[.073,.013,0]
  ].map(v=>new T.Vector3(...v)))
  const g=new T.TubeGeometry(path,38,.004,6)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,.003+.61*p.getY(i))
  g.computeVertexNormals()
  k.mesh(g,0,0,0,blue)
  for(const x of [-.044,.044])k.print(x,.0007,0,.093,.057,contact,up,trace)
}

export function seating(b:Kit){
  const wood:Surface={mat:'wood',color:0xa27b54,rough:.409,bevel:.005,density:13}
  const puddle=graphic('pool:bench spots',220,102,(g,w,h)=>{
    const r=rng(1209)
    for(let i=0;i<67;i++){
      const x=r()*w,y=r()*h,a=r()**3
      g.beginPath();g.ellipse(x,y,.43+a*8.11,.61+a*4.32,.03,0,pi*2)
      g.fillStyle=r()<.81?'rgba(105,76,40,.51)':'rgba(198,169,127,.47)';g.fill()
    }
  })
  for(let i=0;i<3;i++)b.group(-1.89+i*2.9,0,11.66,0,f=>{
    f.block(0,.26,0,2.61,.52,.661,'changing-bench')
    for(const s of sides){
      const x=s*.957
      for(const q of sides){
        f.cyl(x,.008,q*.238,.056,.016,black)
        f.cyl(x,.025,q*.238,.049,.018,dull)
        f.cyl(x,.047,q*.238,.032,.028,dull)
        for(const a of sides)f.cyl(x+.041*a,.037,q*.238,.005,.008,zinc,6)
      }
      for(const q of sides){
        f.cyl(x,.23,q*.238,.024,.402,dull,12)
        f.rod(x,.285,.238*q,x,.427,.096*q,.014,small(dull))
      }
      f.box(x,.435,0,.075,.067,.619,dull)
      f.box(x,.459,0,.093,.019,.632,steel)
    }
    f.rod(-.957,.31,-.238,.957,.31,-.238,.017,dull)
    for(let j=0;j<5;j++){
      const z=(j-2)*.133
      const color=[0x9c714c,0xa47b55,0x926942,0xae7e55,0x9e7a51][(j+2*i)%5]
      f.box(0,.494,z,2.61,.051,.118,{...wood,color})
      for(const s of sides){
        const x=.957*s
        f.cyl(x,.52,z,.011,.002,ink,11)
        f.cyl(x,.521,z,.009,.002,small(dull),9)
        f.box(x,.5223,z,.014,.0008,.002,ink,.24+.451*j)
      }
    }
    if(i===2){
      f.group(-.412,.52,.119,-.134,goggles)
      for(const z of [.133,.266])f.print(-.366,.5206,z,.449,.111,puddle,up,{...trace,rough:.18})
      nicks(f,.122,.503,.326,.224,581,edge)
    }else if(i===0)towel(f,-.41,.522,.011,.471,.055,.341,0)
  })
}
