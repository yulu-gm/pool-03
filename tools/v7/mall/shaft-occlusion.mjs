// Small CPU regression for M1 → M−1. Each witness must actually hit the
// basement before an opaque M1 triangle, even with the cargo doors shut.
import assert from 'node:assert/strict'
import { DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { local, world } from '../../../src/v7/shared/world.ts'
import { buildDeck } from '../../../src/v7/mall/adjacent/index.ts'
import { batches } from '../../../src/v7/mall/batching.ts'
import { gate, leaf, leafZ } from '../../../src/v7/mall/concourse/cargo.ts'
import { geometry } from '../../../src/v7/mall/geometry.ts'
import { byId, paths, seesShaft, warmShaft } from '../../../src/v7/mall/plan.ts'
import { shopPane } from '../../../src/v7/mall/shell/marquees.ts'
import { site, staticSurvey } from '../../../src/v7/mall/solids.ts'

const root=new Group(),batch=batches(root),survey=staticSurvey()
for(const _ of geometry(batch.kit,survey.survey)){}
const {ground}=site(survey)
batch.kit.dynamic=true
for(const side of [-1,1]){
  const door=batch.part('cargo:'+side,g=>leaf(g,side))
  door.position.set(gate.rail,0,leafZ(side,0))
}
const solid=new MeshBasicMaterial(),glass=new MeshBasicMaterial({side:DoubleSide})
const foliage=new MeshBasicMaterial({side:DoubleSide})
batch.finish({solid,foliage,glass})
root.updateMatrixWorld()
const deck=buildDeck('M−1')
deck.root.position.set(...local('M1',world('M−1',[0,0,0])))
deck.root.updateMatrixWorld()

function cast(from,to){
  const dir=to.clone().sub(from).normalize()
  return new Raycaster(from,dir,.001,96).intersectObjects([root,deck.root])
}
const pane=byId.watch.b+shopPane
const height=byId.foam.doors.find(d=>d.tag==='K').up
// The aim coordinates are intersections with M1's floor plane inside N.
// Two south gallery views and both panes of the watch shop.
for(const [x,y,z,u,v] of [
  [-14.45,height,18.8,13.582,.577],[-5.76,height,18.158,13.582,.362],
  [12.65,0,-9.15,14.316,-4.162],[16.6,0,-11.19,14.561,-4.162]
]){
  const at=[x,y,z],eye=new Vector3(x,y+WALKER.eye,z),aim=new Vector3(u,0,v)
  assert(ground.floor(x,z,y)===y&&!ground.hit(x,z,y),'Invalid camera at '+at)
  if(y===0){
    const virtual=new Vector3(x,eye.y,2*pane-z)
    const via=virtual.lerp(aim,(pane-virtual.z)/(aim.z-virtual.z))
    const hit=cast(eye,via)[0]
    assert(hit?.object.material===glass && hit.point.distanceTo(via)<.001,'Missed glazing at '+at)
    eye.copy(via).lerp(aim,.009/(aim.z-pane)) // reflected clip plane
  }
  const hits=cast(eye,aim)
  const opaque=hits.find(h=>h.object.material!==glass)
  assert(opaque?.object.parent===deck.root,'No clear view of N at '+at)
  if(y>0){
    assert(hits.some(h=>h.distance<opaque.distance && h.object.name.startsWith('cargo:')),'Missed cargo glass at '+at)
    assert(warmShaft(...at),'Cold basement on K at '+at)
  }
  assert(seesShaft(...at),'Visible basement culled at '+at)
}
// Stage at the escalator return. Do not render N until the south turn,
// or keep it resident at the north landing or directly under the gallery.
for(const [at,warm] of [
  [paths.K[3],true],[[-19.52,height,18.158],true],[[3.4,height,18.2],true],
  [paths.K.at(-2),false],[[-5.76,0,18.158],false]
]){
  const [x,y,z]=at
  assert(ground.floor(x,z,y)===y&&!ground.hit(x,z,y),'Invalid control at '+at)
  assert(!seesShaft(...at),'Unnecessary N render at '+at)
  assert.equal(warmShaft(...at),warm,'Unexpected N preload at '+at)
}
console.log('M1 → N: 2 closed cargo views, 2 reflections, 5 residency controls')
deck.dispose()
batch.dispose()
for(const material of [solid,glass,foliage])material.dispose()
