// A fixed inboard service launch. Units are floor-local metres.
// +X runs aft to stem, +Z to starboard. Keep the water and deck datums
// independent of the finger pier, which rides higher than the launch.
import * as T from 'three'
import {graphic, type, line, stain} from '../../../print'
import type {Kit,Surface,XYZ} from '../../shared/kit'
import {api as a,paint,pi,side,small,rng,along,out,tube,ring,round} from '../craft/shop'
import {oceanHeight as sea} from './apertures'
import {lens} from './fittings'
import {coil} from './breast-line'

export const berth={x:28.3,z:17.75,yaw:-.762,offset:[2.019,-2.602],count:6,beam:2.078,pier:2.312}
const zinc=paint('enamel',0x87928e,.46),pin=small(paint('steel',0xa7a59a,.47))
const topcoat=paint('paint',0xc4c0ac,.44),grey=paint('paint',0x837f70,.594)
const midnight=paint('enamel',0x26434c,.39),rail=small(paint('enamel',0xb2b7ad,.358))
const rubber=small(paint('rubber',0x191f21,.793)),oak=paint('wood',0x8d6f4f,.68)
const red=paint('enamel',0xb34627,.41),hemp=small(paint('fabric',0x918678,.741))
const grip=paint('rubber',0x32302b,.642),glazing=paint('glass',0x759196,.144)
const blue=paint('enamel',0x34484c,.49),ink=small(a.rim)
const transom=-4.41,deck=-.931
// Width at the gunwale, and rise of the sheer forward. The outer paint
// strake, chamfer, cap, inside lining and the teak floor share these stations.
export const stations=[
  [transom,.805,-.705],[-4.277,.916,-.736],[-3.66,.988,-.753],
  [-3.17,1.003,-.766],[-2.42,1.022,-.772],[-1.75,1.039,-.781],
  [-.654,1.039,-.786],[.689,1.038,-.759],[1.689,1.024,-.716],
  [2.431,.97,-.67],[3.226,.792,-.614],[3.721,.579,-.571],
  [4.153,.374,-.518],[4.485,.161,-.451],[4.693,.032,-.399]
]
// Each row runs along the vessel. The bottom tapers in at the chine and
// both ends rake back into the water. All paint seams share edge vertices.
type Row=[number,number,number] // height or offset below sheer, width factor, value
// Fractions above -660 mm follow the sheer. Deeper rows have absolute heights.
const fromSheer=(v:number)=>v>-.66
const rake=(u:number,depth:number)=>Math.max(0,depth)*(.067*Math.max(0,-u-3.71)-.113*Math.max(0,u-2.198))
function panel(b:Kit,m:Surface,rows:Row[],salt=false){
  const random=rng(Math.abs(Math.round(rows[0][0]*98343)))
  const skin=(i:number,j:number,d:number):XYZ=>{
    const [u,z,high]=stations[i],[v,w]=rows[j]
    const y=fromSheer(v)?high+v:v
    const taper=rake(u,high-y)
    const inner=(v>-.07||v===deck-.012)?Math.max(0,.996-w):0
    const rim=inner*(i===0?.73:i===stations.length-1?-.86:0)
    return [u+taper+rim,y,z*d*w]
  }
  for(const s of side){
    const pos:number[]=[],col:number[]=[],uv:number[]=[],index:number[]=[]
    const count=rows.length
    for(let i=0;i<stations.length;i++)for(let j=0;j<count;j++){
      const v=skin(i,j,s),age=(.85+.15*random())*rows[j][2]
      const wet=salt?1-Math.max(0,Math.min(1,(v[1]-sea)*5)):0
      pos.push(...v)
      col.push(age*(1-wet*.447),age*(1-wet*.228),age*(1-wet*.25))
      uv.push(i/(stations.length-1),j/(count-1))
      if(!j||!i)continue
      const q=i*count+j,p=q-count
      if(s>0)index.push(p-1,q-1,q,p-1,q,p)
      else index.push(p-1,p,q,p-1,q,q-1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index);g.computeVertexNormals()
    b.mesh(g,0,0,0,{...m,density:8})
  }
  // Raked transom and forward stem closure.
  for(const s of side){
    const pos:number[]=[],uv:number[]=[],ix:number[]=[]
    for(let j=0;j<rows.length;j++){
      for(const d of side){
        pos.push(...skin(s<0?0:stations.length-1,j,d))
        uv.push((d+1)/2,j/(rows.length-1))
      }
      const q=2*j
      if(j)ix.push(q-2,q-1,q+1,q-2,q+1,q)
    }
    if(s>0)ix.reverse()
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(ix);g.computeVertexNormals()
    b.mesh(g,0,0,0,{...m,density:8})
  }
}
function hull(b:Kit){
  panel(b,midnight,[[sea-.38,.594,.56],[sea-.038,.759,.457],[sea+.062,.835,.624],
    [sea+.187,.883,.897],[-.289,.966,1]],true)
  panel(b,topcoat,[[-.289,.966,.783],[-.218,.975,.86],[-.103,.993,.926],[-.037,1,.961],[0,.996,1]])
  // The gunwale ends above the inside deck on every frame.
  panel(b,zinc,[[0,.996,.97],[.012,.969,1],[.002,.914,.916],[-.009,.908,.82]])
  panel(b,grey,[[-.009,.908,.91],[deck-.012,.88,.714]])
  // Take the deck line between the inner and outer skin at its own
  // elevation. Projecting the gunwale vertically breaks through the bow.
  const outline=stations.map(([x,z,h],i)=>{
    const inset=i===0?.074:i===stations.length-1?-.084:0
    return new T.Vector2(x+rake(x,h-deck)+inset,z*.898)
  })
  const deckPlan=new T.Shape([...outline,...[...outline].reverse().map(p=>new T.Vector2(p.x,-p.y))])
  // ShapeGeometry faces +Z, which maps to the upward deck normal.
  const g=new T.ShapeGeometry(deckPlan)
  g.deleteAttribute('uv');g.userData.lightFace=4
  b.mesh(g,0,deck,0,{...oak,density:9},[-pi/2,0,0])
  for(const s of side){
    const points:XYZ[]=stations.map(([x,z,h])=>[x-.007*(x>4?1:0),h-.201,s*z*.997])
    tube(b,points,.048,rubber,22,7)
    // An interrupted lifeline leaves a boarding gap at starboard.
    const aft:XYZ[]=[],bow:XYZ[]=[]
    for(const i of [0,2,3,5,7,8,9,11,13,14]){
      const [x,z,h]=stations[i]
      const y=h+.539
      const u=x+(i?i===14?-.041:0:.044),v=s*z*.968
      b.cyl(u,h+.038,v,.048,.056,zinc,8)
      b.cyl(u,h+.282,v,.019,.523,rail,7)
      const segment=i<=5?aft:bow
      segment.push([u,y,v])
    }
    if(s>0){
      tube(b,aft,.021,rail,9,6);tube(b,bow,.021,rail,13,6)
    }else tube(b,[...aft,...bow],.021,rail,23,6)
  }
  b.rod(-4.366,-.166,-.78,-4.366,-.166,.254,.022,rail,8)
  b.rod(-4.366,-.483,-.78,-4.366,-.483,.254,.017,rail,7)
  b.rod(-4.408,-.906,-.807,-4.408,-.906,.807,.047,rubber,8)
  // Transom access ladder, with a submerged last rung. Both rails
  // curve back to separate mounting shoes on the gunwale.
  for(const z of [.254,.684]){
    tube(b,[[-4.369,-.656,z],[-4.369,-.172,z],[-4.462,-.107,z],[-4.548,-.197,z],[-4.548,-.73,z]],.022,rail,15,7)
    b.cyl(-4.548,-1.424,z,.024,1.419,rail,8)
    b.cyl(-4.369,-.681,z,.043,.062,zinc,8)
    for(const y of [-.827,-1.486]){
      b.rod(-4.548,y,z,-4.365,y,z,.021,rail,7)
      b.cyl(-4.404,y,z,.052,.057,zinc,8,along)
    }
  }
  for(let i=0;i<5;i++){
    const y=-.631-i*.321
    b.box(-4.548,y,.469,.079,.035,.431,rail)
    b.box(-4.548,y+.019,.469,.071,.006,.393,rubber)
  }
  // The whole outer face is vitreous enamel. A separate sheet one
  // millimetre in front of the backing shimmers at the oblique arches.
  const name=graphic('00:service-launch',239,58,(g,w,h)=>{
    const r=rng(15683)
    g.fillStyle='#cecbb4';g.fillRect(0,0,w,h)
    type(g,'PORT ALDER',w*.5,h*.51,34,'#26373e',184,'bold serif')
    line(g,'#495757',1,12,6,226,6)
    line(g,'#495757',1,12,h-6,226,h-6)
    for(const x of [14,225])for(let j=0;j<9;j++){
      g.globalAlpha=.12+r()*.18
      const a=x+4*(r()-.5)
      line(g,'#663423',.43+r(),a,29,a+r(),31+r()**2*24)
    }
    g.globalAlpha=1
    stain(g,w,h,.113)
  })
  const plate=new T.BoxGeometry(.894,.226,.048)
  const {normal,uv}=plate.attributes
  for(let i=0;i<uv.count;i++)if(normal.getZ(i)<.999)uv.setXY(i,.031,.87)
  b.mesh(plate,-4.404,-1.217,-.196,{...topcoat,color:0xffffff,mark:name},-pi/2)
  for(const z of [-.591,.199])b.cyl(-4.437,-1.217,z,.016,.025,pin,7,along)
}

function wheelhouse(k:Kit){
  // The engine casing carries the helm, with an offset slider in the aft
  // bulkhead. All windows are open through real seals and glazed with panes.
  k.box(-.72,-.875,0,2.486,.118,1.651,grey)
  k.box(-.72,-.786,0,2.167,.062,1.459,grip)
  for(const d of side){
    k.box(-.72,-.491,d*.774,2.451,.896,.085,topcoat)
    k.box(-.72,-.081,d*.815,2.494,.094,.074,blue)
    k.box(-.72,.861,d*.774,2.446,.143,.085,topcoat)
    k.box(-.72,.778,d*.792,2.444,.039,.103,rubber)
    k.box(-.72,-.041,d*.792,2.443,.039,.103,rubber)
    for(let i=0;i<=3;i++){
      const x=-1.914+i*.796
      k.box(x,.375,d*.782,.083,.836,.104,topcoat)
      k.box(x,.374,d*.728,.097,.81,.021,ink)
      if(i<3)k.box(x+.398,.37,d*.782,.725,.82,.008,glazing)
    }
    for(const h of [.117,.61])k.rod(-.315,h,d*.873,.421,h,d*.873,.014,pin,7)
    for(const x of [-.315,.421]){
      k.rod(x,.118,d*.873,x,.611,d*.873,.014,pin,7)
      for(const y of [.118,.611])k.cyl(x,y,d*.849,.018,.065,pin,7,out)
    }
  }
  k.box(.469,-.504,0,.092,.866,1.56,topcoat)
  k.box(.476,.863,0,.088,.145,1.551,topcoat)
  k.box(.478,.353,0,.066,.856,.059,blue)
  for(const d of side){
    k.box(.478,.353,d*.391,.011,.866,.757,glazing)
    k.box(.496,-.044,d*.393,.132,.096,.785,blue)
    k.rod(.551,-.039,d*.349,.559,.412,d*.583,.014,ink,6)
    k.rod(.561,.094,d*.583,.561,.687,d*.583,.015,ink,6)
  }
  const aft=-1.902
  k.box(aft,-.511,-.415,.087,.853,.768,topcoat)
  k.box(aft,.866,-.415,.087,.148,.771,topcoat)
  k.box(aft,.326,-.037,.086,.95,.075,topcoat)
  k.box(aft,.35,-.398,.008,.949,.664,glazing)
  for(const y of [.778,-.065])k.box(aft-.028,y,-.408,.075,.053,.683,rubber)
  // A closed sliding panel with a recessed window and exterior pull.
  for(const z of [.029,.689]){
    k.box(aft-.069,.034,z,.086,1.782,.077,blue)
    k.box(aft-.125,.411,z,.037,.788,.031,ink)
  }
  k.box(aft-.071,.823,.357,.083,.192,.661,blue)
  k.box(aft-.071,-.423,.357,.083,.808,.663,blue)
  k.box(aft-.087,.361,.355,.009,.764,.605,glazing)
  k.box(aft-.109,.872,.36,.144,.068,.973,rail)
  k.box(aft-.114,-.815,.356,.123,.075,.947,zinc)
  for(const y of [-.148,-.386])k.cyl(aft-.148,y,.614,.019,.098,pin,8,along)
  k.cyl(aft-.198,-.267,.614,.017,.247,pin,8)
  for(let i=0;i<5;i++)k.box(aft-.114,-.653+.053*i,.343,.043,.023,.344,zinc)
  // Roof, visor, cabin lamp and illuminated console, visible through
  // both glazed aft openings. No luminous substitute for a window.
  k.box(-.784,.962,0,2.849,.099,1.951,blue)
  k.box(-.784,1.046,0,2.858,.072,1.968,round(zinc,.034))
  k.box(-.764,1.092,0,2.349,.022,1.48,topcoat)
  k.box(-.517,.86,0,.518,.109,.196,grey)
  k.box(-.517,.793,0,.428,.032,.119,lens(0xffd898,1.78))
  k.light({x:-.517,y:.776,z:0,d:.119,w:.428,id:'launch:overhead',circuit:9,power:.092,color:0xffc888})
  k.box(.232,-.392,0,.393,.765,1.404,oak)
  k.box(.196,.039,0,.454,.092,1.445,blue)
  k.box(.251,.154,.321,.216,.171,.515,grip,[0,0,-.21])
  k.box(.134,.171,.321,.025,.106,.303,lens(0xc98049,.144),[0,0,-.21])
  k.box(.295,.179,-.367,.237,.211,.41,grey)
  k.box(.169,.183,-.367,.021,.139,.334,blue)
  k.cyl(-.072,.03,.292,.043,.384,rail,10,[0,0,pi*.28])
  ring(k,[-.201,.137,.292],.176,.016,ink,[0,pi/2,0],18)
  for(const d of side)k.rod(-.201,.137,.292,-.201,.137,.292+d*.164,.011,pin)
  k.cyl(-.796,-.524,.286,.061,.542,pin,8)
  k.box(-.79,-.244,.284,.448,.109,.474,grip)
  k.box(-1.006,-.041,.28,.102,.46,.473,grip,[0,0,.11])
  k.box(-1.251,-.553,-.454,.962,.495,.484,oak)
  k.box(-1.249,-.282,-.454,.984,.061,.51,grey)
  for(const z of [-.542,.523]){
    k.box(-2.008,.926,z,.133,.098,.118,blue)
    k.rod(-2.039,.934,z,-2.485,.852,z,.019,rail)
  }
  k.box(-2.369,.903,0,.518,.044,1.789,blue,[0,0,.104])
  k.box(-2.565,.809,0,.097,.114,.336,zinc,[0,0,.104])
  k.box(-2.567,.747,0,.066,.018,.297,lens(0xffd396,.741))
  k.light({x:-2.567,y:.736,z:0,d:.291,w:.064,id:'launch:aft',circuit:9,power:.032,color:0xffc684})
}

function signals(k:Kit){
  // Separate black housings shield the navigation lights from the helm.
  for(const d of side){
    k.box(-1.762,1.121,d*.829,.409,.081,.275,blue)
    k.box(-1.762,1.216,d*.721,.357,.177,.044,grip)
    k.cyl(-1.802,1.214,d*.847,.083,.114,lens(d>0?0x65e7b5:0xff5e32,d>0?.859:1.202),10)
    k.cyl(-1.802,1.298,d*.847,.091,.056,ink,10)
  }
  const x=-.432
  k.box(x,1.133,0,.536,.076,.369,rail)
  k.cyl(x,1.216,0,.102,.103,blue,9)
  k.cyl(x,1.939,0,.06,1.408,zinc,10)
  for(const t of side){
    k.rod(x,1.806,0,x,1.142,t*.638,.029,rail,7)
    k.box(x,1.132,.647*t,.135,.069,.109,zinc)
    k.rod(x,2.257,0,x,2.427,t*.521,.022,zinc,6)
  }
  k.box(x,2.438,0,.083,.054,1.403,zinc)
  k.cyl(x,2.671,0,.106,.087,blue,10)
  k.cyl(x,2.788,0,.094,.15,lens(0xffe5b1,.934),12)
  k.cyl(x,2.891,0,.113,.057,ink,10)
  k.cyl(x,2.501,.617,.042,.102,rail,8)
  k.cyl(x,2.993,.617,.013,.89,rail,6)
  k.cyl(x,2.661,-.54,.021,.453,rail,6)
  // Radar dome, a drain, the utility light and cap on the stack.
  k.cyl(.132,1.173,.043,.083,.165,blue,8)
  k.cyl(.132,1.302,.043,.239,.159,zinc,16)
  k.cyl(.132,1.325,.043,.241,.024,blue,16)
  k.cyl(.132,1.39,.043,.217,.035,topcoat,16)
  k.cyl(-1.556,1.169,-.417,.179,.182,ink,10)
  k.cyl(-1.556,1.394,-.417,.126,.334,blue,10)
  k.cyl(-1.556,1.548,-.417,.138,.068,rail,10)
  k.rod(-1.556,1.568,-.417,-1.63,1.759,-.417,.036,rail,8)
  k.cyl(-1.636,1.767,-.417,.193,.037,ink,11)
  k.box(.897,-.717,0,.711,.46,.972,grey)
  k.box(.9,-.446,0,.8,.091,1.044,rail)
  k.box(.9,-.371,0,.65,.074,.807,grip)
  for(const z of [-.226,.226]){
    k.rod(1.984,-.868,z,1.984,-.451,z,.046,rail)
    k.cyl(1.984,-.88,z,.173,.123,midnight,11)
  }
}
function aft(k:Kit){
  // Deliberately leave the gap in the rail free. The life ring hangs
  // from two bent clips above the low rear bench.
  k.box(-3.973,-.752,-.011,.441,.361,1.352,grey)
  k.box(-3.968,-.552,-.011,.456,.053,1.397,oak)
  for(const z of [-.386,.368])k.box(-3.735,-.684,z,.031,.132,.054,pin)
  k.box(-2.866,-.713,-.601,.868,.456,.514,blue)
  k.box(-2.866,-.461,-.601,.883,.054,.531,topcoat)
  coil(k,-2.874,-.434,-.61,.185)
  const x=-4.453,y=-.419,z=-.325
  for(const s of side){
    const v=z+s*.158
    tube(k,[[x-.051,y+.171,v],[x-.019,y+.261,v],[x+.092,y+.272,v],[x+.109,y+.224,v]],.016,rail,7,6)
    k.cyl(-4.366,-.404,v,.014,.482,pin,7)
    k.box(-4.366,-.645,v,.079,.134,.061,blue)
  }
  ring(k,[x,y,z],.244,.055,red,[0,pi/2,0],29)
  for(let j=0;j<4;j++){
    const t=pi*(j*.5+.25)
    const g=new T.TorusGeometry(.244,.057,7,3,.306)
    g.rotateZ(t-.153)
    k.mesh(g,x,y,z,small(topcoat),[0,pi/2,0])
  }
  const sling:XYZ[]=[]
  for(let i=0;i<=40;i++){
    const t=i*pi/20,r=.32+.038*Math.cos(4*t)
    sling.push([x-.003,y+r*Math.sin(t),z-r*Math.cos(t)])
  }
  tube(k,sling,.009,hemp,40,5)
}

function moor(k:Kit){
  const first=berth.offset[0],outboard=berth.offset[1]
  // Bow and stern lines rise from the launch, bend clear of the edge
  // timber and turn around the corresponding pile heads.
  for(const [i,post] of [[3,-4.05],[11,6.75]]){
    const [u,width,h]=stations[i]
    const x=post-first,z=-1.017-outboard
    const deckY=h+.014
    const X=u+(i===3?-.176:.139),Z=width*.973
    k.box(X,deckY,Z,.174,.038,.115,zinc)
    k.cyl(X,deckY+.091,Z,.032,.154,pin,8)
    k.cyl(X,deckY+.156,Z,.061,.043,zinc,8)
    // Meet the timber tangentially. Along the loaded span the hanging
    // weight lowers the line below the straight chord, before it turns
    // around the pile head. These are points on one continuous rope.
    const r=.1486,dx=x-X,dz=z-Z,d=Math.hypot(dx,dz)
    const a=Math.atan2(dz,dx)-Math.sign(dx)*Math.acos(-r/d)
    const ax=x+r*Math.cos(a),az=z+r*Math.sin(a)
    const y0=deckY+.066,y1=-.052
    const rope:XYZ[]=[]
    for(let j=0;j<8;j++){
      const t=j/8
      rope.push([X+(ax-X)*t,y0+(y1-y0)*t-.259*t*(1-t),Z+(az-Z)*t])
    }
    for(let j=0;j<=31;j++){
      const b=a+Math.sign(dx)*j*.346
      rope.push([x+r*Math.cos(b),y1+j*.00281,z+r*Math.sin(b)])
    }
    tube(k,rope,.022,hemp,77,6)
  }
  // Two inflated fenders. The end eyes and knots are tethered to the
  // gunwale or the stanchion foot. No part extends into the walkway.
  for(const i of [5,8]){
    const [x,w,h]=stations[i],z=1.24
    k.cyl(x,-1.208,z,.166,.502,topcoat,12)
    for(const d of side){
      k.ball(x,-1.208+d*.243,z,.165,topcoat,10)
      k.cyl(x,-1.208+d*.346,z,.122,.104,midnight,9)
      k.cyl(x,-1.208+d*.413,z,.043,.049,rail,7)
    }
    tube(k,[[x,-.782,z],[x,h+.061,z-.026],[x,h+.114,.97*w],[x+.024,h+.074,.95*w]],.017,hemp,6,6)
  }
}
export function launch(k:Kit){
  hull(k)
  wheelhouse(k)
  signals(k)
  aft(k)
  moor(k)
}
