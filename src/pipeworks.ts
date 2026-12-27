import * as T from 'three'
import { graphic, fill, type, line } from './print'
import { type Kit, pi, black, steel, dirX, dirZ, X } from './workshop'
import type { Plan, V } from './plan'

type SetPiece = Plan['sets'][number]
const heights = [0.446, 1.255, 1.873, 2.206]
const sizes = [0.077, 0.14, 0.089, 0.051]
const bare = 0x666055,
  tar = 0x292927,
  iron = 0x554739,
  rust = 0x704c38
const pitch = 3.23
const topCoat = [0x5e5042, 0x84543e, 0xaaa48e, 0x686159]
const label = (title: string, flow: number) =>
  graphic('pipe/' + title, 178, 42, (g, w, h) => {
    const warm = title !== 'RETURN'
    const ink = warm ? '#2d2b20' : '#dbdac3'
    fill(g, warm ? '#cca855' : '#234c42', 0, 0, w, h)
    type(g, title, w * 0.5 - flow * 17, 21, 23, ink, 116, 'bold sans-serif')
    g.save()
    g.translate(w * 0.5 + flow * 62, 21)
    g.scale(flow, 1)
    line(g, ink, 5, -14, 0, 14, 0)
    line(g, ink, 4.5, 3, -10, 14, 0, 3, 10)
    g.restore()
    // Old tape has lifted from the chalking paint at the ends.
    for (let i = 0; i < 39; i++) {
      const x = (i * 109.18) % w,
        y = i % 2 ? h - ((i * 17.31) % 5) : 0
      g.clearRect(x, y, 1 + ((i * 1.39) % 3.1), 1 + ((i * 0.57) % 5))
    }
  })
const tags = [label('STEAM', 1), label('RETURN', -1), label('HOT WATER', 1)]
// Follow the actual 24-sided pipe. A tangent plane will float at
// both edges, especially when seen from the service door.
function mark(k: Kit, x: number, y: number, z: number, r: number, title: number) {
  const steps = r > 0.15 ? 1 : 2
  const band = new T.PlaneGeometry(0.448, 1, 1, 2 * steps)
  const p = band.getAttribute('position')
  for (let j = 0; j < p.count; j++) {
    const a = (p.getY(j) * steps * pi) / 6
    p.setXYZ(j, p.getX(j), (r + 0.0021) * Math.sin(a), (r + 0.0021) * Math.cos(a))
  }
  band.computeVertexNormals()
  k.wrap(tags[title], band, [x, y, z], [1, 1, 1], 0xe2dbcb)
  band.dispose()
}

// A packed sleeve seals the wall. The wall side of each sleeve is
// entirely covered, including the end of the curved tube.
function sleeve(k: Kit, r: number, margin = 0.047) {
  const { cyl, shade } = k,
    t = r + margin
  shade([0, 0, 0.0008], t * 2.16, t * 2.16, 0.034, 0.7, X, 1)
  cyl([0, 0, 0.01], t, 0.024, 0x443e34, 7, dirZ, t + 0.004, 16)
  cyl([0, 0, 0.023], r + 0.026, 0.011, tar, 6, dirZ, r + 0.026, 16)
  cyl([0, 0, 0.044], r + 0.016, 0.042, bare, 7, dirZ, r + 0.024, 20)
  for (const s of [-1, 1]) cyl([s * (t - 0.011), 0, 0.023], 0.008, 0.016, 0x83765e, 1, dirZ, 0.009, 6)
}

function turnIn(k: Kit, side: number, end: number, y: number, z: number, r: number, color: number) {
  const arc = Array.from({ length: 10 }, (_, j): V => [
    side * (end + z * Math.sin((j * pi) / 18)),
    y,
    z * Math.cos((j * pi) / 18),
  ])
  // Keep the first tangent inside its retaining bead.
  k.pipe(arc, r, color, 75, 12, 20)
  k.cyl(arc[0], r + 0.009, 0.032, iron, 7, dirX, r + 0.009, 20)
  k.at(arc[9], 0, () => sleeve(k, r))
}

// A pair of cast rings, a dark gasket line, a weld and the protruding
// hex heads. Hide the pipe end behind the bore instead of adding caps.
function union(k: Kit, x: number, y: number, z: number, r: number, main: boolean, coat: number) {
  const { at, lathe, cyl } = k
  const t = main ? 0.051 : 0.018
  at([x, y, z], 0, () => {
    const outside = r + t
    if (!main) {
      lathe(
        X,
        [
          [r - 0.004, -0.069],
          [r + 0.004, -0.058],
          [outside, -0.046],
          [outside, 0.042],
          [r + 0.008, 0.05],
          [r + 0.004, 0.067],
          [r - 0.004, 0.071],
        ],
        iron,
        7,
        dirX,
        14
      )
      cyl([0.022, 0, 0], outside + 0.002, 0.009, tar, 6, dirX, outside + 0.002, 14)
      return
    }
    const profile: [number, number][] = [
      [r - 0.004, 0.005],
      [outside - 0.004, 0.005],
      [outside, 0.011],
      [outside, 0.036],
      [outside - 0.004, 0.042],
      [r + 0.019, 0.042],
      [r + 0.005, 0.062],
      [r + 0.004, 0.074],
      [r - 0.003, 0.08],
    ]
    cyl(X, outside - 0.009, 0.015, tar, 6, dirX, outside - 0.009, 20)
    for (const s of [-1, 1]) {
      lathe(X, profile, coat, 72, [0, 0, (pi / 2) * s], 24)
      cyl([s * 0.079, 0, 0], r + 0.0036, 0.009, rust, 7, dirX, r + 0.0036, 24)
    }
    for (let j = 0; j < 8; j++) {
      const a = pi * (j + 0.5) * 0.25,
        d = r + 0.032
      if (Math.cos(a) < -0.63) continue
      const u = d * Math.sin(a),
        v = d * Math.cos(a)
      cyl([0, u, v], 0.013, 0.105, 0x483e36, 7, dirX, 0.013, 6)
      cyl([0.05, u, v], 0.012, 0.017, 0x887860, 1, dirX, 0.012, 6)
      cyl([0.061, u, v], 0.007, 0.007, iron, 7, dirX, 0.007, 8)
    }
  })
}

// The bend is cast in two halves. The parting ridge runs between the
// sockets. Opposed bolt pads hold each split coupling; on the small
// returns the socket is a threaded ferrule instead.
export function cornerMains(k: Kit, item: SetPiece) {
  const [sx, sz, main, branch] = item.tag.split(',').map(Number)
  const { at, pipe, cyl, lathe, box } = k
  for (const [i, y] of heights.entries()) {
    const a = i === 1 && main ? 0.207 : sizes[i]
    const b = i === 1 && branch ? 0.207 : sizes[i]
    const r = Math.min(a, b),
      large = i === 1
    const paint = large ? (main ? 0x507363 : 0x804c38) : topCoat[i]
    const curve = Array.from({ length: 11 }, (_, j): V => [
      sx * (a + 0.104) * Math.cos((pi * j) / 20),
      y,
      sz * (b + 0.104) * Math.sin((pi * j) / 20),
    ])
    pipe(curve, r, paint, 75, 18, large ? 28 : 16)
    if (large) {
      // A narrow casting seam rather than a band of painted-on rust.
      const ridge = curve.map(([x, _, z]): V => [x, y + r - 0.0016, z])
      pipe(ridge, 0.0053, main ? 0x516353 : 0x704432, 72, 18, 6)
    }
    for (const end of [0, 1]) {
      at(curve[end * 10], end ? pi / 2 : 0, () => {
        if (!large) {
          const t = r + 0.016
          lathe(
            X,
            [
              [r - 0.003, -0.043],
              [t - 0.004, -0.039],
              [t, -0.034],
              [t, -0.027],
              [t - 0.005, -0.022],
              [t - 0.005, 0.024],
              [t, 0.028],
              [t, 0.036],
              [r - 0.003, 0.044],
            ],
            iron,
            72,
            dirZ,
            14
          )
          return
        }
        const t = r + 0.027
        cyl(X, t - 0.013, 0.103, tar, 6, dirZ, t - 0.013, 24)
        lathe(
          X,
          [
            [r + 0.006, -0.048],
            [t - 0.005, -0.044],
            [t, -0.037],
            [t, -0.028],
            [t - 0.005, -0.024],
            [t - 0.005, 0.023],
            [t, 0.027],
            [t, 0.038],
            [t - 0.005, 0.044],
            [r + 0.006, 0.048],
          ],
          0x513d33,
          76,
          dirZ,
          24
        )
        for (const s of [-1, 1]) {
          // Pads sit to either side of the split. The bolt is visibly
          // threaded into a nut; the opposite side has a plain head.
          for (const d of [-1, 1]) box([d * 0.019, s * (t + 0.008), 0], [0.033, 0.058, 0.054], 0x523f32, 76)
          const h = s * (t + 0.016)
          cyl([0, h, 0], 0.009, 0.126, iron, 7, dirX, 0.009, 9)
          for (const d of [-1, 1]) {
            cyl([d * 0.039, h, 0], 0.018, 0.005, 0x7b6c59, 1, dirX, 0.018, 12)
            cyl([d * 0.05, h, 0], 0.015, 0.019, 0x80654a, 1, dirX, 0.015, 6)
          }
        }
      })
    }
  }
}

export function wallMains(k: Kit, item: SetPiece) {
  const { cyl, at, box, rod } = k
  const { p, r: yaw, tag, size: s } = item,
    half = s / 2
  const main = tag === 'main',
    feed = tag === 'feed',
    returnWall = p[0] === 56.58
  const pump = p[0] === 39.14
  const thickness = sizes.map((r, i) => (main && i === 1 ? 0.207 : r))
  const coat = topCoat.map((c, i) => (i !== 1 ? c : main ? 0x56776b : feed ? 0x874a3a : c))
  k.receive([0, 1.286, 0.00051], s - 0.02, 2.492, X, 43, 0.695, 0.609, 0.213)
  for (const [i, y] of heights.entries()) {
    const r = thickness[i],
      z = r + 0.104,
      c = coat[i]
    const reduced = i === 1 && p[0] === 51.6 && main
    const inset = returnWall ? z + 0.134 : 0
    const left = -half + inset + (reduced ? 0.177 : 0),
      right = half - inset
    cyl([(left + right) * 0.5, y, z], r, right - left, c, 72, dirX, r, 24)
    if (reduced) {
      // This corner changes bore. A reducer occupies the last 177 mm
      // of the straight run, leaving the entire elbow at the small bore.
      cyl([left - 0.0885, y, z], 0.14, 0.177, c, 72, dirX, r, 24)
      cyl([left, y, z], r + 0.008, 0.024, iron, 7, dirX, r + 0.008, 24)
    }
    for (const d of [-1, 1]) {
      const x = p[0] + Math.round(Math.cos(yaw)) * d * half
      const w = p[2] - Math.round(Math.sin(yaw)) * d * half
      if (returnWall) turnIn(k, d, half - inset, y, z, r, c)
      else if (x < 32.121 || w <= 5.321 || w > 25.999) at([half * d, y, z], (-d * pi) / 2, () => sleeve(k, r))
    }
    for (let x = -half + 0.319 + i * 0.22; x < right - 0.139; x += pitch) {
      if (x < left + 0.176 || (feed && Math.abs(x - 0.071) < 0.329)) continue
      if (pump && i === 1 && (Math.abs(x - 2.74) < 0.444 || Math.abs(x + 1.225) < 0.493)) continue
      union(k, x, y, z, r, i === 1, c)
    }
    if (i === 1) {
      // The same main turns the corner. Avoid repeating a stencil on
      // every length, and leave the test take-offs and gauge faces clear.
      if (pump) mark(k, 3.71, y, z, r, 0)
      if (returnWall) mark(k, -4.254, y, z, r, 2)
      if (p[0] === 44.4 && p[2] > 17) mark(k, -2.214, y, z, r, 2)
      if (p[0] === 48 && p[2] < 14) mark(k, 1.217, y, z, r, 1)
      if (p[0] === 51.6 && p[2] < 14) mark(k, 1.311, y, z, r, 1)
    }
  }
  for (let station = -half + 1.04; station < half - (returnWall ? 0.56 : 0.136); station += pitch) {
    let x = feed && Math.abs(station - 0.071) < 0.324 ? station + 0.517 : station
    if (pump && Math.abs(x - 2.74) < 0.47) x -= 0.56
    // Slotted upright, cross arms, a strap over each pipe and anchor
    // bolts at the toe and head. The brace lands on the upright.
    box([x, 1.324, 0.05], [0.098, 2.44, 0.098], iron, 7)
    box([x, 1.324, 0.1], [0.044, 2.443, 0.006], 0x383831, 7)
    for (const y of [0.172, 2.477]) cyl([x, y, 0.11], 0.023, 0.046, bare, 1, dirZ, 0.022, 6)
    for (const [i, y] of heights.entries()) {
      const r = thickness[i],
        z = r + 0.104,
        depth = z + r + 0.048
      const saddle = y - r - 0.009
      box([x, saddle - 0.023, depth * 0.5], [0.071, 0.046, depth], bare, 7)
      cyl([x, y, z], r + 0.012, 0.047, 0x4a453c, 7, dirX, r + 0.012, 20)
      cyl([x, saddle - 0.021, z + r + 0.024], 0.013, 0.082, 0x97856b, 1, X, 0.013, 6)
      if (i === 1) rod([x, saddle - 0.028, z + 0.079], [x, saddle - 0.251, 0.078], 0.019, iron, 7, 0.019, 7)
    }
  }
}

// Height datum 2.72 m. The trunk and ceiling are existing architectural
// surfaces. Transverse headers end over the aisle and rise into the slab.
export function ceilingRuns(k: Kit, item: SetPiece) {
  const { at, box, rod, cyl, pipe, shade } = k
  const half = item.size / 2,
    transverse = item.r === 0,
    C = 0.32
  const rise = (d: number) => transverse && (d === 1 || item.p[0] > 40)
  const left = -half + (rise(-1) ? 0.396 : 0),
    right = half - (rise(1) ? 0.396 : 0)
  const runs = [
    [-0.873, 0.106, 0x706b5c],
    [-0.615, 0.071, 0x827967],
    [0.53, 0.071, 0x959389],
    [0.735, 0.071, 0x8d493d],
  ]
  const count = Math.ceil((item.size - 1.31) / 3)
  const stations = Array.from({ length: count + 1 }, (_, i) => (0.701 - half) * (1 - (2 * i) / count))
  for (const [z, r, color] of runs) {
    const y = 0.037
    cyl([(left + right) * 0.5, y, z], r, right - left, color, 72, dirX, r, 18)
    for (const d of [-1, 1]) {
      if (!rise(d)) {
        at([d * half, y, z], (-d * pi) / 2, () => sleeve(k, r, 0.026))
        continue
      }
      const a = d > 0 ? right : left,
        R = 0.199
      const path = Array.from({ length: 9 }, (_, j): V => [
        a + d * R * Math.sin((j * pi) / 16),
        y + R * (1 - Math.cos((j * pi) / 16)),
        z,
      ])
      path.push([a + d * R, C + 0.018, z])
      pipe(path, r, color, 72, 12, 16)
      cyl([a, y, z], r + 0.008, 0.038, bare, 7, dirX, r + 0.008, 20)
      cyl([a + d * R, C - 0.012, z], r + 0.016, 0.049, iron, 7, X, r + 0.017, 18)
      cyl([a + d * R, C - 0.008, z], r + 0.025, 0.018, bare, 1, X, r + 0.025, 18)
      shade([a + d * R, C - 0.001, z], r * 2 + 0.082, r * 2 + 0.082, 0.025, 0.592, dirZ, 1)
    }
  }
  for (const d of [-1, 1]) {
    const x = d * (half - 0.029)
    box([x, 0.201, 0], [0.068, 0.233, 0.551], 0x504a40, 7)
    if (rise(d)) {
      // Folded end plate on the return-air plenum.
      const end = d * (half + 0.007)
      box([end, 0.208, 0], [0.014, 0.214, 0.528], 0x888779, 1)
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          cyl([end + d * 0.011, 0.208 + 0.076 * a, 0.227 * b], 0.009, 0.015, bare, 1, dirX, 0.009, 6)
    }
  }
  for (const [i, x] of stations.entries()) {
    // Two threaded drops through the cross channel and jam nuts below.
    box([x, -0.089, 0], [0.055, 0.031, 2.137], bare, 1)
    box([x, 0.196, 0], [0.034, 0.226, 0.555], 0x6c695d, 7)
    for (const d of [-1, 1]) {
      rod([x, -0.141, d * 1.022], [x, C, d * 1.022], 0.011, 0x565448, 1, 0.011, 8)
      cyl([x, -0.116, d * 1.022], 0.02, 0.025, bare, 1, X, 0.021, 6)
      cyl([x, C - 0.016, d * 1.022], 0.041, 0.034, iron, 7, X, 0.048, 10)
    }
    for (const [z, r] of runs) {
      cyl([x, 0.037, z], r + 0.009, 0.04, iron, 7, dirX, r + 0.009, 18)
      if (r < 0.1) box([x, -0.061, z], [0.038, 0.044, 0.062], 0x5a594d, 7)
    }
    if (i === 0 || i === count) {
      const d = i ? 1 : -1
      box([x, -0.021, 0.891], [0.141, 0.107, 0.147], 0x686455, 72)
      box([x, -0.079, 0.891], [0.156, 0.014, 0.157], 0x40453e, 7)
      for (let j = 0; j < 2; j++) {
        const z = 0.862 + 0.059 * j
        cyl([x - d * 0.07, -0.035, z], 0.023, 0.051, iron, 1, dirX, 0.026, 6)
        rod([x, 0.003, z], [x, C, z], 0.019, black, 6)
        cyl([x, C - 0.018, z], 0.029, 0.04, bare, 1)
      }
    } else box([x, -0.06, 0.891], [0.047, 0.028, 0.12], 0x433f36, 7)
    if (!i) continue
    const start = stations[i - 1],
      span = x - start
    for (let j = 0; j < 2; j++) {
      const sag = (transverse ? 0.069 : 0.141) + 0.017 * Math.cos(i * 23) + 0.027 * j
      const z = 0.862 + 0.059 * j
      const nodes = Array.from({ length: 5 }, (_, a): V => {
        const u = a / 4
        return [start + u * span, -0.034 - 4 * u * (1 - u) * sag, z + 0.006 * Math.sin(Math.PI * u)]
      })
      pipe(nodes, 0.013, 0x282720, 6, 13, 7)
    }
  }
}

// Tie the lamp drops to the underside of the duct in 02. Outboard
// drops would pass through both the return and the supply.
export function suspension(k: Kit, item: SetPiece) {
  const { box, cyl, rod } = k
  const [x, h, z] = item.p
  if (h === 2.48) {
    const offset = item.r ? z - (x < 40 ? 13.34 : 15.52) : (x < 50 ? 42.62 : 54.06) - x
    for (const d of [-1, 1]) {
      const p = offset + 0.177 * d
      box([p, 0.109, 0], [0.067, 0.024, 0.082], bare, 1)
      cyl([p, 0.22, 0], 0.009, 0.227, bare, 1, X, 0.009, 8)
      cyl([p, 0.331, 0], 0.031, 0.019, iron, 7, X, 0.032, 8)
    }
    k.pipe(
      [
        [offset - 0.11, 0.09, 0.017],
        [offset - 0.072, 0.18, 0.064],
        [offset - 0.048, 0.234, 0.055],
        [offset - 0.043, 0.343, 0.053],
      ],
      0.009,
      black,
      6,
      7,
      6
    )
    cyl([offset - 0.043, 0.322, 0.053], 0.018, 0.039, bare, 7)
  } else if (z <= 5 && (h >= 3 || z < -30)) {
    const mount = (z < -30 ? 2.92 : 3.56) - h
    for (const d of [-1, 1]) {
      rod([d * 0.593, 0.08, 0], [d * 0.593, mount, 0], 0.0091, black, 1)
      box([d * 0.593, mount - 0.012, 0], [0.086, 0.025, 0.06], bare, 7)
    }
  }
}
