import { pier, wallPlate, emergency } from './concourse.ts'
import { deck } from './rim.ts'
import { clerestory } from './clerestory.ts'
import { serviceBay, stripped, spalls } from './repairs.ts'
import { intake, stringer } from './service.ts'
import { thresholds } from './threshold.ts'
import { stripLight } from './tube.ts'
import { type V, Joinery, PI, TAU, sin, cos, k } from './kit.ts'
import {
  PORT,
  LINTEL,
  UP,
  VOID,
  D,
  W,
  EDGE,
  columns,
  entry,
  passages,
  startX,
  widthOf,
  flights,
} from './plan.ts'

export const ivory = 0xd8cdb5,
  shell = 0xd4c6b0,
  pink = 0xcec9bf,
  teal = 0x275956,
  gold = 0xb3935a,
  bronze = 0x51443c,
  lamp = 0xffe4bd,
  coal = 0x2b2928
const lip = UP - 0.53,
  spring = 10.45
export function downlight(
  g: Joinery,
  x: number,
  y: number,
  z: number,
  on = true,
  r = 0.145,
  power = 0.985,
  color = lamp,
  wallWash = false
) {
  g.detail(2, () => {
    g.rod([x, y - 0.026, z], [x, y - 0.002, z], r + 0.024, bronze, k.brass, 10)
    g.rod([x, y - 0.038, z], [x, y - 0.024, z], r + 0.015, ivory, k.steel, 10)
    const aperture = (a: number): V => [x + r * sin(a), y - 0.033, z + r * cos(a)]
    const center: V = [x, y - 0.033, z]
    for (let j = 0; j < 10; j++)
      g.panel(
        center,
        aperture(((j + 1) * TAU) / 10),
        aperture((j * TAU) / 10),
        center,
        on ? color : 0x645f54,
        on ? k.bulb : k.enamel,
        undefined,
        undefined,
        on ? 5.4 : 1
      )
    if (on) g.lamp(x, y - 0.084, z, color, power, r * 0.91, wallWash ? 2 : 1)
  })
}
function approach(g: Joinery) {
  g.group('entry')
  // Pedestrian air lock at the parking wall. The passage turns twice,
  // blocking direct sightlines between the two daylight volumes.
  const h = LINTEL,
    ash = 0xaaa999
  for (const [a, b, c, d] of entry) {
    g.flat(a, b, c, d, 0, 0x9e998c, k.cement)
    g.flat(a, b, c, d, h, ash, k.paint, true)
  }
  for (const [a, b, c, d] of passages) {
    const upright = d - c > b - a
    const end = upright && c === PORT ? c + 0.19 : c
    // The B1 retaining wall already finishes the west edge of both
    // returns. Do not cap either blockwork or base shoe in its plane.
    const endMask = a === startX || (a === -33.4 && c === 5.6) ? ~4 : b === -36.6 ? ~8 : ~0
    const facing = (b === -22 ? 7 : 15) & endMask
    g.box(
      (a + b) * 0.5,
      (h + 0.152) * 0.5,
      (d + end) * 0.5,
      b - a,
      h - 0.152,
      d - end,
      0xcdc6ad,
      k.wall,
      facing
    )
    const footStart = upright ? end + 0.0155 : end - 0.0155
    const footEnd = upright ? d - 0.0155 : d + 0.0155
    const lip = b === -22 ? 0.011 : 0
    g.box(
      (a + b + lip) * 0.5,
      0.076,
      (footEnd + footStart) * 0.5,
      b - a + lip + (upright ? 0.028 : 0),
      0.152,
      footEnd - footStart,
      bronze,
      k.rubber,
      31 & endMask,
    )
  }
  thresholds(g)
  stripLight(g, -40.82, h, -0.214, false, 1.24, 0xffe6c6, false, true)
  stripLight(g, -35, h, 1.63, true, 1.187, 0xc2e8db, false, true)
  stripLight(g, -29.8, h, 4, true, 0, 0xbbdcd3, true, true)
  stripLight(g, -23.44, h, 4, true, 1.08, 0xc4ebdf, false, true)
  for (const [a, b, offset] of [
    [startX + 0.229, -35, -0.214],
    [-34.95, -25.248, 4],
    [-24.859, -22, 4],
  ]) {
    g.rod([a, h - 0.012, offset], [b, h - 0.012, offset], 0.011, 0x807766, k.steel, 6)
    for (let i = a + 0.37; i < b; i += 1.312)
      g.box(i, h - 0.013, offset, 0.024, 0.026, 0.041, 0x89877b, k.steel, 47)
  }
  g.rod([-35, h - 0.012, -0.174], [-35, h - 0.012, 3.966], 0.011, bronze, k.steel, 6)
  for (const z of [-0.214, 4]) g.box(-35, h - 0.031, z, 0.126, 0.062, 0.133, 0x777368, k.steel, 47)
  for (const offset of [0.2, 0.51, 0.68]) {
    const r = offset < 0.4 ? 0.085 : 0.048
    const z = 1.42 - offset,
      end = -36.35 + offset * 0.47
    const begin = startX + 0.75 + offset * 0.51
    g.rod([begin, 2.45, z], [end, 2.45, z], r, 0x62665d, k.steel, 10, r, false, true)
    // Return through the slab rather than terminating above the turn.
    for (const [x, face] of [
      [begin, -1],
      [end, 1],
    ]) {
      let last: V = [x, 2.45, z]
      for (let i = 1; i <= 6; i++) {
        const angle = (i * PI) / 12
        const p: V = [x + face * 0.172 * sin(angle), 2.622 - 0.172 * cos(angle), z]
        g.rod(last, p, r, 0x62665d, k.steel, 10, r, true, true)
        last = p
      }
      const exit = x + face * 0.172
      g.rod(last, [exit, h, z], r + 0.008, 0x766e60, k.steel, 10)
      g.rod([exit, h - 0.034, z], [exit, h - 0.001, z], r + 0.031, bronze, k.steel, 10, r + 0.031, true)
    }
    for (let x = -42.42; x < -36; x += 2.41)
      g.rod(
        [x - 0.045, 2.45, 1.42 - offset],
        [x + 0.045, 2.45, 1.42 - offset],
        r + 0.015,
        0x64483a,
        k.steel,
        9,
        r + 0.015,
        true
      )
  }
  for (let x = -42.59; x < -36.3; x += 1.88) {
    g.box(x, 2.334, 0.948, 0.043, 0.04, 0.963, 0x66645a, k.steel)
    for (const v of [0.508, 1.377]) g.rod([x, 2.31, v], [x, h, v], 0.009, bronze)
  }
  g.place(-33.008, 1.58, -0.14, -PI / 2, () => {
    g.box(0, 0, 0.02, 2.18, 0.83, 0.062, bronze, k.steel)
    g.sign('entry', 0, 0, 0.054, 2.14, 0.79, 640, 232)
  })
  g.place(-35, 2.369, 5.628, PI, () => {
    g.box(0, 0, 0, 3.168, 0.391, 0.141, 0x374746, k.steel)
    for (const s of [-1, 1]) {
      g.rod([s * 1.139, 0.183, 0], [s * 1.139, 0.307, 0], 0.019, bronze)
      g.place(0, 0, s * 0.075, s > 0 ? 0 : PI, () =>
        g.sign(s > 0 ? 'turn' : 'lot', 0, 0, 0, 3.102, 0.331, 782, 86, k.neon, 0xd3e4d9, 0.531),
      )
    }
  })
  g.place(-25.9, 1.43, 2.412, 0, () => g.sign('lastday', 0, 0, 0, 0.74, 1.02, 352, 496))
  g.place(-23.981, 1.51, 5.576, PI, () => {
    g.box(0, 0, 0, 0.613, 0.78, 0.041, 0x835a38, k.wood)
    g.sign('callSheet', 0, 0, 0.024, 0.529, 0.699, 380, 504)
    for (const s of [-1, 1])
      g.rod([s * 0.228, 0.305, 0.025], [s * 0.228, 0.305, 0.038], 0.013, bronze, k.steel, 7, 0.015, true)
  })
  g.place(-29.22, 1.14, 5.585, PI, () => {
    g.box(0, 0.1, 0, 1.14, 2.47, 0.15, 0x576560, k.enamel)
    g.box(0, 0.067, 0.09, 1.021, 2.38, 0.074, 0x757b6a, k.enamel)
    g.box(-0.36, -0.04, 0.15, 0.19, 0.042, 0.091, gold, k.brass)
    g.sign('staff', 0, 0.382, 0.133, 0.572, 0.172, 272, 84)
  })
}
function ceiling(g: Joinery) {
  clerestory(g)
  emergency(g)
}
const powder = 0xc6c7c0,
  railTop = 0x99968b
function perimeter(g: Joinery) {
  // The second row at the west entrance grazes the directory and the
  // outside of the tree well. The rear pair lost their ballast.
  g.group('west')
  for (const s of [-1, 1]) {
    downlight(g, -16.452, lip, s * 1.654, s > 0, 0.156, 0.57, 0xd6e6e2)
    downlight(g, -16.452, lip, s * 6.373, s > 0, 0.156, 1.373, 0xffdeb1)
  }
  g.group('court')
  g.detail(29, () => g.flat(-W, W, -D, D, 0, 0xc1c2bd, k.floor))
  for (const s of [-1, 1]) {
    const x = s * 19
    const band = (a: number, b: number, c: number, d: number) => {
      g.detail(23, () => g.flat(a, b, c, d, UP, 0xc7c6bd, k.floor))
      if (a === -VOID && d < 0) serviceBay(g, a, b, c, d, lip)
      else g.flat(a, b, c, d, lip, 0xb2b0a6, k.ceiling, true)
      g.flat(a, b, c, d, spring, ivory, k.ceiling, true)
    }
    band(x - 3, x + 3, -D, D)
    const z = (s * (EDGE + D)) / 2
    band(-VOID, VOID, z - 2.8, z + 2.8)
  }
  deck(g)
  stripped(g)
  spalls(g)
  g.group('piers')
  for (let f = 0; f < 2; f++)
    for (const s of [-1, 1]) {
      const top = f ? spring : lip,
        H = top - UP * f
      for (const x of columns) {
        const v = s * 7.98
        g.place(x, f * UP, v, 0, () => {
          if (!f) {
            pier(g, x, s)
            g.lathe(
              0,
              0,
              [
                [0, 0.35],
                [0.141, 0.35],
                [0.159, 0.325],
              ],
              0x7c746d,
              k.steel,
              18
            )
          } else {
            g.box(0, H * 0.5, 0, 0.662, H, 0.662, Math.abs(x) === 8.4 ? 0x8d7663 : 0xc6c5ba, k.casing, 15)
            g.box(0, 0.083, 0, 0.682, 0.166, 0.683, 0x988c7c, k.steel, 31)
            for (const t of [-1, 1]) g.box(t * 0.21, 2.782, -0.337 * s, 0.027, 1.426, 0.026, bronze, k.steel)
            g.box(0, 3.5, -0.452 * s, 0.54, 0.065, 0.245, 0x7d7768, k.steel)
            g.box(0, 3.063, -0.472 * s, 0.237, 0.81, 0.108, 0xb5ac98, k.enamel)
            const glow = (x === 8.4 && s > 0) || (x === -8.4 && s < 0) || (x === -16.52 && s > 0)
            g.box(
              0,
              3.083,
              -0.539 * s,
              0.208,
              0.754,
              0.035,
              glow ? 0xf5bc72 : 0xc7c2ab,
              glow ? k.bulb : k.enamel
            )
            for (let i = -2; i <= 2; i++)
              g.box(0, 3.083 + 0.168 * i, -0.566 * s, 0.228, 0.014, 0.018, bronze, k.steel)
            wallPlate(g, s, glow)
            if (glow) g.lamp(0, 3.053, -0.623 * s, 0xffca84, 0.277, 0.132, 0)
          }
        })
      }
      // Most of the old cans have failed. Only three at street level and
      // the handful on standby over the return walk are still lit.
      for (let i = -4; i <= 4; i++)
        downlight(
          g,
          4.21 * i,
          top,
          s * 10.5,
          i * s === -2 || (f ? i === -3 || (s > 0 && i === 1) : i === 4 && s === 1),
          0.11,
          1.08,
          0xd3ded9,
        )
      for (let j = -1; j <= 1; j++)
        downlight(g, 19.2 * s, top, j * 4.81, (f && j === s) || (!j && s > 0), 0.135, 1.84, 0xdce3db)
    }
}

// Transport one belt section along the entire guide, including the
// returning semicircles. All adjacent segments share their end vertices,
// so light cannot show between open-ended cylinders on a tight bend.
export function handrail(g: Joinery, path: V[], moving: boolean, steel: number = k.steel) {
  const ends = path.length - 1
  const crossSection = (a: number) => Math.sign(a) * Math.abs(a) ** (moving ? 0.655 : 1)
  const sections = path.map(([x, y, z], i) => {
    const v = (j: number) => {
      const dy = path[j + 1][1] - path[j][1],
        dz = path[j + 1][2] - path[j][2]
      const d = Math.hypot(dy, dz)
      return [dy / d, dz / d]
    }
    const a = v(Math.max(0, i - 1)),
      b = v(Math.min(i, ends - 1))
    const y1 = -a[1] - b[1],
      z1 = a[0] + b[0]
    const scale = Math.hypot(y1, z1)
    const ny = y1 / scale,
      nz = z1 / scale
    const radius = moving ? 0.026 : 0.036,
      width = moving ? 0.041 : 0.036
    return Array.from({ length: 12 }, (_, j) => {
      const t = (j * TAU) / 12
      const h = crossSection(sin(t)) * radius
      const p: V = [x + crossSection(cos(t)) * width, y + ny * h, z + nz * h]
      const r = (Math.sign(cos(t)) * Math.abs(cos(t)) ** (moving ? 1.345 : 1)) / width
      const f = (Math.sign(sin(t)) * Math.abs(sin(t)) ** (moving ? 1.345 : 1)) / radius
      const d = Math.hypot(r, f)
      const n: V = [r / d, (ny * f) / d, (nz * f) / d]
      return { p, n }
    })
  })
  for (let j = 0; j < ends; j++)
    for (let i = 0; i < 12; i++) {
      const k1 = (i + 1) % 12
      const a = sections[j][i],
        b = sections[j + 1][i],
        c = sections[j + 1][k1],
        d = sections[j][k1]
      const strip = moving && (i === 8 || i === 9)
      g.panel(
        a.p,
        b.p,
        c.p,
        d.p,
        strip ? 0x857e71 : moving ? 0x332f2c : railTop,
        moving && !strip ? k.belt : steel,
        [a.n, b.n, c.n, d.n],
      )
    }
}

function stairwell(g: Joinery) {
  for (const t of flights) {
    const moving = t.side < 0,
      l = t.hi - t.lo,
      h = UP / t.steps,
      w = t.half,
      d = widthOf(t)
    const run = (j: number) => d * j + (j >= t.steps / 2 ? t.landing : 0)
    g.group('court')
    g.place(t.side * t.lo, 0, t.v, (-t.side * PI) / 2, () => {
      for (let j = 0; j < t.steps; j++) {
        const y = h * (j + 1),
          z = -run(j),
          a = -run(j + 1)
        g.front(0, y - h / 2, z, 2 * w, h, moving ? 0x514e48 : 0xbab4a9, moving ? k.ribbed : k.tile)
        g.flat(-w, w, a, z, y, moving ? 0x62605a : 0xbdb7ae, moving ? k.ribbed : k.stone)
        g.box(
          0,
          y - 0.004,
          z - 0.016,
          w * 2 - 0.021,
          0.012,
          0.045,
          moving ? 0x98763d : bronze,
          moving ? k.enamel : k.rubber,
        )
        if (!moving) g.flat(-w + 0.192, w - 0.192, z - 0.09, z - 0.064, y + 0.002, 0x675851, k.rubber)
      }
      const runners = moving ? [-w + 0.09, -0.048, 0.048, w - 0.09] : [-w + 0.083, w - 0.083]
      const line: Array<[number, number]> = moving
        ? [
            [0, h],
            [l, UP + h],
          ]
        : [
            [0, h],
            [4.5, 2.6 + h],
            [5.9, 2.6 + h],
            [l, UP + h],
          ]
      // Enclose the service cavity under each run with related but
      // independently weathered enamel panels.
      for (const s of [-1, 1]) {
        const u = s * w
        if (moving) intake(g, s, w, (l * (s < 0 ? 7.5 : 5.5)) / 9)
        else {
          for (const t of [0, 1]) {
            const end = t ? -l - 0.014 : 0.014
            g.box(
              s * (w - 0.087),
              t * UP + (h + 0.018) * 0.5,
              end,
              0.201,
              h + 0.018,
              0.034,
              0xb9b3a6,
              k.stone,
              31
            )
          }
        }
        for (let j = 0; j < line.length - 1; j++) {
          const [a, b] = line[j],
            [c, e] = line[j + 1]
          if (!moving) stringer(g, s, w, a, b, c, e)
          const n = Math.ceil((c - a) / 1.16)
          for (let i = 0; i < n; i++) {
            const x = a + ((c - a) * i) / n,
              q = a + ((c - a) * (i + 1)) / n
            const y = b + ((e - b) * i) / n,
              z = b + ((e - b) * (i + 1)) / n
            const A: V = [u, 0, -x],
              B: V = [u, 0, -q],
              C: V = [u, z - 0.002, -q],
              D: V = [u, y - 0.002, -x],
              F: V = [u, y - 0.002, -q]
            const tint = moving ? 0x8c948c : 0xc6c2b7
            const kind = moving ? k.skirt : k.render
            // One rectangular chart and one right triangle, so the
            // sloping reveal receives the same sun as the panel below.
            if (s === 1) {
              g.panel(A, B, F, D, tint, kind)
              if (z > y) g.panel(F, C, D, D, tint, kind)
            } else {
              g.panel(B, A, D, F, tint, kind)
              if (z > y) g.panel(F, D, C, C, tint, kind)
            }
            g.box(u + s * 0.009, y / 2, -x, 0.017, y, 0.023, moving ? 0x5a5652 : 0x857264, k.steel)
            if (moving)
              for (const v of [0.206, y - 0.153]) {
                if (v < 0.132 || v > y - 0.093) continue
                g.wall(u + s * 0.006, v, -x - 0.071, 0.017, 0.017, (s * PI) / 2, 0x61615a, k.steel)
              }
          }
        }
      }
      g.box(0, 0.063, -l / 2, w * 2 + 0.037, 0.126, l - 0.033, bronze, k.steel, 31)
      g.box(0, UP * 0.5, -l + 0.08, w * 2, UP, 0.158, 0xb39880, k.tile, 3)
      for (const x of runners) {
        const chain: V[] = []
        const add = (y: number, z: number) => chain.push([x, y, z])
        if (moving) {
          // Rolled rubber belt, stainless skirt and smoked safety glass.
          const lip0 = 1.044,
            lip1 = UP + 1.044
          for (let i = 0; i <= 18; i++) {
            const a = PI * (1 - i / 18)
            add(lip0 - 0.376 + 0.376 * cos(a), 0.376 * sin(a))
          }
          // Ease onto the 1 in 2 rake. Both ends meet their turn at
          // horizontal tangency, away from the inclined glass seam.
          const ramp = 0.436
          const rise = (u: number) => (((0.5 * u * u) / ramp) * UP) / (l - ramp)
          for (let j = 1; j <= 6; j++) {
            const u = (j * ramp) / 6
            add(lip0 + rise(u), -u)
          }
          for (let j = 6; j > 0; j--) {
            const u = (j * ramp) / 6
            add(lip1 - rise(u), -l + u)
          }
          const upper = chain.length
          for (let i = 0; i <= 18; i++) {
            const a = PI * (i / 18)
            add(lip1 - 0.376 + 0.376 * cos(a), -l - 0.376 * sin(a))
          }
          const foot = ([u, , v]: V): V => [u, 0.2 - v * 0.5, v]
          for (let j = 18; j < upper; j++) {
            const a = chain[j],
              b = chain[j + 1]
            g.panel(foot(a), foot(b), b, a, 0x99b5b0, k.glass)
          }
          // The glazing follows the end turns down into the steel newels.
          for (const end of [0, 1]) {
            const v: V = [x, UP * end + 0.668, -l * end]
            for (let i = 0; i < 18; i++) {
              const j = i + end * upper
              g.panel(v, chain[j], chain[j + 1], chain[j + 1], 0xa3b6ae, k.glass)
            }
          }
          const skirt = Math.abs(x) < 0.2 ? 0.043 : 0.087
          for (const offset of [0.04, 0.155]) {
            g.rod([x, h + offset, 0.016], [x, UP + h + offset, -l - 0.016], skirt, 0xb4ada1, k.steel, 8)
          }
          for (const face of [-1, 1]) {
            const u = x + face * skirt * 0.963
            const p: V[] = [
              [u, 0.032, 0.031],
              [u, UP + 0.032, -l - 0.031],
              [u, UP + 0.36, -l - 0.031],
              [u, 0.36, 0.031],
            ]
            if (face < 0) p.reverse()
            g.panel(p[0], p[1], p[2], p[3], 0x999489, k.steel)
          }
          for (let j = 0; j <= 10; j++) {
            const frac = j / 10
            const delta = j === 0 || j === 10 ? 0 : (UP * (l * frac - ramp * 0.5)) / (l - ramp) - UP * frac
            g.box(
              x,
              UP * frac + 0.64 + 0.5 * delta,
              -l * frac,
              0.038,
              0.783 + delta,
              0.024,
              0x746e60,
              k.brass
            )
          }
          for (const edge of [0, 1]) {
            const z = -l * edge + (edge ? -0.048 : 0.048)
            g.box(
              x,
              UP * edge + 0.235,
              z,
              absNumber(x) > 0.2 ? 0.184 : 0.094,
              0.47,
              0.536,
              0x989382,
              k.steel,
              31
            )
            g.box(x, UP * edge + 0.482, z + (edge ? -1 : 1) * 0.233, 0.092, 0.035, 0.145, 0x3c3c39, k.rubber)
            if (absNumber(x) > 0.2) {
              const v = edge ? -1 : 1
              const y = UP * edge
              g.place(x, y, z + 0.271 * v, edge ? PI : 0, () => {
                g.box(0, 0.241, 0, 0.159, 0.304, 0.02, 0x746d5e, k.steel)
                g.box(0, 0.292, 0.014, 0.103, 0.096, 0.026, bronze, k.rubber)
                g.rod([0, 0.296, 0.022], [0, 0.296, 0.047], 0.032, 0xa33622, k.enamel, 12, 0.036, true)
                g.sign('safety', 0, 0.163, 0.014, 0.123, 0.087, 148, 104)
              })
            }
          }
        } else {
          add(0.02, 0.28)
          add(0.865, 0.28)
          add(1, 0.166)
          for (const [a, b] of line) add(b + 0.902, -a)
          add(UP + 1.075, -l - 0.336)
          add(UP + 0.98, -l - 0.456)
          add(UP, -l - 0.456)
          for (let j = 0; j < line.length - 1; j++) {
            const [a, b] = line[j],
              [c, e] = line[j + 1],
              n = Math.ceil((c - a) / 1.43)
            for (const offset of [0.352, 0.597])
              g.rod([x, b + offset, -a], [x, e + offset, -c], 0.016, powder, k.enamel)
            for (let i = 0; i < n; i++) {
              const z = a + (i / n) * (c - a),
                y = b + (i / n) * (e - b)
              g.rod([x, y - 0.175, -z], [x, y + 0.911, -z], 0.032, powder, k.enamel)
              if (i) g.rod([x, y - 0.019, -z], [x, y + 0.068, -z], 0.051, 0x8e8271, k.steel, 8, 0.046, true)
            }
          }
          g.rod([x, UP + 0.067, -l + 0.039], [x, UP + 1.064, -l + 0.039], 0.032, powder, k.enamel)
        }
        handrail(g, chain, moving)
      }
      if (moving) {
        for (const side of [-1, 1])
          for (const top of [false, true]) {
            const u = side * w * 0.5,
              y = top ? UP : 0,
              z = top ? -l - 0.425 : 0.425
            g.flat(u - 0.673, u + 0.673, z - 0.422, z + 0.422, y + 0.004, 0x988f7c, k.comb)
            const t = top ? -1 : 1
            g.box(u, y + 0.006, z - 0.355 * t, 1.31, 0.009, 0.084, 0xbb8b36, k.tread, 31)
            g.box(u, y + 0.005, z + 0.413 * t, 1.31, 0.007, 0.02, bronze, k.steel, 31)
            for (const a of [-1, 1]) g.box(u + a * 0.674, y + 0.005, z, 0.034, 0.011, 0.848, gold, k.brass)
          }
      }
    })
  }
}
const absNumber = Math.abs

export function structure(g: Joinery) {
  approach(g)
  ceiling(g)
  perimeter(g)
  stairwell(g)
}
