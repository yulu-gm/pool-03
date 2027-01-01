// Inspect the same indexed meshes as the renderer without needing a browser.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { court } from '../src/courtLayout.ts'
import { bridgeDoors, plantDoors, plantDoorDatum, serviceLining, servicePassages } from '../src/levels.ts'
import { STOREY } from '../src/towers.ts'
import { buildPlan } from '../src/plan.ts'
import { buildMall, Joinery } from '../src/galleria/build.ts'
import { CX, CZ, JOIN, LINTEL, PORT } from '../src/galleria/plan.ts'

// Use the contact baker's drawing sink. Font coverage does not affect the triangles.
const stub = () => ctx
const ctx = new Proxy({ measureText: () => ({ width: 1 }) }, { get: (o, p) => o[p] ?? stub })
Object.assign(globalThis, { Path2D: class {}, document: { createElement: () => ({ getContext: stub }) } })
const code = await build({
  stdin: {
    contents: `
      export { architecture } from './geometry.ts'
      export { mechanicalDoor } from './mechanical.ts'
      export { servicePassage, walkPortal } from './walkPortal.ts'
      export { atelier } from './workshop.ts'
      export { rainLeader } from './rainLeader.ts'
      export { hotel } from './hotel.ts'
      export { atrium } from './atrium.ts'
      export { millwork, passageFinish } from './millwork.ts'
    `,
    resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
  },
  write: false,
  platform: 'node',
  format: 'esm',
  bundle: true,
})
const {
  architecture,
  mechanicalDoor,
  walkPortal,
  servicePassage,
  atelier,
  hotel,
  atrium,
  rainLeader,
  millwork,
  passageFinish,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].contents).toString('base64')
)

// Separating axes of two triangles in a shared plane. An edge joint is legal.
function overlaps(a, b) {
  for (const triangle of [a, b])
    for (let i = 0; i < 3; i++) {
      const p = triangle[i],
        q = triangle[(i + 1) % 3]
      const dx = q[1] - p[1],
        dy = p[0] - q[0]
      const project = ([x, y]) => dx * x + dy * y
      const u = a.map(project),
        v = b.map(project)
      const gap = Math.min(Math.max(...u), Math.max(...v)) - Math.max(Math.min(...u), Math.min(...v))
      if (gap <= 0.00001 * Math.hypot(dx, dy)) return false
    }
  return true
}
const plan = buildPlan(),
  studio = atelier({})
const doors = plan.sets.filter((o) => o.kind === 'guestDoor' || o.kind === 'passDoor')
const k = studio.kit()
for (const o of [
  ...doors,
  ...passageFinish(plan).filter((o) => o.kind === 'moulding' && o.tag === 'chair'),
]) {
  k.at(o.p, o.r, () => {
    hotel(k, o)
    atrium(k, o)
    millwork(k, o)
  })
}
const faces = checkPlanes(k.finish())
function checkPlanes(mesh) {
  const {
    attributes: { position, coating },
    index,
  } = mesh.geometry
  const faces = new Map()
  for (let i = 0; i < index.count; i += 3) {
    const ids = [0, 1, 2].map((j) => index.getX(i + j))
    const xyz = ids.map((id) => [position.getX(id), position.getY(id), position.getZ(id)])
    const axis = [0, 1, 2].find((axis) => xyz.every((v) => Math.abs(v[axis] - xyz[0][axis]) < 0.000005))
    if (axis === undefined) continue
    const tri = xyz.map((p) => [p[(axis + 1) % 3], p[(axis + 2) % 3]])
    const [[a, b], [c, d], [e, f]] = tri
    const area = (c - a) * (f - b) - (e - a) * (d - b)
    if (Math.abs(area) < 1e-6) continue
    const plane = xyz[0][axis]
    const key = [axis, Math.sign(area), Math.round(plane * 1e5)].join('/')
    const group = faces.get(key) ?? []
    const x0 = Math.min(a, c, e),
      x1 = Math.max(a, c, e),
      y0 = Math.min(b, d, f),
      y1 = Math.max(b, d, f)
    for (const other of group) {
      if (x1 <= other.x0 || other.x1 <= x0 || y1 <= other.y0 || other.y1 <= y0) continue
      assert.ok(!overlaps(tri, other.tri), 'Overlapping door surfaces on ' + key + ' at ' + tri[0])
    }
    group.push({ tri, plane, x0, x1, y0, y1, material: coating.getX(ids[0]) })
    faces.set(key, group)
  }
  return faces
}

// The contact receiver must lie in front of *all* the wooden fields. A
// decorative quad hiding the baked patch only from straight on can flicker.
const patches = studio.ambient.layout().surfaces
const leaves = doors.filter((o) => o.kind === 'guestDoor')
assert.equal(leaves.length, 33)
assert.equal(doors.filter((o) => o.tag === '188').length, 2)
for (const {
  p: [x, , z],
  r,
  tag,
} of leaves) {
  const sign = Math.cos(r)
  const receiver = patches.find((p) => Math.abs(p.o[0] - x) < 0.01 && Math.abs(p.o[2] - z) < 0.05)
  assert.ok(receiver, 'Missing receiver ' + tag)
  const facing = [...faces.entries()].filter(([k]) => k.startsWith('2/' + sign + '/')).flatMap(([, v]) => v)
  const panels = facing.filter(
    ({ material, plane, tri }) =>
      (material === 33 || material === 2) &&
      Math.abs(plane - z) < 0.08 &&
      tri.every(([a, b]) => Math.abs(a - x) <= 0.55 && b >= 0.01 && b < 2.315)
  )
  const area = panels.reduce(
    (sum, { tri: [[a, b], [c, d], [e, f]] }) => sum + Math.abs((c - a) * (f - b) - (e - a) * (d - b)) / 2,
    0
  )
  assert.ok(Math.abs(area - 1.089 * 2.301) < 0.0001, 'The leaf must have one complete wood face on ' + tag)
  for (const { plane } of panels) {
    const gap = (receiver.o[2] - plane) * sign
    assert.ok(gap > 0 && gap < 0.001, 'Panel outside contact plane on door ' + tag)
  }
}
console.log(
  'Door joinery passed:',
  leaves.length,
  'leaves,',
  doors.length - leaves.length,
  'openings and adjoining rails'
)

// Use the built vertices, including the collars and sill overhangs.
// A direction test catches the east seat being mounted backwards even
// when the two benches still have identical plan footprints.
function bounds(o, make) {
  const part = studio.kit()
  part.at(o.p, o.r, () => make(part, o))
  const g = part.finish().geometry
  g.computeBoundingBox()
  return g.boundingBox
}
const seats = plan.sets.filter((o) => o.kind === 'bench')
assert.equal(seats.length, 2)
for (const o of seats) {
  assert.ok((court.x - o.p[0]) * Math.sin(o.r) > 0, 'Bench faces wall')
  const part = studio.kit()
  atrium(part, o)
  const g = part.finish().geometry
  const { position: p, coating: c } = g.attributes
  const seat = []
  for (let i = 0; i < p.count; i++) {
    if (c.getX(i) === court.slatFinish && Math.abs(p.getZ(i)) < 0.08) seat.push(p.getY(i) + o.p[1])
  }
  const y = Math.max(...seat)
  assert.ok(y >= 0.43 && y <= 0.48, 'Seat top at ' + y)
}
assert.ok(
  plan.walls.some(
    ([a, b, c, d]) => court.urn[0] >= a && court.urn[0] <= b && court.urn[1] >= c && court.urn[1] <= d
  ),
  'Missing collision at sand stand'
)
const panes = plan.sets.filter((o) => o.kind === 'motel').map((o) => bounds(o, atrium))
const flanks = plan.sets.filter((o) => o.kind === 'sill' && o.p[1] === 0 && Math.abs(o.p[0] - court.x) > 5)
assert.equal(flanks.length, 2)
const blocked = (x, z) => plan.walls.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
for (const side of flanks) {
  const pipe = bounds(side, (k, o) => rainLeader(k, o.p[0], o.size))
  // The collector head above the last opening spans the entire wall.
  const k = studio.kit()
  k.at(side.p, side.r, () => rainLeader(k, side.p[0], side.size))
  const p = k.finish().geometry.attributes.position
  const zs = []
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 25.7) zs.push(p.getZ(i))
  pipe.min.z = Math.min(...zs)
  pipe.max.z = Math.max(...zs)
  for (const frame of panes) assert.ok(!frame.intersectsBox(pipe), 'Pipe overlaps window')
  const s = Math.sign(side.p[0] - court.x)
  const x = court.x + s * court.leader
  assert.ok(blocked(x, court.drainZ))
  for (const dz of [-court.lampZ, court.lampZ]) assert.ok(blocked(court.x + s * court.bollard, court.z + dz))
}
console.log('Inward-facing seats, pipe clearances at', panes.length, 'windows and bollard collisions passed')

// Test the actual installed meshes. Each door receives the wall behind it,
// including the louvres, hinges and lock. Only the portal can reach the
// other side of the plaster and pick up light from the court.
const works = atelier({}, plan)
const serviceFloor = STOREY * 2
for (const [i, x] of plantDoors.entries()) {
  const room = works.kit()
  room.lining(x, () => room.at([x, serviceFloor, plantDoorDatum], Math.PI, () => mechanicalDoor(room, i)))
  const mesh = room.finish()
  const g = mesh.geometry
  g.computeBoundingBox()
  assert.ok(Math.abs(g.boundingBox.max.z - serviceLining) < 0.00001)
  assert.ok(Math.abs(g.boundingBox.max.x - x - 0.592) < 0.00001)
  const { equipment } = g.attributes
  for (let j = 0; j < equipment.count; j++)
    assert.ok(equipment.getY(j) > 0 && equipment.getZ(j) > 0.26, 'Missing wall irradiance on ' + (701 + i))
  checkPlanes(mesh)
}
for (const x of bridgeDoors) {
  const frame = works.kit()
  walkPortal(frame, x, serviceFloor)
  checkPlanes(frame.finish())
}
for (const opening of servicePassages) {
  const frame = works.kit()
  servicePassage(frame, opening, serviceFloor)
  checkPlanes(frame.finish())
}
console.log('Plant doors, two-way casings and service walk frames passed')

// B1 and the passage do not share a mesh, coordinate system or baker.
// Compare their actual triangles in the garage wall plane, after its cutout.
// Touching at a reveal is intentional, any shared area is not.
const garage = architecture(plan, false, true)
const wall = []
function inPlane(points) {
  if (!points.every(([x]) => Math.abs(x - JOIN) < 0.0001)) return
  const tri = points.map(([, y, z]) => [z - CZ, y])
  const [[a, b], [c, d], [e, f]] = tri
  if ((c - a) * (f - b) - (e - a) * (d - b) > 1e-8) return tri
}
for (let i = 0; i < garage.index.count; i += 3) {
  const tri = inPlane(
    [0, 1, 2].map((j) => {
      const id = garage.index.getX(i + j)
      const p = garage.attributes.position
      return [p.getX(id), p.getY(id), p.getZ(id)]
    }),
  )
  if (tri) wall.push(tri)
}
assert.ok(wall.length >= 6, 'B1 retaining wall missing')
for (const z of [-1, 1]) {
  assert.ok(wall.flat().some(([u, y]) => Math.abs(u - z * PORT) < 0.00001 && Math.abs(y - LINTEL) < 0.00001))
}
const conflicts = []
let entryTriangles = 0
buildMall(
  new Joinery(({ pos, ix, tag }) => {
    if (tag !== 'entry') return
    entryTriangles += ix.length / 3
    for (let i = 0; i < ix.length; i += 3) {
      const tri = inPlane(
        [0, 1, 2].map((j) => {
          const t = 3 * ix[i + j]
          return [pos[t] + CX, pos[t + 1], pos[t + 2] + CZ]
        }),
      )
      if (tri && wall.some((t) => overlaps(t, tri)))
        conflicts.push(tri.map((r) => r.map((n) => +n.toFixed(4))))
    }
  }),
)
assert.ok(entryTriangles > 0)
assert.deepEqual(conflicts, [], 'Overlapping wall returns on B1 at x=' + JOIN)
console.log('B1 retaining wall and mall entrance clear across', entryTriangles, 'entry triangles')
