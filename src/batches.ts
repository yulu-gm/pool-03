import * as T from 'three'
import { SEA, type Plan } from './plan.ts'
import { bridgeDoors, passage, well } from './levels.ts'
import { STOREY } from './towers.ts'

// Ground-floor props can be seen from the service decks through the
// loading well, the stair tower and the two catwalk doorways. Test a
// conservative interval, including the horizontal mirror's sightlines.
export function visibleThroughDeck(b: T.Box3, eye: T.Vector3) {
  if (eye.y < STOREY + 0.12) return true
  const { x, z } = eye,
    { min, max } = b
  // The gallery over the flooded file room is reached from the light well.
  // At eye height 4.3 m this is still a single, open volume, not the hotel.
  if (z < -30 && x < 20.84 && min.x < 20.84 && max.x > -10.4 && min.z < -30 && max.z > -54) return true
  if (z > passage[2] - 0.28 && x > 35.79) return true // inside the open stair tower
  if (z < 7.6 && x > 48.28 && max.x > 31.75 && min.z < 12.06) {
    // Project the ends of an AABB through the rim at y = STOREY.
    // Inflate the rim to include the coping and the ramp's fixtures.
    const near = (eye.y - STOREY) / (eye.y - Math.min(min.y, STOREY))
    const far = (eye.y - STOREY) / (eye.y - Math.min(max.y, STOREY))
    return (
      x + (min.x - x) * (min.x < x ? far : near) < well[1] + 0.39 &&
      x + (max.x - x) * (max.x > x ? far : near) > well[0] - 0.39 &&
      z + (min.z - z) * (min.z < z ? far : near) < well[3] + 0.49 &&
      z + (max.z - z) * (max.z > z ? far : near) > well[2] - 0.49
    )
  }
  const wall = passage[2]
  if (max.z < wall - 0.37 || z < 5.97) return false
  const near = z < wall ? (wall - z) / (Math.max(max.z, wall) - z) : 0
  const far = z < wall ? (wall - z) / (Math.max(min.z, wall) - z) : 1
  const left = x + (min.x - x) * (min.x < x ? far : near) - 0.23
  const right = x + (max.x - x) * (max.x > x ? far : near) + 0.23
  if (max.x > 35.87 && left < passage[1] && right > passage[0]) return true
  if (eye.y < 2 * STOREY - 0.91 || min.x > 25.32 || max.x < 8.75) return false
  return bridgeDoors.some((mid) => left < mid + 1.174 && right > mid - 1.174)
}

// Closed stretches of a room divider come from the same plan as the doors.
// Project the four corners of the chunk onto each separating wall in XZ.
// Reject a box only when one whole projection lies inside a solid segment.
// This is also valid for the horizontal mirror, which shares the eye's XZ.
export function behindWall(plan: Plan, b: T.Box3, e: T.Vector3) {
  for (const [axis, t, a, z] of plan.screens) {
    const alongX = axis === 'x'
    const v = alongX ? e.z : e.x,
      dist = t - v
    if (Math.abs(dist) < 0.06) continue
    const lo = (alongX ? b.min.z : b.min.x) - v
    const hi = (alongX ? b.max.z : b.max.x) - v
    if (dist > 0 ? lo < dist + 0.05 : hi > dist - 0.05) continue
    const near = dist / (dist > 0 ? lo : hi),
      far = dist / (dist > 0 ? hi : lo)
    const u = alongX ? e.x : e.z
    const left = (alongX ? b.min.x : b.min.z) - u
    const right = (alongX ? b.max.x : b.max.z) - u
    if (u + left * (left < 0 ? near : far) > a + 0.062 && u + right * (right > 0 ? near : far) < z - 0.062)
      return true
  }
  return false
}

// Share one GPU copy of each vertex attribute. Only the small index buffers
// are partitioned. Subdivided submerged floors need extra vertices for the
// changing optical depth; the sparse architectural shell stays in one draw.
export function spatialBatches(source: T.Mesh, plan: Plan, architecture = false) {
  const g = source.geometry,
    positions = g.getAttribute('position'),
    original = g.index!.array
  const zones = new Map<number, number[]>()
  const d = architecture ? 14 : 10
  for (let i = 0; i < original.length; i += 3) {
    const a = original[i],
      b = original[i + 1],
      c = original[i + 2]
    let key = -1
    // Stair B continues below sea level but its wall rises through all
    // landings. Ground-floor dividers must never cull the upper half of
    // that wall when looking through the doors on 06 or 07.
    const low = Math.min(positions.getY(a), positions.getY(b), positions.getY(c))
    const high = Math.max(positions.getY(a), positions.getY(b), positions.getY(c))
    if (!architecture || (low < SEA - 0.001 && high < STOREY - 0.001)) {
      const x = (positions.getX(a) + positions.getX(b) + positions.getX(c)) / 3
      const z = (positions.getZ(a) + positions.getZ(b) + positions.getZ(c)) / 3
      key = 32 * Math.floor((x + 9.98) / d) + Math.floor((z + 55.99) / d)
    }
    let part = zones.get(key)
    if (!part) {
      part = []
      zones.set(key, part)
    }
    part.push(a, b, c)
  }
  const root = new T.Group(),
    subsets: T.Mesh[] = []
  const p = new T.Vector3()
  for (const [key, indices] of zones) {
    const geo = new T.BufferGeometry()
    for (const [id, attr] of Object.entries(g.attributes)) geo.setAttribute(id, attr)
    geo.setIndex(indices)
    const box = new T.Box3()
    for (const i of indices) box.expandByPoint(p.fromBufferAttribute(positions, i))
    box.expandByScalar(0.09)
    // Vertex refraction raises underwater points. Keep their displaced height
    // in the frustum bounds without extending the horizontal footprint.
    if (box.min.y < SEA) box.max.y = Math.max(box.max.y, 0.12)
    geo.boundingBox = box
    geo.boundingSphere = box.getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(geo, source.material)
    mesh.layers.mask = source.layers.mask
    root.add(mesh)
    if (key !== -1) subsets.push(mesh)
  }
  function tick(eye: T.Vector3) {
    if (!root.visible) return
    for (const obj of subsets) obj.visible = !behindWall(plan, obj.geometry.boundingBox!, eye)
  }
  return { root, tick, subsets }
}

// A ray into the light well must pass both faces of one of its doors.
// Bound the complete projected box, including a possible floor reflection.
// Keep the portals a little wider than the actual jambs and bypass them
// while walking through the reveal.
export function throughCourt(b: T.Box3, e: T.Vector3, toWell: boolean) {
  const north = 29.94,
    south = 40.7
  const { min, max } = b
  if (toWell) {
    if (e.z > north - 0.056 && e.z < south + 0.056) return e.x > 9.677 && e.x < 21.152
    if (e.y > 3.36) return e.z <= north + 0.13
  } else {
    if (e.x < 10.137 || e.x > 20.763 || e.z < north || e.z > south || e.y > 3.53) return true
    if (max.z >= north - 0.041 && min.z <= south + 0.041) return true
  }
  const isNorth = toWell ? e.z < north : max.z < north
  const door = isNorth ? 15.38 : 19.06
  const z0 = isNorth ? north : south
  for (const wall of [z0, z0 + (isNorth ? -0.318 : 0.318)]) {
    const dist = wall - e.z
    if (Math.abs(dist) < 0.052) continue
    const lo = dist > 0 ? min.z - e.z : e.z - max.z
    const hi = dist > 0 ? max.z - e.z : e.z - min.z
    if (lo < Math.abs(dist) + 0.04) continue
    const near = Math.abs(dist) / lo,
      far = Math.abs(dist) / hi
    const left = min.x - e.x,
      right = max.x - e.x
    if (e.x + left * (left < 0 ? near : far) > door + 1.009) return false
    if (e.x + right * (right > 0 ? near : far) < door - 1.009) return false
    // The virtual eye for the dry-floor mirror is below the floor.
    const y = -Math.abs(e.y) - 0.283
    if (y + (min.y - y) * far > 2.549) return false
  }
  return true
}
