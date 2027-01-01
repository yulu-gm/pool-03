import { collars, pier, raceways, wallPlate, emergency } from './concourse.ts'
import { intake, stringer } from './service.ts'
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
  rails,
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
    const facing = b === -22 ? 7 : 15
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
      31
    )
  }
  // Complete the return above the dropped wall at the corner.
  const door = (x: number, z: number, side: number, first = false) => {
    g.place(x, 0, z, (side * PI) / 2, () => {
      g.box(0, h - 0.091, 0, 3.2, 0.182, 0.352, teal, k.steel)
      g.box(0, 0.008, 0, 2.853, 0.016, 0.33, 0x857a67, k.tread, 31)
      for (const i of [-1, 1]) {
        const t = i * (PORT - 0.087)
        g.box(t, (h - 0.182) / 2, 0, 0.174, h - 0.182, 0.351, teal, k.steel, 15)
        g.box(t - i * 0.083, 1.253, -0.042, 0.046, 2.476, 0.063, gold, k.brass, 31)
        for (const y of [0.23, 1.16, 2.26])
          g.rod([t - i * 0.09, y, 0.158], [t - i * 0.09, y + 0.126, 0.158], 0.02, 0xa9a99e, k.steel)
        if (first) {
          // Fire leaves folded back clear of the path, narrow vision glass.
          g.place(t, 0, -0.163, -i * 0.052, () => {
            g.box(0, 1.246, -0.693, 0.079, 2.454, 1.405, 0x446760, k.enamel)
            for (const [w, h, x, col] of [
              [0.4, 0.789, 0.045, bronze],
              [0.34, 0.715, 0.056, 0x1f2929],
            ]) {
              g.box(-i * x, 1.59, -0.91, 0.017, h, w, col, k.steel)
            }
            g.box(-i * 0.11, 1, -0.7, 0.124, 0.075, 1.15, 0x988567, k.brass)
            g.box(-i * 0.043, 0.214, -0.693, 0.01, 0.344, 1.37, 0x8c857a, k.steel)
          })
        }
      }
      g.box(0, 2.349, 0.058, 2.91, 0.328, 0.13, bronze, k.steel)
      for (const s of [-1, 1])
        g.place(0, 2.349, 0.058 + s * 0.069, s < 0 ? PI : 0, () => {
          const inbound = s * side < 0
          g.sign(inbound ? 'mallway' : 'parkway', 0, 0, 0, 2.87, 0.305, 768, 86, k.neon, 0xffffff, 0.76)
        })
    })
  }
  door(startX + 0.048, 0, -1, true)
  door(-25.05, 4, 1)
  g.lamp(startX + 0.17, 2.28, 0, 0xffbb79, 1.79, 0.15, 0.31)
  for (const [i, [x, z]] of [
    [-40.82, 0],
    [-35, 1.63],
    [-29.8, 4],
    [-23.44, 4],
  ].entries()) {
    const on = i !== 2
    g.box(x, h - 0.067, z, 1.328, 0.126, 0.368, 0xadada5, k.steel)
    g.flat(
      x - 0.622,
      x + 0.622,
      z - 0.162,
      z + 0.162,
      h - 0.135,
      on ? 0xdcf1e2 : 0xb8b1a0,
      on ? k.bulb : k.enamel,
      true,
      on ? 4.65 : 1
    )
    if (on) g.lamp(x, h - 0.174, z, i ? 0xcff3e4 : 0xffd79e, 2.171, 0.381)
  }
  for (const offset of [0.2, 0.51, 0.68]) {
    const r = offset < 0.4 ? 0.085 : 0.048
    const z = 1.42 - offset,
      end = -36.35 + offset * 0.47
    g.rod([startX + 0.17, 2.45, z], [end, 2.45, z], r, 0x62665d, k.steel, 10)
    // Return through the slab rather than terminating above the turn.
    let last: V = [end, 2.45, z]
    for (let i = 1; i <= 6; i++) {
      const theta = (i * PI) / 12
      const p: V = [end + 0.172 * sin(theta), 2.622 - 0.172 * cos(theta), z]
      g.rod(last, p, r, 0x62665d, k.steel, 10, r, true, true)
      last = p
    }
    g.rod(last, [end + 0.172, h, z], r + 0.008, 0x766e60, k.steel, 10)
    g.rod([end + 0.172, h - 0.034, z], [end + 0.172, h, z], r + 0.034, bronze, k.steel, 10, r + 0.034, true)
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
  for (let x = -42.8; x < -36; x += 1.65) {
    g.box(x, 2.334, 1.02, 0.043, 0.04, 1.15, 0x66645a, k.steel)
    for (const v of [0.54, 1.41]) g.rod([x, 2.31, v], [x, h, v], 0.009, bronze)
  }
  g.place(-33.008, 1.58, -0.14, -PI / 2, () => {
    g.box(0, 0, 0.02, 2.18, 0.83, 0.062, bronze, k.steel)
    g.sign('entry', 0, 0, 0.054, 2.14, 0.79, 640, 232)
  })
  g.place(-35, 1.47, 5.59, PI, () => g.sign('turn', 0, 0, 0, 2.47, 0.86, 600, 210))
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
// Three recessed light wells in the sheetrock. The white returns mask the
// lamps from the lower deck. Only the bounce off the inside lining is seen.
function ceiling(g: Joinery) {
  const wall = 0xd2d0c8,
    rail = 0x77786f
  const span = (2 * VOID) / 3,
    a = 4.474,
    b = 5.41
  g.group('roof')
  const sheet = (x: number, X: number, z: number, Z: number) =>
    g.flat(x, X, z, Z, spring, 0xc6c4bb, k.ceiling, true)
  sheet(-VOID, VOID, -EDGE, -b)
  sheet(-VOID, VOID, b, EDGE)
  for (const i of [-1, 0, 1]) {
    g.place(i * span, 0, 0, 0, () => {
      sheet(-span * 0.5, -a, -b, b)
      sheet(a, span * 0.5, -b, b)
      g.flat(-a, a, -b, b, 12.417, 0xb0bbc0, k.sky, true)
      for (const j of [-1, 1]) {
        g.wall(j * a, 11.4335, 0, 2 * b, 1.967, (-j * PI) / 2, wall, k.render)
        g.wall(0, 11.4335, j * b, 2 * a, 1.967, j < 0 ? 0 : PI, wall, k.render)
        // A narrow black reveal under the soffit, and the lip hiding the uplight.
        for (const [y, w, h, col] of [
          [10.42, 0.038, 0.059, 0x605952],
          [10.509, 0.498, 0.118, wall],
          [12.26, 0.082, 0.212, rail],
        ]) {
          g.box(0, y, j * (b - w * 0.5), a * 2, h, w, col, k.render, 51)
          g.box(j * (a - w * 0.5), y, 0, w, h, 2 * b - 2 * w, col, k.render, 60)
        }
        // Concealed warm strips, a different circuit to the white grid.
        // One run over the west service door is missing. A replaced tube
        // at the opposite end has the green tint of cool white phosphor.
        // Both rises start on the ledge at 10.568, leaving its face clear.
        g.box(0, 10.638, j * (b - 0.46), 2 * a - 0.844, 0.14, 0.076, wall, k.render, 51)
        g.box(j * (a - 0.46), 10.638, 0, 0.076, 0.14, 2 * b - 0.999, wall, k.render, 60)
        for (const t of [-1, 1]) {
          const cool = i === 1 && j === -1 && t === 1
          if (i !== -1 || t > 0 || j > 0)
            g.lamp(
              2.13 * t,
              10.658,
              j * (b - 0.233),
              cool ? 0xc2e4ef : 0xffd48c,
              cool ? 0.042 : 0.126,
              2.11,
              -1
            )
          if (i === 0 || i === j) g.lamp(j * (a - 0.226), 10.661, t * 2.543, 0xffdf9b, 0.085, 2.519, -2)
        }
        // The distribution duct runs around each well and the cover
        // grille sags a little between the joists.
        g.box(0, 10.412, j * 6.675, 8.741, 0.076, 0.246, 0x847966, k.enamel)
        for (let q = -3; q <= 3; q++) {
          g.flat(
            -4.34,
            4.34,
            j * 6.675 + q * 0.031 - 0.008,
            j * 6.675 + q * 0.031 + 0.008,
            10.371,
            coal,
            k.rubber,
            true
          )
        }
      }
      g.detail(4, () => {
        for (let j = -4; j <= 4; j++) {
          const u = (j * 2 * a) / 10,
            v = (j * 2 * b) / 10
          g.box(u, 12.313, 0, j % 3 ? 0.045 : 0.095, 0.196, b * 2 - 0.021, rail, k.steel, 60)
          g.box(0, 12.34, v, a * 2 - 0.031, 0.138, 0.059, rail, k.steel, 51)
        }
        // A pair of shallow concrete joists carrying the suspended opal drum.
        for (const j of [-1, 1]) {
          g.box(1.054 * j, 10.111, 0, 0.274, 0.686, 2 * EDGE, 0xd1cfc6, k.render, 60)
          g.box(j * 1.054, 9.762, 0, 0.311, 0.034, 2 * EDGE, 0xbbb9ae, k.enamel, 60)
        }
        g.box(0, 10.181, 0, 1.838, 0.52, 0.32, 0xbfbdb4, k.render)
        g.rod([0, 9.82, 0], [0, 9.928, 0], 0.199, bronze, k.steel, 16, 0.21, true)
        for (let n = 0; n < 4; n++) {
          const r = 0.82 + (n * PI) / 2
          g.rod([0, 9.873, 0], [1.087 * sin(r), 8.983, 1.087 * cos(r)], 0.011, rail, k.steel)
          g.rod(
            [0.682 * sin(r), 8.731, 0.682 * cos(r)],
            [1.122 * sin(r), 8.94, 1.122 * cos(r)],
            0.023,
            rail,
            k.steel
          )
        }
        g.lathe(
          0,
          0,
          [
            [8.92, 1.067],
            [8.921, 1.102],
            [9.004, 1.102],
            [9.004, 1.071],
            [8.92, 1.067],
          ],
          rail,
          k.steel,
          32
        )
        g.lathe(
          0,
          0,
          [
            [8.687, 0.676],
            [8.691, 0.752],
            [8.764, 0.752],
            [8.787, 0.687],
            [8.904, 0.625],
            [8.929, 0.031],
          ],
          0x767063,
          k.steel,
          32
        )
        g.lathe(
          0,
          0,
          [
            [8.529, 0.0003],
            [8.551, 0.322],
            [8.611, 0.566],
            [8.708, 0.71],
          ],
          i ? 0x8e9189 : 0xf9deb4,
          i ? k.enamel : k.bulb,
          28
        )
        if (!i) g.lamp(0, 8.363, 0, 0xffe7bc, 1.412, 0.547, 0.72)
      })
    })
  }
  for (const s of [-1, 1]) {
    g.box(s * 16.246, 10.316, 0, 0.492, 0.262, 2 * EDGE, wall, k.render, 47)
    g.box(0, 10.316, s * 7.646, 32, 0.262, 0.492, wall, k.render, 47)
  }
  raceways(g)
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
  g.detail(25, () => g.flat(-W, W, -D, D, 0, 0xc1b9ac, k.floor))
  for (const s of [-1, 1]) {
    const x = s * 19
    const band = (a: number, b: number, c: number, d: number) => {
      g.detail(22, () => g.flat(a, b, c, d, UP, 0xc1b9ac, k.floor))
      g.flat(a, b, c, d, lip, 0xd0c5b0, k.ceiling, true)
      g.flat(a, b, c, d, spring, ivory, k.ceiling, true)
    }
    band(x - 3, x + 3, -D, D)
    const z = (s * (EDGE + D)) / 2
    band(-VOID, VOID, z - 2.8, z + 2.8)
    g.box(0, UP - 0.265, s * (EDGE + 0.083), 32, 0.53, 0.166, pink, k.render, 15)
    for (const [a, b] of s < 0
      ? [
          [-7.4, -6.92],
          [-3.48, 7.4],
        ]
      : [
          [-7.4, 3.6],
          [6.8, 7.4],
        ])
      g.box(s * 16.08, UP - 0.265, (a + b) / 2, 0.16, 0.53, b - a, pink, k.render, 15)
  }
  for (const [a, b, c, d] of rails) {
    const x = (a + b) / 2,
      z = (c + d) / 2,
      L = Math.max(b - a, d - c)
    const cross = b - a > d - c
    const atNorth = !cross && c === -EDGE,
      atSouth = !cross && d === EDGE
    g.place(x, UP, z, cross ? 0 : PI / 2, () => {
      // Butt the short returns against the long lengths at the four corners.
      for (const [y, h, w, col, m] of [
        [-0.506, 0.073, 0.204, 0xd0ccc5, k.render],
        [-0.421, 0.021, 0.18, 0xaaa69c, k.enamel],
        [-0.366, 0.021, 0.177, 0xbaad99, k.enamel],
        [-0.06, 0.132, 0.194, 0xcfc9c0, k.render],
        [0.034, 0.056, 0.155, 0xb5aea0, k.stone],
        [0.133, 0.04, 0.044, powder, k.enamel],
        [0.99, 0.04, 0.044, powder, k.enamel],
      ]) {
        const trim = cross ? -w : w * 0.5 - 0.012
        const offset = cross ? 0 : (atSouth ? 1 : -1) * (w * 0.25 + 0.006)
        g.box(offset, y, 0, L - trim, h, w, col, m)
      }
      g.rod([-L / 2, 1.045, 0], [L / 2, 1.045, 0], 0.036, railTop, k.steel, 12, 0.036, true, true)
      const n = Math.ceil(L / 1.61)
      g.detail(4, () => {
        for (let i = 0; i <= n; i++) {
          const u = L * (i / n - 0.5)
          if (!((atSouth && !i) || (atNorth && i === n))) {
            collars(g, u, i)
            g.box(u, 0.538, 0, 0.047, 0.974, 0.047, powder, k.enamel)
            g.box(u, 0.076, 0, 0.098, 0.031, 0.096, 0x9c9586, k.steel)
          }
          if (!i) continue
          const bars = Math.max(2, Math.round(L / n / 0.132))
          for (let j = 1; j < bars; j++)
            g.box(u - (j * L) / n / bars, 0.562, 0, 0.021, 0.819, 0.023, powder, k.enamel, 15)
        }
      })
    })
  }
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
            g.box(0, H * 0.5, 0, 0.662, H, 0.662, Math.abs(x) === 8.4 ? 0x753528 : 0xd2cfc2, k.render, 15)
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
      // Indirect pools of tungsten alternate with failed lamps.
      for (let i = -4; i <= 4; i++)
        downlight(
          g,
          4.21 * i,
          top,
          s * 10.5,
          (i + f * 2 + s) % 4 === 0 || i + f === 2 || i + f === -2 || i * s === 1,
          0.11,
          1.68,
          0xffe5bc
        )
      for (let j = -1; j <= 1; j++)
        downlight(g, 19.2 * s, top, j * 4.81, j === s || (!j && s > 0), 0.135, 1.924, 0xffe7c6)
    }
}

// Transport one belt section along the entire guide, including the
// returning semicircles. All adjacent segments share their end vertices,
// so light cannot show between open-ended cylinders on a tight bend.
function handrail(g: Joinery, path: V[], moving: boolean) {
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
        moving && !strip ? k.belt : k.steel,
        [a.n, b.n, c.n, d.n]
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
        g.front(0, y - h / 2, z, 2 * w, h, moving ? 0x69696a : 0xbab4a9, moving ? k.tread : k.tile)
        g.flat(-w, w, a, z, y, moving ? 0x777775 : 0xbdb7ae, moving ? k.tread : k.stone)
        g.box(
          0,
          y - 0.004,
          z - 0.016,
          w * 2 - 0.021,
          0.012,
          0.045,
          moving ? 0xc49136 : bronze,
          moving ? k.enamel : k.rubber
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
