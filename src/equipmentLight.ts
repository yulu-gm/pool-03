import * as T from 'three'
import type { Plan } from './plan'
import { serviceLining } from './levels'
import atlas from '../assets/atlas.json'

// The outer skin and every fitting attached to it see the same baked
// hemisphere. A door handle can be 8 cm in front of its panel, yet both
// need the same shadow. Projection is done once, during mesh assembly.
export function equipmentCharts(plan?: Plan) {
  const charts = new Map<string, ReturnType<typeof patch>[]>()
  const landing: { left: number; right: number; panel: ReturnType<typeof patch> }[] = []
  function patch(i: number, f: Plan['faces'][number]) {
    const [x, y, w, h] = atlas.rects[i]
    const p = new T.Vector3(...f.p)
    const n = new T.Vector3(...f.n)
    const u = new T.Vector3(...f.u)
    const v = new T.Vector3(...f.v)
    u.divideScalar(u.lengthSq())
    v.divideScalar(v.lengthSq())
    return { p, n, u, v, x, y, w, h }
  }
  if (plan)
    for (const [i, f] of plan.faces.entries()) {
      if (f.p[2] === serviceLining && f.n[2] < -0.99 && f.v[1] > 0) {
        landing.push({ left: f.p[0], right: f.p[0] + f.u[0], panel: patch(i, f) })
      }
      if (!f.receiver) continue
      const set = charts.get(f.receiver) ?? []
      set.push(patch(i, f))
      charts.set(f.receiver, set)
    }
  const offset = new T.Vector3()
  const sat = (x: number) => Math.max(0, Math.min(1, x))
  function sheet() {
    let active: ReturnType<typeof patch>[] | undefined,
      face = -1
    const values: number[] = []
    function project(id: string, draw: () => void, side = -1) {
      if (!plan) {
        draw()
        return
      }
      const last = active,
        k = face
      active = charts.get(id)
      if (!active || active.length !== 6) throw Error('Missing equipment chart ' + id)
      face = side
      draw()
      active = last
      face = k
    }
    // The front of the service landing sees the corridor, while the backs
    // of its jambs face the sunlit court. Use the wall or lintel supporting
    // each assembly, including protruding lettering, locks and louvres.
    let lined = false
    function lining(x: number, draw: () => void) {
      const prior = active,
        savedFace = face,
        savedLining = lined
      const wall = landing.find((w) => x >= w.left && x <= w.right)
      if (plan && !wall) throw Error('No backing on the service walk at ' + x)
      active = wall ? [wall.panel] : undefined
      face = 0
      lined = true
      draw()
      active = prior
      face = savedFace
      lined = savedLining
    }
    // An axis-aligned box has separate vertices on all six faces. Select
    // the chart once per hard normal. Curved details share a single parent
    // face so UVs can never interpolate through an unrelated atlas island.
    function sample(i: number, p: T.Vector3, n: T.Vector3) {
      if (!active) return
      const s =
        face === -2
          ? 4
          : face >= 0
            ? face
            : Math.abs(n.x) > 0.7
              ? n.x > 0
                ? 3
                : 2
              : Math.abs(n.y) > 0.7
                ? n.y > 0
                  ? 4
                  : 5
                : n.z > 0
                  ? 1
                  : 0
      const f = active[s]
      offset.subVectors(p, f.p)
      const x = f.x + 0.5 + sat(f.u.dot(offset)) * (f.w - 1)
      const y = f.y + 0.5 + sat(f.v.dot(offset)) * (f.h - 1)
      const response = 0.263 + 0.737 * sat(f.n.dot(n) + 0.43 * n.y * (1 - Math.abs(f.n.y)))
      values[i * 4] = Math.round((x * 65535) / atlas.width)
      values[i * 4 + 1] = Math.round((y * 65535) / atlas.nightHeight)
      // A round pipe has no hard normal at the silhouette. Retain
      // both horizontal charts and select the lobe per fragment.
      if (face === -2) {
        const g = active[5]
        offset.subVectors(p, g.p)
        values[i * 4 + 2] = Math.round(((g.x + 0.5 + sat(g.u.dot(offset)) * (g.w - 1)) * 65535) / atlas.width)
        values[i * 4 + 3] = Math.round(
          ((g.y + 0.5 + sat(g.v.dot(offset)) * (g.h - 1)) * 65535) / atlas.nightHeight
        )
      } else {
        values[i * 4 + 2] = Math.round(response * 65535)
        values[i * 4 + 3] = 0
      }
    }
    function apply(g: T.BufferGeometry) {
      if (!values.length) return
      const result = new Uint16Array(g.getAttribute('position').count * 4)
      result.set(values)
      values.length = 0
      g.setAttribute('equipment', new T.BufferAttribute(result, 4, true))
    }
    return { project, sample, apply, lining, onLining: () => lined }
  }
  return sheet
}
