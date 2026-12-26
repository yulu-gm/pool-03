import * as T from 'three'
import { SEA, type Plan } from './plan'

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
    if (!architecture || Math.min(positions.getY(a), positions.getY(b), positions.getY(c)) < SEA - 0.001) {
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
  return { root, tick }
}
