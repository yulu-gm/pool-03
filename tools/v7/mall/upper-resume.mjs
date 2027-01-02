// Resume the previously walkable M2 greybox against today's furnished site.
// These are grid samples, not player percentages. No external slot or Git
// history is needed to run this regression.
import assert from 'node:assert/strict'
import { buildDeck } from '../../../src/v7/mall/adjacent/index.ts'
import { Ground } from '../../../src/v7/shared/body.ts'
import { contains, WALKER } from '../../../src/v7/shared/space.ts'
import { Joinery } from '../../../src/galleria/kit.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { upperSite } from '../../../src/v7/mall/upper/solids.ts'
import { roomAt, landings, bounds, hides } from '../../../src/v7/mall/upper/plan.ts'
import { staticSurvey } from '../../../src/v7/mall/solids.ts'

const left=Math.floor(bounds.x0),top=Math.floor(bounds.z0)
const scale=process.argv.includes('--stress')?40:10
const width=(Math.ceil(bounds.x1)-left)*scale+1, rows=(Math.ceil(bounds.z1)-top)*scale+1
const at=i=>[i%width/scale+left,Math.floor(i/width)/scale+top]
const key=(x,z)=>Math.round((x-left)*scale)+Math.round((z-top)*scale)*width
function flood(g){
  const free=new Float64Array(width*rows).fill(-100)
  for(let i=0;i<free.length;++i){
    const [x,z]=at(i)
    let y=-100
    for(const s of g.supports.at(x,z))if(contains(s,x,z,1e-5)&&s.y>y)y=s.y
    if(y>=0&&!g.hit(x,z,y))free[i]=y
  }
  const start=key(...landings.K)
  assert(free[start]>=0)
  const ok=new Set([start])
  for(const i of ok)for(const off of [1,-1,-width,width,width+1,width-1,-width+1,-width-1]){
    const j=i+off
    if(j<0||j>=free.length||Math.abs(j%width-i%width)>1||ok.has(j))continue
    if(free[j]>=0&&Math.abs(free[j]-free[i])<=WALKER.step+.0001)ok.add(j)
  }
  return {free,ok}
}
const grey=buildDeck('M2'),before=flood(new Ground(grey))
grey.dispose()
const data=staticSurvey()
for(const _ of upperGeometry(new Joinery(()=>{}),data.survey)){}
const {ground,recoverPosition}=upperSite(data), after=flood(ground)
let moved=0, max=0
for(const i of before.ok){
  const [x,z]=at(i), y=ground.floor(x,z,before.free[i])
  if(Number.isFinite(y)&&!ground.hit(x,z,y)){
    assert.equal(recoverPosition({floor:'M2',x,y,z,yaw:0,pitch:0}),undefined,'Moved a reachable pose')
    assert(after.ok.has(i)&&Math.abs(after.free[i]-y)<1e-4,'Stranded or under the rake '+[x,y,z])
    continue
  }
  const saved={floor:'M2',x,y:before.free[i],z,yaw:.875,pitch:.212}
  const p=recoverPosition(saved)
  assert(p,'No alternative for '+[x,y,z])
  assert.equal(roomAt(p.x,p.z),roomAt(x,z))
  assert.equal(p.yaw,saved.yaw)
  assert.equal(p.pitch,saved.pitch)
  assert(!ground.hit(p.x,p.z,p.y) && after.ok.has(key(p.x,p.z)))
  assert(Math.abs(after.free[key(p.x,p.z)]-p.y)<1e-4)
  assert(Math.abs(p.y-saved.y)<=WALKER.step+.0001)
  max=Math.max(max,Math.hypot(x-p.x,z-p.z))
  ++moved
}
assert(before.ok.size>900*scale**2&&moved>0&&max<=2.4001)
const base={floor:'M2',x:8,y:0,z:-6.5,yaw:0,pitch:0}
assert(recoverPosition(base))
for(const h of hides)if(h.kind==='locker'){
  for(const y of [0,.15]){
    const saved={...base,x:h.x,y,z:h.z,yaw:1.79,pitch:-.17}
    const p=recoverPosition(saved)
    const [x,z]=h.fronts[0]
    assert.deepEqual(p,{...saved,x,y:0,z})
    assert(!ground.hit(x,z,0)&&after.ok.has(key(x,z)),'Stranded in '+h.id)
    assert.equal(recoverPosition(p),undefined)
  }
}
for(const invalid of [{y:99},{floor:'M1'},{x:9000},{x:0,z:-20}])
  assert.equal(recoverPosition({...base,...invalid}),undefined)
console.log('M2 resume',before.ok.size,'old positions,',before.ok.size-moved,'unchanged,',moved,
  'recovered within the same room, farthest',max.toFixed(3),'m')
