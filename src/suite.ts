import type { V } from './plan'
// Window-space coordinates. The origin is the centre of the glazing,
// the positive Z axis runs into the room. Store only the faces visible
// through a sash, plus the remaining surfaces needed for light transport.
type Surface = {
  p: V
  u: V
  v: V
  n: V
  albedo: V
  kind: number
  visible: boolean
  axis: number
  x: number
  y: number
  w: number
  h: number
}
export const suite: Surface[] = []
const paper: V = [0.434, 0.394, 0.297],
  plaster: V = [0.689, 0.664, 0.591],
  oak: V = [0.134, 0.069, 0.039]
const cotton: V = [0.617, 0.53, 0.394],
  felt: V = [0.173, 0.047, 0.029],
  brass: V = [0.356, 0.186, 0.051]
const unit = (axis: number, size: number) => {
  const v: V = [0, 0, 0]
  v[axis] = size
  return v
}
function plane(
  axis: number,
  sign: number,
  dist: number,
  lo: number,
  hi: number,
  bottom: number,
  top: number,
  albedo: V,
  kind: number,
  visible = true
) {
  const s = axis === 0 ? 2 : 0,
    t = axis === 1 ? 2 : 1
  const p = unit(axis, dist)
  p[s] = lo
  p[t] = bottom
  const ratio = kind === 4 ? 115 : kind === 8 ? 88 : kind === 1 ? 41 : kind === 0 ? 29 : 51
  suite.push({
    p,
    u: unit(s, hi - lo),
    v: unit(t, top - bottom),
    n: unit(axis, sign),
    albedo,
    kind,
    axis,
    visible,
    x: 0,
    y: 0,
    w: Math.round((hi - lo) * ratio) + 1,
    h: Math.round((top - bottom) * ratio) + 1,
  })
}
function cabinet(
  left: number,
  right: number,
  base: number,
  top: number,
  front: number,
  back: number,
  color: V,
  kind: number
) {
  plane(2, -1, front, left, right, base, top, color, kind)
  plane(0, -1, left, front, back, base, top, color, kind, left > -0.834)
  plane(0, 1, right, front, back, base, top, color, kind, right < 0.834)
  plane(1, 1, top, left, right, front, back, color, kind, top < 0.812)
  plane(1, -1, base, left, right, front, back, color, kind, base > -0.812)
  plane(2, 1, back, left, right, base, top, color, kind, false)
}
plane(2, -1, 4.13, -1.38, 1.38, -1.683, 1.147, paper, 1)
plane(0, 1, -1.38, 0.0, 4.13, -1.683, 1.147, paper, 1)
plane(0, -1, 1.38, 0.0, 4.13, -1.683, 1.147, paper, 1)
plane(1, -1, 1.147, -1.38, 1.38, 0.0, 4.13, plaster, 0)
plane(1, 1, -1.683, -1.38, 1.38, 0.0, 4.13, felt, 2)
// Return light around the unobserved wall, with a cut for the curtain.
plane(2, 1, 0, -1.38, -0.834, -1.683, 1.147, paper, 1, false)
plane(2, 1, 0, 0.834, 1.38, -1.683, 1.147, paper, 1, false)
plane(2, 1, 0, -0.834, 0.834, 0.813, 1.147, paper, 1, false)
plane(2, 1, 0, -0.834, 0.834, -1.683, -0.813, paper, 1, false)
cabinet(-1.244, 0.479, -1.469, -0.374, 4.022, 4.127, oak, 3)
cabinet(-0.947, 0.203, -0.125, 0.602, 4.081, 4.127, [0.236, 0.178, 0.109], 4)
cabinet(-1.214, 0.427, -1.642, -1.254, 2.019, 4.016, [0.079, 0.028, 0.019], 3)
cabinet(-1.224, 0.446, -1.292, -1.016, 1.957, 4.019, cotton, 5)
cabinet(-1.171, -0.452, -1.021, -0.823, 3.489, 3.994, cotton, 6)
cabinet(-0.397, 0.335, -1.029, -0.841, 3.413, 3.998, cotton, 6)
cabinet(0.529, 1.196, -1.658, -1.053, 3.518, 4.123, oak, 8)
cabinet(0.497, 1.218, -1.069, -1.015, 3.485, 4.128, [0.226, 0.133, 0.077], 3)
cabinet(0.751, 0.958, -1.014, -0.968, 3.636, 3.846, brass, 3)
cabinet(-1.377, -1.038, -1.67, 0.633, 0.831, 1.822, oak, 9)
cabinet(1.192, 1.379, -1.216, -0.814, 0.96, 2.156, oak, 3)
cabinet(1.219, 1.366, -0.554, 0.41, 1.112, 1.961, [0.173, 0.151, 0.11], 4)

const suiteWidth = 464
let rows = 0,
  area = 0
type Shelf = { x: number; y: number; h: number }
const strips: Shelf[] = []
for (const a of [...suite].sort((p, q) => q.h - p.h)) {
  area += a.w * a.h
  let strip = strips.find((s) => s.x + a.w <= suiteWidth)
  if (!strip) {
    strip = { x: 0, y: rows, h: a.h }
    strips.push(strip)
    rows += a.h
  }
  a.x = strip.x
  a.y = strip.y
  strip.x += a.w
}
export const suitePage = { rows, area, strips, width: suiteWidth }
const f = (n: number) => n.toFixed(5)
const faces = suite.filter((a) => a.visible)
const array = (name: string, select: (s: Surface) => number[]) => {
  const rows = faces.map((s) => 'vec4(' + select(s).map(f).join(',') + ')')
  return (
    'const vec4 ' + name + '[' + faces.length + ']=vec4[' + faces.length + '](' + rows.join(',\n') + ');\n'
  )
}
export const furnishings =
  [
    array('roomLimits', (a) => [a.u[0] || a.u[2], a.v[1] || a.v[2], a.x + 0.5, a.y + 0.5]),
    array('roomOrigin', (a) => [...a.p, a.axis]),
    array('roomExtent', (a) => [a.w - 1, a.h - 1, a.kind, a.n[a.axis]]),
    array('roomTint', (a) => [...a.albedo, 0]),
  ].join('') + `const int nRoomFaces=${faces.length};\n`
