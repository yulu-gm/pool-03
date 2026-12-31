import * as T from 'three'
import {
  Joinery,
  PI,
  TAU,
  sin,
  cos,
  random,
  k,
  type V,
  plus,
  sub,
  scale,
  unit,
  cross,
  max,
  min,
  abs,
} from './kit.ts'
import { home } from './plan.ts'

const oak = 0x423428,
  patina = 0x373c37,
  brass = 0x8c6c41,
  tar = 0x221f1a
const oil = 0x232322,
  storm = 0x343332,
  red = 0x652c20,
  flax = 0x817868,
  paper = 0xa57959

// A waterfront pageant prop built on a loading trolley. The swivel pin
// and the axle are offset, so each wheel trails the turn independently.
function carriage(g: Joinery) {
  g.box(0, 0.347, 0, 1.5, 0.114, 1.257, tar, k.steel)
  for (let i = -4; i <= 4; i++) g.box(i * 0.172, 0.462, 0, 0.169, 0.134, 1.343, oak, k.wood)
  for (const s of [-1, 1]) {
    g.box(0, 0.451, s * 0.681, 1.616, 0.168, 0.038, patina, k.steel)
    g.box(s * 0.799, 0.452, 0, 0.044, 0.171, 1.404, patina, k.steel)
    for (let i = -3; i <= 3; i++)
      g.rod([i * 0.224, 0.45, 0.677 * s], [i * 0.224, 0.45, 0.718 * s], 0.021, brass, k.brass, 6, 0.018, true)
    for (let i = -2; i <= 2; i++)
      g.rod(
        [s * 0.811, 0.452, i * 0.257],
        [s * 0.835, 0.452, i * 0.257],
        0.021,
        brass,
        k.brass,
        6,
        0.021,
        true
      )
  }
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      g.rod([s * 0.6, 0.38, j * 0.443], [s * 0.237, 2.38, j * 0.163], 0.035, oak, k.wood, 7)
      g.box(s * 0.62, 0.303, j * 0.48, 0.254, 0.04, 0.222, tar, k.steel)
      g.rod([s * 0.62, 0.236, j * 0.48], [s * 0.62, 0.312, j * 0.48], 0.083, brass, k.steel, 12)
    }
  g.rod([0, 0.45, 0], [0, 3.84, 0], 0.086, oak, k.wood, 10)
}
function wheel(g: Joinery) {
  for (const s of [-1, 1]) {
    g.rod([s * 0.047, 0.254, 0], [s * 0.053, 0.132, -0.073], 0.036, patina, k.steel, 6, 0.034, true)
    g.rod([0, 0.125, -0.073], [s * 0.094, 0.125, -0.073], 0.023, brass, k.brass, 7, 0.024, true)
  }
}
// The chipped rubber, rim and bolts turn on the offset axle.
function tread(g: Joinery) {
  g.rod([-0.036, 0, 0], [0.036, 0, 0], 0.124, 0x201f1a, k.rubber, 24, 0.124, true, true)
  g.rod([-0.033, 0.123, 0], [0.033, 0.123, 0], 0.004, 0x5a4e3b, k.rubber, 4)
  for (const s of [-1, 1]) {
    g.rod([s * 0.036, 0, 0], [s * 0.049, 0, 0], 0.079, 0x6e3724, k.steel, 14, 0.077, true)
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        y = 0.054 * cos(a),
        z = 0.054 * sin(a)
      g.rod([s * 0.048, y, z], [s * 0.054, y, z], 0.007, brass, k.brass, 6, 0.007, true)
    }
  }
}

// The pageant doll is made from paper over wire, with sewn sleeves,
// crepe hair and a sprung ship's lamp. Sample the sculpt once, then use
// neighbouring points for tangents so no lighting seams cross the cheeks.
type Pt = (u: number, v: number) => V
type UV = (p: V, u: number, v: number) => number[]
const { exp } = Math
const clamp = (v: number) => max(0, min(1, v))
const blend = (a: number, b: number, t: number) => a + (b - a) * t
function cloth(
  g: Joinery,
  n: number,
  m: number,
  shape: Pt,
  col: number,
  material: number,
  uv?: UV,
  loop = true
) {
  const cols = n + 1,
    pts: V[] = [],
    normal: V[] = [],
    tex: number[][] = []
  for (let y = 0; y <= m; y++)
    for (let x = 0; x <= n; x++) {
      const u = x / n,
        v = y / m
      const p = shape(u, v)
      pts.push(p)
      tex.push(uv ? uv(p, u, v) : [u, v])
    }
  for (let y = 0; y <= m; y++)
    for (let x = 0; x <= n; x++) {
      const i = y * cols + x
      const L = x > 0 ? i - 1 : loop ? i + n - 1 : i,
        R = x < n ? i + 1 : loop ? i + 1 - n : i
      const dx = sub(pts[R], pts[L]),
        dy = sub(pts[y < m ? i + cols : i], pts[y > 0 ? i - cols : i])
      normal.push(unit(cross(dx, dy)))
    }
  for (let y = 0; y < m; y++)
    for (let x = 0; x < n; x++) {
      const i = y * cols + x,
        b = i + 1,
        d = i + cols,
        c = d + 1
      g.panel(
        pts[i],
        pts[b],
        pts[c],
        pts[d],
        col,
        material,
        [normal[i], normal[b], normal[c], normal[d]],
        [...tex[i], ...tex[b], ...tex[c], ...tex[d]]
      )
    }
}
function bead(g: Joinery, centre: V, size: V, col: number, m: number, n = 12) {
  cloth(
    g,
    n,
    Math.floor(n * 0.64),
    (u, v) => {
      const a = u * TAU,
        b = (v - 0.5) * 3.137
      return plus(centre, [size[0] * sin(a) * cos(b), size[1] * sin(b), size[2] * cos(a) * cos(b)])
    },
    col,
    m
  )
}
// A swept strip, from cuff to shoulder or from fingertip to knuckle.
// The next ring inherits the last one's frame to avoid a flip at the elbow.
type Rib = [number, number, number, number, number?]
function sweep(g: Joinery, rings: Rib[], col: number, m: number, n = 12, pucker = 0) {
  let axis: V = [1, 0, 0]
  const spine = rings.map(([x, y, z]) => [x, y, z] as V)
  const frames = spine.map((_, i) => {
    const tangent = unit(sub(spine[min(i + 1, spine.length - 1)], spine[max(i - 1, 0)]))
    const z = unit(cross(axis, tangent))
    axis = unit(cross(tangent, z))
    return { x: axis, z }
  })
  cloth(
    g,
    n,
    spine.length - 1,
    (u, v) => {
      const i = Math.round(v * (spine.length - 1)),
        r = rings[i],
        a = u * TAU,
        f = frames[i]
      const fold =
        1 +
        pucker * (0.6 * sin(a * 7.0 + v * 5.4) + 0.26 * cos(a * 9.0 - v * 13) + 0.51 * sin(a * 3.0 + v * 9))
      const x = scale(f.x, sin(a) * r[3] * fold),
        z = scale(f.z, cos(a) * (r[4] ?? r[3]) * fold)
      return plus(spine[i], plus(x, z))
    },
    col,
    m
  )
}
function wire(g: Joinery, pts: V[], r: number, col: number, m: number) {
  for (let i = 1; i < pts.length; i++) g.rod(pts[i - 1], pts[i], r, col, m, 6, r, false, true)
}

const square = (x: number) => x * x
const soft = (t: number) => exp(-square(t))
const dip = (x: number, y: number) => exp(-x * x - y * y)
const maskY = 3.716
const pose = (p: V): V => {
  const [x, y, z] = p
  const r = 0.216,
    h = 0.049
  const down = y * cos(r) - z * sin(r)
  return [
    x * cos(h) - down * sin(h) - 0.031,
    maskY + x * sin(h) + down * cos(h),
    y * sin(r) + z * cos(r) + 0.076,
  ]
}
// Orthogonal sections through the papier-mâché head. The eyelids, nose,
// lips and marionette lines cast shadows from the actual relief.
function head(g: Joinery) {
  const shell = (a: number, h: number): V => {
    const y = 0.645 * sin(h),
      r = cos(h),
      front = clamp(cos(a) * 2.35)
    const jaw = 1 - 0.155 * soft((y + 0.432) / 0.214) - 0.049 * soft((y + 0.148) / 0.098)
    const x = 0.473 * sin(a) * r * jaw + 0.0081 * sin(7 * y)
    let z = 0.461 * cos(a) * r - 0.034
    if (front > 0) {
      const t = abs(x),
        sy = y - 0.041 * x
      const eyeX = t - 0.176,
        eyeY = sy - 0.061 + 0.087 * eyeX
      const lip = sy + 0.281 - 0.122 * t + 0.014 * soft(x / 0.034) - 0.004 * sin(19 * x)
      z +=
        front *
        (0.065 * soft((y + 0.293) / 0.371) +
          0.09 * soft((y + 0.518) / 0.106) * soft(x / 0.178) +
          0.024 * dip((t - 0.264) / 0.108, (sy + 0.319) / 0.135) +
          0.078 * dip((t - 0.279) / 0.109, (sy + 0.086) / 0.087) -
          0.066 * dip(eyeX / 0.153, eyeY / 0.112) +
          0.025 * dip(eyeX / 0.083, eyeY / 0.043) +
          0.06 * dip(eyeX / 0.143, (eyeY - 0.115 + 2.04 * eyeX * eyeX) / 0.038) +
          0.041 * dip(eyeX / 0.12, (eyeY + 0.091 - 1.47 * eyeX * eyeX) / 0.024) +
          0.146 * dip((x - 0.011) / 0.067, (sy - 0.01) / 0.191) +
          0.138 * dip((x - 0.006) / 0.074, (sy + 0.113) / 0.067) +
          0.072 * dip((t - 0.063) / 0.045, (sy + 0.141) / 0.037) -
          0.024 * dip((t - 0.055) / 0.024, (sy + 0.157) / 0.018) +
          0.044 * dip(t / 0.119, (sy + 0.225) / 0.082) -
          0.021 * dip((t - 0.13 + 0.51 * (sy + 0.22)) / 0.024, (sy + 0.233) / 0.106) +
          0.057 * dip(x / 0.112, (lip - 0.024) / 0.021) +
          0.052 * dip(x / 0.104, (lip + 0.036) / 0.03) -
          0.036 * dip(x / 0.143, lip / 0.013) -
          0.032 * dip(x / 0.121, (sy + 0.371) / 0.038) -
          0.009 * dip(t / 0.268, (y - 0.233 + 0.021 * cos(x * 17)) / 0.013))
    }
    const papier =
      0.0025 * sin(47 * x + 8 * y) * sin(43 * y - 18 * x) +
      0.0027 * cos(24 * x + 35 * y) * sin(62 * x + 4 * z)
    return [x + papier * sin(a), y, z + papier * cos(a)]
  }
  const cast: Pt = (u, v) => {
    const a = (u - 0.5) * TAU,
      b = (v - 0.5) * PI
    return shell(a * (0.49 + 0.51 * square(a / PI)), b * (0.632 + 0.366 * square((b * 2) / PI)))
  }
  cloth(
    g,
    88,
    92,
    (u, v) => pose(cast(u, v)),
    paper,
    k.face,
    (_, u, v) => {
      const [x, y, z] = cast(u, v)
      return [z < -0.04 ? x + 2 : x, y]
    }
  )
  for (const s of [-1, 1]) {
    bead(g, pose([s * 0.445, -0.024, -0.011]), [0.062, 0.129, 0.093], 0xad795c, k.gesso)
    bead(g, pose([s * 0.478, -0.027, 0.018]), [0.036, 0.082, 0.069], 0x754730, k.gesso)
    bead(g, pose([s * 0.465, -0.158, 0.016]), [0.031, 0.036, 0.034], 0xa17c46, k.brass)
  }
  coiffure(g, shell)
}
function coiffure(g: Joinery, shell: (a: number, h: number) => V) {
  const rand = random(935133)
  const locks = [0x342b24, 0x483832, 0x50433b, 0x473832, 0x63554b, 0x5f5143, 0x3b332e]
  const hairline = (a: number) =>
    0.982 * cos(a) - 0.364 + 0.132 * sin(a * 3 + 0.14) - 0.102 * soft((a + 0.042) / 0.169)
  const wave = (a: number, h: number, lift: number): V => {
    const p = shell(a, h)
    return plus(p, scale(unit([sin(a) * cos(h), sin(h), cos(a) * cos(h)]), lift))
  }
  cloth(
    g,
    60,
    22,
    (u, v) => {
      const a = (u - 0.5) * TAU
      return pose(wave(a, blend(hairline(a), 1.569, v), 0.019 + 0.012 * sin(8 * a + 3 * v) * sin(PI * v)))
    },
    0x302720,
    k.fibre
  )
  bead(g, pose([0.023, 0.097, -0.508]), [0.325, 0.296, 0.242], 0x291e18, k.fibre, 20)
  // Paper strips have alternating edges. Their swept roots disappear
  // under the last strip and meet at a rolled knot at the nape.
  for (let j = 0; j < 90; j++) {
    const s = j & 1 ? 1 : -1
    const a = 0.008 + ((j >> 1) / 45) * 3.138 + 0.026 * (rand() - 0.5)
    const depth = 0.018 + rand() * 0.045,
      width = (0.082 + rand() * 0.021) * (0.83 + (0.45 * a) / PI)
    const fasten = rand() * 0.044,
      phase = TAU * rand()
    const start = (u: number, v: number) => {
      const b = s * (a + (u - 0.5) * width + 0.938 * v * (1 - 0.164 * a) + 0.063 * sin(v * PI * 2))
      const top = hairline(s * (a + (u - 0.5) * width)) - fasten
      return wave(
        b,
        blend(top, 1.54, v),
        0.002 + (0.026 + depth * sin(PI * v)) * (0.58 + 0.6 * sin(PI * u)) + 0.005 * sin(phase + 26 * v)
      )
    }
    cloth(
      g,
      4,
      16,
      (u, v) => pose(start(u, v)),
      locks[Math.floor(rand() * locks.length)],
      k.fibre,
      undefined,
      false
    )
  }
  // Overlap shorter strips along the part. Without these the swept hair
  // exposes a broad patch of the backing cloth above the forehead.
  for (let i = 0; i < 19; i++) {
    const root = (i - 9) * 0.037
    const side = i % 2 ? 1 : -1
    cloth(
      g,
      4,
      13,
      (u, v) => {
        const a = root + (u - 0.5) * 0.083 + side * 0.231 * v * v
        const h = blend(hairline(root) + 0.005 + 0.017 * sin(i * 2.1), 1.552, v)
        const tuck = 0.024 + 0.015 * sin(u * PI) + (0.033 + 0.006 * sin(i * 1.413)) * sin(v * PI)
        return pose(wave(a, h, tuck + 0.003 * sin(23 * v + i)))
      },
      locks[(i * 3) % 7],
      k.fibre,
      undefined,
      false
    )
  }
  for (let i = 0; i < 22; i++) {
    const a = (TAU * i) / 22
    cloth(
      g,
      4,
      12,
      (u, v) => {
        const h = a + 0.45 * v + 0.38 * (u - 0.5),
          r = sin(0.036 + 3.09 * v) * (1 + 0.083 * sin(u * PI))
        return pose([0.023 + 0.331 * r * sin(h), 0.097 + 0.296 * r * cos(h), -0.515 + 0.255 * cos(v * PI)])
      },
      locks[i % 7],
      k.fibre,
      undefined,
      false
    )
  }
  // Loose lengths of frayed crepe below each ear.
  for (const side of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const a = side * (1.2 + 0.79 * rand()),
        phase = rand() * TAU,
        length = 0.144 + rand() * 0.304
      const root = wave(a, hairline(a) + 0.061, 0.03)
      cloth(
        g,
        2,
        10,
        (u, v) =>
          pose([
            root[0] + side * ((u - 0.5) * 0.035 + 0.094 * sin(PI * v) + 0.023 * sin(phase + 11 * v)),
            root[1] - length * v,
            root[2] - 0.128 * v + 0.045 * cos(phase + 9 * v),
          ]),
        locks[i % 7],
        k.fibre,
        undefined,
        false
      )
    }
}

// The lower part is tented over a square dolly. Near the waist the
// sections become round, then broaden to padding over a shoulder pole.
function coat(g: Joinery) {
  const rings = [
    [0.248, 0.811, 0.689, 0.89],
    [0.291, 0.825, 0.708, 0.87],
    [0.535, 0.842, 0.73, 0.83],
    [0.61, 0.824, 0.709, 0.79],
    [0.824, 0.772, 0.615, 0.64],
    [1.22, 0.681, 0.496, 0.31],
    [1.49, 0.644, 0.457, 0.29],
    [1.63, 0.605, 0.432, 0.23],
    [1.72, 0.599, 0.44, 0.2],
    [1.773, 0.627, 0.447, 0.13],
    [1.84, 0.595, 0.424, 0.08],
    [1.951, 0.553, 0.375, 0.03],
    [2.03, 0.593, 0.41, 0],
    [2.183, 0.612, 0.427, 0],
    [2.351, 0.64, 0.449, 0],
    [2.46, 0.652, 0.429, 0],
    [2.675, 0.715, 0.408, 0],
    [2.861, 0.767, 0.394, 0],
    [2.947, 0.749, 0.375, 0],
    [3.021, 0.686, 0.347, 0],
    [3.086, 0.383, 0.316, 0],
    [3.132, 0.286, 0.225, 0],
    [3.176, 0.12, 0.115, 0],
  ]
  function fabric(a: number, i: number): V {
    const [y, w, d, round] = rings[i]
    const hang = clamp(1 - y / 2.62),
      waver = 0.26 * sin(y * 2.4) + 0.23 * cos(y * 1.49)
    const fold =
      0.042 * sin(11 * a + waver) +
      0.021 * sin(16 * a - 1.2 * y + sin(4 * a + y)) +
      0.018 * sin(26 * a - 0.52 * y + 1.63) +
      0.012 * cos(37 * a + 0.75 * y) +
      0.007 * sin(49 * a + 2.72 * y)
    const wrinkle = 0.011 * sin(18 * a + 10 * y) + 0.021 * cos(3 * a - 2 * y) * sin(5 * y)
    const relief = (0.519 + 0.67 * hang) * fold + wrinkle
    const bend = (t: number) => t * Math.pow(max(0.00001, abs(t)), -0.666 * round)
    const sag = sin(3 * a - 0.16) + 0.574 * sin(5 * a + 1.022) + 0.48 * cos(8 * a)
    return [
      (w + relief) * bend(sin(a)) + 0.018 * sin(y * 2),
      y - 0.037 * cos(a - 0.7) + 0.012 * sag + 0.042 * hang * hang * (sag + 0.17 * sin(47 * a)),
      (d + relief) * bend(cos(a)) + 0.013 * sin(a * 7 + y * 2),
    ]
  }
  const last = rings.length - 1
  cloth(g, 114, last, (u, v) => fabric((u - 0.5) * TAU, Math.round(v * last)), oil, k.sail)
  // The vent, worn piping and draped facing all follow the cut of the coat.
  function facing(a: number, i: number, lift: number): V {
    return plus(fabric(a, i), [lift * sin(a), 0, lift * cos(a)])
  }
  for (const a of [-PI * 0.46, 0.137, PI * 0.46]) {
    cloth(
      g,
      4,
      18,
      (u, v) => facing(a + 0.074 * (u - 0.5) + 0.047 * v, Math.round(v * 18), 0.027 + 0.009 * sin(u * PI)),
      0x413d38,
      k.sail,
      undefined,
      false
    )
  }
  for (const s of [-1, 1]) {
    const edge: V[] = []
    for (let i = 0; i <= 7; i++) edge.push(facing(0.27 * s, i + 9, 0.031))
    for (let i = 0; i < edge.length; i += 2) {
      const v = edge[i],
        toe = plus(v, [0, 0, 0.016])
      g.rod(v, toe, 0.03, brass, k.brass, 12, 0.034, true)
      g.rod(toe, plus(toe, [0, 0, 0.007]), 0.026, 0x604f37, k.steel, 12, 0.022, true)
    }
    const collar: V[] = [
      [0.023 * s, 2.252, 0.521],
      [0.425 * s, 2.755, 0.405],
      [0.337 * s, 2.819, 0.441],
      [0.518 * s, 2.919, 0.337],
      [0.296 * s, 3.183, 0.267],
      [0.016 * s, 2.629, 0.538],
    ]
    const interior: V = [0.222 * s, 2.785, 0.506]
    for (let i = 0; i < collar.length; i++) {
      const a = collar[i],
        b = collar[(i + 1) % collar.length]
      g.panel(a, b, interior, interior, 0x393c3c, k.sail)
      g.rod(a, b, 0.009, 0x625543, k.cloth, 5)
    }
    wire(
      g,
      Array.from({ length: 15 }, (_, i) => facing(s * (0.686 + i * 0.034), 8 + Math.round(i * 0.061), 0.029)),
      0.018,
      storm,
      k.sail
    )
  }
  sweep(
    g,
    [
      [0.0, 2.91, 0, 0.435, 0.321],
      [0.0, 3.136, 0, 0.311, 0.306],
      [-0.013, 3.442, 0, 0.196, 0.217],
    ],
    flax,
    k.gesso
  )
  cloth(
    g,
    44,
    6,
    (u, v) => {
      const a = (u - 0.5) * TAU,
        r = 0.296 + 0.046 * sin(v * PI) + 0.015 * sin(7 * a - 3 * v)
      return [
        r * sin(a),
        2.994 + 0.192 * v - (1 - v) * 0.327 * soft(a / 0.689) + 0.023 * sin(3 * a - v),
        r * cos(a) + (0.19 - 0.162 * v) * soft(a / 0.7),
      ]
    },
    0x6a5545,
    k.sail
  )
  for (const s of [-1, 1]) {
    wire(
      g,
      [
        [0.31 * s, 3.1, 0.33],
        [0.183 * s, 2.903, 0.498],
        [0.113 * s, 2.625, 0.564],
        [0.017 * s, 2.43, 0.58],
      ],
      0.013,
      flax,
      k.cloth
    )
  }
  g.rod([0, 2.41, 0.55], [0, 2.41, 0.6], 0.083, brass, k.brass, 13, 0.078, true)
  g.rod([0, 2.41, 0.599], [0, 2.41, 0.608], 0.058, 0x372c20, k.steel, 14, 0.057, true)
  g.rod([-0.024, 2.368, 0.611], [0.021, 2.455, 0.611], 0.013, brass, k.brass, 6, 0.003, true)
}
const grip: V = [-0.442, 2.121, 0.716],
  tabEye: V = [0.829, 1.247, 0.199]
function sleeves(g: Joinery) {
  // One forearm carries the storm lantern, the other hangs still.
  sweep(
    g,
    [
      [-0.461, 2.132, 0.665, 0.102],
      [-0.534, 2.137, 0.601, 0.162],
      [-0.63, 2.122, 0.503, 0.185],
      [-0.687, 2.101, 0.437, 0.204],
      [-0.73, 2.127, 0.381, 0.193],
      [-0.794, 2.112, 0.281, 0.236],
      [-0.829, 2.118, 0.19, 0.235],
      [-0.833, 2.149, 0.113, 0.192],
      [-0.81, 2.198, 0.04, 0.211],
      [-0.795, 2.269, 0.024, 0.231],
      [-0.79, 2.451, 0.022, 0.213],
      [-0.768, 2.547, 0.015, 0.244],
      [-0.739, 2.694, 0, 0.225],
      [-0.707, 2.809, 0.008, 0.266],
      [-0.651, 2.937, 0.013, 0.212],
      [-0.585, 3.009, 0.007, 0.122],
      [-0.51, 3.028, 0.005, 0.038],
    ],
    storm,
    k.sail,
    28,
    0.106
  )
  sweep(
    g,
    [
      [0.832, 1.583, 0.2, 0.124],
      [0.822, 1.69, 0.182, 0.163],
      [0.812, 1.821, 0.147, 0.182],
      [0.805, 1.921, 0.121, 0.171],
      [0.799, 2.015, 0.089, 0.215],
      [0.786, 2.085, 0.047, 0.196],
      [0.812, 2.143, 0.021, 0.232],
      [0.827, 2.255, -0.018, 0.19],
      [0.823, 2.346, -0.035, 0.223],
      [0.791, 2.465, -0.052, 0.211],
      [0.765, 2.537, -0.059, 0.224],
      [0.753, 2.694, -0.048, 0.258],
      [0.707, 2.841, -0.052, 0.245],
      [0.661, 2.936, -0.036, 0.196],
      [0.566, 3.016, -0.023, 0.128],
      [0.521, 3.029, -0.026, 0.062],
    ],
    storm,
    k.sail,
    28,
    0.095
  )
  sweep(
    g,
    [
      [0.812, 1.914, 0.12, 0.182],
      [0.806, 1.936, 0.114, 0.193],
      [0.808, 1.959, 0.107, 0.204],
    ],
    0x665a40,
    k.sail,
    28,
    0.052
  )
  sweep(
    g,
    [
      [0.828, 1.566, 0.201, 0.156],
      [0.831, 1.623, 0.191, 0.176],
      [0.821, 1.689, 0.182, 0.178],
    ],
    0x514a3f,
    k.sail,
    24,
    0.055
  )
  sweep(
    g,
    [
      [-0.462, 2.125, 0.655, 0.129],
      [-0.507, 2.139, 0.616, 0.166],
      [-0.581, 2.121, 0.541, 0.191],
    ],
    0x514a3f,
    k.sail,
    24,
    0.065
  )
  g.place(0.016, -0.14, 0.041, 0, () => {
    bead(g, [0.822, 1.645, 0.182], [0.095, 0.185, 0.128], paper, k.gesso)
    for (let i = 0; i < 4; i++) {
      const x = 0.832 + 0.019 * sin(i),
        z = 0.267 - i * 0.054,
        l = [0.153, 0.19, 0.181, 0.143][i]
      sweep(
        g,
        [
          [x - 0.044, 1.536 - l, z - 0.023, 0.011],
          [x - 0.014, 1.552 - l, z - 0.021, 0.024],
          [x + 0.01, 1.456, z - 0.008, 0.028],
          [x + 0.02, 1.541, z, 0.032],
          [x + 0.014, 1.632, z, 0.034],
        ],
        0x905f45,
        k.gesso,
        8
      )
    }
    sweep(
      g,
      [
        [0.749, 1.493, 0.31, 0.017],
        [0.744, 1.534, 0.314, 0.035],
        [0.757, 1.626, 0.272, 0.043],
        [0.801, 1.715, 0.225, 0.046],
      ],
      paper,
      k.gesso
    )
  })
  g.place(0.117, 0, -0.038, 0, () => {
    bead(g, [-0.583, 2.14, 0.749], [0.149, 0.126, 0.089], paper, k.gesso)
    for (let i = 0; i < 4; i++) {
      const a = -0.664 + i * 0.057,
        b = 2.071 + 0.016 * i
      sweep(
        g,
        [
          [a + 0.017, b + 0.013, 0.739, 0.015],
          [a + 0.01, b - 0.011, 0.769, 0.028],
          [a, b, 0.812, 0.03],
          [a, b + 0.049, 0.845, 0.033],
          [a, b + 0.123, 0.827, 0.037],
          [a, b + 0.145, 0.777, 0.033],
        ],
        0x946649,
        k.gesso,
        8
      )
    }
    sweep(
      g,
      [
        [-0.56, 2.158, 0.864, 0.023],
        [-0.523, 2.153, 0.854, 0.039],
        [-0.452, 2.166, 0.796, 0.042],
        [-0.46, 2.202, 0.741, 0.054],
      ],
      paper,
      k.gesso
    )
  })
}

function stormLamp(g: Joinery) {
  const tin = 0x4d4434
  const handle = Array.from(
    { length: 21 },
    (_, i): V => [0.103 * cos((PI * i) / 20), -0.227 + 0.229 * sin((PI * i) / 20), 0]
  )
  wire(g, handle, 0.008, tin, k.steel)
  g.lathe(
    0,
    0,
    [
      [-0.59, 0],
      [-0.59, 0.124],
      [-0.574, 0.136],
      [-0.529, 0.131],
      [-0.514, 0.099],
      [-0.509, 0.123],
      [-0.5, 0.123],
      [-0.496, 0],
    ],
    tin,
    k.steel
  )
  g.lathe(
    0,
    0,
    [
      [-0.493, 0.093],
      [-0.453, 0.119],
      [-0.411, 0.121],
      [-0.29, 0.083],
      [-0.225, 0.09],
    ],
    0x636055,
    k.wick,
    20
  )
  for (const s of [-1, 1])
    wire(
      g,
      [
        [s * 0.099, -0.56, 0],
        [s * 0.152, -0.483, 0],
        [s * 0.141, -0.271, 0],
        [s * 0.113, -0.219, 0],
        [s * 0.067, -0.22, 0],
      ],
      0.017,
      tin,
      k.steel
    )
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7
    wire(
      g,
      [
        [0.097 * sin(a), -0.508, 0.097 * cos(a)],
        [0.126 * sin(a + 0.3), -0.445, 0.126 * cos(a + 0.3)],
        [0.094 * sin(a + 0.76), -0.253, 0.094 * cos(a + 0.76)],
      ],
      0.004,
      brass,
      k.brass
    )
  }
  g.lathe(
    0,
    0,
    [
      [-0.248, 0.002],
      [-0.248, 0.125],
      [-0.231, 0.134],
      [-0.182, 0.065],
      [-0.135, 0.065],
      [-0.127, 0.076],
      [-0.116, 0.071],
      [-0.113, 0],
    ],
    patina,
    k.steel
  )
}
function tag(g: Joinery) {
  wire(
    g,
    [
      [-0.017, 0.048, 0],
      [0.007, -0.079, 0.006],
      [-0.01, -0.127, 0.016],
    ],
    0.009,
    red,
    k.cloth
  )
  g.place(0, -0.164, 0.016, -1.087, () => {
    g.box(0, 0, 0, 0.067, 0.104, 0.009, 0x7b6143, k.brass)
    for (const s of [-1, 1])
      g.rod([0, 0.027, 0], [0, 0.027, s * 0.009], 0.009, 0x291c15, k.steel, 6, 0.009, true)
  })
}
export function procession(add: (name: string, draw: (g: Joinery) => void) => T.Group) {
  const base = new T.Group(),
    castors: T.Group[] = [],
    tyres: T.Group[] = []
  const hull = add('chassis', carriage)
  const crown = add('effigy', (g) => {
    coat(g)
    sleeves(g)
    head(g)
  })
  base.add(hull, crown)
  const lamp = add('storm-lamp', stormLamp),
    token = add('token', tag)
  lamp.position.set(...grip)
  token.position.set(...tabEye)
  crown.add(lamp, token)
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      const w = add('castor', wheel)
      w.position.set(s * 0.62, 0, j * 0.48)
      const tyre = add('wheel', tread)
      tyre.position.set(0, 0.125, -0.073)
      w.add(tyre)
      castors.push(w)
      tyres.push(tyre)
      base.add(w)
    }
  base.position.set(home[0], 0.002, home[1])
  base.rotation.y = -PI / 2
  return { base, crown, castors, pendants: [lamp, token], tyres }
}
