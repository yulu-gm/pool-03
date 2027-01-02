// node tools/v7/main/wing-test.mjs
// node tools/v7/main/wing-test.mjs --images --play --cull --loss --profile
// node tools/v7/main/wing-test.mjs --images --low --win --out=low doorF end
// --rounds=3 repeats the live passage twice after the save/load round.
// --one captures clean frames only. --target uses an archived build, with
// the CPU survey still testing the local source. --camera-list emits name:q
// pairs for N+1. q[8] is the normal lens zoom after 96 ticks, if present.
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from 'three'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'

const args=process.argv.slice(2)
const has=k=>args.includes('--'+k),arg=(k,d)=>args.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)??d
const low=has('low'),win=has('win'),source=arg('target','dist/POOL-03-V7.html')
const out=arg('out','wing'+(win?'-win':'')+(low?'-low':'')),dir='checks/v7/'+out
assert(/^[a-zA-Z0-9_-]+$/.test(out))
const section='N+1',C=groups[section]
const {north,hotel,flights,south,measure,physics,frame,rooms,links,allowed,layout,charts}=await modules(`
  export {build as north} from './src/v7/main/north'
  export {build as flights} from './src/v7/main/flights'
  export {build as hotel} from './src/v7/main/hotel'
  export {south} from './src/v7/main/north/corridor'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {layout} from './src/v7/shared/print-layout'
  export {physics} from './src/v7/shared/physics'
  export {frame,rooms,links,allowed} from './src/v7/shared/world'
`)
const r=rooms.south,f=frame(section),F=links.F
const round=v=>+v.toFixed(6)
const cross=(x,y,z,u,v,w,zoom)=>[x+r.x,y,z+r.z,u+r.x,v,w+r.z].map(round)
  .concat([0,{power:1,paper:1}],zoom?[zoom]:[])
const views={
  south:C.south,end:C.end,doorF:C.doorF,
  acrossF:cross(-6.53,1.58,.046,4.861,1.481,.44),
  publicF:cross(-4.063,1.58,-.659,2.755,1.408,.609),
  returnF:cross(5.642,1.58,-.11,-5.745,1.731,.281),
  openF:cross(3.433,1.58,-.124,5.277,1.227,.17),
  railF:cross(4.222,1.58,-.126,5.152,1.032,-.779,1.71),
  edgeF:cross(4.065,.93,-.913,4.828,.355,-1.088,1.52),
  sillF:cross(4.179,.93,.318,4.855,.003,.357),
  treadF:cross(1.481,1.58,-.084,3.671,.041,.052),
  nosingF:cross(1.916,.93,.436,2.327,.009,.522,2.21),
  curlF:cross(3.16,.931,-.122,3.083,.013,.162,2.99),
  scuffF:cross(4.133,.93,-1.245,4.665,.854,-1.53,1.35),
  signF:cross(3.103,1.58,.2,4.688,2.768,0,1.283),
  panelF:cross(2.684,1.58,-.511,4.688,1.443,-1.829),
  roomF:cross(3.971,1.58,-2.277,4.61,1.705,-2.291,1.286),
  lockF:cross(4.173,1.58,-1.855,4.568,1.582,-1.876,2.747),
  slipF:cross(3.96,1.58,-2.281,4.605,1.341,-2.239,2.88),
  headF:cross(3.744,1.58,-2.74,4.561,2.16,-2.354,1.693),
  hoodF:cross(3.895,1.58,-1.783,4.59,2.158,-1.929,2.62),
  stationF:cross(3.647,1.58,1.384,4.584,1.352,1.676,1.958),
  gongF:cross(3.546,1.58,1.396,4.574,2.572,1.648,2.54),
  cableF:cross(3.427,1.58,2.133,4.573,2.26,1.625),
  fileF:cross(-.347,1.58,-.045,-.167,1.545,-2.206),
  postF:cross(.065,1.58,-1.414,.045,1.576,-2.192,1.672),
  faceF:cross(.279,1.58,.332,.411,1.508,2.204),
  guideF:cross(.114,1.58,1.119,.33,1.568,2.211),
  glassF:cross(-.41,1.58,1.652,-.771,1.581,2.185,1.63),
  cornerF:cross(-2.994,.93,-1.644,-2.497,.62,-2.313,1.67),
  capF:cross(1.047,1.58,-1.315,1.587,2.412,-2.375,1.391),
  airF:cross(-1.767,1.58,.637,-1.842,3.234,.31,1.825),
  spareF:cross(-1.739,1.58,-3.269,.851,.791,-4.416),
  seatF:cross(-1.223,.934,3.504,-.962,.608,4.509),
  armF:cross(.143,.936,3.688,.28,.547,4.217,2.16),
  railBackF:cross(1.233,1.58,3.637,2.238,.71,2.534),
  loadF:cross(-2.421,1.58,-3.16,-3.739,.719,-3.658),
  stackF:cross(-2.722,1.58,-3.834,-3.493,1.028,-3.786,1.354),
  shelfF:cross(-2.893,.931,-3.627,-3.429,.483,-3.827,1.876),
  tagF:cross(2.716,1.58,3.773,3.245,.561,3.61,2.66),
  brakeF:cross(3.764,.932,2.421,3.845,.159,3.154,2.622),
  casterF:cross(-2.648,.937,-3.184,-3.411,.107,-3.154,2.836),
  gripF:cross(3.571,1.58,2.43,3.628,1.043,3.036,1.873),
  eastCartF:cross(3.008,1.58,1.31,3.683,.699,3.884),
  turnF:cross(2.631,1.58,3.129,4.684,1.428,.323),
  behindF:cross(4.321,.93,4.923,3.994,.626,3.42),
  wedgeF:cross(1.234,.929,-.883,2.214,.008,-.923,2.846),
  laneF:cross(2.493,1.58,1.097,4.794,.195,-.359,1.74),
  flareF:cross(4.39,1.58,.723,4.804,2.418,.453,1.43),
  steelF:cross(4.332,.929,.532,4.825,.851,1.038,1.66),
  stopF:cross(4.241,1.58,1.073,4.587,1.352,1.651,2.767),
  lugF:cross(3.853,1.58,-1.722,4.506,2.669,1.457,2.867),
  wallF:cross(4.167,1.58,-1.463,4.586,1.79,-2.368,1.453),
  bevelF:cross(3.914,1.58,-2.727,4.556,1.952,-2.652,2.638),
  logF:cross(3.83,1.58,-2.257,4.618,1.745,-2.311,2.246),
  formF:cross(-.239,1.58,-1.571,-.332,1.567,-2.22,2.11),
  handF:cross(-.653,1.58,1.53,-.783,1.575,2.182,2.197),
  glanceF:cross(-1.703,1.58,1.485,.388,1.534,2.178),
  turnSeatF:cross(.997,.929,5.049,.298,.69,4.747,1.28),
  luggageF:cross(-2.557,.929,-4.517,-3.375,.147,-4.109,2.318),
  trayF:cross(4.37,.929,3.656,3.953,.647,3.37,2.99),
  axleF:cross(-2.621,.929,-4.807,-3.362,.12,-4.165,2.861),
  reachF:cross(-3.948,.929,-4.991,-3.767,.813,-4.279,2.24),
  lowF:cross(4.061,1.58,.638,4.738,1.385,-.195),
  loungeF:cross(-2.747,1.58,3.498,.118,.76,4.517),
  lineF:cross(-3.783,1.58,.066,4.643,1.49,-.096),
  remoteF:cross(3.949,1.58,.462,-5.665,1.64,.265)
}
if(has('camera-list')){console.log(JSON.stringify(views));process.exit()}
const names=args.filter(v=>!v.startsWith('--'))
for(const n of names)assert(views[n],'unknown view '+n)

const data=measure(north),wing=measure(south),atlas=charts(data)
const marks=[...new Map(data.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const area=q=>q.w*q.h
const stats={wing:wing.parts.length,parts:data.parts.length,solids:data.solids.length,lights:data.lights.length,
  checksum:atlas.checksum,texels:atlas.height*atlas.width,marks:marks.length,print:marks.reduce((a,b)=>a+area(b),0),
  full:area(layout(marks,false)),low:area(layout(marks,true))}
console.log('N+1',JSON.stringify(stats))
assert(stats.full<7200000&&stats.low<4600000&&stats.texels<=2048*1440,'N+1 texture budget')

// Identity at both ends of the real, dogleg connection. A planar
// reflection, not a second yaw, maps the hotel to the assembled stairs.
assert.deepEqual([r.x,r.z,r.h,r.w,r.d],[24.51,7.8,3.3,9.69,11.05])
const rounded=p=>p.map(round)
assert.deepEqual(rounded(f.world(r.x,0,r.z)),[-18.49,4.3,7.8])
assert.deepEqual(r.doors.map(d=>[d.o,d.x,d.z,d.width]).sort(),[['back',19.665,7.8,2.4],['guest',29.355,7.8,2.4]])
for(const q of [F.a,F.b]){
  const floor=frame(q.f)
  assert.deepEqual(rounded(floor.world(...q.local)),q.world)
  assert.deepEqual(rounded(floor.local(...q.world)),q.local)
  assert(allowed('F',{},q.room))
}
assert.deepEqual([F.path[0],F.path.at(-1)],[[-13.645,4.3,7.8],[-12.9,8.85,9]])
// Every collidable component agrees with the original at 1 µm, including
// the intentionally narrow space between the cart and the eastern wall.
assert.equal(wing.solids.length,8)
const fingerprint=createHash('sha256').update(JSON.stringify(wing.solids,(k,v)=>typeof v==='number'?round(v):v)).digest('hex')
assert.equal(fingerprint,'e1a9da8bd804becc5cffb3acaa210a8e0ef341cd69b919e1ca84448ee5faa5d0')
assert.equal(wing.lights.length,1)
const m=wing.lights[0]
assert.deepEqual([m.x,m.y,m.z,m.w,m.d,m.power,m.color].map(round),[4.542,2.173,-2.263,.09,.805,.139,0xffd794])

// Compare faces of the same orientation on stationary rectangular parts.
// A flush butt joint is fine. Two overlapping coplanar returns will shimmer.
function checkFaces(){
  const planes=new Map()
  let total=0
  for(const p of wing.parts){
    if(p.kind!=='box'||p.mat.bakeOnly)continue
    const e=p.matrix.elements
    if([0,1,2].some(i=>[e[i],e[i+4],e[i+8]].filter(v=>Math.abs(v)>1e-6).length!==1))continue
    const h=[0,1,2].map(i=>(Math.abs(e[i])+Math.abs(e[i+4])+Math.abs(e[i+8]))/2)
    for(let i=0;i<3;i++)for(const side of [-1,1]){
      const key=[i,side,round(e[12+i]+side*h[i])].join('/')
      const u=(i+1)%3,v=(i+2)%3
      const faces=planes.get(key)??[]
      const x=e[12+u],y=e[12+v]
      for(const [X,Y,U,V]of faces){
        assert(Math.abs(x-X)>=U+h[u]-.0002||Math.abs(y-Y)>=V+h[v]-.0002,'overlap on plane '+key)
      }
      faces.push([x,y,h[u],h[v]]);planes.set(key,faces);total++
    }
  }
  return total
}

// A screw can be inside the right proxy and still float off its support.
// Test the centre of every head, including those seated in the shared sill.
function checkSeats(){
  const box=new T.BoxGeometry(),m=new T.MeshBasicMaterial({side:T.DoubleSide})
  const heads=data.parts.filter(p=>p.geometry?.userData.flushHead)
  // Service panels in the exchange use the same countersunk heads as
  // the south wing. Test each screw against the actual nearby parts.
  const seats=[]
  for(const p of data.parts){
    if(p.mat.bakeOnly||p.kind==='print'||p.geometry?.userData.flushHead)continue
    const geom=p.geometry??(p.kind==='cyl'?new T.CylinderGeometry(.5,.5,1,p.seg):box)
    const mesh=new T.Mesh(geom,m)
    mesh.matrixWorld.copy(p.original??p.matrix)
    if(!geom.boundingBox)geom.computeBoundingBox()
    seats.push({mesh,box:geom.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.023)})
  }
  assert(heads.length>240)
  for(const p of heads){
    const direction=new T.Vector3(0,0,-1).transformDirection(p.original)
    const centre=new T.Vector3().setFromMatrixPosition(p.original)
    const ray=new T.Raycaster(centre.clone().addScaledVector(direction,-.004),direction,0,.022)
    const targets=seats.filter(s=>s.box.containsPoint(centre)).map(s=>s.mesh)
    const mount=ray.intersectObjects(targets,false)[0]
    assert(mount&&Math.abs(mount.distance-.004)<.00005,'off-seat head '+centre.toArray())
  }
  return heads.length
}

// Test the visible assembly independently of its eight solid proxies.
// Use oriented bounds from the same authoring pass used by the baker.
function construction(){
  const bounds=part=>{
    const e=part.matrix.elements,[x,y,z]=e.slice(12,15)
    const half=k=>(Math.abs(e[k])+Math.abs(e[k+4])+Math.abs(e[k+8]))/2
    return {mat:part.mat.mat,name:part.mat.mark?.key,x,y,z,l:x-half(0),r:x+half(0),
      b:y-half(1),t:y+half(1),f:z-half(2),k:z+half(2),part}
  }
  const boxes=wing.parts.map(bounds),near=(x,y)=>Math.abs(x-y)<.0001
  function only(fn){
    const rows=boxes.filter(fn)
    assert.equal(rows.length,1,fn.toString())
    return rows[0]
  }
  const led=only(q=>q.mat==='lamp')
  assert(led.l<=m.x-m.w/2&&led.r>=m.x+m.w/2&&led.f<=m.z-m.d/2&&led.k>=m.z+m.d/2)
  assert(near(led.b,m.y+.002))
  const shadow=boxes.filter(q=>q.l<m.x+m.w/2&&q.r>m.x-m.w/2&&q.f<m.z+m.d/2&&
     q.k>m.z-m.d/2&&q.b<m.y&&q.t>m.y-.052)
  assert.equal(shadow.length,0,'object below the record light')
  const glass=only(q=>q.mat==='glass'&&q.z< -2.25)
  const cards=boxes.filter(q=>/^N-hotel-(duty|slip-[0-3])$/.test(q.name))
  assert.equal(cards.length,5)
  for(const card of cards){
    assert(card.l>glass.r&&card.f>glass.f&&card.k<glass.k&&card.t<glass.t&&card.b>glass.b,'card intersects case')
  }
  for(const side of [-1,1]){
    const pane=only(q=>q.mat==='glass'&&near(q.z,side*2.186))
    const notices=boxes.filter(q=>q.z*side>2&&/^N-(duty-board|landing-directory)/.test(q.name))
    assert.equal(notices.length,side<0?5:3)
    for(const q of notices)assert((side>0?q.f>pane.k:q.k<pane.f)&&q.t<pane.t&&q.b>pane.b)
  }
  const pass=only(q=>q.mat==='carpet')
  const elevations=pass.part.geometry.attributes.position
  let low=1,high=0
  for(let i=0;i<elevations.count;i++){
    const y=elevations.getY(i)
    low=Math.min(low,y);high=Math.max(high,y)
  }
  assert(low>.007&&high<.014&&high-low>.004,'runner relief')
  const backing=only(q=>q.mat==='rubber'&&q.r-q.l>2.5&&q.k-q.f>1.94)
  assert(near(backing.b,0)&&near(backing.t,.007))
  for(const mat of ['brass','steel']){
    const lip=only(q=>q.mat===mat&&q.part.geometry?.type==='ExtrudeGeometry')
    assert(near(lip.b,0)&&lip.t<.014&&lip.r<4.781&&lip.l>2.14,'unsupported threshold end')
  }
  const aperture=boxes.filter(q=>q.x>4.69&&q.t>.05&&q.b<2.397&&q.k> -1.038&&q.f<1.038)
  assert.equal(aperture.length,0,'F opening')
  const indices=[]
  for(const b of wing.solids){
    const side=Math.sign(b.z)
    const within=(q,u,v)=>Math.abs(q.x-b.x)<u&&Math.abs(q.z-b.z)<v
    const pieces=boxes.filter(q=>{
      if(q.b>3.2)return false // ceiling grid directly over the bays
      if(b.id==='housekeeping-return')return within(q,.111,.439)&&q.y>1.08&&q.y<2.112
      if(b.id==='fire-alarm')return within(q,.111,.098)&&q.y>1.213&&q.y<1.457
      if(b.id==='landing-screen')return within(q,2.25,.227)
      if(b.id==='bench')return within(q,1.45,.409)
      assert.equal(b.id,'trolley')
      return within(q,.54,.85)&&q.t>.003
    })
    const w=Math.abs(Math.cos(b.yaw))*b.w/2+Math.abs(Math.sin(b.yaw))*b.d/2
    const d=Math.abs(Math.sin(b.yaw))*b.w/2+Math.abs(Math.cos(b.yaw))*b.d/2
    const floor=pieces.filter(q=>near(q.b,0))
    const eps=.0006
    assert(pieces.length>20,b.id+' missing')
    for(const q of pieces){
      const delta=Math.max(b.x-w-q.l,q.r-b.x-w,b.z-d-q.f,q.k-b.z-d,b.y-b.h/2-q.b,q.t-b.y-b.h/2)
      assert(delta<eps,b.id+' exceeds proxy '+JSON.stringify([q.mat,q.x,q.y,q.z,delta]))
    }
    if(b.id==='trolley')assert.equal(floor.filter(q=>q.mat==='rubber').length,4,'four wheels')
    if(b.id==='bench')assert.equal(floor.length,2,'two pedestals')
    if(b.id==='landing-screen')assert(floor.length>0,'screen base')
    indices.push({id:b.id,side,parts:pieces.length,supported:floor.length})
  }
  return {forms:cards.length,low,high,checked:indices,planes:checkFaces(),heads:checkSeats()}
}

// Walk every metre in both directions, crouched and standing. Traverse
// the two back bays behind the screens, the outside of each cart and F.
const rig=await physics()
const report={stats,walks:0,stops:0,samples:0,metres:0,rise:0,views:{},construction:construction()}
function traverse(){
  const world=([x,z])=>f.world(r.x+x,0,r.z+z)
  const here=([x,y,z])=>({x,y,z,yaw:0,pitch:0})
  function go(path,crouch){
    let p=here(path[0])
    assert(rig.canStand(p),'blocked start '+JSON.stringify(p))
    for(const [X,Y,Z]of path.slice(1)){
      const [x,z]=[p.x,p.z],d=Math.hypot(X-x,Z-z),n=Math.ceil(d/.031)
      for(let i=1;i<=n;i++){
        const u=x+(X-x)*i/n,v=z+(Z-z)*i/n,old=p.y
        const ground=rig.move(p,u-p.x,v-p.z,crouch)
        assert(ground&&Math.hypot(u-p.x,v-p.z)<.003&&rig.crouched===crouch,'blocked '+JSON.stringify([p,X,Y,Z,ground?.id]))
        report.rise=Math.max(report.rise,Math.abs(old-p.y));report.samples++
      }
      // At either uphill nosing the higher tread owns the exact common edge.
      const atNosing=(X===-10.6&&Z===5.1)||(X===-6.4&&Z===9)
      assert(Math.abs(p.y-Y-(atNosing?.175:0))<.003,'walk level '+JSON.stringify(p))
      report.metres+=d
    }
    report.walks++
  }
  function hit(a,b,d,crouch){
    const p=here(world(a)),q=here(world(b))
    assert(rig.canStand(p),'initial contact '+a)
    assert(rig.move(p,q.x-p.x,q.z-p.z,crouch))
    assert(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-d)<.015,'missed '+JSON.stringify([a,b,d,p]))
    report.stops++
  }
  for(const crouch of [false,true]){
    for(const rev of [false,true]){
      const path=p=>go(rev?p.slice().reverse():p,crouch)
      path(F.path)
      for(const z of [-.39,0,.39])path([[-7,z],[5.729,z]].map(world))
      for(const s of [-1,1]){
        path([[-3.017*s,0],[-3.017*s,3.34*s],[2.904*s,3.34*s],[2.904*s,0]].map(world))
        path([[4.327*s,2.56*s],[4.327*s,4.863*s],[2.904*s,4.863*s],[2.904*s,2.62*s]].map(world))
        path([[-2.796*s,3.263*s],[-2.796*s,4.977*s]].map(world))
        path([[2.065*s,4.977*s],[2.065*s,3.263*s]].map(world))
        path([[-3.004*s,0],[3.615*s,-2.28*s],[3.965*s,-2.863*s]].map(world))
      }
    }
    for(const s of [-1,1]){
      hit([0,0],[0,2.365*s],.5055,crouch)
      hit([0,3.505*s],[0,2.365*s],.4735,crouch)
      hit([0,3.421*s],[0,4.516*s],.6505,crouch)
      hit([2.621*s,3.594*s],[3.63*s,3.594*s],.6815,crouch)
      hit([4.002,s*1.372],[4.845,s*1.372],.46,crouch)
    }
    if(!crouch){
      hit([3.9,-2.263],[4.695,-2.263],.446,false)
      hit([3.974,1.673],[4.695,1.673],.4265,false)
    }
  }
  for(const [name,[x,,z]]of Object.entries(views)){
    const p=here(f.world(x,0,z))
    assert(rig.canStand(p)&&rig.support(p.x,p.y,p.z),'camera in obstacle '+name+' '+JSON.stringify(p))
  }
  assert(report.rise<=.182)
}
try{
  rig.add(section,data);rig.add('flights',measure(flights));rig.add('H+2',measure(hotel));rig.sync({})
  traverse()
}finally{rig.dispose()}
console.log(report.walks+' walks, '+report.samples+' steps, '+report.stops+' impacts, '+report.metres.toFixed(2)+' m, '+Object.keys(views).length+' eyes')
if(!['play','loss','profile','images','cull','meter'].some(has))process.exit()
mkdirSync(dir,{recursive:true})
report.bytes=statSync(source).size
writeFileSync(dir+'/cameras.json',JSON.stringify(views,null,2))

const windows={
  south:{diffuser:[438,89,577,113],trim:[389,326,406,540],jamb:[379,327,384,539],tread:[480,604,647,716]},
  doorF:{jamb:[273,309,299,591],header:[334,147,822,163],paint:[438,343,611,443],bar:[696,461,785,527]},
  end:{light:[634,108,746,125],record:[514,316,767,478],panel:[563,511,730,532],slips:[513,551,773,591]},
  stationF:{station:[453,321,690,575]},roomF:{register:[297,266,817,576]},
  gongF:{bowl:[421,276,736,602]},nosingF:{mat:[245,226,857,662]},
  gripF:{handle:[252,347,868,524]},faceF:{directory:[397,333,743,522]}
}
async function tour(page){
  const points=F.path.map(([x,,z])=>[x,z]),[ox,,oz]=f.world(r.x,0,r.z)
  const rounds=Number(arg('rounds',1))
  assert(Number.isInteger(rounds)&&rounds>0)
  return page.evaluate(async({centre:[ox,oz],points,rounds})=>{
    const a=poolQA,{min,hypot,atan2,cos,sin}=Math
    const office='N+1',top='H+2',flags={power:1,letter:1,clinic:1,paper:1}
    let s=await a.place(office,[17.75,1.58,7.8,25,1.52,7.8],flags,5)
    s=await a.wait();a.draw('dv',false)
    const log={steps:0,frames:0,metres:0,rooms:[],saves:[],contacts:[],passes:[],maxActive:0}
    const test=(p,m)=>{if(!p||s.lost)throw Error(m+' in '+s.room+' '+JSON.stringify(s.pose))}
    const local=([x,z])=>[x+ox,z+oz]
    function capture(){
      a.renderFrame()
      log.frames++
      const where=s.floor+'/'+s.room
      if(where!==log.rooms.at(-1))log.rooms.push(where)
    }
    async function tick(keys={},n=1){
      const old=s
      s=await a.step(n,keys)
      if(s.tag&&s.tag!==old.tag)s=await a.wait()
      log.steps+=n
      log.metres+=hypot(s.pose.x-old.pose.x,s.pose.z-old.pose.z)
      log.maxActive=Math.max(log.maxActive,s.active.length)
      // H+2 brings the lift, as well as the flights. Both landings
      // remain available for a U-turn while the body is on F.
      test(s.active.length<=4&&s.active.every(v=>[office,top,'flights','lift'].includes(v)),
        'unrelated resident area '+s.active)
      test(s.ground,'lost support')
      test(!s.tag||s.tag==='F','unauthorised passage')
      if(s.room!==old.room||s.floor!==old.floor||log.steps%26===0)capture()
    }
    async function reload(name){
      const save=a.save(),room=s.room
      test(save,'missing checkpoint')
      await a.load(JSON.parse(JSON.stringify(save)));s=await a.wait()
      test(room===s.room&&s.floor===save.floor,'wrong room after '+name)
      const delta=hypot(...['x','y','z'].map(k=>save.pose[k]-s.pose[k]))
      test(delta<.003,'shifted checkpoint '+name)
      for(const key of Object.keys(flags))test(s.flags[key]===flags[key],'dropped '+key)
      log.saves.push({name,room:s.room,floor:s.floor,delta})
      await tick({},3);capture()
    }
    async function approach([X,Z],crouch,last,stop){
      let stuck=0,best=Infinity
      while(true){
        const {x,z,yaw,pitch}=s.pose,dx=x-X,dz=z-Z,d=hypot(dx,dz)
        if(stop===undefined&&d<(last?.034:.096))return
        if(d<best-.001){best=d;stuck=0}
        if(++stuck>=36){
          test(stop!==undefined&&Math.abs(stop-d)<.02,'cannot reach '+[X,Z,d,stop])
          log.contacts.push({X,Z,d,stop,crouch});capture();return
        }
        const turn=yaw-atan2(dx,dz)
        const speed=crouch?4:last?1.84:2.79
        await tick({dx:atan2(sin(turn),cos(turn)),dy:pitch,forward:min(1,speed*d),sprint:!crouch,crouch})
      }
    }
    async function walk(path,crouch=false){
      for(const p of path)await approach(local(p),crouch,path.at(-1)===p)
      await tick({crouch},17);capture()
    }
    async function contact(p,d,crouch=false){
      await approach(local(p),crouch,true,d)
      test(!s.prompt,'false interactive prompt at '+p)
      await tick({crouch},9)
    }
    async function climb(ascending,checkpoint){
      const run=ascending?points:points.slice().reverse()
      for(const [i,point]of run.entries()){
        await approach(point,false,false)
        if(i===Math.floor(run.length/2)){
          test(s.tag==='F','missing F stair')
          if(checkpoint)await reload(ascending?'up':'down')
        }
      }
      const [x,z]=run.at(-1),[u,v]=run.at(-2),k=.84/hypot(x-u,z-v)
      await approach([x+k*(x-u),z+k*(z-v)],false,true)
      await tick({},16)
      test(s.floor===(ascending?top:office)&&s.room===(ascending?'guest':'south'),'wrong F exit')
      s=await a.wait()
      const {active,buffers,programs,solids,floor}=s
      log.passes.push({floor,active,buffers,programs,solids})
    }
    capture()
    await walk([[-3.7,0],[0,0]])
    test(s.room==='south','missed platform')
    for(const t of [-1,1]){
      await contact([0,2.365*t],.5055)
      await walk([[0,0],[-3.047*t,0],[-3.047*t,3.318*t],[0,3.318*t]],t>0)
      await contact([0,2.365*t],.4735,true)
      await walk([[0,3.339*t]])
      await contact([0,4.516*t],.6505)
      await walk([[0,3.321*t],[2.893*t,3.321*t],[2.903*t,3.613*t]])
      await contact([3.63*t,3.613*t],.6815)
      await walk([[2.902*t,3.624*t],[2.902*t,4.863*t],[4.327*t,4.863*t],[4.327*t,2.513*t]],t>0)
      await walk([[3.147*t,2.527*t],[3.147*t,0],[0,0]])
    }
    for(const [z,d]of [[-2.263,.446],[1.673,.4265]]){
      await walk([[3.54,0],[3.63,z]])
      await contact([4.695,z],d);await walk([[3.819,z],[3.819,0]])
    }
    await reload('runner')
    for(let i=0;i<rounds;i++){
      await climb(true,i===0)
      if(i===0)await reload('guest')
      await climb(false,i===0)
    }
    await walk([[0,0],[-6.621,0]])
    test(s.room==='back','missed service corridor')
    await tick({},24)
    s=await a.wait()
    log.released=s.active
    test(s.active.length===2&&s.active.includes(office)&&s.active.includes('flights'),'stale hotel after return')
    for(const floor of [office,top]){
      const visits=log.passes.filter(v=>v.floor===floor)
      test(visits.length===rounds,'missing landing')
      for(const v of visits)test(v.solids===visits[0].solids,'collider leak')
    }
    return log
  },{centre:[ox,oz],points,rounds})
}

const current=source==='dist/POOL-03-V7.html'
const result={file:source,authored:stats,report}
const browser=await launch()
try{
  // The compatibility tier caps the buffer at 680k pixels. Keep the
  // browser and the raw canvas the same size in all three views.
  const width=low?952:1152,height=width*.75
  const page=await browser.newPage({offline:true,deviceScaleFactor:1,viewport:{width,height}})
  const faults=errors(page),network=[]
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{value:'Win32'}))
  page.on('request',e=>{if(/^https?:/.test(e.url()))network.push(e.url())})
  const start=performance.now()
  await page.goto(local(source)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  report.ready=performance.now()-start
  report.browser=browser.version()
  report.client=await page.evaluate(()=>{
    const gl=document.querySelector('#screen').getContext('webgl2')
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    return {platform:navigator.platform,renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}
  })
  await page.evaluate(installMeter)
  if(has('images')||has('cull')||has('meter'))for(const [id,q]of Object.entries(views)){
    if(names.length&&!names.includes(id))continue
    const audit=await page.evaluate(async({q,windows,cull})=>{
      const a=poolQA,before=performance.now()
      await a.place('N+1',q.slice(0,6),q[7]||{},5,q[1])
      await a.wait()
      if(q[8])await a.step(96,{zoom:q[8],crouch:q[1]<1.1})
      const s=a.draw('clean'),enter=performance.now()-before
      let source,delta
      const input=window.inspectLight(windows,false,array=>{if(cull)source=array})
      if(cull){
        const gl=document.querySelector('#screen').getContext('webgl2')
        function visible(){
          const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
          gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          return pixels
        }
        function compare(left,right,limit){
          let peak=0,diff=0,mass=0,pixel=-1
          for(let i=0;i<left.length;i+=4){
            const max=Math.max(Math.abs(left[i]-right[i]),Math.abs(left[i+1]-right[i+1]),Math.abs(left[i+2]-right[i+2]))
            if(max>peak){peak=max;pixel=i/4}
            if(max>limit)diff++
            mass+=max
          }
          return {diff,peak,mass,pixel}
        }
        function linear(v){
          a.culling(v);a.draw('clean')
          let field
          window.inspectLight({},false,array=>field=array)
          return field
        }
        const before=visible(),full=linear(false),screen=compare(before,visible(),1)
        delta={...compare(source,full,.001),screen,samples:s.samples}
        if(delta.diff&&s.samples>1){
          // Resolve the same Metal MSAA frame twice in reversed order.
          // Compare each state against itself and retain the raw result.
          const u=linear(false),v=linear(true)
          delta.repeat={pair:compare(u,v,.001),full:compare(u,full,.001),culled:compare(v,source,.001)}
        }
        a.culling(true);a.draw('clean')
      }
      return {q,room:s.room,eye:s.y,ground:s.ground,pose:s.pose,tripod:s.optic,time:s.time,enter,ev:input.ev,
        programs:s.programs,calls:s.gpu.calls,triangles:s.gpu.triangles,lost:s.lost,
        culled:s.culled,stats:s.stats.find(l=>l.id==='N+1'),input,delta}
    },{q,windows:windows[id],cull:has('cull')})
    report.views[id]=audit
    assert.equal(audit.room,id==='returnF'?'F':id==='acrossF'?'back':'south',id)
    assert(audit.ground&&!audit.lost&&audit.stats&&audit.triangles>0&&audit.calls>0,id)
    if(current){
      assert.equal(audit.stats.checksum,stats.checksum)
      if(id==='returnF')assert(audit.culled.includes('lift')&&audit.calls<74,'Remove the preloaded car behind F')
      const {header,jamb,paint,record,panel,slips}=audit.input.patch
      // An opaque plug in the middle of the jamb lost nearly all of
      // the light on the inner half of the F lintel before this repair.
      if(id==='doorF')assert(header.mid>.084*paint.mid&&header.mid<jamb.mid&&jamb.mid<paint.mid,'F return')
      if(id==='end')assert(record.mid>panel.mid*4&&slips.mid>panel.mid*2,'slips lost against the felt')
    }
    if(low)assert.equal(audit.input.hdr,false)
    assert.equal(audit.input.hot,0,id+' highlight spike')
    if(audit.delta&&current){
      const d=audit.delta
      if(d.diff||d.screen.diff)console.log('compare',id,JSON.stringify(d))
      // Match the paired 8-bit criterion of sight-test.mjs, with a second
      // linear-light comparison. A single-sample path must be identical.
      const samples=audit.input.w*audit.input.h
      const edge=d.samples>1&&d.screen.diff<=.0001*samples&&d.screen.peak<=48&&d.screen.mass<=.00035*samples
      // Stable changes at a contour are kept in the report. Reject a
      // true missing object even if the final DV image happens to hide it.
      const minor=v=>v.peak<.01&&v.diff<=4&&v.mass<.05
      assert(!d.diff&&!d.screen.diff||edge&&minor(d)&&(!d.repeat||minor(d.repeat.pair)),
        id+' culling '+JSON.stringify(d))
    }
    console.log(id,audit.room,audit.calls,audit.triangles,audit.input.peak,audit.input.ev)
    assert(audit.calls<90&&audit.triangles<320000,id+' draw budget '+audit.calls+' '+audit.triangles)
    if(has('meter')&&windows[id])console.log(id,JSON.stringify(audit.input.patch))
    if(!has('images'))continue
    for(const mode of has('one')?['clean']:['clean','dv','clay']){
      const snap=await page.evaluate(mode=>{
        const a=poolQA,s=a.draw(mode)
        return {pose:s.pose,time:s.time,eye:s.y,tripod:s.optic,png:mode==='dv'?null:a.image()}
      },mode)
      for(const k of ['pose','time','eye','tripod'])assert.deepEqual(snap[k],audit[k],id+' '+mode+' '+k)
      const png=snap.png?Buffer.from(snap.png.split(',')[1],'base64'):await page.screenshot()
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
      writeFileSync(dir+'/'+id+'-'+mode+'.png',png)
    }
  }
  if(has('play')){
    report.tour=await tour(page)
    console.log('60 Hz',JSON.stringify(report.tour))
  }
  if(has('profile')){
    // Include the full DV pipeline. Distinguish rAF spacing from the
    // CPU time spent submitting one tick and its frame on this machine.
    report.profile={}
    for(const id of ['south','doorF','returnF','end','loadF']){
      const times=await page.evaluate(async q=>{
        const api=poolQA
        await api.place('N+1',q.slice(0,6),q[7],5,q[1]);await api.wait()
        const start=api.draw('dv'),wall=[],cpu=[]
        let prev=0,calls=0,triangles=0
        for(let j=0;j<112;j++){
          const now=await new Promise(requestAnimationFrame),t=performance.now()
          api.point({yaw:start.pose.yaw+.47*Math.sin(j*Math.PI/24)})
          const s=await api.step(1,{},true)
          if(s.lost||s.passCount||s.programs!==start.programs)throw Error('lost context, unexpected reflection pass or program churn')
          if(j>=16){
            wall.push(now-prev);cpu.push(performance.now()-t)
            calls=Math.max(calls,s.gpu.calls)
            triangles=Math.max(triangles,s.gpu.triangles)
          }
          prev=now
        }
        const percentile=a=>{
          a.sort((u,v)=>u-v)
          return [a[48],a[91],a[95]].map(v=>+v.toFixed(2))
        }
        return {frames:wall.length,calls,triangles,programs:start.programs,frameMs:percentile(wall),submitMs:percentile(cpu)}
      },views[id])
      console.log('profile',id,JSON.stringify(times))
      report.profile[id]=times
    }
  }
  if(has('loss')){
    report.loss=await page.evaluate(async q=>{
      const api=poolQA,canvas=document.querySelector('#screen'),gl=canvas.getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext)throw Error('WEBGL_lose_context missing')
      await api.place('N+1',q.slice(0,6),{power:1,letter:1,paper:1,clinic:1},5,q[1])
      await api.wait()
      const before=api.draw('clean'),png=api.image(),start=performance.now()
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),160),{once:true})
      ext.loseContext()
      while(gl.isContextLost()||api.state().lost||api.state().recoveries===before.recoveries){
        if(performance.now()-start>22000)throw Error('context not restored')
        await new Promise(requestAnimationFrame)
      }
      const end=api.draw('clean')
      return {same:png===api.image(),flags:end.flags,room:end.room,ms:Math.round(performance.now()-start)}
    },views.end)
    assert.equal(report.loss.room,'south')
    assert(report.loss.same,'context restore changed F')
    for(const k of ['power','letter','paper','clinic'])assert(report.loss.flags[k])
    console.log('context loss',JSON.stringify(report.loss))
  }
  assert.deepEqual(network,[])
  assert.deepEqual(faults,[])
  writeFileSync(dir+'/report.json',JSON.stringify(result,null,2))
}finally{await browser.close()}
