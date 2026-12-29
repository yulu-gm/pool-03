import { M, type Plan, type Surface, type V } from './plan.ts'

// Pocket depth behind the pitched face of the brickwork. Two bays at the
// service landing have a shallow steel back, flush with the party wall.
export const setback = 0.174
export function inset(y: number, z: number) {
  return Math.abs(z - 29.94) < 0.085 && y > 7 && y < 12 ? 0 : setback
}
export function glassOrigin({ p, u, v, n, m }: Surface): V {
  if (m !== M.opal || n[1] || Math.abs(v[1] - 1.646) > 0.0001 || Math.abs(Math.hypot(...u) - 1.702) > 0.0002)
    return p
  const t = inset(p[1] + 0.823, p[2])
  return [p[0] - t * n[0], p[1], p[2] - t * n[2]]
}
type Rect = [number, number, number, number]
// A single lighting island can contain dozens of openings. Subtract the
// real rebates in the renderer and in the triangle acceleration structure,
// leaving UVs continuous from one side of a window to the other.
export function masonry(plan: Plan, f: Surface) {
  const axis = f.u[0] ? 0 : 2,
    other = axis === 0 ? 2 : 0
  let walls: Rect[] = [[0, 0, 1, 1]]
  if (!f.u[axis] || !f.v[1]) return walls
  for (const { p, kind } of plan.sets) {
    if (kind !== 'motel' || Math.abs(p[other] - f.p[other]) > 0.002 || !inset(p[1], p[2])) continue
    const x = p[axis] - f.p[axis],
      y = p[1] - f.p[1]
    const lo = (x - 0.918) / f.u[axis],
      hi = (x + 0.918) / f.u[axis]
    const sill = (y - 0.851) / f.v[1],
      top = (y + 0.859) / f.v[1]
    if (lo >= 1 || hi <= 0 || sill >= 1 || top <= 0) continue
    const pieces: Rect[] = []
    for (const [a, b, c, d] of walls) {
      if (a >= hi || b >= top || c <= lo || d <= sill) {
        pieces.push([a, b, c, d])
        continue
      }
      if (b < sill) pieces.push([a, b, c, sill])
      if (d > top) pieces.push([a, top, c, d])
      if (a < lo) pieces.push([a, Math.max(sill, b), lo, Math.min(top, d)])
      if (c > hi) pieces.push([hi, Math.max(sill, b), c, Math.min(top, d)])
    }
    walls = pieces
  }
  return walls
}
