// From the repository root run node tools/v7/craft-test.mjs.
// This test exercises furnishings, including uncollidable meshes, without
// loading any lightmaps, level shells, browser resources or mall packages.
import assert from 'node:assert/strict'
import * as T from 'three'
import { modules } from './import.mjs'

const { craft, measure, jointVisible, jointShape, jointMatrix, officeMotion, office, yard, hides, footprints, nearest } =
  await modules(`
    export { craft } from './src/v7/main/craft'
    export { measure, jointVisible, jointShape, jointMatrix } from './src/v7/shared/survey'
    export { officeMotion } from './src/v7/main/office-state'
    export { hides } from './src/v7/shared/world'
    export { office } from './whitebox/v7h/office.js'
    export { yard } from './whitebox/v7h/pursuit.js'
    export { nearest, footprints } from './whitebox/v7h/clearance.js'
  `)
const { parts, joints, solids } = measure(craft)
const paper = new Map()
for (const { mat: { mark } } of parts) if (mark) paper.set(mark.key, mark.w * mark.h)
const pixels = [...paper.values()].reduce((n, v) => n + v, 0)
assert(pixels < 4e6, 'L0 furnishings exceed the print atlas budget')
assert(office.runs.length >= 3)
assert.equal(hides.length, 4)

const box = new T.BoxGeometry(), plane = new T.PlaneGeometry()
const templates = new Map()
function shape(p) {
  if (p.geometry) {
    if (p.geometry.index) return p.geometry
    const g = p.geometry.clone()
    return g.setIndex(Array.from({length:g.attributes.position.count}, (_, i) => i))
  }
  if (p.kind === 'print') return plane
  if (p.kind === 'box') return box
  const key = p.kind + p.seg
  if (!templates.has(key)) templates.set(key, p.kind === 'ball'
    ? new T.SphereGeometry(.5, p.seg, Math.max(5, p.seg >> 1))
    : new T.CylinderGeometry(.5, .5, 1, p.seg))
  return templates.get(key)
}
// Adapt each transformed survey component to the V7H height-clipped hull
// extractor. A single instance suffices because the survey expands groups.
function project(items) {
  const group = { traverseVisible(visit) {
    for (const { name, geometry, matrixWorld } of items) {
      visit({ name, parent:group, isInstancedMesh:true, count:1, geometry, matrixWorld,
        getMatrixAt(_i, m) {m.identity()} })
    }
  } }
  return footprints({group}, T, true)
}
function geometryAt(values) {
  const items = []
  for (const p of parts) {
    const j = joints[p.moving], k = j ? values[j.key] || 0 : 0
    if ((j && !jointVisible(j,k)) || p.mat.bakeOnly) continue
    const m = (p.original ?? p.matrix).clone()
    if (j) m.premultiply(jointMatrix(j,k,new T.Matrix4()))
    const name = p.mat.mark?.key ?? (p.kind + '/' + p.mat.mat)
    items.push({ name, geometry:shape(p), matrixWorld:m })
  }
  return project(items)
}
function collidersAt(values) {
  const items = []
  for (const s of solids) {
    const q = jointShape(s,joints,values)
    if (!q) continue
    const matrixWorld = new T.Matrix4().makeRotationY(q.yaw)
      .scale(new T.Vector3(q.w,q.h,q.d)).setPosition(q.x,q.y,q.z)
    items.push({name:q.id, geometry:box, matrixWorld})
  }
  return project(items)
}
// Sample just above the ink. This catches notices and serial plates that
// disappear into their backing panel when a drawer or splashback changes.
let labelChecks = 0
function checkLabels(t) {
  const labels = [], bodies = []
  for (const { moving, kind, matrix, mat } of parts) {
    const j = joints[moving]
    if (j && !jointVisible(j,t)) continue
    const m = matrix.clone()
    if (j) m.premultiply(jointMatrix(j,t,new T.Matrix4()))
    const center = new T.Vector3().setFromMatrixPosition(m)
    const radius = new T.Vector3().setFromMatrixScale(m).length()/2
    if (kind === 'print') labels.push({ center,radius,m,name:mat.mark.key })
    if ((kind === 'box' || kind === 'cyl') && mat.mat !== 'glass' && !mat.bakeOnly)
      bodies.push({ center,radius,kind,m:m.invert() })
  }
  for (const label of labels) {
    labelChecks++
    for (const body of bodies) {
      if (label.center.distanceTo(body.center) > label.radius + body.radius) continue
      let hits = 0
      const m = body.m.clone().multiply(label.m)
      for (const u of [-.43,0,.43]) for (const v of [-.43,0,.43]) {
        const p = new T.Vector3(u,v,2).applyMatrix4(m)
        const extent = body.kind === 'box' ? Math.max(Math.abs(p.x),Math.abs(p.z)) : Math.hypot(p.x,p.z)
        if (extent < .49999 && Math.abs(p.y) < .49999) hits++
      }
      assert(hits < 2,label.name+' buried by '+body.kind+' at '+body.center.toArray())
    }
  }
}
checkLabels(0)
checkLabels(1)
const radii = {player:.31, enemy:.435, crawl:.31, locker:.31}
let sweeps = 0, minRun = Infinity
function clear(obstacles, id, a, b = a, actor = 'player') {
  sweeps++
  let best = Infinity
  for (const obstacle of obstacles) {
    const polygon = obstacle[actor]
    if (!polygon) continue
    const { d, p } = nearest(a,b,polygon)
    if (d < radii[actor] - 1e-6) {
      assert.fail([id,actor,'near',p,'has',d,'m to',obstacle.name,'at',obstacle.at].join(' '))
    }
    best = Math.min(best,d)
  }
  return best
}
for (const f of [0,.1,.3,.5,.7,.9,1]) {
  const values = { linenLocker:f, meetingLocker:f, copywet:f, fuse:f, fuseCover:f, fuseHandle:f }
  for (const obstacles of [geometryAt(values),collidersAt(values)]) {
    for (const h of hides) {
      const center = [h.x,h.z]
      if (h.kind === 'locker') clear(obstacles,h.id,center,center,'locker')
      for (const entrance of h.fronts) {
        clear(obstacles,h.id,entrance)
        if (h.kind === 'desk') clear(obstacles,h.id,entrance,center,'crawl')
        else if (f === 1) clear(obstacles,h.id,entrance,center,'locker')
      }
    }
    if (f !== 0 && f !== 1) continue
    for (const run of office.runs) for (const actor of ['player','enemy']) {
      const path = run[actor]
      for (let i = 1; i < path.length; i++)
        minRun = Math.min(minRun,clear(obstacles,run.name,path[i-1],path[i],actor))
    }
    for (const { id, p } of yard.L0.tasks) clear(obstacles,id,p)
  }
}
// Test both borrowing slips, the wrong drawer, and a return after pickup.
for (const clue of ['copy','wait']) for (const action of ['copy','wait']) {
  for (const l0Key of [0,1]) for (const progress of [0,.3,.7,1]) {
    const m = {}
    officeMotion(m,{clue,action,progress},{l0Key})
    for (const id of ['copy','wait']) {
      const key = id+'Prize', j = joints.find(j => j.key === key)
      const tray = joints.find(j => j.key === (id === 'copy' ? 'takeCopy' : 'takeWait'))
      const show = clue === id && action === id && !l0Key && progress >= .5
      assert.equal(jointVisible(j,m[key]), show)
      if (show) {
        const transform = jointMatrix(j,m[key],new T.Matrix4())
        assert(transform.equals(jointMatrix(tray,m[tray.key],new T.Matrix4())), 'key detached from tray')
      }
    }
  }
}
console.log({pieces:parts.length, colliders:solids.length, pixels, labelChecks, sweeps, minRun, hides:hides.length, drawerStates:32})
