import type * as T from 'three'
import type { Plan } from './plan'

// In plan view a furnished bay can be screened by several different
// walls. For each narrow interval store a conservative upper bound on
// the distance to the nearest wall covering *the entire interval*.
// A gap even thinner than a bin keeps that part of the view open.
export function horizon(plan: Plan) {
  const n = 1024,
    step = (Math.PI * 2) / n,
    mask = n - 1
  const depth = new Float32Array(n)
  const invCos = new Float32Array(n),
    invSin = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * step
    invCos[i] = 1 / Math.max(0.00001, Math.abs(Math.cos(a)) - 0.501 * step)
    invSin[i] = 1 / Math.max(0.00001, Math.abs(Math.sin(a)) - 0.501 * step)
  }
  // No arches, glass openings, low partitions or movable doors.
  const walls = plan.faces
    .filter(
      (f) =>
        !f.bakeOnly &&
        !f.hole &&
        !f.bend &&
        f.n[1] === 0 &&
        f.p[1] <= 0.00001 &&
        f.p[1] + f.v[1] >= 2.699 &&
        f.u[0] + f.u[2] > 0.179
    )
    .map((f) => {
      const [x, , z] = f.p
      return {
        x0: x + (f.u[0] ? 0.019 : 0),
        z0: z + (f.u[2] ? 0.019 : 0),
        x1: x + f.u[0] - (f.u[0] ? 0.019 : 0),
        z1: z + f.u[2] - (f.u[2] ? 0.019 : 0),
        alongX: f.u[0] > 0,
      }
    })
  let x = Infinity,
    z = Infinity
  function update(p: T.Vector3) {
    if (x === p.x && z === p.z) return
    x = p.x
    z = p.z
    depth.fill(Infinity)
    for (const w of walls) {
      const d = Math.abs(w.alongX ? w.z0 - z : w.x0 - x)
      if (d < 0.05) continue
      const table = w.alongX ? invSin : invCos
      const a = Math.atan2(w.z0 - z, w.x0 - x) / step,
        b = Math.atan2(w.z1 - z, w.x1 - x) / step
      let left = Math.min(a, b),
        right = Math.max(a, b)
      if (right - left > n * 0.5) {
        const temp = left
        left = right
        right = n + temp
      }
      for (let j = Math.ceil(left), end = Math.floor(right); j < end; j++) {
        const i = j & mask
        depth[i] = Math.min(depth[i], d * table[i])
      }
    }
  }
  function hidden(box: T.Box3) {
    const a = box.min.x - x,
      b = box.max.x - x,
      c = box.min.z - z,
      d = box.max.z - z
    const dx = Math.max(a, -b, 0),
      dz = Math.max(c, -d, 0)
    const near = Math.sqrt(dx * dx + dz * dz) - 0.111
    if (near < 1.38) return false
    const offset = Math.atan2(c, a)
    const delta = (z: number, x: number) => {
      const v = Math.atan2(z, x) - offset
      return v > Math.PI ? v - 2 * Math.PI : v < -Math.PI ? v + 2 * Math.PI : v
    }
    const u = delta(c, b),
      v = delta(d, b),
      w = delta(d, a)
    const pad = 0.098 / near + 0.0001
    const first = Math.floor((offset + Math.min(0, u, v, w) - pad) / step)
    const last = Math.floor((offset + Math.max(0, u, v, w) + pad) / step)
    for (let j = first; j <= last; j++) if (depth[j & mask] >= near) return false
    return true
  }
  return { update, hidden }
}
