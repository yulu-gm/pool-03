import * as T from 'three'
import type { Plan, V } from './plan'
import { albedo, M, SEA } from './plan'
import { glassOrigin, masonry } from './reveals'
import { guestCharts, innTexel } from './innCharts'
import atlas from '../assets/atlas.json'

const poolFinish = { run: -1, cheek: -2, landing: -3, mount: -4 } as const

// Every quad has metric surface coordinates and a second, independently packed lightmap.
export function architecture(plan: Plan, glass: boolean, night = false) {
  const charts = night ? guestCharts(plan).walls : undefined
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    lightUV: number[] = []
  const info: number[] = [],
    tint: number[] = [],
    indices: number[] = []
  const mag = (p: V) => Math.hypot(...p)
  const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  for (const [id, f] of plan.faces.entries()) {
    if (f.bakeOnly || id >= plan.annexStart !== night || (f.m === M.sky) !== glass) continue
    const island = charts?.get(id)
    const [x, y, w, h] = atlas.rects[id]
    const { u, v, n } = f
    const p = glassOrigin(f)
    // The last channel selects the tile layout, independently of face
    // length. A curb return must never inherit the tread's nosing.
    const finish = f.bend ? 1 : f.poolStep ? poolFinish[f.poolStep] : 0
    const U = mag(u),
      V = mag(v),
      c = mag(f.emit) > 0 ? f.emit : albedo[f.m]
    const flip = new T.Vector3(...u).cross(new T.Vector3(...v)).dot(new T.Vector3(...n)) < 0
    function point(s: number, t: number) {
      const i = position.length / 3
      const a = p[0] + s * u[0] + t * v[0],
        b = p[1] + s * u[1] + t * v[1],
        d = p[2] + s * u[2] + t * v[2]
      position.push(a, b, d)
      if (f.bend) {
        const angle = f.bend[0] * (1 - s) + f.bend[1] * s
        normal.push(v[2] ? Math.cos(angle) : 0, -Math.sin(angle), v[0] ? Math.cos(angle) : 0)
      } else normal.push(...n)
      uv.push(f.bend ? f.phase + s * U : dot(p, u) / U + s * U, dot(p, v) / V + t * V)
      if (island) {
        const [i, j] = innTexel(island, s, t)
        lightUV.push(-i, j)
      } else
        lightUV.push(
          (x + 0.5 + s * (w - 1)) / atlas.width,
          (y + 0.5 + t * (h - 1)) / (night ? atlas.nightHeight : atlas.height)
        )
      info.push(f.m, s, t, finish)
      tint.push(...c)
      return i
    }
    function quad(a: number, b: number, c: number, d: number) {
      if (flip) indices.push(a, c, b, c, a, d)
      else indices.push(a, b, c, c, d, a)
    }
    if (f.m === M.facade) {
      for (const [a, b, c, d] of masonry(plan, f)) quad(point(a, b), point(c, b), point(c, d), point(a, d))
    } else if (f.hole) {
      let lo = point(0, 0),
        hi = point(0, 1)
      for (let q = 1; q <= 40; q++) {
        const s = 0.5 - 0.5 * Math.cos((q * Math.PI) / 40)
        const a = point(s, (Math.sin((q * Math.PI) / 40) * f.hole) / V),
          b = point(s, 1)
        quad(lo, a, b, hi)
        lo = a
        hi = b
      }
    } else if (p[1] < SEA - 0.0001 && !f.bend && !(p[0] > 36 && p[2] > 29)) {
      // The apparent depth with respect to an air camera is non-linear in range.
      // Subdivide below the waterline only, with a shared row precisely at the surface.
      const cols = Math.ceil(U / 0.145)
      const last = v[1] > 0.0001 ? Math.min(1, (SEA - p[1]) / v[1]) : 1
      const rows = Math.max(1, Math.ceil((last * V) / 0.145))
      for (let j = 0; j <= rows + (last < 1 ? 1 : 0); j++) {
        for (let i = 0; i <= cols; i++) {
          const idx = point(i / cols, j <= rows ? (last * j) / rows : 1)
          if (i * j > 0) quad(idx - cols - 2, idx - cols - 1, idx, idx - 1)
        }
      }
    } else quad(point(0, 0), point(1, 0), point(1, 1), point(0, 1))
  }
  const g = new T.BufferGeometry()
  for (const [k, arr, size] of [
    ['position', position, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
    ['lm', lightUV, 2],
    ['info', info, 4],
    ['tint', tint, 3],
  ] as const)
    g.setAttribute(k, new T.Float32BufferAttribute(arr, size))
  g.setIndex(indices)
  return g
}
