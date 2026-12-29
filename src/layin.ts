import { BufferGeometry, Float32BufferAttribute } from 'three'
import { M, type AABB, type Plan, type V } from './plan'
import { dirZ, pi, type Kit, X } from './workshop'
import { slipped } from './diffusers'

type Piece = Plan['sets'][number]
type Range = [number, number]

const span = (x: number, z: number, w: number, d: number): AABB => [
  x - w / 2,
  x + w / 2,
  z - d / 2,
  z + d / 2,
]
const hits = (a: AABB, b: AABB) =>
  a[1] > b[0] + 0.0001 && b[1] > a[0] + 0.0001 && a[3] > b[2] + 0.0001 && b[3] > a[2] + 0.0001

// Walk the actual plan. A tall pier and a filing cabinet are both
// collision rectangles, but only one cuts the suspension grid.
export function layIn(plan: Plan): Plan['sets'] {
  const parts: Piece[] = []
  const put = (tag: string, p: V, size = 1, r = 0) => parts.push({ kind: 'layin', p, r, tag, size })
  const plates = plan.faces.filter((f) => f.m === M.ceiling && f.p[0] < 21 && f.p[2] < 0 && f.p[1] < 6)
  for (const {
    p: [l, y, n],
    u,
    v,
  } of plates) {
    const r = l + u[0],
      s = n + v[2]
    const roof: AABB = [l, r, n, s]
    const step = s < -30 ? 0.6 : 1.2
    const walls = plan.faces.filter(
      (f) =>
        (f.m === M.paper || f.m === M.plaster) &&
        f.p[1] < y &&
        f.p[1] + f.v[1] >= y - 0.001 &&
        f.p[0] <= r &&
        f.p[0] + f.u[0] >= l &&
        f.p[2] <= s &&
        f.p[2] + f.u[2] >= n
    )
    const blocked = plan.walls.filter(
      (w) =>
        hits(w, roof) &&
        walls.some(({ p, u }) => {
          const i = u[0] ? 0 : 2,
            a = 2 - i
          return (
            (p[a] === w[a] || p[a] === w[a + 1]) && p[i] <= w[i] + 0.001 && p[i] + u[i] >= w[i + 1] - 0.001
          )
        })
    )
    const owns = ([x, , z]: V) => x > l && x < r && z > n && z <= s
    // The low headers span clear openings and do not enter plan.walls.
    for (const f of plan.faces) {
      const [x, h, z] = f.p
      if (f.m === M.plaster && f.n[1] < -0.99 && h < y && h > y - 0.45 && owns(f.p))
        blocked.push([x, x + f.u[0], z, z + f.v[2]])
    }
    for (const {
      p,
      sz: [w, d],
    } of plan.lamps) {
      if (!owns(p) || Math.abs(p[1] + 0.038 - y) > 0.001) continue
      put('lens', p, w)
      blocked.push(span(p[0], p[2], w + 0.07, d + 0.07))
    }
    for (const { kind, p } of plan.prop) {
      if (kind !== 'vent' || !owns(p)) continue
      put('return', [p[0], y, p[2]])
      blocked.push(span(p[0], p[2], 1.174, 0.564))
    }
    for (const [x, z] of [
      [11.1, -34.5],
      [19.5, -34.5],
      [15.9, -47.1],
      [14.7, -36.9],
    ]) {
      const box = span(x, z, 0.577, 0.577)
      if (!owns([x, y, z]) || blocked.some((b) => hits(b, box))) continue
      put('supply', [x, y, z])
      blocked.push(box)
    }

    // Subtract fittings, walls, and trims from one run of pressed channel.
    // Cross tees butt into the rolled lip, never through the main runner.
    function line(axis: 0 | 2, at: number, start: number, stop: number, tag: string, sign = 1) {
      const a = 2 - axis
      if (at < roof[a] || at > roof[a + 1]) return
      let spans: Range[] = [[Math.max(roof[axis], start), Math.min(roof[axis + 1], stop)]]
      const half = tag === 'angle' ? 0.013 : 0.011
      for (const b of blocked) {
        if (at + half <= b[a] + 0.0001 || at - half >= b[a + 1] - 0.0001) continue
        const lo = b[axis],
          hi = b[axis + 1]
        for (let j = spans.length - 1; j >= 0; j--) {
          const [p, q] = spans[j]
          if (lo >= q || hi <= p) continue
          spans.splice(j, 1)
          if (lo > p) spans.push([p, lo])
          if (hi < q) spans.push([hi, q])
        }
      }
      for (const [p, q] of spans) {
        if (q - p < 0.025) continue
        const turns = axis ? pi / 2 : 0
        const cuts = Math.ceil((q - p) / 5.4),
          length = (q - p) / cuts
        for (let i = 0; i < cuts; i++) {
          const t = p + length * (i + 0.5)
          put(tag, axis ? [at, y, t] : [t, y, at], length, turns + (sign < 0 ? pi : 0))
        }
        if (tag !== 'cross') blocked.push(axis ? [at - half, at + half, p, q] : [p, q, at - half, at + half])
      }
    }
    for (const { p, u, n: inward } of walls) {
      const axis = u[0] ? 0 : 2,
        side = 2 - axis
      const d = inward[side]
      if (d) line(axis, p[side] + d * 0.013, p[axis], p[axis] + u[axis], 'angle', d)
    }
    for (let j = Math.ceil(n / 0.6); j * 0.6 < s; j++) {
      const z = j * 0.6
      if (z > n + 0.012 && z < s - 0.012) line(0, z, l, r, 'main')
    }
    for (let i = Math.ceil(l / step); i * step < r; i++) {
      const x = i * step
      if (x > l + 0.012 && x < r - 0.012) line(2, x, n, s, 'cross')
    }
    for (const [i, [x, z]] of slipped.entries()) {
      if (owns([x, y, z])) put('tile', [x, y, z], i)
    }
  }
  return parts
}

// A single stock profile for every cut length. No hidden end caps.
// The suspension web is behind the tile except at an open service bay.
function channel(path: Range[]) {
  const points: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  for (let i = 1; i < path.length; i++) {
    const base = points.length / 3
    for (const j of [i - 1, i]) {
      const [z, y] = path[j]
      for (const x of [-0.5, 0.5]) {
        points.push(x, y / 1000, z / 1000)
        uv.push(x + 0.5, j / (path.length - 1))
      }
    }
    ix.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  // A 1 mm folded edge covers a fraction of a pixel. Its normal is
  // dominated by the visible face, not the hidden recess above it.
  const normal = g.getAttribute('normal')
  for (let i = 0; i < normal.count; i++) {
    const z = 0.29 * normal.getZ(i)
    normal.setXYZ(i, 0, -Math.sqrt(1 - z * z), z)
  }
  return g
}
const tee = channel([
  [-11, 0],
  [-9.6, -4.1],
  [9.6, -4.1],
  [11, 0],
])
const edge = channel([
  [-13, -20],
  [-10, -20],
  [-10, -5],
  [11, -5],
  [13, -3],
  [13, 0],
])

function frame(k: Kit, width: number, depth: number) {
  // The existing pressed box ends 4 mm above the lamp. Roll its edge
  // back over the lens gasket, leaving the luminous surface untouched.
  k.shell(
    X,
    [
      [width + 0.066, depth + 0.066, 0.003, -0.005],
      [width + 0.066, depth + 0.066, 0.003, 0.001],
      [width + 0.059, depth + 0.059, 0.004, 0.004],
      [width + 0.022, depth + 0.022, 0.003, 0.004],
      [width + 0.016, depth + 0.016, 0.002, 0.001],
      [width + 0.016, depth + 0.016, 0.002, -0.005],
    ],
    0xbab9ac,
    26,
    dirZ,
    1,
    false
  )
  for (const s of [-1, 1]) {
    k.box([s * 0.429, -0.005, -depth / 2 - 0.018], [0.052, 0.004, 0.022], 0x827c71, 26)
    k.box([s * 0.429, -0.006, -depth / 2 - 0.013], [0.032, 0.005, 0.008], 0x4a493f, 6)
    k.box([s * 0.429, -0.004, depth / 2 + 0.017], [0.064, 0.009, 0.011], 0xaca899, 26)
  }
}

// A square four-way ceiling diffuser. Keep the plenum dark between the
// concentric pressed cones. The supply and return have different profiles.
function supply(k: Kit) {
  k.rect([0, -0.002, 0], 0.573, 0.573, 0x353732, 6, dirZ)
  for (let i = 0; i < 4; i++) {
    const w = 0.574 - 0.119 * i,
      y = 0.008 * i
    k.shell(
      X,
      [
        [w - 0.083, w - 0.083, 0.005, 0.001 + y],
        [w, w, 0.008, 0.023 + y],
        [w - 0.006, w - 0.006, 0.006, 0.026 + y],
        [w - 0.067, w - 0.067, 0.004, 0.024 + y],
        [w - 0.081, w - 0.081, 0.004, 0.017 + y],
        [w - 0.094, w - 0.094, 0.004, 0.004 + y],
      ],
      i === 0 ? 0xc7c5b5 : 0xbdbbae,
      26,
      dirZ,
      1,
      false
    )
  }
  for (const s of [-1, 1]) {
    k.box([s * 0.031, -0.009, 0], [0.013, 0.015, 0.533], 0x67665b, 6)
    for (const z of [-0.11, 0.11]) k.box([s * 0.031, -0.021, z], [0.011, 0.024, 0.034], 0x77766b, 26)
    k.box([s * 0.031, -0.027, 0], [0.012, 0.028, 0.066], 0x77766b, 26)
  }
  k.box([0, -0.046, 0], [0.09, 0.019, 0.09], 0xc5bfae, 26)
  k.cyl([0, -0.056, 0], 0.005, 0.003, 0x777569, 26, X, 0.006, 8)
}
function opening(k: Kit, index: number) {
  const [, , w, rise] = slipped[index]
  // A tile lifted out of its seat rests on the main tee and a batten
  // over the next panel. Leave room for the displaced edge in the void.
  const left = -w * 0.5,
    right = w * 0.71,
    depth = right - left,
    mid = (left + right) / 2
  k.box([mid, 0.267, 0], [depth, 0.02, 0.6], 0x423f36, 6)
  for (const s of [-1, 1]) {
    k.box([mid, 0.13, s * 0.295], [depth, 0.254, 0.01], 0x555348, 6)
    k.box([s < 0 ? left + 0.005 : right - 0.005, 0.13, 0], [0.01, 0.254, 0.58], 0x413d32, 6)
    k.box([0, 0.019, s * 0.288], [w - 0.02, 0.034, 0.003], 0x898377, 26)
    k.box([0, 0.036, s * 0.285], [w - 0.02, 0.007, 0.009], 0x898071, 1)
  }
  k.rod([left, 0.196, 0.069], [right, 0.196, 0.069], 0.014, 0x969183, 1, 0.014, 8)
  k.rod([left * 0.89, 0.196, 0.069], [left * 0.78, 0.196, 0.069], 0.018, 0x8a8377, 1, 0.018, 8)
  for (const s of [-1, 1])
    k.pipe(
      [
        [left, 0.115, -0.097 + s * 0.016],
        [left * 0.88, 0.071, -0.071 + s * 0.014],
        [left * 0.71, 0.096, -0.063 + s * 0.016],
        [left * 0.52, 0.137, -0.093 + s * 0.021],
        [0, 0.193, -0.144 + s * 0.022],
        [right, 0.211, -0.171 + s * 0.03],
      ],
      0.0057,
      s < 0 ? 0x473d32 : 0x806549,
      6,
      14,
      6
    )
  const offset = w * 0.129,
    length = w - 0.038
  const tilt = Math.atan2(rise, length)
  const support =
    0.0475 + (length * Math.sin(tilt)) / 2 + (0.53 * w - offset) * Math.tan(tilt) - 0.008 / Math.cos(tilt)
  k.box([0.55 * w, (support + 0.014) / 2, 0], [0.04 * w, support - 0.014, 0.564], 0x544b39, 6)
  k.at([offset, 0.0475 + (length * Math.sin(tilt)) / 2, 0], [0, 0, tilt], () => {
    k.box(X, [length, 0.016, 0.569], 0xc9c5b9, 6)
    k.box([-length / 2, 0, 0], [0.004, 0.015, 0.568], 0x927d5d, 6)
  })
}

export function fitCeiling(k: Kit, item: Piece) {
  const { tag, size } = item
  if (tag === 'main' || tag === 'cross' || tag === 'angle') {
    k.add(tag === 'angle' ? edge : tee, X, [size, 1, 1], tag === 'cross' ? 0xb9b7ac : 0xc4c0b2, 0)
  } else if (tag === 'lens') frame(k, size, size - 0.6)
  else if (tag === 'supply') supply(k)
  else if (tag === 'return') {
    k.shell(
      X,
      [
        [1.174, 0.564, 0.004, 0],
        [1.174, 0.564, 0.004, 0.023],
        [1.165, 0.555, 0.004, 0.027],
        [1.143, 0.533, 0.002, 0.027],
      ],
      0xb4b1a3,
      26,
      dirZ,
      1,
      false
    )
  } else if (tag === 'tile') opening(k, size)
}
