// Drawn sections and walking checks use the finished geometry on both sides
// of K/L. The placeholder deck is intentionally absent from this test.
import assert from 'node:assert/strict'
import { Group, Ray, Vector3 } from 'three'
import { modules } from '../modules.mjs'
import { Joinery, k } from '../../../src/galleria/kit.ts'
import { staticSurvey, site } from '../../../src/v7/mall/solids.ts'
import { geometry } from '../../../src/v7/mall/geometry.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { upperSite } from '../../../src/v7/mall/upper/solids.ts'
import { rooms, byId, anchors, landings } from '../../../src/v7/mall/upper/plan.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { navigation } from '../../../src/v7/shared/navigation.ts'
import { transfer } from '../../../src/v7/shared/seams.ts'
import { origin } from '../../../src/v7/shared/world.ts'
import { circuits } from '../../../whitebox/v7h/circuits.js'

const { Journey } = await modules("export { Journey } from './src/v7/shared/journey.ts'")
const doors=new Map(rooms.flatMap(r=>r.doors.map(d=>[d.key,d])))
const close=(a,b)=>Math.abs(a-b)<1e-5
const numbers={triangles:0,planes:0,walls:0,headerEnds:0,walks:0,changes:0,sections:0}
const planes=new Map(), cells=new Map()
const cell=(x,z)=>Math.floor(x)+Math.floor(z)*4096
const stamp=(axis,position,sign)=>axis+'/'+Math.round(position*1e5)+'/'+sign
const isShell=tag=>tag.startsWith('upper:shell:')||tag==='upper:services'

// Each Joinery patch consists of four vertices and two indexed triangles.
// Compare only true rectangles with the same outward normal. In particular
// a coincident bounding box around the mitres of the soffit is legitimate.
function compare(tag,quad) {
  for(let axis=0;axis<3;axis++){
    const x=(axis+1)%3, y=(axis+2)%3
    const at=quad[0].getComponent(axis)
    if(quad.some(p=>Math.abs(p.getComponent(axis)-at)>1e-7))continue
    const u=quad.map(p=>p.getComponent(x)), v=quad.map(p=>p.getComponent(y))
    const sign=Math.sign((u[1]-u[0])*(v[3]-v[0])-(v[1]-v[0])*(u[3]-u[0]))
    if(!sign)continue
    const id=stamp(axis,at,sign)
    let list=planes.get(id)
    if(!list&&!isShell(tag))continue
    const a=Math.min(...u),b=Math.max(...u),c=Math.min(...v),d=Math.max(...v)
    if(b-a<1e-5||d-c<1e-5)continue
    if(u.some(t=>!close(t,a)&&!close(t,b))||v.some(t=>!close(t,c)&&!close(t,d)))continue
    if(new Set(u.map((t,i)=>2*Number(close(t,a))+Number(close(v[i],c)))).size!==4)continue
    if(!list)planes.set(id,list=[])
    for(const p of list) {
      if(Math.min(p.b,b)-Math.max(p.a,a)>1e-5 && Math.min(p.d,d)-Math.max(p.c,c)>1e-5)
        assert.fail('overlapping faces at '+id+' '+p.tag+' / '+tag+' '+[a,b,c,d])
    }
    if(isShell(tag)){
      numbers.planes++
      list.push({a,b,c,d,tag})
    }
    return
  }
}

// The plaster field under the ticket canopy has four mitres. Check both
// winding and chart type. A triangle carrying a rectangular chart samples
// outside the field and produces a black wedge even on correctly lit tiles.
let plaster=0,corners=0,riserEnd=-Infinity,clockEdge=Infinity
function soffit([a,b,c,d],vertex) {
  const u=b.clone().sub(a), v=d.clone().sub(a)
  const area=v.clone().cross(u).y
  assert.ok(area>0,'inverted canopy')
  if(c.equals(d)){
    assert.ok(vertex&&area<.10,'mis-projected mitre')
    corners++
    plaster+=area*.5
  }else{
    assert.ok(!vertex&&close(u.dot(v),0)&&u.clone().add(d).distanceTo(c)<1e-6,'skewed plaster chart')
    plaster+=area
  }
}

function build(upper) {
  const data=staticSurvey(), offset=origin[upper?'M2':'M1'].map((n,i)=>n-origin.M2[i])
  const kit=new Joinery(({tag,pos,normals,ix,material,light})=>{
    if(isShell(tag)){
      numbers.triangles+=ix.length/3
      assert.ok(pos.every(Number.isFinite),tag)
      for(let i=0;i<normals.length;i+=3)
        assert.ok(close(Math.hypot(normals[i],normals[i+1],normals[i+2]),1),tag+' normal')
      if(tag==='upper:services'){
        assert.ok(kit.lampData.every(Number.isFinite))
        numbers.lights=kit.lampData.length/8
        numbers.battery=kit.lampData.filter((n,i)=>i%8===7&&Math.abs(n)===3).length
        numbers.print=[...kit.plates.values()].reduce((sum,p)=>sum+(p.w+8)*(p.h+8),0)
        assert.ok([...kit.plates.keys()].every(k=>k.startsWith('u2:')))
      }
    }
    for(let i=0;i<pos.length;i+=12){
      if(!upper&&Math.max(pos[i+1],pos[i+4],pos[i+7],pos[i+10])+offset[1]<-.78)continue
      const quad=[0,3,6,9].map(j=>new Vector3(pos[i+j]+offset[0],pos[i+j+1]+offset[1],pos[i+j+2]+offset[2]))
      compare(tag,quad)
      if(tag==='upper:shell:boxOffice'&&material[i/12*16+3]===k.render&&close(quad[0].y,3.835))
        soffit(quad,light[i/12*8]<0)
      // Measure the protruding clamp and tray edges in the actual mesh.
      if(tag==='upper:services'||tag==='tenant:pantry')for(const {x,y,z} of quad){
        if(x< -24.72||x> -24.2999||y<.8||y>2.25||z< -12.79||z> -11)continue
        if(tag==='upper:services')riserEnd=Math.max(riserEnd,z)
        else clockEdge=Math.min(clockEdge,z)
      }
      const xs=quad.map(p=>p.x), zs=quad.map(p=>p.z)
      const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
      if(r-l<1e-7||b-t<1e-7)continue
      const patch={quad,l,r,t,b,tag}
      for(let x=Math.floor(l-1e-6);x<=r+1e-6;x++)for(let z=Math.floor(t-1e-6);z<=b+1e-6;z++){
        const key=cell(x,z)
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(patch)
      }
    }
  })
  for(const _ of (upper?upperGeometry:geometry)(kit,data.survey)){}
  return upper?upperSite(data):site(data)
}

const M2=build(true),M1=build(false)
assert.ok(numbers.triangles<100000&&numbers.print<1300000)
assert.ok(numbers.lights>0&&numbers.battery>0&&numbers.battery<numbers.lights)
assert.equal(rooms.length,12)
assert.equal(doors.size,19)
assert.equal([...doors.values()].filter(d=>d.tag).length,2)
assert.equal(corners,4)
assert.ok(close(plaster,8.734*2.074-2*(.622-.683*.586)**2),'incomplete soffit')
assert.ok(Number.isFinite(clockEdge-riserEnd)&&clockEdge-riserEnd>=.10,'riser crosses OUT tray')
numbers.clockGap=+(clockEdge-riserEnd).toFixed(3)

// Sweep 10 mm stations along each room centreline. Check the physical
// barrier and the facing independently, including walls beyond the stair
// owners' visibility range. Corners stop at the intersecting liner.
let area=0
for(const r of rooms){
  const floor=M2.supports.find(p=>p.id===r.id)
  assert.deepEqual(floor,{id:r.id,x0:r.l,x1:r.right,z0:r.t,z1:r.b,y:0})
  area+=r.w*r.d
  for(const [side,line] of Object.entries({N:r.t,S:r.b,W:r.l,E:r.right})) {
    const across='NS'.includes(side), sign='NW'.includes(side)?1:-1
    const a=across?r.l:r.t, b=across?r.right:r.b
    const plane=line+sign*(r.id==='promenade'&&side==='S'?.114:.1)
    const walls=planes.get(stamp(across?2:0,plane,sign))??[]
    const openings=r.doors.filter(d=>d.s===side)
    for(let t=a+.005;t<b;t+=.01){
      if(openings.some(d=>Math.abs((across?d.x:d.z)-t)<d.width/2))continue
      const point=across?[t,line]:[line,t]
      assert.ok(M2.ground.hit(...point,0,1.75,.001),r.id+' unblocked '+point)
      if(t>a+.116&&t<b-.116)assert.ok(walls.some(q=>{
        const u=across?t:1.58,v=across?1.58:t
        return u>=q.a-1e-5&&u<=q.b+1e-5&&v>=q.c-1e-5&&v<=q.d+1e-5
      }),r.id+' missing liner '+point)
      numbers.walls++
    }
  }
}
assert.ok(close(area,1584.2))

const ray=new Ray(new Vector3(),new Vector3(0,1,0)), point=new Vector3()
const circle=[[0,0],...Array.from({length:16},(_,i)=>[.31*Math.cos(i*Math.PI/8),.31*Math.sin(i*Math.PI/8)])]
let clearance=Infinity,threshold=0
function section(x,z,label) {
  ray.origin.set(x,-.025,z)
  let top=Infinity,floor=-Infinity,source
  for(const p of cells.get(cell(x,z))??[]) {
    if(x<p.l-1e-6||x>p.r+1e-6||z<p.t-1e-6||z>p.b+1e-6)continue
    const [a,b,c,d]=p.quad
    if(!ray.intersectTriangle(a,b,c,false,point)&&!ray.intersectTriangle(c,d,a,false,point))continue
    if(point.y<=.02)floor=Math.max(floor,point.y)
    else if(point.y<top){top=point.y;source=p.tag}
  }
  assert.ok(floor>=-1e-5,label+' no floor at '+[x,z])
  assert.ok(Number.isFinite(top)&&top-floor>=2.1,label+' obstruction '+source+' '+[x,z,top])
  numbers.sections++
  clearance=Math.min(clearance,top-floor)
  threshold=Math.max(threshold,floor)
}

// Exercise Journey's actual substeps, blocker checks and coordinate
// transfer. Walk each opening in both directions with five lateral tracks.
const save={pose:{},flags:{}}
const journey=new Journey({scene:new Group(),save},async()=>{},e=>{throw e})
for(const [floor,{ground}] of Object.entries({M1,M2})) {
  journey.registry.register(floor,async()=>({create:()=>({
    floor,ground,root:new Group(),dispose(){},entered(via){if(via)numbers.changes++}
  })}))
}
for(const d of doors.values()){
  const dx='EW'.includes(d.s)?1:0,dz=d.s==='N'?1:d.s==='S'?-1:0
  // The L landing has handrails inside the outer door liner.
  const half=d.tag==='L'?.61:d.width/2-.52
  const at=(u,t)=>({x:d.x+u*dx+t*dz,y:0,z:d.z+u*dz-t*dx,floor:'M2',yaw:.17,pitch:-.02})
  const lintel=M2.ground.hit(d.x,d.z,0,2.49)
  assert.equal(lintel?.id,'lintel:'+d.key)
  for(const side of [-1,1]){
    // Check the material return on both ends, especially the exposed
    // 69 mm outside the liner visible looking parallel to the opening.
    const end=dx?d.z:d.x, axis=dx?2:0
    const caps=planes.get(stamp(axis,end+side*d.width/2,side))
    assert.ok(caps?.some(p=>{
      const [lo,hi,start,stop]=dx?[p.c,p.d,p.a,p.b]:[p.a,p.b,p.c,p.d]
      const transverse=dx?d.x:d.z
      return close(lo,lintel.bottom)&&close(hi-lo,.16)&&start<transverse-.168&&stop>transverse+.168
    }),d.key+' open header '+side)
    numbers.headerEnds++
    const edge=at(0,side*(d.width/2-.08))
    assert.ok(M2.ground.hit(edge.x,edge.z,0,1.75,.001)?.id.includes('jamb'),d.key)
    if(d.tag){
      if(d.tag==='L'){
        const q=transfer(at(-.11,side*.70),'M1'),p=at(.11,side*.70)
        assert.equal(M1.ground.hit(q.x,q.z,q.y)?.id,'rail:L')
        assert.equal(M2.ground.hit(p.x,p.z,p.y)?.id,'rail:L')
      }
      // A capsule reaches across the ownership plane. Test both walls
      // to a quarter millimetre on each side of its limiting position.
      for(const [height,radius] of [[WALKER.height,WALKER.radius],[2.1,.316],[2.1,.32]]){
        const limit=(d.tag==='L'?.9605:1.0395)-radius
        for(const delta of [-.00025,.00025]){
          const p=at(0,side*(limit+delta)),q=transfer(p,'M1')
          const id=d.tag==='L'?'rail:L':'jamb:'+d.key
          for(const [plate,v] of [[M1,q],[M2,p]]){
            assert.equal(plate.ground.hit(v.x,v.z,v.y,height,radius)?.id,delta>0?id:undefined)
          }
        }
      }
    }
  }
  for(const t of [-half,-half/2,0,half/2,half])for(const sign of [-1,1]){
    const start=at(-sign*.44,t), count=numbers.changes
    assert.ok(await journey.place(d.tag&&sign>0?transfer(start,'M1'):start),d.key)
    await journey.prepare()
    for(let j=-11;j<=11;j++){
      if(j>-11)journey.move(.04*dx*sign,.04*dz*sign)
      const p=transfer(save.pose,'M2'), q=at(j*.04*sign,t)
      assert.ok(close(p.x,q.x)&&close(p.z,q.z)&&close(p.y,0),d.key+' drift '+[p.x,p.z,t,j])
      assert.ok(!journey.ground().hit(save.pose.x,save.pose.z,save.pose.y,2.1,.316),d.key+' blocked')
      if(sign>0)for(const [u,v] of circle)section(q.x+u,q.z+v,d.key)
    }
    assert.equal(numbers.changes-count,d.tag?1:0,d.key)
    assert.equal(save.pose.floor,d.tag&&sign<0?'M1':'M2')
    numbers.walks++
  }
}
assert.equal(numbers.changes,20)
assert.ok(threshold<=.01601)
console.log('M2 construction', {area:+area.toFixed(2),...numbers,
  clearance:+clearance.toFixed(4),threshold:+threshold.toFixed(4)})

// Walk into a handrail or jamb, hold forward, then steer diagonally
// towards the centre without first backing off the landing.
let slides=0
for(const d of doors.values())if(d.tag){
  const forward=d.s==='N'?-1:1
  for(const side of [-1,1])for(const step of [.012,.026,.043]){
    const start={floor:'M2',x:d.x+side*(d.tag==='L'?.72:.7298),y:0,z:d.z-forward*.62,yaw:0,pitch:0}
    assert(await journey.place(start))
    await journey.prepare()
    const count=numbers.changes
    for(let j=0;j<.85/step;j++)journey.move(0,step*forward)
    assert.equal(save.pose.floor,'M2')
    const p=transfer(save.pose,'M1')
    assert(!M1.ground.hit(p.x,p.z,p.y),'Upper landing overlaps '+d.tag)
    for(let j=0;j<.61/step;j++)journey.move(-side*step,step*forward)
    assert.equal(save.pose.floor,'M1','Failed to slide away from '+d.tag)
    assert.equal(numbers.changes-count,1)
    slides++
  }
}
journey.registry.dispose()
console.log('K/L diagonal descents past both jambs',slides)

// Paths between two doors must stay in the room. Stitch those constrained
// legs into V7H loops so a shortcut in the global graph cannot fake a ring.
const location=d=>[d.x,d.z]
const {ground,height}=M2
const pairs=rooms.reduce((sum,r)=>sum+r.doors.length*(r.doors.length-1)/2,0)
assert.equal(circuits.M2.length,doors.size-2-rooms.length+1)
assert.ok(!M2.nav.visible(location(doors.get('boxOfficelightTrap')),location(doors.get('lightTrapfilm'))))
assert.ok(!M2.nav.visible(location(doors.get('filmfilmExit')),location(doors.get('filmExiteastLink'))))
for(const [h,radius] of [[WALKER.height,WALKER.radius],[2.1,.316]]){
  const local=new Map()
  const stats={pairs:0,loops:0,approaches:0,metres:0,steps:0}
  const follow=(path,label)=>{
    assert.ok(path?.length,label+' missing route')
    const p={x:path[0][0],y:height(...path[0]),z:path[0][1]}
    assert.ok(!ground.hit(p.x,p.z,p.y,h,radius),label+' start')
    for(const [x,z] of path.slice(1)){
      const a=p.x,b=p.z,length=Math.hypot(x-a,z-b),n=Math.ceil(length/.04)
      for(let j=1;j<=n;j++){
        const u=a+j/n*(x-a),v=b+j/n*(z-b)
        assert.ok(ground.step(p,u,v,h,radius),label+' blocked at '+[u,v]+' by '+ground.hit(u,v,p.y,h,radius)?.id)
        assert.ok(close(p.y,height(u,v)),label+' step at '+[u,v])
      }
      stats.metres+=length
      stats.steps+=n
    }
  }
  for(const r of rooms){
    // An independent, room-local 20 cm grid prevents shortcuts out of
    // the room. The landing routes below use the actual pursuit grid.
    const nav=navigation(ground,{x0:r.l,x1:r.right,z0:r.t,z1:r.b},2.1,.320,.20,height)
    local.set(r.id,nav)
    for(const [i,d] of r.doors.entries())for(const other of r.doors.slice(i+1)){
      const label=[r.id,d.key,other.key].join('/')
      const path=nav.route(location(d),location(other))
      assert.ok(path?.every(([x,z])=>x>=r.l-.001&&x<=r.right+.001&&z>=r.t-.001&&z<=r.b+.001),
        label+' no interior connection')
      follow(path,label)
      follow([...path].reverse(),label)
      stats.pairs++
    }
  }
  assert.equal(stats.pairs,pairs)
  for(const [name,,ids] of circuits.M2){
    const nodes=ids.map((id,i)=>location(byId[id].doors.find(d=>d.o===ids[(i+1)%ids.length])))
    const loop=[nodes.at(-1)]
    for(const [i,id] of ids.entries()){
      const leg=local.get(id).route(loop.at(-1),nodes[i])
      assert.ok(leg,name+' '+id)
      loop.push(...leg.slice(1))
    }
    assert.deepEqual(loop.at(-1),loop[0])
    follow(loop,name)
    follow([...loop].reverse(),name)
    stats.loops++
  }
  const targets=[...Object.values(anchors),...[...doors.values()].map(location)]
  for(const start of Object.values(landings))for(const end of targets){
    if(close(start[0],end[0])&&close(start[1],end[1]))continue
    const label=start+' to '+end
    const path=M2.nav.route(start,end)
    follow(path,label)
    follow([...path].reverse(),label)
    stats.approaches++
  }
  stats.metres=+stats.metres.toFixed(2)
  console.log('M2 routes, both directions',{h,radius,...stats})
}
