import {
  type Joinery,
  type V,
  plus,
  sub,
  scale,
  unit,
  cross,
  colour,
  TAU,
  sin,
  cos,
  min,
  max,
} from '../kit.ts'

type Shape = (u: number, v: number) => V
type Tex = (p: V, u: number, v: number) => number[]
export const sat = (t: number) => min(1, max(0, t))
export const mix = (a: number, b: number, t: number) => a + t * (b - a)
export const bell = (t: number) => Math.exp(-t * t)
export const arc = (t: number) => Math.max(0, sin(t * Math.PI))
export const lerp = (a: V, b: V, t: number): V => plus(a, scale(sub(b, a), t))
export const cubic = (a: V, b: V, c: V, d: V, t: number): V => {
  const h = 1 - t
  return plus(
    plus(scale(a, h * h * h), scale(b, 3 * h * h * t)),
    plus(scale(c, 3 * h * t * t), scale(d, t * t * t)),
  )
}

// A cast is indexed by the same vertex sequence in the irradiance bake,
// the contact sheet, film gate, silhouette pass and main camera. In particular,
// a fold shared by several quads needs only one sample in the AO strip.
export function skin(
  g: Joinery,
  n: number,
  m: number,
  shape: Shape,
  col: number,
  material: number,
  uv?: Tex,
  loop = true,
  flip = false,
) {
  if (g.q.pos.length / 3 + (n + 1) * (m + 1) > 44000) g.group(g.q.tag)
  const q = g.q,
    start = q.pos.length / 3,
    rgb = colour(col)
  const cols = n + 1,
    pts: V[] = []
  for (let y = 0; y <= m; y++)
    for (let x = 0; x <= n; x++) {
      const u = x / n,
        v = y / m,
        p = shape(u, v)
      pts.push(p)
      q.pos.push(...g.here(...p))
      q.material.push(...rgb, material)
      const t = uv?.(p, u, v)
      q.uv.push(t ? t[0] : u, t ? t[1] : v)
      q.light.push(0, 0)
    }
  for (let y = 0; y <= m; y++)
    for (let x = 0; x <= n; x++) {
      const i = y * cols + x
      const dx = sub(pts[x < n ? i + 1 : loop ? i + 1 - n : i], pts[x > 0 ? i - 1 : loop ? i + n - 1 : i])
      const dy = sub(pts[y < m ? i + cols : i], pts[y > 0 ? i - cols : i])
      const normal = unit(flip ? cross(dy, dx) : cross(dx, dy))
      q.normals.push(...g.vector(normal))
      if (x !== n && y !== m) {
        const a = start + i,
          b = a + 1,
          d = a + cols,
          c = d + 1
        if (flip) q.ix.push(a, d, b, b, d, c)
        else q.ix.push(a, b, d, b, c, d)
      }
    }
}
export function oval(g: Joinery, c: V, size: V, col: number, m: number, n = 12, pose?: (p: V) => V) {
  skin(
    g,
    n,
    Math.floor(n * 0.61),
    (u, v) => {
      const a = u * TAU,
        b = (v - 0.5) * 3.136
      const p = plus(c, [size[0] * sin(a) * cos(b), size[1] * sin(b), size[2] * cos(a) * cos(b)])
      return pose ? pose(p) : p
    },
    col,
    m,
  )
}

export type Ring = [number, number, number, number, number?]
// Parallel transport keeps the thread of the cloth unbroken over a bend.
export function sweep(
  g: Joinery,
  rings: Ring[],
  col: number,
  m: number,
  n = 12,
  cut: (angle: number, along: number) => [number, number],
  axis: V = [1, 0, 0],
  turnback = 0,
) {
  const spine = rings.map(([x, y, z]): V => [x, y, z])
  let length = 0
  const frames = spine.map((_, i) => {
    // Rolled hems return over the sleeve. Carry the opening's plane
    // through those last rings instead of flipping the inner lining.
    const end = min(i, spine.length - 1 - turnback)
    const tangent = unit(sub(spine[min(end + 1, spine.length - 1)], spine[max(0, end - 1)]))
    const z = unit(cross(axis, tangent))
    axis = unit(cross(tangent, z))
    if (i && i === end) length += Math.hypot(...sub(spine[i], spine[i - 1]))
    return { x: axis, z, tangent, length }
  })
  skin(
    g,
    n,
    spine.length - 1,
    (u, v) => {
      const i = Math.round(v * (spine.length - 1)),
        r = rings[i],
        a = u * TAU,
        f = frames[i]
      // The direction of the seam follows the cloth, independent of
      // the number of rings spent on the cuff's turned-back lining.
      const [fold, slip] = cut(a, f.length / length)
      return plus(
        plus(spine[i], scale(f.tangent, slip)),
        plus(scale(f.x, sin(a) * r[3] * fold), scale(f.z, cos(a) * (r[4] ?? r[3]) * fold)),
      )
    },
    col,
    m,
  )
}
export function wire(g: Joinery, pts: V[], r: number, col: number, m: number) {
  for (let i = 1; i < pts.length; i++) g.rod(pts[i - 1], pts[i], r, col, m, 6, r, false, true)
}
