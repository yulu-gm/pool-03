// Test the real Joinery streams. No browser or bake needed.
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three'
import { Joinery, TAU } from '../../../src/galleria/kit.ts'
import { stationMotion } from '../../../src/v7/mall/shops/motion.ts'
import { dials } from '../../../src/v7/mall/shops/displays.ts'
import { byId } from '../../../src/v7/mall/plan.ts'

const near = (a,b,epsilon=1e-5) => assert(Math.abs(a-b) < epsilon, a+' ≠ '+b)
const nodes = new Map()
const kit = new Joinery((q,glass) => {
  const node=nodes.get(q.tag), geom=new BufferGeometry()
  assert(!glass && !node.children.length)
  assert(q.light.every(n=>n===0),'Live parts may not use static samples')
  geom.setAttribute('position',new Float32BufferAttribute(q.pos,3))
  geom.setAttribute('paper',new Float32BufferAttribute(q.material,4))
  geom.computeBoundingSphere()
  node.add(new Mesh(geom))
})
kit.dynamic=true
const update = stationMotion((tag, draw)=>{
  const g=new Group()
  nodes.set(tag,g)
  kit.group(tag)
  draw(kit)
  kit.group('end')
  return g
})
assert.equal(kit.map.height,0)
assert.equal(nodes.size,3)
const disc = nodes.get('shop:platter'), dial = nodes.get('shop:quartz'), lamp = nodes.get('shop:exposure')
const hands = dial.children[0].geometry.attributes.position
const light = lamp.children[0].geometry.attributes.paper
assert.equal(hands.count,10*3*4)
near(disc.position.x,-1.967)
near(disc.position.y,.911)
near(disc.position.z,-15.652)
near(lamp.position.x,-26.071)
near(lamp.position.z,-19.06)
const cue={discSpin:1,printsFlash:0,clockStopped:false}
const startAngle=disc.rotation.y
const cold=light.array.slice()
function checkHands(dt){
  for (const {id, s, x, y, z} of dials) {
    const set=(11+id)*3600 + (10+Math.floor(id*1.37))*60 + (32+id*5)%60
    for (const [i,period] of [43200,3600,60].entries()) {
      const vertex=(id*3+i)*4
      for (let j=vertex;j<vertex+4;j++) {
        const depth=(x+byId.watch.x-hands.getX(j)-dial.position.x)*s
        assert(depth>.253 && depth<.296,'Hands must clear both dial and glass')
      }
      const u=s*((hands.getZ(vertex+2)+hands.getZ(vertex+3))/2-z)
      const v=(hands.getY(vertex+2)+hands.getY(vertex+3))/2-y
      const length=[.211,.308,.334][i]
      near(u, length*Math.sin(TAU*(set+dt)/period))
      near(v, length*Math.cos(TAU*(set+dt)/period))
    }
  }
}
checkHands(0)
for(let i=1;i<=108;i++){
  update(1/60,cue)
  near(Math.cos(disc.rotation.y),Math.cos(startAngle-TAU*i/108))
  near(Math.sin(disc.rotation.y),Math.sin(startAngle-TAU*i/108))
  checkHands(Math.floor(i/60))
}
near(disc.rotation.y,startAngle-TAU)
assert.equal(hands.version,1)
cue.clockStopped=true
cue.discSpin=0
for(let i=0;i<3;i++){
  for(const flash of [1,.55,.15,0]){
    cue.printsFlash=flash
    update(.05,cue)
    for(let j=0;j<light.count;j++) {
      assert.equal(light.getW(j),cold[j*4+3])
      if(flash)assert(light.getX(j)>cold[j*4])
    }
  }
  assert.deepEqual(light.array,cold)
  update(10,cue)
  checkHands(1)
}
assert.equal(hands.version,1)
assert.equal(light.version,12)
near(disc.rotation.y,startAngle-TAU)
cue.clockStopped=false
cue.discSpin=.5
update(0,cue)
checkHands(1)
update(.9,cue)
checkHands(2)
near(Math.cos(disc.rotation.y),1)
update(58,cue)
checkHands(60)
console.log('M1 shop motion OK • 33⅓ rpm • 30 hands, both banks • stop, pause, minute rollover • 3 exposures • 3 batches')
