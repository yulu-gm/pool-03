// Flood the furnished floor twice, independently. A complete door graph
// can still leave an unreachable strip *inside* a room (notably the back
// of the projector). Closed cupboards are not valid standing positions.
import assert from 'node:assert/strict'
import { Joinery } from '../../../src/galleria/kit.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { approach } from '../../../src/v7/mall/gameplay/steer.ts'
import { staticSurvey } from '../../../src/v7/mall/solids.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { bounds, landings, roomAt, rooms } from '../../../src/v7/mall/upper/plan.ts'
import { upperSite, patrolGrid } from '../../../src/v7/mall/upper/solids.ts'

const data=staticSurvey()
for(const _ of upperGeometry(new Joinery(()=>{}),data.survey)){}
const {ground,height,nav}=upperSite(data)
// Solid details extending past the wall plane. Keep the two rear
// passages traversable at the full planning radius, including turns.
assert.equal(ground.hit(3.48,-8.71,1.65)?.id,'film:lamp-switch')
for(const sign of [-1,1]){
  assert.equal(ground.hit(sign*7.1,-23.30)?.id,'film:return')
  assert.equal(ground.hit(sign*7.78,-23.32)?.id,'film:pilaster')
  assert(ground.hit(24.39+sign*2.48,5.94)?.id.includes(':tie:'))
  const x=sign*1.448
  assert(nav.clear([x-.61,-7.476],[x+.61,-7.476]))
  const wall=ground.hit(x,-7.41,1.65),machine=ground.hit(x,-7.60,1.65)
  assert(Math.abs(wall.z0-machine.z1-.700)<1e-5)
}
const stress=process.argv.includes('--stress')
function raster({x0,z0,x1,z1,pitch}){
  const w=Math.ceil((x1-x0)/pitch)+1, h=Math.ceil((z1-z0)/pitch)+1
  const point=i=>[x0+i%w*pitch,z0+Math.floor(i/w)*pitch]
  const nearest=([x,z])=>Math.round((x-x0)/pitch)+w*Math.round((z-z0)/pitch)
  function flood(edge){
    const seen=new Uint8Array(w*h), queue=new Int32Array(w*h)
    let count=1
    queue[0]=nearest(landings.K)
    assert(edge(queue[0],queue[0]),'K landing occupied')
    seen[queue[0]]=1
    const offsets=[1,-1,w,-w]
    for(let k=0;k<count;k++)for(const offset of offsets){
      const i=queue[k],j=i+offset
      if(j<0||j>=seen.length||seen[j]||Math.abs(j%w-i%w)>1||!edge(i,j))continue
      seen[j]=1
      queue[count++]=j
    }
    return {seen,queue:queue.subarray(0,count)}
  }
  return {w,n:w*h,point,nearest,flood}
}
const patrol=raster(patrolGrid)
const nodes=Array.from({length:patrol.n},(_,i)=>patrol.point(i))
const valid=nodes.map(p=>nav.clear(p,p))
const connected=patrol.flood((i,j)=>valid[j] && nav.clear(nodes[i],nodes[j]))
// Search the same neighbourhood as navigation.closest, keeping the
// nearest reachable edge even if a closer sample is behind a partition.
const offsets=[]
for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++)offsets.push(z*patrol.w+x)
function canApproach(p){
  const centre=patrol.nearest(p)
  if(valid[centre] && nav.clear(nodes[centre],p))return connected.seen[centre]
  let nearest=Infinity, result=false
  for(const offset of offsets){
    const i=centre+offset
    if(!valid[i]||Math.abs(i%patrol.w-centre%patrol.w)>3)continue
    const d=(p[0]-nodes[i][0])**2+(p[1]-nodes[i][1])**2
    if(d<nearest && nav.clear(nodes[i],p)){
      result=connected.seen[i]
      nearest=d
    }
  }
  return result
}

const pitch=stress?.025:.10
const player=raster({...bounds,x0:Math.floor(bounds.x0),z0:bounds.z0-.10,
  z1:bounds.z1+.10,x1:Math.ceil(bounds.x1),pitch})
const feet=new Float64Array(player.n).fill(-Infinity)
for(let i=0;i<player.n;i++){
  const [x,z]=player.point(i),y=height(x,z)
  if(Number.isFinite(ground.floor(x,z,y))&&!ground.hit(x,z,y))feet[i]=y
}
const free=player.flood((i,j)=>Math.abs(feet[i]-feet[j])<=WALKER.step+.0001)
const covered=new Set()
let shifted=0
for(const i of free.queue){
  const p=player.point(i),target=approach(nav,p)
  const room=roomAt(...p)
  covered.add(room?.id)
  if(p!==target){
    shifted++
    const y=height(...target)
    assert(Math.hypot(p[0]-target[0],p[1]-target[1])<.76 && Math.abs(y-feet[i])<.49 &&
      ground.sight(target,p,y+.91,true,feet[i]+.91,.515),'No physical contact at '+p)
  }
  if(!canApproach(target))assert.fail('Patrol isolated from '+room?.id+' at '+p+' via '+target)
}
assert(rooms.every(r=>covered.has(r.id)))
assert(free.queue.length*pitch*pitch>900 && shifted>0,'Unexpected floor coverage')
console.log('M2 patrol reach',pitch*1000,'mm •',free.queue.length,'walkable samples •',shifted,
  'offset goals •',connected.queue.length,'connected patrol nodes •',rooms.length,'rooms')
