import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {walkTest} from './hotel-walk.mjs'

const {measure,party,frame,rooms}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {frame,rooms} from './src/v7/shared/world'
  export {party} from './src/v7/main/hotel/service'
`)
const s=measure(party),r=rooms.party
const close=(a,b)=>Math.abs(a-b)<1e-5
assert.deepEqual([r.x,r.z,r.w,r.d,r.h],[-17.15,-9.1,18.9,12.6,3.7])
assert.equal(r.doors.length,1)
const [door]=r.doors
assert.deepEqual([door.o,door.s,door.x,door.z,door.width],['guest','S',-17.15,-2.8,2.4])
const world=frame(r.f).world(door.x,door.up,door.z)
assert(world.every((a,i)=>close(a,[-22.35,8.85,-.1][i])))
const match=(set,id,expected)=>assert.equal(set.filter(q=>q.id===id&&
  Object.keys(expected).every(k=>close(q[k],expected[k]))).length,1,id+' '+JSON.stringify(expected))

// The dining service and skirting must leave the old colliders in place.
// Six overlapping oriented boxes describe a round table in the mover.
for(const x of [-7.01,-3.44,3.44,7.01])for(const z of [-1.71,2.61])for(let i=0;i<6;i++){
  const yaw=i*Math.PI/3
  match(s.solids,'banquet-table',{x,y:.416,z,w:.546,h:.832,d:1.957,yaw:yaw/2})
  match(s.solids,'banquet-chair',{x:x+1.31*Math.sin(yaw),y:.463,z:z+1.31*Math.cos(yaw),w:.516,h:.926,d:.527,yaw})
}
match(s.walks,'banquet-step',{x:0,y:.16,z:-3.725,w:4.6,d:.35})
match(s.walks,'banquet-rostrum',{x:0,y:.328,z:-4.99,w:8.32,d:2.18})
match(s.solids,'worktable',{x:0,y:.7105,z:-4.93,w:4.64,h:.765,d:.84})
assert.equal(s.solids.length,100)
assert.equal(s.walks.length,2)
assert.equal(s.joints.length,0)
assert.equal(s.lights.length,25)
const bowls=s.parts.filter(p=>p.mat.mat==='lamp')
assert.equal(bowls.length,7)
for(const p of bowls){
  const [x,y,z]=p.original.elements.slice(12,15)
  assert(s.lights.some(l=>close(l.x,x)&&close(l.y,y-.177)&&close(l.z,z)&&close(l.w,.418)&&close(l.d,.418)))
}
const marked=key=>s.parts.filter(p=>p.mat.mark?.key==='H:'+key)
assert.equal(marked('place-188').length,4)
assert.equal(marked('place-crest').length,4)
assert.equal(marked('sponge').length,4) // two exposed faces on each side of the cut
assert.equal(marked('lobby-speaker').length,2)
const tops=marked('banquet-press')
assert.equal(tops.length,8)
for(const p of tops){
  const {index,attributes:{position:v}}=p.geometry
  let area=0
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    const normalY=(v.getZ(b)-v.getZ(a))*(v.getX(c)-v.getX(a))-(v.getX(b)-v.getX(a))*(v.getZ(c)-v.getZ(a))
    assert(normalY>0,'inverted triangle on a table')
    area+=normalY*.5
  }
  assert(Math.abs(area-Math.PI)<.003,'hole or overlap on a table')
}
for(const p of marked('lobby-speaker'))assert(close(p.matrix.elements[14],-6.15+.3078))
for(const {geometry:g,mat,matrix} of s.parts)if(g){
  const e=matrix.elements,h=(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))*.5
  assert(e[13]-h>-.00012&&e[13]+h<r.h+.004,'curved detail outside the shell')
  if(mat.mark)assert(g.attributes.uv?.array.every(t=>t>=-.00001&&t<=1.00001),'escaped label '+mat.mark.key)
  const n=g.attributes.position.count
  for(const a of Object.values(g.attributes)){
    assert.equal(a.count,n)
    assert(a.array.every(Number.isFinite))
  }
  if(g.index)assert(g.index.array.every(i=>i>=0&&i<n))
}
console.log('Banquet room, 8 tables, 48 chairs, 4 two-sided cards, 7 light bowls, 6 wall lamps')

// Floor-local [x,z,optional elevation]. Exercise both directions, short
// traversals on the apron and the outer service aisles.
const routes={
  'guest door to dais':[[-17.15,-1.05],[-17.15,-2.8],[-17.15,-12.35],[-17.15,-12.82,.16],[-17.15,-13.25,.328]],
  'apron':[[-18.892,-13.25,.328],[-15.408,-13.25,.328]],
  'rear aisle':[[-25.85,-4.167],[-8.43,-4.167]],
  'middle aisle':[[-25.85,-8.65],[-8.43,-8.65]]
}
const views={slice:[[-16.532,-13.25,.328],[-16.515,1.245,-13.926]],
  microphone:[[-18.26,-13.25,.328],[-18.262,1.568,-14.292]]}
const blocks=[['worktable',[-17.15,-13.25,.328],[-17.15,-14.054,.328]]]
for(const sign of [-1,1]){
  const x=r.x+8.89*sign,lane=r.x+5.225*sign
  routes['service aisle '+sign]=[[x,-4.167],[x,-8.65],[x,-13.358]]
  // A gap between the two angled chair backs is narrower than a body.
  blocks.push(['back to back seating '+sign,[lane,-4.167],[lane,-6.49]])
  for(const dz of [-1.71,2.61]){
    const z=r.z+dz
    views['card '+sign+' '+dz]=[[r.x+1.678*sign,z],[r.x+2.662*sign,.887,z+.018]]
    blocks.push(['table '+sign+' '+dz,[r.x+1.678*sign,z],[r.x+3.44*sign,z]])
    for(const dx of [3.44,7.01])blocks.push(['chair '+sign+' '+dx+' '+dz,[r.x+dx*sign,-8.65],[r.x+dx*sign,z]])
  }
}
await walkTest('H+2','hotel',routes,views,blocks)
