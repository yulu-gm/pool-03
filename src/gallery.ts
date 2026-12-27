import { bearer, dropRod, sleeve } from './serviceMounts'
import { type Kit, type Studio, pi, steel, black, ivory, up, X, seeded, dirX, dirZ } from './workshop'
import { type V } from './plan'
import { serviceLabel } from './print'
import { chips } from './remnants'
import { rectifier } from './rectifiers'
import { mountedSigns } from './wayfinding'
import {
  rackRows,
  rails,
  stairRails,
  bridgeRails,
  flight,
  ramp,
  bridgeDoors,
  shoeOnRun,
  type Edge,
} from './levels'
import { exchangeRow, caseRack, station, serviceLight } from './exchange'
import { waitingBench, returnsShelf, roster } from './staff'
import { STOREY } from './towers'
import { upperLights } from './architecture'
import * as T from 'three'

const h = STOREY,
  top = STOREY * 2
const iron = 0x515b56,
  enamel = 0x24504d,
  yellow = 0xe69b28,
  dull = 0x8e826a
function trim(k: Kit, x: number, z: number, y: number, width = 1.79, height = 2.46) {
  const { box, at } = k
  at([x, y, z], 0, () => {
    for (let s of [-1, 1]) {
      const x = (s * width) / 2
      box([x, height / 2, 0], [0.101, height, 0.224], iron, 26)
      box([x - 0.028 * s, height / 2, -0.096], [0.02, height, 0.077], 0x262825, 6)
      for (let y of [0.27, 1.16, 2.012]) box([x, y, -0.129], [0.057, 0.094, 0.014], dull, 1)
    }
    box([0, height, 0], [width + 0.107, 0.114, 0.236], iron, 26)
    box([0, 0.009, 0], [width, 0.018, 0.223], 0x827962, 1)
  })
}
const bendRadius = 0.19,
  setback = 0.068

// Flat rails sit on the concrete side of the opening. A corner has one
// shared post and shoe, and the final bend of each flight lands on a socket.
function landing(k: Kit, e: Edge, y: number) {
  const stairs = y === top,
    back = e.horizontal && e.sign < 0,
    left = !stairs && e.horizontal && e.hi === ramp[0],
    right = !back && e.horizontal && (stairs || e.lo === ramp[1]),
    wall = stairs && !right
  const at = e.at + e.sign * (back && stairs ? 0.05 : setback)
  let lo = e.lo - setback,
    hi = e.hi + setback
  if (wall) {
    lo = e.horizontal ? e.lo : e.lo + 0.1
    if (back) hi = e.hi
  }
  if (left) hi = e.hi - 0.065 - bendRadius
  if (right) lo = e.lo + (stairs ? -0.065 : 0.065) + bendRadius
  if (wall) {
    for (const level of [0.45, 0.753, 1.046]) {
      const r = level < 1 ? 0.031 : 0.046
      if (back)
        for (const x of [lo + 0.012, hi - 0.012]) k.cyl([x, y + level, at], r, 0.025, iron, 7, dirX, r, 12)
      else k.cyl([at, y + level, lo + 0.012], r, 0.025, iron, 7, dirZ, r, 12)
    }
  }
  const start = wall ? 0.118 : right ? 0.092 : e.horizontal ? -1 : 0
  const end = wall && back ? 0.118 : left ? 0.092 : e.horizontal ? -1 : 0
  banister(k, { ...e, at, lo, hi }, y, 0, false, start, end)
}
function banister(k: Kit, e: Edge, y: number, uphill = 0, rust = false, first = 0, last = 0) {
  const { at, box, rod, cyl, pipe } = k
  const c = rust ? 0x6b6351 : enamel,
    material = rust ? 7 : 26,
    colour = rust ? yellow : c,
    rampSide = uphill > 0 && rust,
    length = e.hi - e.lo,
    n = Math.ceil(length / 1.34),
    rise = uphill / length,
    angle = Math.atan(rise),
    p: V = e.horizontal ? [e.lo, y, e.at] : [e.at, y, e.lo]
  at(p, e.horizontal ? 0 : -pi / 2, () => {
    const lead = uphill ? 0.155 : 0,
      tail = uphill ? length - 0.226 : length,
      toe = uphill ? (rampSide ? 0.335 : 0.255) : 0.129,
      run = (x: number, level: number): V => [x, level + rise * x, 0]
    // A full-depth concrete pier stands on each retaining wall. The lower
    // rails and toe plate stop on paired posts instead of piercing the pier.
    const before = rampSide ? shoeOnRun(length, -12.985 - e.lo, true).at : 0,
      after = rampSide ? shoeOnRun(length, -11.994 - e.lo, true).at : 0,
      bays = rampSide
        ? [
            [lead, before],
            [after, tail],
          ]
        : [[lead, tail]]
    const radius = bendRadius,
      join = length + setback - radius
    const side = rampSide && e.at < ramp[0] ? 1 : -1
    for (const [lo, hi] of bays) {
      const a = lo + Math.max(0, first),
        b = hi - Math.max(0, last)
      box(run((a + b) / 2, toe), [(b - a) / Math.cos(angle), rampSide ? 0.102 : 0.131, 0.048], c, material, [
        0,
        0,
        angle,
      ])
    }
    if (uphill) {
      const corner = length + setback,
        across = radius + 0.092
      box(
        [(tail + corner + 0.0235) / 2, uphill + 0.139, 0],
        [corner - tail + 0.0235, 0.122, 0.048],
        c,
        material
      )
      box(
        [corner, uphill + 0.135, (side * (across + 0.023)) / 2],
        [0.047, 0.127, across - 0.023],
        c,
        material
      )
    }
    for (const level of [0.45, 0.753, 1.046]) {
      const hand = level > 1,
        r = hand ? 0.034 : 0.016,
        tint = hand ? colour : c
      const rods = hand ? [[lead, tail]] : bays
      for (const [a, b] of rods) {
        const x = uphill && hand ? lead + 0.121 : a
        rod(
          run(x, level),
          run(uphill && b === tail ? join : b, level),
          r,
          tint,
          hand && rampSide ? 82 : material,
          r,
          hand && rampSide ? 16 : 10
        )
      }
      if (!uphill) continue
      // The rolled elbow shares a tangent with both runs. Flatten the
      // grade through the turn and finish inside the landing socket.
      const curve: V[] = []
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          a = (t * pi) / 2
        curve.push([
          join + radius * Math.sin(a),
          uphill + level - rise * (radius - setback) * Math.pow(1 - t, 2.45),
          side * radius * (1 - Math.cos(a)),
        ])
      }
      pipe(curve, r, tint, hand && rampSide ? 82 : material, hand ? 14 : 10, hand ? 12 : 9)
      const cap = r + 0.005
      cyl(curve[7], cap, 0.062, iron, 1, dirZ, cap, 10)
      rod(run(join - 0.024, level), run(join + 0.024, level), cap, iron, 1, cap, 10)
    }
    if (uphill) {
      // Downward return into the first newel, with no exposed cut tube.
      const curve: V[] = [run(lead, 0.891)]
      for (let j = 0; j <= 6; j++) {
        const a = (j * pi) / 12
        curve.push(run(lead + 0.121 * (1 - Math.cos(a)), 0.925 + 0.121 * Math.sin(a)))
      }
      pipe(curve, 0.034, colour, material, 13, 12)
      cyl(run(lead, 0.896), 0.04, 0.059, iron, 1, X, 0.04, 10)
      rod(run(lead + 0.098, 1.046), run(lead + 0.146, 1.046), 0.038, iron, 1, 0.038, 10)
    }
    const posts: number[] = []
    for (let i = 0; i <= n; i++) {
      const x = (i * length) / n
      if (rampSide && x > before && x < after) posts.push(before, after)
      else if (i === 0) posts.push(lead + Math.max(0, first))
      else if (i === n) posts.push(tail - Math.max(0, last))
      else posts.push(x)
    }
    for (const [i, position] of posts.entries()) {
      const shoe = uphill ? shoeOnRun(length, position, rust) : null,
        x = shoe?.at ?? position,
        base = shoe ? shoe.top : 0,
        next = posts[i + 1]
      if (next !== undefined && next - position > 0.85 && !(rampSide && position === before))
        box(run((position + next) * 0.5, (toe + 1.046) / 2), [0.024, 1.046 - toe, 0.024], c, material)
      if ((i === 0 && first < 0) || (next === undefined && last < 0)) {
        k.ball(run(x, 1.046), [0.035, 0.035, 0.035], c, material, X, 9)
        continue
      }
      const crown = rise * x + (uphill && !i ? 0.892 : 1.044)
      box([x, (base + 0.022 + crown) / 2, 0], [0.047, crown - base - 0.022, 0.058], c, material)
      box([x, base + 0.0179, 0], [0.126, 0.036, 0.109], iron, 1)
      for (const s of [-1, 1]) {
        cyl([x + s * 0.043, base + 0.045, 0.021], 0.01, 0.021, steel, 1, X, 0.01, 6)
        if (rust) {
          cyl([x + s * 0.043, base + 0.038, 0.021], 0.014, 0.003, 0x393933, 6, X, 0.014, 10)
          cyl([x, rise * x + 0.751, s * 0.034], 0.013, 0.017, dull, 7, dirZ, 0.013, 6)
        }
      }
      if (rust && next !== undefined && (!uphill || i))
        rod(run(x - 0.04, 1.046), run(x + 0.04, 1.046), 0.038, 0x81673b, 7, 0.038, 10)
    }
  })
}
function tube(k: Kit, x: number, y: number, z: number, turn: boolean, light: V) {
  const { at, box, rod } = k
  at([x, y, z], turn ? pi / 2 : 0, () => {
    box([0, 0.049, 0], [1.578, 0.092, 0.242], 0x8f9188, 1)
    // Frosted snap-on lens extends past the side rails. The emitting
    // sheet at its back remains the source used in the radiosity solve.
    box([0, -0.028, 0], [1.489, 0.053, 0.184], light, 84)
    box([0, 0.105, 0], [1.051, 0.025, 0.156], iron, 1)
    for (const i of [-1, 1]) {
      box([i * 0.761, -0.016, 0], [0.031, 0.077, 0.241], 0x99927a, 27)
      box([0, -0.011, i * 0.103], [1.532, 0.04, 0.016], iron, 1)
      const b: V = [i * 0.513, 0.081, 0]
      rod(b, [b[0], y > 9 ? 0.332 : 0.482, 0], 0.009, iron, 1)
    }
  })
}
function cage(k: Kit, p: V, tall = 1.44) {
  const { at, box, rod, bevel, cyl, shade } = k
  const stripped = p[0] === 26.814
  at(p, p[0] === 16.232 ? 0.058 : 0, () => {
    const r = seeded(Math.round(p[0] * 143))
    shade([0, 0.002, 0], 1.59, 1.04, 0.17, 0.598, up)
    box([0, 0.174, 0], [1.298, 0.062, 0.659], iron, 1)
    for (const x of [-0.589, 0.589])
      for (const z of [-0.28, 0.28]) {
        // The cart in the service corridor has just rolled out from
        // the wall. Its swivel forks still point down the short tracks.
        at([x, 0, z], stripped ? pi / 2 : 0, () => {
          cyl([0, 0.073, 0], 0.073, 0.06, black, 6, dirZ, 0.073, 12)
          cyl([0, 0.073, 0], 0.029, 0.068, steel, 1, dirZ)
          for (const side of [-1, 1]) {
            rod([0, 0.073, side * 0.034], [0, 0.169, side * 0.034], 0.011, iron, 1)
            cyl([0, 0.073, side * 0.043], 0.013, 0.009, 0x71675a, 7, dirZ, 0.013, 6)
          }
          cyl([0, 0.148, 0], 0.038, 0.012, iron, 7, X, 0.039, 10)
        })
        rod([x, 0.153, z], [x, tall, z], 0.022, steel, 1)
      }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        box([0.59 * sign, 0.253 + (i * (tall - 0.274)) / 3, 0], [0.026, 0.027, 0.564], steel, 1)
      for (let i = 0; i < 5; i++)
        box([0.59 * sign, (tall + 0.174) / 2, (i - 2) * 0.093], [0.009, tall - 0.18, 0.009], iron, 1)
    }
    for (let i = 0; i < 4; i++)
      box([0, 0.253 + (i * (tall - 0.274)) / 3, -0.28], [1.17, 0.021, 0.021], steel, 1)
    if (stripped) {
      // A loose bungee hooked to the second rear rail, folded back
      // across the exposed pan. Both ends clear the carton on the right.
      const rung = 0.253 + (tall - 0.274) / 3
      const hooks = [-0.427, -0.079]
      for (const x of hooks) {
        k.pipe(
          [
            [x, rung - 0.061, -0.299],
            [x, rung + 0.008, -0.301],
            [x, rung + 0.021, -0.288],
            [x, rung + 0.021, -0.271],
            [x, rung + 0.003, -0.259],
            [x, rung - 0.084, -0.258],
          ],
          0.0051,
          0x797565,
          7,
          16,
          7
        )
        cyl([x, rung - 0.087, -0.258], 0.014, 0.044, 0x51483b, 7, X, 0.012, 9)
        for (const y of [-0.068, -0.083, -0.101])
          cyl([x, rung + y, -0.258], 0.0144, 0.003, 0x8c846f, 1, X, 0.0144, 9)
      }
      k.pipe(
        [
          [hooks[0], rung - 0.094, -0.258],
          [-0.419, 0.348, -0.226],
          [-0.387, 0.246, -0.162],
          [-0.359, 0.218, -0.119],
          [-0.259, 0.216, 0.034],
          [-0.137, 0.216, 0.142],
          [-0.072, 0.216, 0.139],
          [-0.046, 0.216, 0.051],
          [-0.057, 0.216, -0.108],
          [-0.067, 0.256, -0.183],
          [-0.079, 0.393, -0.236],
          [hooks[1], rung - 0.094, -0.258],
        ],
        0.0108,
        0x8e6532,
        8,
        54,
        7
      )
      k.shade([0.259, 0.2055, 0.011], 0.481, 0.444, 0.067, 0.564, up)
      k.shade([-0.473, 0.2054, 0.104], 0.156, 0.139, 0.035, 0.52, up)
      box([-0.481, 0.2067, 0.102], [0.192, 0.002, 0.164], 0xb3a16c, 29, [0, -0.32, 0])
    }
    for (let j of [-1, 1]) {
      const count = stripped ? (j === 1 ? 1 : 0) : 2 + Math.floor(4 * r())
      for (let i = 0; i < count; i++) {
        const y = 0.305 + i * 0.204
        at([j * 0.269, y, 0.009 + r() * 0.031], r() * 0.085 - 0.063, () => {
          bevel([0, 0, 0], [0.51, 0.201, 0.476], r() < 0.7 ? 0xa78a60 : 0x876039, 29, 0.008)
          box([0, 0, 0.239], [0.043, 0.195, 0.003], 0xa99173, 37)
          box([0, 0.102, 0], [0.043, 0.003, 0.481], 0xa98e6e, 37)
          if (r() > 0.3)
            k.print(serviceLabel('P-017', 'P.A.  RETURNS', '1994'), [0.14, 0.023, 0.241], 0.181, 0.082)
        })
      }
    }
  })
}
function receiving(k: Kit) {
  const { at, box, rod, cyl, pipe } = k
  for (const e of rails[1]) landing(k, e, h)
  const [a, b, c, d] = ramp
  for (const x of [a - 0.065, b + 0.065])
    banister(k, { at: x, horizontal: false, lo: c, hi: d, sign: 1 }, 0, h, true)
  // The raking rail passes just above the pier cap. A short, offset
  // saddle ties it to a bolted shoe on the pier, outside the walking line.
  const pitch = Math.atan2(h, d - c)
  for (const side of [-1, 1]) {
    const x = side < 0 ? a - 0.13 : b + 0.13,
      z = -12.55
    const y = 1.046 + ((z - c) * h) / (d - c)
    const axis = x - side * 0.065
    k.receive([x, 3.5704, z], 0.154, 0.551, up, 161, 0.761, 0.092, 0.014)
    k.bevel([x, 3.581, z], [0.138, 0.022, 0.294], 0x655948, 7, 0.003)
    for (const t of [-1, 1])
      for (const l of [-1, 1]) {
        const u = x + 0.044 * t,
          w = z + l * 0.105
        cyl([u, 3.594, w], 0.017, 0.004, 0x403c32, 7, X, 0.017, 10)
        cyl([u, 3.604, w], 0.012, 0.016, 0x8e8875, 7, X, 0.012, 6)
        cyl([u, 3.614, w], 0.007, 0.005, dull, 1, X, 0.007, 8)
      }
    box([x, 3.59 + (y - 3.64) * 0.5, z], [0.041, y - 3.64, 0.067], dull, 7)
    box([x - side * 0.033, y - 0.055, z], [0.109, 0.029, 0.069], iron, 7, [-pitch, 0, 0])
    cyl([axis, y, z], 0.042, 0.082, 0x806344, 7, [pi / 2 - pitch, 0, 0], 0.042, 16)
    for (const t of [-1, 1]) cyl([x + 0.023 * t, y - 0.081, z], 0.009, 0.01, steel, 1, dirX, 0.009, 6)
  }
  for (let x of [55.327, 56.67]) {
    rod([x, 2.68, -23.258], [x, 3.561, -23.258], 0.011, steel, 1)
    rod([x, 6.726, -7.119], [x, 7.75, -7.119], 0.011, steel, 1)
  }
  // The overhead sign has its own narrow fluorescent and two saddle clips.
  at([56, 2.92, -23.874], 0, () => {
    box([0, 0.063, 0], [0.953, 0.082, 0.172], 0x645e50, 26)
    for (let s of [-1, 1]) {
      box([s * 0.429, -0.002, 0], [0.047, 0.084, 0.127], dull, 26)
      rod([s * 0.341, 0.06, 0], [s * 0.341, 0.657, 0], 0.007, steel, 1)
    }
    box([0.467, 0.598, 0.617], [0.153, 0.084, 0.127], dull, 7)
    cyl([0.467, 0.549, 0.617], 0.021, 0.046, steel, 1)
    cyl([0, -0.011, 0], 0.034, 0.828, [3.7, 4.4, 4.37], 5, dirX, 0.034, 10)
    pipe(
      [
        [0.299, 0.094, 0],
        [0.337, 0.281, 0.114],
        [0.409, 0.51, 0.55],
        [0.467, 0.52, 0.617],
        [0.467, 0.609, 0.617],
      ],
      0.009,
      black,
      6,
      10,
      6
    )
  })
  trim(k, 50.51, 2.126, h, 2.22)
  cage(k, [60, h, -5.39])
  for (const x of [53.839]) for (const z of [-9.6, -8.4]) rod([x, 3.363, z], [x, 7.746, z], 0.009, iron, 1)
  for (const x of [49.4, 60.977]) {
    for (const i of [0, 1, 2]) {
      const y = h + 2.213 + i * 0.218
      const radius = i === 2 ? 0.093 : 0.057,
        colour = i ? steel : 0x833728,
        west = x < 50
      rod([x, y, -20.397], [x, y, west ? -4.934 : -4.274], radius, colour, 72, radius, 12)
      sleeve(k, [x, y, -20.41], 0, radius, 0.026)
      if (west) {
        // The wall ends before the corridor. Sweep into a sleeve while
        // there is still masonry to receive all three supply lines.
        const arc: V[] = []
        for (let j = 0; j <= 8; j++) {
          const a = (j * pi) / 16
          arc.push([x - 0.136 * (1 - Math.cos(a)), y, -4.935 + 0.136 * Math.sin(a)])
        }
        arc.push([49.232, y, -4.799])
        pipe(arc, radius, colour, 72, 16, 12)
        cyl([x, y, -4.935], radius + 0.009, 0.045, dull, 7, dirZ, radius + 0.009, 12)
        sleeve(k, [49.22, y, -4.799], pi / 2, radius, 0.026)
      } else sleeve(k, [x, y, -4.26], pi, radius, 0.026)
      for (let j = 0; j < 6; j++)
        cyl([x, y, -19.72 + j * 2.75], i === 2 ? 0.116 : 0.084, 0.089, iron, 1, dirZ)
    }
    for (let j = 0; j < 6; j++) {
      const z = -19.72 + j * 2.75
      const s = x < 50 ? -1 : 1
      const wall = x < 50 ? 49.22 : 61.13
      box([wall - s * 0.018, h + 2.436, z], [0.039, 0.751, 0.088], iron, 1)
      for (let i = 0; i < 3; i++) {
        const y = h + 2.213 + i * 0.218
        rod([x, y, z], [wall - s * 0.018, y, z], 0.021, dull, 1)
      }
      for (const y of [2.131, 2.745])
        cyl([wall - s * 0.039, h + y, z], 0.011, 0.014, steel, 1, dirX, 0.013, 6)
    }
  }
  // Keep both threaded drops outside the masonry and clear of the six
  // take-offs feeding the rectifiers. Each return seats in the slab.
  const supports = [-3.061, -1.137, 1.69, 2.59, 4.391, 6.117],
    seat = 7.019
  for (const i of [0, 1, 2, 3]) {
    const x = 52.96 - i * 0.409
    for (const s of [-1, 1]) {
      const z = s < 0 ? -3.589 : 6.584,
        wall = s < 0 ? 2.02 : 2.24,
        bend: V[] = []
      sleeve(k, [x, 7.12, wall], s < 0 ? pi : 0, 0.063)
      rod([x, 7.12, wall + s * 0.014], [x, 7.12, z], 0.063, iron, 72, 0.063, 12)
      for (let j = 0; j <= 6; j++) {
        const angle = (j * pi) / 12
        bend.push([x, 7.41 - 0.29 * Math.cos(angle), z + s * 0.29 * Math.sin(angle)])
      }
      bend.push([x, 7.728, z + s * 0.29])
      pipe(bend, 0.063, iron, 72, 15, 12)
      cyl([x, 7.12, z], 0.071, 0.074, dull, 7, dirZ, 0.071, 12)
      sleeve(k, [x, 7.74, z + s * 0.29], dirZ, 0.063, 0.041)
    }
    for (const z of supports) cyl([x, 7.12, z], 0.078, 0.073, dull, 7, dirZ, 0.078, 12)
  }
  for (const z of supports) {
    bearer(k, 52.346, seat, z, 1.694)
    for (const x of [51.553, 53.139]) dropRod(k, x, z, seat, 7.74)
  }
  at([52.743, h, 0.175], -pi / 2, () => {
    chips(k, [-0.482, 0, 0.038], 0.274, 0.144, 19, 4528)
    chips(k, [0.874, 0, 0.035], 0.204, 0.079, 9, 5089, 'lime')
  })
  for (let i = 0; i < 3; i++) at([52.974, h, -0.752 + i * 0.927], -pi / 2, () => rectifier(k, i))
}
function stairs(k: Kit) {
  const { rod, box, at, cyl, rect } = k
  const [a, b, c, d] = flight
  // A continuous stringer closes off the saw-tooth return of the cast stair.
  const angle = -Math.atan2(h, d - c),
    start = c + 0.188,
    finish = d - 0.455,
    mid = (start + finish) / 2,
    center = h + ((mid - c) * h) / (d - c),
    span = (finish - start) / Math.cos(angle)
  box([b + 0.008, center + 0.043, mid], [0.038, 0.226, span], iron, 26, [angle, 0, 0])
  box([b + 0.012, center + 0.162, mid], [0.059, 0.026, span], dull, 1, [angle, 0, 0])
  // Continue level under the last tread, bolted into the landing face.
  box([b + 0.014, top - 0.147, d - 0.235], [0.032, 0.243, 0.47], iron, 26)
  box([b + 0.016, top - 0.017, d - 0.219], [0.045, 0.02, 0.438], dull, 1)
  for (const z of [d - 0.107, d - 0.317])
    cyl([b + 0.038, top - 0.134, z], 0.019, 0.021, steel, 1, dirX, 0.019, 6)
  for (let i = 0; i < 8; i++) {
    const f = (i + 0.5) / 8
    cyl([b + 0.033, h + h * f + 0.03, c + (d - c) * f], 0.019, 0.022, steel, 1, dirX, 0.019, 6)
  }
  for (const e of stairRails) landing(k, e, top)
  banister(k, { at: b - 0.065, horizontal: false, lo: c, hi: d, sign: 1 }, h, h)
  // Return to the wall before its corner at the upper landing. All
  // brackets follow the rail line rather than the saw-tooth treads.
  const low = c - 0.088,
    high = d - 0.224,
    railY = (z: number) => h + 1.096 + ((z - c) * h) / (d - c),
    grip = a + 0.149
  rod([grip, railY(low), low], [grip, railY(high), high], 0.035, enamel, 26, 0.035, 12)
  for (const s of [-1, 1]) {
    const z = s < 0 ? low : high,
      r = 0.094,
      curve: V[] = []
    for (let j = 0; j <= 7; j++) {
      const u = (j * pi) / 14,
        zz = z + s * r * Math.sin(u)
      curve.push([grip - r * (1 - Math.cos(u)), railY(zz), zz])
    }
    curve.push([a + 0.013, railY(z + s * r), z + s * r])
    k.pipe(curve, 0.035, enamel, 26, 13, 12)
    sleeve(k, [a, railY(z + s * r), z + s * r], pi / 2, 0.035, 0.025)
    rod([grip, railY(z - 0.024), z - 0.024], [grip, railY(z + 0.024), z + 0.024], 0.04, iron, 7, 0.04, 12)
  }
  for (let i = 0; i <= 7; i++) {
    const z = low + 0.163 + ((high - low - 0.326) * i) / 7,
      y = railY(z) - 0.114
    cyl([a + 0.012, y, z], 0.053, 0.025, iron, 7, dirX, 0.054, 12)
    for (const s of [-1, 1]) cyl([a + 0.029, y, z + s * 0.035], 0.008, 0.011, dull, 1, dirX, 0.008, 6)
    k.pipe(
      [
        [a + 0.018, y, z],
        [grip - 0.036, y, z],
        [grip, y + 0.035, z],
        [grip, y + 0.102, z],
      ],
      0.015,
      iron,
      7,
      8,
      7
    )
    box([grip, y + 0.079, z], [0.043, 0.013, 0.088], iron, 7, [angle, 0, 0])
  }
  for (let i = 0; i < 24; i++) {
    const y = h + (i + 1) * 0.17,
      z = c + i * 0.42
    if (i === 4 || i === 18 || i === 10)
      chips(k, [a + 0.162, y, z + 0.297], 0.106, 0.085, 7, 8191 + i, 'lime')
    box([(a + b) / 2, y - 0.011, z - 0.004], [2.675, 0.023, 0.008], dull, 1)
    box([(a + b) / 2, y + 0.005, z + 0.062], [2.674, 0.01, 0.015], iron, 1)
  }
  for (const x of [32.881, 38.1]) {
    rod([x, top + 1.875, 16.23], [x, top + 1.875, 26.25], 0.047, iron, 7)
    for (const z of [16.256, 26.223]) {
      box([x, top + 2.501, z], [0.081, 1.387, 0.079], iron, 1)
      box([x, top + 1.894, z], [0.126, 0.167, 0.148], enamel, 26)
      box([x, top + 3.143, z], [0.193, 0.088, 0.282], dull, 1)
      const s = z < 20 ? 1 : -1
      rod([x, top + 1.886, z + s * 0.121], [x, top + 3.148, z + s * 0.846], 0.034, iron, 1)
    }
    for (let j = 1; j < 7; j++) {
      let z = 16.2 + j * 1.44
      const endpoint = x === 38.1 ? 36.79 : 34.17
      rod([x, top + 1.882, z], [endpoint, top + 3.116, z], 0.034, iron, 1)
      cyl([x, top + 1.875, z], 0.061, 0.134, dull, 1, dirZ)
      box([endpoint, top + 3.078, z], [0.127, 0.086, 0.113], iron, 1)
    }
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 7; i++) {
      const z = 16.92 + i * 1.44
      box([33.505 + j * 1.3275, 11.303, z], [0.031, 0.062, 1.44], iron, 1)
      box([33.505 + j * 1.3275, 11.304, z], [1.324, 0.063, 0.019], iron, 1)
    }
  trim(k, 44.18, 16.2, h, 2.25)
  trim(k, 37.556, 16.2, h, 2.35)
  for (let f of [1, 2]) {
    trim(k, 37.465, 29.927, h * f, 1.773)
  }
}
function lunch(k: Kit) {
  const { box, at, rod, bevel, cyl, rect, ring } = k
  waitingBench(k)
  box([38.095, top + 1.13, 12.274], [2.752, 0.084, 0.313], 0x66675c, 26)
  box([38.095, top + 1.1, 12.394], [2.68, 0.066, 0.082], 0x444839, 26)
  for (const s of [-1, 1]) box([38.095 + s * 1.291, top + 2.02, 12.197], [0.069, 1.821, 0.187], iron, 1)
  // Wired glass over a worn lunch counter. A cup, ring and a still-dripping urn.
  for (let i = 0; i <= 9; i++) box([36.831 + i * 0.281, top + 2.015, 12.199], [0.036, 1.78, 0.142], iron, 1)
  for (let i = 0; i <= 6; i++) box([38.099, top + 1.18 + i * 0.278, 12.185], [2.567, 0.027, 0.119], iron, 1)
  at([34.663, top, 12.641], 0, () => {
    returnsShelf(k)
    k.receive([0, 0.91856, 0], 3.459, 0.908, up, 204, 0.922, 0.304)
    k.receive([0, 0.00054, 0.308], 3.561, 1.526, up, 69, 0.633, 0.38, 0.124)
    k.receive([0, 1.463, -0.51], 3.447, 1.271, X, 97, 0.744, 0.489, 0.11)
    k.receive([0, 1.875, -0.356], 3.396, 0.281, up, 120, 0.721, 0.129)
    box([0, 0.442, 0], [3.421, 0.868, 0.855], 0x493227, 2)
    box([0, 0.889, 0], [3.472, 0.058, 0.913], 0xa79e84, 26)
    for (let i = 0; i < 6; i++) {
      const x = -1.429 + i * 0.57
      box([x, 0.497, 0.444], [0.555, 0.661, 0.034], 0x866442, 33)
      box([x + 0.145, 0.72, 0.477], [0.127, 0.026, 0.048], steel, 1)
    }
    const x = -0.396
    at([x, 0.918, 0.008], -0.183, () => {
      k.shade([0, 0.002, 0], 0.412, 0.412, 0.12, 0.379, up)
      k.lathe(
        X,
        [
          [0.159, 0],
          [0.173, 0.008],
          [0.174, 0.065],
          [0.16, 0.082],
          [0.16, 0.106],
        ],
        0x32312d,
        6,
        X,
        21
      )
      k.lathe(
        X,
        [
          [0.156, 0.071],
          [0.178, 0.083],
          [0.18, 0.101],
          [0.179, 0.111],
          [0.182, 0.114],
          [0.182, 0.123],
          [0.178, 0.125],
          [0.178, 0.494],
          [0.184, 0.497],
          [0.184, 0.51],
          [0.176, 0.513],
          [0.168, 0.517],
          [0.164, 0.532],
          [0.135, 0.544],
          [0.082, 0.551],
          [0, 0.551],
        ],
        steel,
        1,
        X,
        28
      )
      ring([0, 0.511, 0], 0.176, 0.003, black, 6, up, 27, 5)
      cyl([0, 0.566, 0], 0.038, 0.032, black, 6, X, 0.021)
      cyl([0, 0.587, 0], 0.036, 0.011, black, 6, X, 0.04)
      for (const s of [-1, 1]) {
        box([s * 0.182, 0.394, 0], [0.045, 0.041, 0.083], dull, 1)
        k.pipe(
          [
            [s * 0.177, 0.413, 0],
            [s * 0.214, 0.431, 0],
            [s * 0.241, 0.411, 0],
            [s * 0.24, 0.345, 0],
            [s * 0.181, 0.341, 0],
          ],
          0.014,
          black,
          6,
          13,
          7
        )
      }
      // Brass bib, pivoting Bakelite lever and rolled lip of the dispensing tube.
      rod([0, 0.187, 0.164], [0, 0.187, 0.204], 0.042, 0xb3986d, 14)
      rod([0, 0.187, 0.19], [0, 0.187, 0.266], 0.023, 0x51483b, 1)
      cyl([0, 0.183, 0.261], 0.022, 0.074, black, 6)
      cyl([0, 0.144, 0.261], 0.015, 0.018, steel, 1)
      cyl([0, 0.134, 0.261], 0.011, 0.003, 0x251f18, 6)
      cyl([0, 0.229, 0.258], 0.009, 0.072, 0x998261, 14)
      bevel([0, 0.262, 0.289], [0.047, 0.018, 0.086], 0x2b2823, 27, 0.007, [0.348, 0, 0])
      cyl([0, 0.241, 0.257], 0.009, 0.048, steel, 1, dirX)
      for (const h of [0.198, 0.437]) rod([0.094, h, 0.128], [0.094, h, 0.184], 0.018, dull, 1)
      cyl([0.094, 0.315, 0.178], 0.011, 0.236, 0xc7bfab, 1)
      cyl([0.094, 0.259, 0.18], 0.011, 0.115, 0x552d1e, 27)
      for (let i = 0; i < 9; i++) box([0.11, 0.222 + 0.024 * i, 0.178], [0.012, 0.002, 0.003], dull, 1)
      rect([0, 0.347, 0.18], 0.082, 0.025, 0x672f1e, 26)
      box([0, 0.042, 0.172], [0.042, 0.02, 0.017], black, 6)
      box([0, 0.043, 0.183], [0.026, 0.01, 0.005], 0x802911, 27)
    })
    k.pipe(
      [
        [x, 0.971, -0.121],
        [x - 0.132, 0.942, -0.232],
        [-0.698, 0.93, -0.334],
        [-0.914, 0.971, -0.41],
        [-0.936, 1.188, -0.431],
      ],
      0.006,
      0x353333,
      6,
      17,
      6
    )
    box([-0.94, 1.224, -0.467], [0.084, 0.144, 0.049], ivory, 26)
    box([-0.943, 1.197, -0.43], [0.037, 0.039, 0.034], black, 6)
    for (const [i, [x, z, angle]] of [
      [-1.178, 0.117, -1.244],
      [-0.923, 0.275, 0.321],
      [0.782, 0.088, 1.014],
      [1.156, 0.203, -0.514],
    ].entries()) {
      const porcelain = i === 1 ? 0x899889 : ivory
      at([x, 0.918, z], angle, () => {
        const y = i === 2 ? 0.046 : 0
        k.shade([0, 0.002, 0], 0.142, 0.149, 0.061, 0.237, up)
        const tilt: V = i === 2 ? [pi / 2 + 0.076, 0, 0] : X
        k.lathe(
          [0, y, 0],
          [
            [0, 0],
            [0.034, 0],
            [0.038, 0.006],
            [0.044, 0.085],
            [0.044, 0.102],
            [0.041, 0.105],
            [0.038, 0.101],
            [0.036, 0.029],
            [0.028, 0.009],
            [0, 0.009],
          ],
          porcelain,
          17,
          tilt,
          19
        )
        if (i === 1) cyl([0, 0.077, 0], 0.037, 0.002, 0x3c2a18, 6)
        if (i === 0) ring([0, 0.031, 0], 0.036, 0.0018, 0x996234, 2, up, 20, 4)
        if (i !== 2) ring([0.047, 0.058, 0], 0.026, 0.005, porcelain, 17, X, 14, 5)
        else ring([0.047, 0.051, 0.061], 0.026, 0.005, porcelain, 17, up, 14, 5)
      })
    }
    for (let i = 0; i < 2; i++)
      ring([0.956 + i * 0.01, 0.92, 0.266 - i * 0.008], 0.043, 0.0014, 0x856442, 2, up, 23, 4)
    for (let i = 0; i < 4; i++)
      box([0.231, 0.92 + i * 0.003, 0.181], [0.225, 0.0029, 0.134], i % 2 ? ivory : dull, 29, [
        0,
        0.031 * i,
        0,
      ])
    k.print(serviceLabel('NIGHT', 'P.A.  TELEPHONE', 'EXT 05'), [0.231, 0.932, 0.181], 0.179, 0.078, [
      -pi / 2,
      0,
      0.093,
    ])
    rod([0.099, 0.942, 0.173], [0.214, 0.942, 0.231], 0.004, 0x364b6c, 27)
    rod([0.214, 0.942, 0.231], [0.224, 0.942, 0.236], 0.004, steel, 1, 0.0005)
    box([0, 1.832, -0.356], [3.414, 0.084, 0.294], 0x553c31, 2)
    for (let i = 0; i < 11; i++) {
      let x = -1.583 + i * 0.112 + (i > 6 ? 0.523 : 0),
        v = 0.232 + 0.01 * Math.sin(i * 1.7)
      cyl([x, 1.874 + v / 2, -0.321], 0.051, v, i % 3 ? 0x534e34 : 0x9e774d, 29, X, 0.051, 12)
      for (const s of [-1, 1])
        cyl([x, 1.874 + v / 2 + s * (v * 0.5 - 0.004), -0.321], 0.052, 0.008, steel, 1, X, 0.052, 12)
      rect([x, 1.884 + v / 2, -0.27], 0.059, 0.054, 0xc1b696, 29)
    }
  })
  at([34.335, top, 14.43], 0, () => {
    k.receive([0, 0.45921, 0], 1.396, 0.777, up, 163, 0.915, 0.171)
    k.receive([0, 0.00064, 0], 2.133, 1.66, up, 79, 0.891, 0.46, 0.148)
    bevel([0, 0.417, 0], [1.42, 0.083, 0.803], 0x6e472f, 2, 0.03)
    for (let x of [-0.596, 0.596])
      for (let z of [-0.316, 0.316]) rod([x, 0, z], [x, 0.417, z], 0.022, iron, 1)
    at([0.119, 0.46, -0.013], -0.228, () => {
      box([0, 0.007, 0], [0.255, 0.012, 0.337], 0x6f6045, 29)
      box([0, 0.016, 0], [0.227, 0.014, 0.309], 0xbfb999, 38)
      k.print(roster, [0, 0.024, 0], 0.224, 0.304, up)
      box([0, 0.029, -0.148], [0.121, 0.011, 0.029], steel, 1)
      rod([0.069, 0.032, 0.08], [0.146, 0.033, -0.052], 0.0047, 0x873f27, 26, 0.004, 6)
    })
    cyl([-0.39, 0.472, 0], 0.084, 0.027, iron, 1)
    cyl([-0.39, 0.488, 0], 0.061, 0.006, black, 6)
    for (let i of [-1, 1]) rod([-0.393, 0.495, 0], [-0.39 + 0.071 * i, 0.497, 0.025], 0.005, ivory, 29)
  })
}
function cross(k: Kit) {
  const { box, rod, at, cyl, rect } = k
  for (const x of [11.5, 19.395])
    k.receive([x, top + 0.0008, 33.391], 2.238, 6.891, up, 49, 0.771, 0.418, 0.15)
  k.receive([15.445, top + 0.0008, 35.505], 5.639, 2.654, up, 56, 0.763, 0.436, 0.107)
  for (const e of bridgeRails) {
    const run = !e.horizontal && e.lo === 29.94 ? { ...e, lo: e.lo + 0.087 } : e
    banister(k, run, top, 0, true)
  }
  for (const x of bridgeDoors) {
    trim(k, x, 29.94, top, 1.66, 2.26)
    for (let sign of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const z = 30.19 + 3.128 * i
        rod([x + sign * 0.891, top - 0.173, z], [x + sign * 0.891, top - 0.652, z], 0.04, iron, 1)
      }
    for (let s of [-1, 1]) box([x + s * 0.892, top - 0.278, 33.344], [0.107, 0.244, 6.788], iron, 7)
  }
  for (const z of [34.239, 36.723]) {
    box([15.45, top - 0.324, z], [10.583, 0.284, 0.174], iron, 7)
    for (let x of [10.751, 12.538, 18.325, 20.143]) {
      rod([x, top - 0.376, z], [x, 23.698, z], 0.027, iron, 1)
      cyl([x, top + 1.34, z], 0.041, 0.235, dull, 7)
      cyl([x, top + 0.168, z], 0.053, 0.092, iron, 1)
      for (const c of [-1, 1]) cyl([x, top + 1.34 + c * 0.124, z], 0.044, 0.033, dull, 1, X, 0.044, 6)
      box([x, 23.73, z], [0.37, 0.123, 0.381], iron, 1)
    }
  }
  for (let x of [10.751, 12.538, 18.325, 20.143]) box([x, 23.893, 35.32], [0.199, 0.272, 10.825], iron, 1)
  for (let i = 0; i < 6; i++) {
    let x = 10.39 + i * 1.684
    rod([x, top - 0.479, 34.207], [x + 1.684, top - 0.479, 36.743], 0.032, iron, 7)
    rod([x + 1.684, top - 0.479, 34.207], [x, top - 0.479, 36.743], 0.032, iron, 7)
  }
}
function corridor(k: Kit) {
  const { box, rod, cyl, at, rect } = k
  const seat = top + 2.56,
    spans = [
      [10.38, 23.44],
      [23.65, 29.74],
      [29.92, 40.42],
    ]
  for (let i = 0; i < 3; i++) {
    const z = 26.541 + 0.312 * i,
      y = top + 2.7
    for (const [a, b] of spans) {
      sleeve(k, [a, y, z], pi / 2, 0.092, 0.046)
      sleeve(k, [b, y, z], -pi / 2, 0.092, 0.046)
      rod([a + 0.014, y, z], [b - 0.014, y, z], 0.092, i === 1 ? 0x7f362e : iron, 72, 0.092, 12)
    }
    for (const station of [15.353, 21.039, 26.711, 32.389, 38.03]) {
      const x = station + (i - 1) * 0.079
      cyl([x, y, z], 0.104, 0.115, iron, 7, dirX, 0.104, 12)
      cyl([x, y, z], 0.106, 0.016, black, 6, dirX, 0.106, 12)
    }
    for (let x = 11.21; x < 40.1; x += 2.824) cyl([x, y, z], 0.117, 0.074, dull, 7, dirX, 0.117, 12)
  }
  for (let x = 11.21; x < 40.1; x += 2.824) {
    bearer(k, x, seat, 26.876, 1.109, true)
    for (const z of [26.382, 27.37]) dropRod(k, x, z, seat, top + 3.19)
  }
  for (let n = 0; n < 4; n++) {
    const x = [14.56, 20.951, 25.7, 31.91][n]
    at([x, top, 29.878], pi, () => {
      box([0, 1.176, 0], [1.201, 2.36, 0.071], 0x373631, 1)
      box([0, 1.112, 0.008], [1.072, 2.224, 0.076], 0x65624a, 26)
      rect([0, 0.617, 0.051], 0.857, 0.432, 0x282e2c, 20)
      box([0.414, 1.039, 0.081], [0.064, 0.239, 0.063], steel, 1)
      rod([0.441, 1.036, 0.111], [0.306, 1.036, 0.127], 0.019, dull, 1)
    })
  }
  chips(k, [27.432, top, 27.061], 0.226, 0.154, 13, 2245, 'lime')
  chips(k, [23.745, top, 26.996], 0.076, 0.139, 11, 4652)
  cage(k, [26.814, top, 26.699])
  cage(k, [16.232, top, 26.676])
  at([23.544, top, 28.029], pi / 2, () => trim(k, 0, 0, 0, 1.98, 2.368))
  at([29.836, top, 28.47], pi / 2, () => trim(k, 0, 0, 0, 1.71, 2.368))
}
export function gallery(studio: Studio, group: T.Group) {
  const objects: { mesh: T.Mesh; kind: number }[] = []
  const put = (stage: number, draw: (k: Kit) => void, signs = true) => {
    const k = studio.kit()
    draw(k)
    if (signs) mountedSigns(k, stage)
    const mesh = k.finish()
    mesh.geometry.computeBoundingBox()
    mesh.userData.deck = stage
    objects.push({ mesh, kind: stage })
    group.add(mesh)
  }
  put(0, receiving)
  // A single mesh from the switchroom to the operator's chair put
  // every relay into the shadow, mirror and camera views at once.
  for (const row of rackRows.keys()) put(1, (k) => exchangeRow(k, row), false)
  put(1, caseRack, false)
  put(1, station)
  put(2, (k) => {
    stairs(k)
    lunch(k)
  })
  put(3, cross)
  put(4, corridor)
  put(5, (k) => {
    for (const t of upperLights()) tube(k, t.x, t.y, t.z, t.turn, t.color)
  })
  const relay = serviceLight(studio, group)
  function tick(t: number, eye: T.Vector3) {
    const high = eye.y > 3.39
    relay.tick(t)
    for (const { mesh, kind } of objects) {
      if (high) {
        // Keep the line through both 06 doors and the 07 stair opening.
        if (kind === 1) mesh.visible = eye.x > 31.86
        else if (kind === 0) mesh.visible = eye.z < 16.42 && eye.y < 7.41
        else if (kind === 3 || kind === 4) mesh.visible = eye.z > 10.73 && eye.x < 47.64
        else mesh.visible = true
        continue
      }
      mesh.visible =
        kind === 0 || kind === 5
          ? eye.x > 28 && eye.z < 6 && eye.z > -31
          : kind === 3
            ? eye.z > 22 && eye.x > 2 && eye.x < 33
            : kind === 2 && eye.z > 29.21 && eye.x > 36
    }
  }
  return { tick, relay, sections: objects.map((o) => o.mesh) }
}
