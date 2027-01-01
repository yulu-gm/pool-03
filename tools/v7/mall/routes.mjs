import assert from 'node:assert/strict'
import { buildSite } from './site.mjs'
const m=await buildSite(), g=m.ground
const flatOnly=process.argv.includes('--flat')
const failures=[]
const expect=(q,...why)=>{if(!q)failures.push(why.join(' '))}
const distance=p=>p?.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-p[i][0],z-p[i][1]),0)
const fmt=p=>p.map(n=>n.toFixed(3)).join(',')
const sample=(a,b,fn)=>{
  const len=Math.hypot(...a.map((x,j)=>x-b[j]))
  const count=Math.max(1,Math.ceil(len/.036))
  for(let i=0;i<=count;i++){
    const p=a.map((v,j)=>v+(b[j]-v)*i/count)
    if(fn(p)===false)return false
  }
  return true
}
assert.equal(m.rooms.length,20)
assert.equal(m.circuits.length,11)
assert.equal(m.hides.length,4)
assert.ok(Math.abs(m.rooms.reduce((a,r)=>a+r.w*r.d,0)-3995.1)<1e-6)
assert.ok(m.kit.print.height<=4096)
for(const r of [...m.blocks,...m.supports]){
  assert.ok(r.x1>r.x0 && r.z1>r.z0 && (r.y!==undefined || r.top>r.bottom),JSON.stringify(r))
}
console.log({triangles:m.triangles,groups:m.groups,maxBatch:m.maxBatch,atlas:m.kit.map.height,print:m.kit.print.height,blocks:m.blocks.length,supports:m.supports.length})
const anchor=[-10.15,-10]
// Try to walk through the finished face, its hardware and the alarm
// station. A centre-line route alone misses a handle buried in a return.
function press(b,side,x) {
  const edge=side>0?b.z1:b.z0
  const p={x,z:edge+side*.85,y:0}
  const approach=g.hit(x,p.z)
  expect(!approach && g.floor(x,p.z)===0,'unreachable face',b.id,approach?.id)
  g.move(p,0,-side*1.7)
  const gap=side*(p.z-edge)
  expect(gap>=.31-1e-6 && gap<=.355 && !g.hit(p.x,p.z),'failed sweep',b.id,gap)
  expect(g.hit(x,edge+side*.309)?.id===b.id,'missed collision',b.id)
}
const stock=m.blocks.filter(b=>b.id.startsWith('stock:'))
assert.equal(stock.length,20)
const surveyedDoors=new Map(m.rooms.flatMap(r=>r.doors.map(d=>[d.key,d])))
for(const b of stock) {
  const key=b.id.split(':')[1],d=surveyedDoors.get(key)
  const lever=b.id.endsWith(':lever'),side=Math.sign(b.z0-d.z),toward=Math.sign(d.x-b.x0)
  press(b,side,(b.x0+b.x1)/2+(lever?0:toward*.12))
  const hinge=toward>0?b.x1:b.x0
  for(const c of m.blocks) {
    if(b===c || c.bottom>=b.top || c.top<=b.bottom)continue
    const overlapX=Math.min(b.x1,c.x1)-Math.max(b.x0,c.x0)
    const overlapZ=Math.min(b.z1,c.z1)-Math.max(b.z0,c.z0)
    expect(overlapX<.00001 || overlapZ<.00001,'embedded hardware',b.id,c.id)
    if(lever || !c.id.startsWith('shop:'))continue
    // Test the whole half-disc of the swing, including the last 22 mm
    // to the axis. Cases must still clear when a fire leaf releases.
    const dz=side>0?c.z0-b.z0:b.z1-c.z1
    if(dz<-(c.z1-c.z0))continue
    const dx=Math.max(0,c.x0-hinge,hinge-c.x1)
    expect(Math.hypot(dx,Math.max(0,dz))>b.x1-b.x0+.022,'blocked door swing',key,c.id)
  }
  if(!lever) expect(sample([d.x,d.z-.55],[d.x,d.z+.55],([x,z])=>!g.hit(x,z,0,2.1)),'blocked centre',key)
}
for (const part of ['cabinet','latch','station','clock','blade','bell']) {
  const b=m.blocks.find(b=>b.id==='passage:'+part)
  assert.ok(b,part)
  if(['clock','blade','bell'].includes(part))expect(b.bottom>=2.1,'low fixture',b.id)
  else press(b,-1,(b.x0+b.x1)/2+(part==='cabinet'?.11:0))
}
console.log('Surveyed 10 leaf swings, 23 contact sweeps, 3 overhead fixtures')
let legs=0, samples=0, travelled=0
const doors=new Set()
function follow(p,why) {
  if (!p) return
  const body={x:p[0][0],y:0,z:p[0][1]}
  for(let i=1;i<p.length;i++){
    const [x,z]=p[i]
    g.move(body,x-body.x,z-body.z)
    if (Math.hypot(body.x-x,body.z-z)>.002 || Math.abs(body.y)>.02) {
      expect(false,'movement diverged',why,fmt([x,z]),JSON.stringify(body))
      break
    }
    samples+=Math.ceil(Math.hypot(x-p[i-1][0],z-p[i-1][1])/.045)
  }
  travelled+=distance(p)
}
for (const r of m.rooms) {
  const entries=r.doors.filter(d=>!d.tag&&d.key!=='foamstore')
  const local = m.navigation(g,{x0:r.l,x1:r.right,z0:r.t,z1:r.b},2.1,.316,.19)
  for(const [i,d] of entries.entries()) {
    doors.add(d.key)
    const start=[d.x,d.z]
    const main=m.nav.route(anchor,start)
    expect(main,'blocked',d.key,g.hit(...start)?.id)
    if(main)follow(main,d.key)
    for (const entry of entries.slice(i+1)) {
      const p=local.route(start,[entry.x,entry.z])
      expect(p && p.every(([x,z])=>x>=r.l-.192&&x<=r.right+.192&&z>=r.t-.192&&z<=r.b+.192),'no interior path',r.id,d.key,entry.key)
      if(p) {
        follow(p,r.id+'/'+entry.key)
        follow([...p].reverse(),r.id+'/'+d.key)
      }
      legs++
    }
  }
}
assert.equal(doors.size,30)
for(const {ids,name} of m.circuits) {
  const points=ids.map((id,i)=>{
    const d=m.byId[id].doors.find(d=>d.o===ids[(i+1)%ids.length])
    assert.ok(d&&!d.tag&&d.key!=='foamstore')
    return [d.x,d.z]
  })
  let length=0
  for(const [j,p] of points.entries()) {
    const leg=m.nav.route(p,points[(j+1)%points.length])
    expect(leg,'missing circuit',name,j)
    if (leg) {follow(leg,name); length+=distance(leg)}
  }
  console.log(name,length.toFixed(2)+' m')
}
for(const h of m.hides){
  const center=[h.x,h.z]
  for(const front of h.fronts) {
    expect(!sample(front,center,([x,z])=>!g.hit(x,z)),'can walk straight in without lowering/opening',h.id)
    const p=m.nav.route(anchor,front)
    expect(p,'unreachable hide',h.id,front,g.hit(...front)?.id)
    follow(p,h.id)
  }
  if(h.kind==='desk') {
    for (const front of h.fronts) sample(front,center,([x,z])=>{
      const ob=g.hit(x,z,0,.8,.315)
      if(ob){expect(false,'blocked crawl',h.id,ob.id);return false}
    })
  } else {
    for(let i=0;i<=20;i++) {
      m.set(0,h.id,i/20)
      expect(!g.hit(h.x,h.z,.15,1.77,.315),'crushed by locker',h.id,i)
      expect(!g.hit(...h.fronts[0]),'front obstructed',h.id,i)
    }
    sample(center,h.fronts[0],([x,z])=>{
      const ob=g.hit(x,z,.15,1.77,.315)
      if(ob){expect(false,'blocked exit',h.id,ob.id);return false}
    })
    m.set(0)
  }
}
for(const id of ['alley','stockRun']) {
  const r=m.byId[id]
  expect(!m.nav.visible([r.l+.7,r.z],[r.right-.7,r.z]),'unbroken sightline',id)
}
for (const trial of m.chases) {
  for (const start of [trial.start,trial.hunter]) {
    const p=m.nav.route(start,trial.dest)
    expect(p,'chase path',trial.label,start,g.hit(...start)?.id)
    follow(p,trial.label)
  }
}
for (const [name,p] of Object.entries({...m.anchors,...m.landings})) {
  expect(m.nav.route(anchor,p),'blocked anchor',name,p,g.hit(...p)?.id)
}
const path=()=>m.nav.route(m.anchors.store,m.anchors.foam)
const closed=path()
expect(distance(closed)>40,'gate closed',JSON.stringify(closed))
expect(!m.nav.clear(m.anchors.store,m.anchors.foam),'gate passable when closed')
follow(closed,'gate closed')
m.set(1)
const open=path()
expect(distance(open)===9,'gate open',JSON.stringify(open))
follow(open,'gate open')
m.set(0)
console.log('Cargo door closed',distance(closed)?.toFixed(2),'m • open',distance(open),'m')
if(!flatOnly)for(const [tag,line] of Object.entries(m.paths)) {
  let count=0
  for(const points of [line,[...line].reverse()]) {
    const [x,y,z]=points[0], foot={x,y,z}
    for(let j=1;j<points.length;j++){
      const ok=sample(points[j-1],points[j],([x,y,z])=>{
        count++
        g.move(foot,x-foot.x,z-foot.z)
        const hit=g.hit(x,z,y,2.1)
        if(Math.hypot(foot.x-x,foot.z-z)>.001 || Math.abs(foot.y-y)>.041 || hit){
          expect(false,tag,'moving to',fmt([x,y,z]),'got',fmt([foot.x,foot.y,foot.z]),hit?.id,g.floor(x,z,y))
          return false
        }
      })
      if(!ok)break
    }
  }
  console.log('Passage',tag,count,'foot samples')
}
console.log(doors.size,'permanent doors,',legs,'interior pairs × 2,',samples,'player substeps,',travelled.toFixed(1),'m')
if(failures.length) {
  console.log('Failures',failures.length)
  for(const line of failures.slice(0,35))console.log(line)
  process.exitCode=1
} else console.log('M1 physical survey OK')
