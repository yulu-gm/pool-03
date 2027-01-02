import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {api as a, side, pi, up, out, small, round, ring, tube, turned, paint, bail, screw, nicks} from './shop'
import {graphic, type, circle} from '../../../print'

// Sink, rig and cabinet all use the same waste centres. Positive Z points
// out of the service chase. The finished countertop is 1.005 m above the floor.
const pitch=.288,wasteZ=.012,tail=.031,spout=.359,turn=.646
const nickel=paint('steel',0xabb4b3,.217)
const pressed=paint('steel',0x939690,.276)
const lime=small(paint('rust',0x998869,.71))

// Draw the twin bowls from one stainless sheet, including the punch-outs
// for the waste flanges. Ring vertices are shared around each eased corner.
// Each contour is counterclockwise as seen from the positive Y side.
function stamping(){
  const positions:number[]=[],tint:number[]=[],index:number[]=[]
  const steps=6,n=4*(steps+1)
  const rings:T.Vector2[][]=[]
  function ring(x:number,z:number,y:number,w:number,d:number,r:number,value=1){
    const points:T.Vector2[]=[]
    for(let j=0;j<n;j++){
      const quadrant=Math.floor(j/(steps+1))
      const phase=pi*.5*(quadrant+(j%(steps+1))/steps)
      const u=x+(quadrant===0||quadrant===3?1:-1)*(w*.5-r)+r*Math.cos(phase)
      const v=-z+(quadrant<2?1:-1)*(d*.5-r)+r*Math.sin(phase)
      points.push(new T.Vector2(u,v))
      positions.push(u,y,-v)
      const oxide=1-value
      tint.push(value+.06*oxide,value,value-.14*oxide)
    }
    rings.push(points)
    return rings.length-1
  }
  function join(start:number){
    const end=rings.length-1
    for(let j=start*n;j<end*n;j++){
      const next=(j+1)%n?j+1:j+1-n
      index.push(j,next,j+n,next,next+n,j+n)
    }
  }
  // Hem over the worktop cutout, then the flat flange at tap height.
  const first=ring(0,-.04,-.001,1.165,.627,.009,.57)
  ring(0,-.04,.003,1.168,.63,.008,.85)
  ring(0,-.04,.007,1.165,.627,.008)
  const outer=ring(0,-.04,.008,1.161,.623,.009)
  join(first)
  const holes=[]
  for(const s of side){
    const x=s*pitch
    const rim=ring(x,0,.008,.534,.479,.064)
    holes.push(rim)
    ring(x,0,.0078,.526,.474,.065)
    ring(x,0,.003,.518,.467,.067,.91)
    ring(x,0,-.016,.511,.454,.071,.83)
    ring(x,0,-.137,.494,.432,.076,.73)
    ring(x,0,-.151,.486,.421,.077,.59)
    ring(x,0,-.161,.468,.405,.071,.59)
    ring(x,0,-.163,.452,.394,.066,.75)
    ring(x,wasteZ,-.171,.103,.103,.0514,.71)
    ring(x,wasteZ,-.174,.093,.093,.0464,.49)
    ring(x,wasteZ,-.184,.092,.092,.0459,.39)
    join(rim)
  }
  const ledge=[outer,...holes]
  for(const triangle of T.ShapeUtils.triangulateShape(rings[outer],holes.map(i=>rings[i]))){
    for(const j of triangle)index.push(ledge[Math.floor(j/n)]*n+j%n)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  g.setIndex(index)
  g.computeVertexNormals()
  // Do not switch between orthogonal charts halfway down a rolled corner.
  g.userData.lightFace=2
  return g
}

const caps=side.map(s=>graphic('wash-faucet-'+s,36,36,g=>{
  circle(g,s<0?'#983626':'#294769',18,18,17.8)
  type(g,s<0?'H':'C',18,19,23,'#ede5c5',21,'bold serif')
}))

function strainer(k:Kit,x:number){
  k.group(x,0,wasteZ,0,q=>{
    ring(q,[0,-.1696,0],.051,.0016,lime,up,24)
    turned(q,[0,0,0],[[.046,-.182],[.052,-.171],[.05,-.168],[.042,-.167],
      [.037,-.17],[.034,-.184],[.031,-.19]],nickel,28)
    ring(q,[0,-.182,0],.034,.002,a.iron)
    q.cyl(0,-.204,0,.035,.028,a.black,22)
    for(let i=0;i<8;i++){
      const t=i*pi/4
      q.box(.02*Math.sin(t),-.182,.02*Math.cos(t),.0036,.004,.029,a.steel,t)
    }
    q.cyl(0,-.178,0,.009,.019,a.iron,14)
    q.cyl(0,-.167,0,.008,.005,nickel,12)
    q.box(0,-.1639,0,.011,.001,.0017,small(a.ink),.683)
  })
}
export function sink(b:Kit){
  b.mesh(stamping(),0,0,0,{...pressed,density:43})
  for(const s of side)strainer(b,s*pitch)
  const z=-.306
  ring(b,[0,.009,z],.039,.0018,lime)
  turned(b,[0,0,z],[[.038,.008],[.038,.014],[.034,.017],[.031,.021],
    [.026,.027],[.026,.052],[.024,.056],[.018,.056]],nickel,24)
  b.cyl(0,.056,z,.018,.02,a.iron,16)
  ring(b,[0,.063,z],.018,.003,nickel)
  // The pivot is centred on the deck, the goose neck swings clear of
  // the dividing ledge to rinse into the right bowl.
  b.group(0,0,z,turn,q=>{
    tube(q,[[0,.057,0],[0,.19,0],[0,.245,.006],[0,.284,.028],[0,.307,.059],
      [0,.317,.101],[0,.317,.263],[0,.312,.297],[0,.295,.332],[0,.271,.353],[0,.241,spout]],
      .0138,nickel,28,12)
    turned(q,[0,0,spout],[[.012,.212],[.018,.212],[.019,.216],[.019,.24],
      [.017,.244],[.013,.245]],nickel,20)
    for(const y of [.217,.238])ring(q,[0,y,spout],.019,.0013,a.iron)
    q.cyl(0,.214,spout,.014,.003,a.rim,15)
    for(let i=0;i<12;i++){
      const phi=i*pi/6
      q.rod(.0189*Math.sin(phi),.219,spout+.0189*Math.cos(phi),
        .0189*Math.sin(phi),.236,spout+.0189*Math.cos(phi),.0008,small(a.steel),4)
    }
    ring(q,[0,.212,spout],.014,.0011,lime)
  })
  for(const [i,s]of side.entries())b.group(s*.114,0,z,s<0?-.097:.175,q=>{
    ring(q,[0,.009,0],.033,.0017,lime)
    turned(q,[0,.008,0],[[.033,0],[.033,.005],[.027,.009],[.022,.019],
      [.019,.025],[.017,.025],[.017,.031]],nickel,18)
    q.cyl(0,.041,0,.014,.009,a.iron,12)
    q.cyl(0,.054,0,.023,.021,nickel,17)
    q.box(s*.048,.056,0,.068,.014,.021,round(a.steel,.004))
    q.box(s*.081,.055,0,.04,.017,.025,round(s<0?a.red:a.lake,.005))
    q.cyl(0,.066,0,.016,.004,a.crock,15)
    ring(q,[0,.067,0],.017,.0014,a.steel)
    q.print(0,.0685,0,.03,.03,caps[i],up)
  })
}

// The short tailpieces share a trapped waste arm. Only glimpses are visible
// through the false drawer vents. Keep concealed parts deliberately simple.
function chase(k:Kit){
  const pvc=paint('plastic',0x928e7f,.67)
  for(const s of side){
    const x=s*pitch
    k.cyl(x,.71,wasteZ,tail,.168,pvc,9)
    for(const y of [.634,.783])k.cyl(x,y,wasteZ,.04,.026,a.iron,9)
    // Flexible hot/cold supplies end inside the backsplash chase.
    k.rod(.114*s,.94,-.306,.114*s,.521,-.306,.012,a.brass,7)
    k.rod(.114*s,.521,-.306,.114*s,.521,-.47,.012,a.brass,7)
    k.cyl(.114*s,.537,-.306,.02,.038,a.steel,7)
  }
  k.rod(-pitch,.646,wasteZ,pitch,.637,wasteZ,.028,pvc,9)
  tube(k,[[pitch,.642,wasteZ],[pitch,.396,wasteZ],[pitch,.35,-.011],[pitch,.34,-.087],
    [pitch,.371,-.139],[pitch,.428,-.166],[pitch,.441,-.208],[pitch,.441,-.476]],
    tail,pvc,14,8)
  for(const z of [-.226,-.42])k.cyl(pitch,.441,z,.039,.042,a.steel,9,out)
}

// False drawers at the sink have a real opening with pitched metal blades.
// The other six drawers close against a solid cabinet body behind the reveal.
function vent(k:Kit,x:number){
  const w=.36,h=.082,z=.42
  for(const s of side){
    k.box(x+.3005*s,.813,z,.237,.192,.035,a.oak)
    k.box(x,.813+.0685*s,z,.364,.055,.035,a.oak)
    k.box(x+.183*s,.813,.439,.014,.108,.008,a.iron)
    k.box(x,.813+.047*s,.439,.36,.014,.008,a.iron)
    for(const t of side){
      k.box(x+.184*s,.813+.073*t,.4376,.003,.044,.001,a.trim)
      screw(k,x+.183*s,.813+.041*t,.443,.0032)
    }
  }
  for(let i=0;i<5;i++)k.box(x,.813-h*.5+.009+.016*i,.431,w,.003,.029,a.steel,[.353,0,0])
}

// Folded pulls and exposed knuckles. One extruded barrel is enough for
// the narrow leaves, whose pins are under 10 mm across in the wide shot.
export function knuckle(k:Kit,x:number,y:number,z:number){
  k.cyl(x,y,z,.005,.054,small(a.steel),6)
  k.box(x,y,z-.004,.013,.033,.005,small(a.iron))
}
function grip(k:Kit,x:number,y:number){
  for(const s of side)k.box(x,y+.068*s,.474,.011,.011,.046,round(small(a.steel),.001))
  k.box(x,y,.494,.013,.148,.013,round(small(a.steel),.003))
}
export function baseUnits(k:Kit,w:number){
  k.box(0,.059,-.031,w-.18,.118,.762,a.rim)
  k.box(0,.126,-.027,w-.11,.016,.851,a.walnut)
  k.box(0,.526,-.415,w-.11,.786,.039,a.rim)
  k.box(0,.423,.366,w-.106,.579,.061,a.walnut)
  k.box(0,.71,.352,w-.115,.028,.09,a.trim)
  k.box(0,.907,.377,w-.115,.024,.05,a.trim)
  for(const s of [-1,0,1])k.box(s*.849,.813,.363,.038,.192,.071,a.trim)
  for(const s of side){
    k.box(s*2.127,.514,-.006,2.552,.781,.786,a.walnut)
    k.box(s*.841,.521,-.025,.017,.792,.848,a.iron)
  }
  chase(k)
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.849
    if(i===3||i===4)vent(k,x)
    else{
      k.box(x,.813,.42,.839,.192,.035,round(a.oak,.003))
      bail(k,x,.813,.438,.178)
    }
    for(const s of side){
      const u=x+.212*s
      k.box(u,.419,.42,.415,.582,.035,round(i===5?a.walnut:a.oak,.003))
      k.box(u,.421,.443,.346,.511,.014,a.walnut)
      k.box(u,.421,.452,.317,.479,.009,a.oak)
      const u0=x+.074*s
      grip(k,u0,.566)
      for(const y of [.214,.619])knuckle(k,x+.411*s,y,.441)
      if(i>=2&&i<=4)nicks(k,u0,.482,.456,.071,37*i+s,small(a.walnut))
    }
  }
}
