import { type Joinery, type V, k, TAU } from '../../../../galleria/kit.ts'
import { obstacle, type Survey } from '../../../shared/space.ts'
import { turned } from '../barrel.ts'
import { cable,rounded } from '../../concourse/hardware.ts'
import { sides, slab, iron, oxide, brass, walnut } from './terraces.ts'
import { axle,pack,spindle,transport } from './stock.ts'

const machine=0x62726d, graphite=0x353939, rubber=0x262524, alloy=0x959285, metallic=0x888478

// Film travels down the aft side of the front spool and comes up on
// the near side of the rear spool. Both hubs rotate about positive X.
// A shorter focus barrel moves the pair towards the port, keeping the
// lens on its surveyed axis. The louvres leave 724 mm to the wall
// finish, with 700 mm usable between the two collision envelopes.
const carriage=-.267
export const rollerMounts = sides.flatMap((side,bank)=>[true,false].map(feed=>({
  x:1.448*side, y:axle, z:carriage+(feed?-8.472:-7.838), bank, feed,
})))

export function drawRoller(g:Joinery,feed:boolean) {
  const r=pack(feed)
  const disk=(x:number,depth:number,radius:number,c:number,mat:number,n=24)=>{
    g.rod([x-depth/2,0,0],[x+depth/2,0,0],radius,c,mat,n,radius,true,true)
  }
  // The film pack is 35 mm wide. Both stamped flanges are pierced
  // right through to the pack and have a rolled outer lip.
  const uv=g.card('a2:windings',192,192)
  const image=(a:number,t:number)=>[
    uv[0]+(uv[2]-uv[0])*(.5+t*.498*Math.sin(a)),
    uv[5]+(uv[1]-uv[5])*(.5+.498*Math.cos(a))
  ]
  // Circumscribe the pack so that the running stock always meets its
  // surface, even when the tangent is halfway between two vertices.
  const outerRoll=r/Math.cos(Math.PI/60)
  g.rod([-.0175,0,0],[.0175,0,0],outerRoll,0x452d25,k.vinyl,60,outerRoll,false,true)
  disk(0,.046,.078,graphite,k.enamel)
  disk(0,.066,.056,0x808889,k.steel,16)
  disk(0,.076,.029,oxide,k.brass,9)
  function radial(x:number,radius:number,a:number):V {
    return [x,radius*Math.cos(a),radius*Math.sin(a)]
  }
  for(const t of sides) {
    for(let i=0;i<60;i++) {
      const angle=i*TAU/60, next=(i+1)*TAU/60
      const u=t>0?angle:next,v=t>0?next:angle
      const tick=radial(t*.0175,outerRoll,u)
      g.panel([t*.0175,0,0],tick,tick,radial(t*.0175,outerRoll,v),0xffffff,k.print,undefined,
        [(uv[0]+uv[2])/2,(uv[1]+uv[5])/2,...image(u,t),...image(u,t),...image(v,t)])
    }
    const outer=t*.027,inner=t*.019
    for(let q=0;q<36;q++) {
      const a=TAU*q/36,b=TAU*(q+1)/36
      const edge=(r:number,l:number,c:number,mat:number,lip=outer) => {
        for(const x of [inner,outer]) {
          const end=x===outer?lip:x
          const A=radial(x,r,a),B=radial(end,l,a),C=radial(end,l,b),D=radial(x,r,b)
          if((x===outer)===(t>0)) g.panel(A,B,C,D,c,mat)
          else g.panel(A,D,C,B,c,mat)
        }
      }
      edge(.054,.091,0x777f7e,k.steel)
      edge(.237,.263,0x767c7c,k.steel)
      edge(.263,.274,q%9===2?0x81827c:0xa4a7a1,k.steel,t*.031)
      const cheek=(angle:number,sign:number)=>{
        const A=radial(inner,.091,angle),B=radial(inner,.237,angle)
        const C=radial(outer,.237,angle),D=radial(outer,.091,angle)
        if(t*sign>0)g.panel(A,B,C,D,graphite,k.steel)
        else g.panel(A,D,C,B,graphite,k.steel)
      }
      if(q%6<2) {
        edge(.091,.237,0x858d8a,k.steel)
        if(q%6===0)cheek(a,1)
        else cheek(b,-1)
      }
      for(const r1 of [.237,.274]) {
        const A=radial(inner,r1,a),B=radial(inner,r1,b)
        const lip=r1===.274?t*.031:outer
        const C=radial(lip,r1,b),D=radial(lip,r1,a)
        if((r1===.274)===(t>0))g.panel(A,B,C,D,0x525b5c,k.steel)
        else g.panel(A,D,C,B,alloy,k.steel)
      }
    }
    for (let i=0; i<6; i++) {
      const centre=(i+1/6)*TAU/6
      g.rod(radial(outer,.105,centre),radial(outer,.227,centre),.006,0x565856,k.steel,5,.004)
      g.rod(radial(outer,.068,centre),radial(t*.032,.068,centre),.006,iron,k.steel,6,.005,true)
    }
    // Length mark on the head of the first spoke.
    const color=feed?0xcc6b46:0xc4bd8f
    for(let i=0;i<2;i++) {
      const u=i*.14, v=(i+1)*.14,x=t*.0277
      const u0=t>0?u:v, v0=t>0?v:u
      g.panel(radial(x,.241,u0),radial(x,.262,u0),radial(x,.262,v0),radial(x,.241,v0),color,k.paint)
    }
  }
}

function projector(g:Joinery,bank:number) {
  // Cast pedestal with four levelling feet. The shaft, the ignition
  // panel and the air intake are all accessible from the operator side.
  for(const t of sides) for(const q of sides) {
    const x=t*.262,z=-8.114+q*.277
    g.rod([x,slab,z],[x,1.679,z],.056,rubber,k.rubber,10,.048,false,true)
    g.rod([x,1.679,z],[x,1.726,z],.021,alloy,k.steel,6,.021,false,true)
  }
  g.box(0,1.754,-8.114,.703,.094,.726,graphite,k.enamel)
  g.box(0,2.328,-8.114,.574,1.054,.609,machine,k.enamel)
  g.box(0,2.867,-8.114,.601,.059,.628,graphite,k.enamel)
  rounded(g,0,2.924,-8.141,.656,.064,.796,.026,machine,k.enamel,.006)
  for(const t of sides) {
    g.place(t*.287,2.341,-8.114,t*Math.PI/2,()=>{
      g.box(0,0,.004,.521,.973,.018,graphite,k.enamel)
      g.box(0,0,.017,.507,.952,.017,machine,k.enamel)
      g.box(0,.279,.034,.369,.264,.034,graphite,k.enamel)
      g.sign('a2:machine',0,.344,.053,.296,.093,256,80,k.print)
      for(let i=0;i<11;i++) {
        const y=-.374+i*.023
        g.front(0,y,.0265,.347,.014,rubber,k.paint)
        g.box(0,y+.008,.03,.349,.009,.014,metallic,k.steel)
      }
      for (const q of sides) {
        const cap=q>0?0xa43f31:0x529171
        g.place(.11*q,.22,0,0,()=>turned(g,18,[
          [.049,.038],[.083,.034,rubber,k.rubber],[.083,.026,rubber,k.rubber],
          [.087,.025,cap,k.enamel],[.087,0,cap,k.enamel]
        ]))
        g.rod([.213*q,.034,.027],[.213*q,.034,.042],.016,alloy,k.steel,8,.016,true)
        g.front(.213*q,.034,.043,.023,.004,iron,k.paint)
        for (const v of sides) g.place(.222*q,.427*v,0,0,()=>turned(g,6,[
          [.025,.008],[.032,.008,alloy,k.steel],[.032,0,alloy,k.steel]]))
      }
      g.sign('a2:warning',0,-.032,.027,.205,.119,170,96,k.print)
    })
  }
  rounded(g,0,3.12,-8.194,.466,.332,.641,.014,graphite,k.enamel,.006)
  rounded(g,0,3.126,-7.715,.449,.33,.282,.017,machine,k.enamel,.006)
  g.box(0,3.111,-7.869,.413,.291,.059,metallic,k.steel)
  g.box(0,3.041,-7.791,.378,.177,.16,graphite,k.steel)
  g.box(0,3.033,-8.256,.51,.135,.482,iron,k.enamel)
  transport(g)
  g.front(0,3.14,-7.573,.294,.122,graphite,k.steel)
  for(let i=0;i<6;i++)g.box(0,3.096+i*.018,-7.566,.241,.009,.018,metallic,k.steel)
  // A bellows hood, focus rings and recessed glass. Keep the metal rim
  // 6 mm behind the light origin (-8.960) on the front of the objective.
  const barrel=[
    [8.491,.148],[8.542,.145,graphite,k.enamel],[8.542,.115,graphite,k.enamel]
  ]
  for(let j=0;j<4;j++){
    const z=8.547+j*.014
    barrel.push([z,.115,rubber,k.rubber],[z+.001,.124,iron,k.steel],
      [z+.006,.124,iron,k.steel],[z+.007,.115,iron,k.steel])
  }
  barrel.push([8.606,.115,rubber,k.rubber],[8.606,.121,brass,k.brass],
    [8.621,.121,brass,k.brass],[8.621,.129,graphite,k.enamel],[8.674,.144,graphite,k.enamel],
    [8.674,.148,alloy,k.steel],[8.683,.148,alloy,k.steel],[8.683,.127,alloy,k.steel],
    [8.685,.127,0x19302f,k.mirror],[8.685,0,0x19302f,k.mirror])
  g.place(0,3.219,0,Math.PI,()=>{
    turned(g,24,barrel)
    turned(g,24,[[8.685,.102],[8.687,.102,0x7bb9bd,k.glass],[8.687,0,0x7bb9bd,k.glass]])
  })
  for(const t of sides) {
    const z=-8.155+.317*t
    // The spindle stays put while the reel runs on its bushing. A
    // spring-loaded cross pin captures the thrust washer at the end.
    g.rod([-.101,axle,z],[.04,axle,z],.014,oxide,k.brass,8,.014,true)
    spindle(g,axle,z,[
      [.0385,.014],[.0385,.043,graphite],[.043,.042,graphite],[.043,.037,alloy],
      [.051,.03,alloy],[.051,.023,alloy],[.066,.023,oxide],[.066,.014,oxide],
      [.085,.014,brass],[.087,.011,iron],[.087,0,iron]
    ],12)
    g.rod([.074,axle-.023,z-.031],[.074,axle+.023,z+.031],.0065,alloy,k.stainless,8,.0065,true)
    g.rod([.074,axle+.017,z+.023],[.074,axle+.027,z+.036],.01,graphite,k.enamel,8,.01,true)
    g.place(.0875,axle,z,Math.PI/2,()=>g.front(0,0,0,.016,.003,metallic,k.steel))
    g.rod([-.076,3.254,z-.112],[-.076,axle,z],.032,machine,k.enamel,7)
    g.rod([-.076,3.254,z+.128],[-.076,axle,z],.026,graphite,k.enamel,7)
    g.rod([-.068,axle,z],[-.041,axle,z],.056,alloy,k.steel,9,.047,true)
    g.place(t*.225,3.126,-7.718,t*Math.PI/2,()=>{
      g.box(0,0,.005,.223,.268,.014,graphite,k.enamel)
      for(let i=0;i<8;i++){
        const y=.09-i*.021
        g.front(0,y,.013,.174,.012,rubber,k.paint)
        g.box(0,y+.005,.016,.18,.009,.015,metallic,k.steel)
      }
      for(const j of sides)for(const q of sides)
        g.place(q*.093,j*.113,0,0,()=>turned(g,6,[
          [.011,.007],[.018,.007,alloy,k.steel],[.018,0,alloy,k.steel]]))
    })
  }
  g.place(0,3.154,-8.315,Math.PI/2,()=>turned(g,32,[
    [.226,.107],[.264,.099,alloy,k.steel],[.264,.071,alloy,k.steel],
    [.289,.079,rubber,k.rubber],[.289,.042,rubber,k.rubber],
    [.295,.041,brass,k.brass],[.295,0,brass,k.brass]
  ]))
  g.place(.234,3.178,-8.026,Math.PI/2,()=>g.sign('a2:bank:'+bank,0,0,.001,.211,.102,168,80,k.print))
  for (let i=0;i<24;i++) {
    const a=i*TAU/24
    g.rod([.268,3.154+.073*Math.cos(a),-8.315+.073*Math.sin(a)],
      [.289,3.154+.078*Math.cos(a),-8.315+.078*Math.sin(a)],.003,metallic,k.steel,4)
  }
  // Locking lever, lens index plate, film-speed chart and brass oiler.
  g.rod([.282,3.154,-8.315],[.319,3.103,-8.316],.009,oxide,k.brass,7)
  g.rod([.316,3.108,-8.316],[.349,3.098,-8.316],.015,rubber,k.rubber,9,.012,true)
  g.box(.257,3.032,-8.259,.016,.086,.407,graphite,k.enamel)
  g.place(.266,3.033,-8.259,Math.PI/2,()=>g.sign('a2:timing',0,0,.001,.37,.061,308,52,k.print))
  g.lathe(.178,-8.342,[[3.286,.032],[3.319,.031],[3.325,.018],[3.344,.013],[3.345,0]],oxide,k.brass,9)
  for (const t of sides) {
    const x=.19*t
    g.rod([x,3.28,-8.013],[x,3.308,-8.013],.013,alloy,k.steel,6,.012,true)
    g.rod([x,3.28,-8.447],[x,3.308,-8.447],.013,alloy,k.steel,6,.012,true)
  }
  // The vent rises alongside the take-up reel, not through its sweep.
  // Power is fed through the raised floor, clear of the working aisle.
  g.box(-.258,3.154,-7.751,.149,.229,.219,graphite,k.steel)
  g.rod([-.269,3.243,-7.751],[-.269,4.84,-7.751],.082,alloy,k.steel,28,.082,false,true)
  for(const y of [3.616,4.21,4.697]) {
    g.rod([-.269,y,-7.751],[-.269,y+.042,-7.751],.089,graphite,k.steel,20,.089,true,true)
  }
  g.box(0,2.293,-7.765,.376,.467,.121,0x8b8b7f,k.enamel)
  g.box(0,2.293,-7.697,.341,.428,.016,iron,k.steel)
  cable(g,[[-.142,2.219,-7.701],[-.171,2.129,-7.648],[-.136,1.924,-7.639],
    [-.054,1.815,-7.651],[.046,1.772,-7.676],[.119,1.649,-7.685]],.021,rubber,k.rubber,7)
}

// A shielded service lamp for threading film and reading the speed dial.
// The ceiling rose supports a rigid conduit, leaving the entire film
// path and the lane behind the operator clear. The diffuser sits inside
// the turned rim so the light cannot glance across the shutter port.
function serviceLamp(g:Joinery) {
  g.rod([0,4.802,0],[0,4.838,0],.074,graphite,k.enamel,12,.077,true)
  for(const t of sides)g.rod([t*.051,4.795,0],[t*.051,4.802,0],.007,alloy,k.steel,6,.007,true)
  g.rod([0,4.268,0],[0,4.802,0],.013,metallic,k.steel,8)
  g.lathe(0,0,[[4.129,.14],[4.142,.139],[4.211,.095],
    [4.237,.057],[4.24,.032],[4.277,.032],[4.28,.012]],machine,k.enamel,16)
  g.lathe(0,0,[[4.135,.112],[4.122,.127],[4.122,.136],[4.129,.14]],alloy,k.steel,16)
  g.rod([0,4.135,0],[0,4.142,0],.114,0xffd69a,k.bulb,16,.113,true)
  g.lamp(0,4.128,0,0xffdfb2,.63,.107,1)
}

// Plaster facing the work lights. Cut both ports out of one receiver:
// separate light maps on the seven rectangles leave visible seams at the
// lintels. The unused texels in each opening have no triangles in the BVH.
function portWall(g:Joinery,z:number) {
  const plaster=0x6b6761, width=7.93, height=3.188, base=1.65
  const centres=sides.map(side=>side*1.442)
  const piers=[[0,3.244,1.73,height],...sides.map(s=>[s*2.992,3.244,1.946,height])]
  const rails=centres.flatMap(x=>[[x,2.297,1.154,1.294],[x,4.402,1.154,.872]])
  const pieces=piers.concat(rails)
  // Mask the inner face of each solid return. Keep the theatre-facing
  // surface, actual reveals and both optical paths intact.
  for(const [x,y,w,h] of pieces)g.box(x,y,z,w,h,.154,plaster,k.render,62)
  const face=z+.077,q=g.q
  // 160 × 65 fits the unused end of an existing atlas row.
  g.detail(20,()=>g.front(0,base+height/2,face,width,height,plaster,k.render))
  const [u,v,,,right,top]=q.light.slice(-8)
  const previous=g.dynamic
  g.dynamic=true // further faces share this chart
  for(const [i,[x,y,w,h]] of pieces.entries()){
    if(i)g.front(x,y,face,w,h,plaster,k.render)
    for(let j=0;j<4;j++){
      const a=x+(j===1||j===2?w:-w)/2,b=y+(j<2?-h:h)/2
      const p=q.pos.length-12+3*j,t=q.light.length-8+2*j
      if(!i){
        // The first quad is the full chart cropped to the central pier.
        const point=g.here(a,b,face)
        for(let axis=0;axis<3;axis++)q.pos[p+axis]=point[axis]
      }
      q.uv[t]=a+width/2
      q.uv[t+1]=b-base
      q.light[t]=u+(right-u)*q.uv[t]/width
      q.light[t+1]=v+(top-v)*q.uv[t+1]/height
    }
  }
  g.dynamic=previous
}

export function* booth(g:Joinery,s:Survey):Generator<void> {
  // Clear port inside the guides is 1.10 by 0.96 m. The projectionist enters
  // from the right, behind the jamb at x=+3.892.
  const front=-9.23
  portWall(g,front)
  s.block(obstacle('film:projection-sill',0,front,7.93,.232,2.981,.001))
  s.block(obstacle('film:projection-header',0,front,7.93,.154,4.838,3.966))
  s.block(obstacle('film:projection-post',0,front,1.73,.154,3.966,2.944))
  g.box(0,4.884,-8.196,7.927,.092,2.192,0x5f5b56,k.render)
  g.box(0,4.887,-9.318,7.994,.134,.063,walnut,k.wood)
  g.wall(0,4.898,-9.352,7.984,.026,Math.PI,oxide,k.brass)
  g.box(0,1.74,-9.314,7.929,.178,.025,iron,k.rubber)
  g.box(0,2.615,-9.325,7.945,.084,.052,walnut,k.wood)
  g.box(0,2.655,-9.354,7.928,.024,.017,oxide,k.brass)
  g.place(0,3.467,-9.308,Math.PI,()=>{
    g.box(0,0,.008,.853,.371,.017,oxide,k.brass)
    g.sign('a2:booth',0,0,.018,.821,.334,336,134,k.print)
  })
  for (const t of sides) {
    const x=t*1.442
    s.block(obstacle('film:projection-post',t*2.992,front,1.946,.154,3.966,2.944))
    g.box(x,2.957,front,1.16,.049,.232,iron,k.enamel)
    g.box(x,3.963,front,1.16,.045,.196,iron,k.enamel)
    for(const side of sides) {
      g.box(x+side*.568,3.461,front,.036,.957,.194,iron,k.enamel)
      g.box(x+side*.572,3.461,front-.102,.014,.942,.014,oxide,k.brass)
      g.box(x+side*.563,3.436,front+.099,.036,1.026,.043,metallic,k.stainless)
      for(const y of [3.034,3.883])g.rod([x+side*.563,y,front+.12],[x+side*.563,y,front+.123],.009,iron,k.enamel,6,.008,true)
    }
    // Fusible-link fire shutter, parked above the optical aperture.
    g.box(x,4.116,front+.155,1.274,.327,.189,graphite,k.enamel)
    g.box(x,4.122,front+.257,1.203,.251,.021,machine,k.enamel)
    g.sign('a2:fire',x,4.121,front+.269,.508,.127,268,68,k.print)
    g.box(x,3.95,front+.169,1.149,.041,.096,iron,k.steel)
    g.rod([x+.624,4.069,front+.128],[x+.757,4.069,front+.128],.016,oxide,k.brass,8,.016,true)
    g.rod([x+.741,4.069,front+.128],[x+.741,3.661,front+.128],.005,alloy,k.steel,5)
    g.rod([x+.741,3.661,front+.128],[x+.741,3.55,front+.128],.024,oxide,k.brass,8,.031,true)
    // Two downward slit lights in a cool steel housing.
    g.box(x,4.791,-8.642,1.262,.093,.224,iron,k.steel)
    g.flat(x-.541,x+.541,-8.71,-8.574,4.742,0xbce2d9,k.bulb,true,1.85)
    g.lamp(x,4.733,-8.642,0xc5ebea,.98,.534,-2)
    g.place(1.448*t+.968,0,-8.322,0,()=>g.detail(6,()=>serviceLamp(g)))
    yield
    const bank = t<0 ? 0 : 1
    g.place(1.448*t,0,carriage,0,()=>g.detail(6,()=>projector(g,bank)))
    s.block(obstacle('film:projector:'+bank,t*1.448,-8.392,.716,1.136,3.956,slab))
    yield
  }
  g.box(-3.892,3.244,-8.126,.138,3.188,2.052,0x5c5e58,k.paint)
  g.box(3.892,3.244,-8.832,.138,3.188,.642,0x5c5e58,k.paint)
  g.box(3.892,4.359,-7.805,.138,.958,1.41,0x5c5e58,k.paint)
  s.block(obstacle('film:projection-wall',-3.892,-8.126,.138,2.052,4.838,slab))
  s.block(obstacle('film:projection-wall',3.892,-8.832,.138,.642,4.838,slab))
  s.block(obstacle('film:projection-wall',3.892,-7.805,.138,1.41,4.838,3.88))
  for (const z of [-8.483,-7.148]) {
    g.box(3.892,2.75,z,.184,2.201,.073,iron,k.enamel)
    s.block(obstacle('film:jamb',3.892,z,.184,.073,3.85,slab))
  }
  g.box(3.892,3.857,-7.817,.2,.08,1.426,iron,k.steel)
  g.place(3.962,3.163,-8.85,Math.PI/2,()=>{
    g.box(0,0,.009,.433,.252,.016,oxide,k.brass)
    g.sign('a2:private',0,0,.019,.416,.232,248,136,k.print)
  })
  // Porcelain switch on an exposed conduit, mounted on the west jamb.
  s.block(obstacle('film:lamp-switch',3.743,-8.862,.162,.158,3.104,2.896))
  g.place(3.821,3,-8.862,-Math.PI/2,()=>{
    g.box(0,0,.037,.158,.207,.074,graphite,k.enamel)
    g.box(0,0,.075,.152,.204,.018,alloy,k.steel)
    g.rod([0,0,.081],[0,0,.099],.044,0xe2cb96,k.enamel,12,.039,true)
    g.rod([0,0,.099],[0,.016,.143],.009,iron,k.enamel,6,.014,true)
    g.rod([0,.088,.026],[0,1.837,.026],.016,metallic,k.steel,7)
    for (const y of [.173,1.04,1.777])g.box(0,y,.023,.073,.024,.05,oxide,k.brass)
  })
}
