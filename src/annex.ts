import { stalls, bayCentre, plantLights, feeds } from './fixtures.ts'
import { JOIN, CZ, PORT } from './galleria/plan.ts'
import { ductRuns, well, ramp } from './levels.ts'
import { archive } from './archive.ts'
import { towers } from './towers.ts'
import { M, type AABB, type Axis, type Opening, type V } from './plan.ts'

// A second wing shares the original drawing's metre grid. Every passage except
// the elevator is a physical opening. Z increases towards the south.
export type Draught = {
  flat: (a: number, b: number, c: number, d: number, y?: number, m?: number, up?: number, power?: V) => void
  roof: (a: number, b: number, c: number, d: number, y: number, m?: number) => void
  side: (
    d: Axis,
    t: number,
    a: number,
    b: number,
    y: number,
    h: number,
    s: number,
    m: number,
    hole?: number,
    power?: V
  ) => void
  block: (
    d: Axis,
    t: number,
    a: number,
    b: number,
    y: number,
    h: number,
    w: number,
    m: number,
    collide?: boolean,
    caps?: boolean,
    top?: boolean
  ) => void
  arch: (
    d: Axis,
    t: number,
    a: number,
    b: number,
    y: number,
    h: number,
    w: number,
    m: number,
    opens?: Opening[],
    caps?: boolean,
    other?: number
  ) => void
  fixture: (kind: string, p: V, r?: number, k?: number, tag?: string) => void
  light: (x: number, z: number, h: number, c?: V, sx?: number, sz?: number) => void
  basin: (a: number, b: number, c: number, d: number, depth?: number) => void
  stairs: (a: number, b: number, z: number, dir: number, n: number, run: number, rise: number) => void
  steps: [...AABB, number][]
  walls: AABB[]
}
export const LOBBY = 35.32,
  MOON = -43.32
export const carBounds = (z: number): AABB => [32.94, 35.64, z - 1.35, z + 1.35]
export const VALVE = [39.78, 1.26, 17.73] as const
export const PUMP = [40.28, 0, 22.26] as const
export const CONTROL = [40.05, 0, 19.78] as const
export const COUNTER = [23.56, 1.11, 35.39] as const
export const BIRTHDAY = [-1.44, 0.956, 36.14] as const
const pi = Math.PI
export function buildAnnex({
  flat,
  roof,
  side,
  block,
  arch,
  light,
  basin,
  stairs,
  fixture,
  steps,
  walls,
}: Draught) {
  const barrier = (d: Axis, t: number, a: number, b: number, h: number, s: number, m: number, y = 0) => {
    side(d, t, a, b, y, h, s, m)
    const w = t - s * 0.23
    walls.push(d === 'x' ? [a, b, Math.min(w, t), Math.max(w, t)] : [Math.min(w, t), Math.max(w, t), a, b])
  }
  const partition = (
    d: Axis,
    t: number,
    a: number,
    b: number,
    h: number,
    m: number,
    holes: Opening[],
    other = m
  ) => {
    arch(d, t, a, b, 0, h, 0.32, m, holes, false, other)
    for (const [q, w] of holes) {
      const range: AABB =
        d === 'x' ? [q - w / 2, q + w / 2, t - 0.16, t + 0.16] : [t - 0.16, t + 0.16, q - w / 2, q + w / 2]
      flat(...range, 0, m === M.masonry || m === M.cement ? M.tarmac : m === M.passage ? M.vinyl : M.velvet)
    }
  }
  function slab(x0: number, x1: number, z0: number, z1: number, h: number, m: number, ceiling: number) {
    flat(x0, x1, z0, z1, 0, m)
    roof(x0, x1, z0, z1, h, ceiling)
  }
  function strip(x: number, z: number, h: number, c: V, long = false) {
    const span = 1.43,
      depth = 0.163
    light(x, z, h, c, long ? depth : span, long ? span : depth)
    fixture('batten', [x, h, z], long ? pi * 0.5 : 0)
  }
  // B1. Vertical pairs of stall lanes, with one shutter left a hand span open.
  const H = 3.56
  flat(32.12, 62.12, -30, 5, 0, M.tarmac)
  roof(32.12, 62.12, -30, well[2], H, M.cement)
  roof(32.12, well[0], well[2], well[3], H, M.cement)
  roof(well[1], 62.12, well[2], well[3], H, M.cement)
  roof(32.12, 62.12, well[3], 5, H, M.cement)
  archive({ flat, roof, side, block, arch, light, basin, stairs, fixture, steps, walls })
  // Leave the historical bake chart intact. geometry.ts clips the three
  // returns in metric coordinates around the new B1 pedestrian passage.
  side('z', JOIN, -30, 5, 0, H, -1, M.cement)
  walls.push([JOIN, JOIN + 0.23, -30, CZ - PORT], [JOIN, JOIN + 0.23, CZ + PORT, 5])
  partition(
    'x',
    5.16,
    32.12,
    56.74,
    H,
    M.cement,
    [
      [42.62, 2.48, 2.37],
      [53.38, 2.36, 2.37],
    ],
    M.masonry
  )
  partition('x', 5.16, 56.74, 62.12, H, M.cement, [[58.62, 2.14, 2.36]], M.passage)
  // Ceiling beams span the full room. Keep them clear of the suspended lights.
  for (let j = 0; j < 5; j++) {
    const z = -26.7 + 7.08 * j
    if (j === 2) {
      block('x', z, 32.12, ramp[0] - 0.15, 2.98, H, 0.575, M.cement, false)
      block('x', z, ramp[1] + 0.15, 62.12, 2.98, H, 0.575, M.cement, false)
    } else block('x', z, 32.12, 62.12, 2.98, H, 0.575, M.cement, false, false)
    for (let i = 0; i < 4; i++) {
      const x = 36.64 + i * 7.04
      block('x', z, x - 0.387, x + 0.387, 0, 2.985, 0.808, M.pier, true, true, false)
      fixture('pier', [x, 0, z], 0, 1, String.fromCharCode(65 + i) + ' ' + (j + 1))
    }
  }
  // 3.52 m stalls, two banks at each aisle. The loading ramp and the
  // aisle leading to the archive never get a wheel stop across them.
  for (const [, lane, offsets] of stalls) for (const i of offsets) fixture('stop', [bayCentre(i), 0, lane])
  // Intersecting service wall, ramp screen and a blind corner.
  block('z', 43.68, -19.62, -12.54, 0, H, 0.35, M.cement, true, true, false)
  block('x', -5.46, 50.72, 57.76, 0, H, 0.34, M.cement, true, true, false)
  block('z', 57.76, -26.7, -19.62, 0, H, 0.345, M.cement, true, true, false)
  block('x', -26.7, 36.64, 43.68, 0, H, 0.345, M.cement, true, true, false)
  const cool: V = [14.6, 21, 25.4],
    sick: V = [14, 20.4, 16.3],
    amber: V = [29, 11.7, 4.5]
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 5; i++) {
      const x = 34.28 + 6.52 * i,
        z = j === 4 ? 3.53 : -23.16 + 7.08 * j
      if (
        (j === 4 && i !== 1 && i !== 4) ||
        (j === 3 && i === 3) ||
        (j === 1 && (i === 3 || i === 1)) ||
        (j === 2 && i === 0) ||
        (j === 0 && i === 2)
      )
        continue
      strip(
        x,
        z,
        j === 4 ? 3.23 : 3.31,
        (i === 4 && j === 2) || (i === 1 && j === 3) ? amber : (j * 5 + i) % 3 ? sick : cool,
        true
      )
    }
  for (const id of ['desk', 'bay', 'bank'] as const) fixture('fixed-camera', [...feeds[id].lens], 0, 1, id)
  for (const [x, z, rot] of [
    [40.45, -29.99, 0],
    [53.51, -29.99, 0],
    [62.11, -15.64, -pi / 2],
  ]) {
    fixture('shutter', [x, 0, z], rot)
    if (rot === 0) side('x', z + 0.11, x - 2.39, x + 2.39, 0.014, 0.182, 1, M.opal, 0, [0.69, 1.73, 3.4])
    else side('z', x - 0.11, z - 2.39, z + 2.39, 0.014, 0.128, -1, M.opal, 0, [4.9, 4.5, 2.89])
  }
  for (const x of ductRuns) fixture('duct', [x, 2.802, -12.5], 0, 35)
  for (const z of [-23.12, -8.92, -1.32])
    fixture(
      'way',
      [z === -1.32 ? 42.62 : 47.16, 2.497, z],
      0,
      1,
      z === -23.12 ? 'P    B1' : z === -8.92 ? '←  03' : '02    ↑'
    )
  for (const [x, z] of [
    [38.31, -18.44],
    [38.89, -17.55],
    [41.12, -27.5],
    [53.94, -24.86],
    [54.57, -24.31],
    [45.86, -1.24],
    [59.01, -14.83],
  ]) {
    fixture('cone', [x, 0, z], x * 3.8)
    walls.push([x - 0.138, x + 0.138, z - 0.138, z + 0.138])
  }
  for (const [x, z, r, label] of [
    [31.8, -2.41, -pi / 2, 'B1'],
    [31.8, -23.86, -pi / 2, 'B1'],
    [31.8, 11.89, -pi / 2, '02'],
    [28.72, 26, pi, '05'],
    [-5.03, 26, pi, 'FUN'],
  ] as const)
    fixture('plaque', [x, 1.592, z], r, 1, label)
  for (const [x, z, yaw, text] of [
    [32.12, -2.42, pi / 2, '03'],
    [32.12, -23.91, pi / 2, '03'],
    [44.44, 5, pi, '02'],
    [56.96, 5, pi, '!'],
    [51.68, 5, pi, '02'],
  ] as const)
    fixture('plaque', [x, 1.48, z], yaw, 1, text)
  // 02. Pipe chases alongside a pump room. Closed housings are solid to the
  // walking capsule and occlude both direct and scattered light.
  const ph = 3.04
  slab(32.12, 56.58, 5.32, 26, ph, M.tarmac, M.cement)
  const housing = (a: number, b: number, c: number, d: number, m: number) => {
    side('x', c, a, b, 0, ph, -1, m)
    side('x', d, a, b, 0, ph, 1, m)
    side('z', a, c, d, 0, ph, -1, m)
    side('z', b, c, d, 0, ph, 1, m)
    walls.push([a, b, c, d])
  }
  housing(32.12, 40.84, 5.32, 11.74, M.masonry)
  housing(32.12, 39.14, 14.94, 26, M.masonry)
  housing(44.4, 51.6, 5.32, 13.67, M.masonry)
  housing(44.4, 51.6, 17.38, 26, M.masonry)
  partition('x', 26.16, 32.12, 50.26, ph + 0.12, M.masonry, [[42.62, 2.15, 2.37]], M.brocade)
  barrier('x', 26, 50.26, 56.58, ph, -1, M.masonry)
  partition(
    'z',
    56.74,
    5.32,
    26,
    3.13,
    M.masonry,
    [
      [8.09, 1.93, 2.34],
      [22.15, 1.84, 2.34],
    ],
    M.passage
  )
  // Pipework has a separate surface and a walkable margin along each run.
  for (const [x, z, yaw, span, kind] of [
    [44.4, 9.495, -pi / 2, 8.35, 'feed'],
    [44.4, 21.69, -pi / 2, 8.62, 'feed'],
    [40.84, 8.53, pi / 2, 6.42, 'rust'],
    [39.14, 20.47, pi / 2, 11.06, 'main'],
    [51.6, 9.495, pi / 2, 8.35, 'main'],
    [51.6, 21.69, pi / 2, 8.62, 'rust'],
    [56.58, 15.1, -pi / 2, 11.8, 'feed'],
    [48, 13.67, 0, 7.2, 'rust'],
    [48, 17.38, pi, 7.2, 'feed'],
    [36.48, 11.74, 0, 8.72, 'feed'],
    [35.63, 14.94, pi, 7.02, 'main'],
  ] as const) {
    fixture('pipes', [x, 0, z], yaw, span, kind)
    const w = kind === 'main' ? 0.59 : 0.44
    const a = x + Math.round(Math.sin(yaw)) * w,
      b = z + Math.round(Math.cos(yaw)) * w
    walls.push(
      yaw % pi
        ? [Math.min(a, x), Math.max(a, x), z - span / 2, z + span / 2]
        : [x - span / 2, x + span / 2, Math.min(b, z), Math.max(b, z)]
    )
  }
  // Pair the horizontal return lines around the actual outside corners.
  for (const [x, z, sx, sz, a, b] of [
    [44.4, 13.67, -1, 1, 0, 0],
    [44.4, 17.38, -1, -1, 0, 0],
    [51.6, 13.67, 1, 1, 1, 0],
    [51.6, 17.38, 1, -1, 0, 0],
    [40.84, 11.74, 1, 1, 0, 0],
    [39.14, 14.94, 1, -1, 1, 1],
  ]) {
    fixture('elbows', [x, 0, z], 0, 1, [sx, sz, a, b].join(','))
    const u = x + sx * (a ? 0.463 : 0.358),
      v = z + sz * (b ? 0.463 : 0.358)
    walls.push([Math.min(x, u), Math.max(x, u), Math.min(z, v), Math.max(z, v)])
  }
  for (const [x, z, yaw, span] of [
    [42.62, 15.66, pi / 2, 20.68],
    [54.06, 15.66, pi / 2, 20.68],
    [48, 15.52, 0, 7.2],
    [36.48, 13.34, 0, 8.72],
  ]) {
    fixture('overhead', [x, 2.72, z], yaw, span)
    block(
      yaw ? 'z' : 'x',
      yaw ? x : z,
      (yaw ? z : x) - span / 2,
      (yaw ? z : x) + span / 2,
      2.82,
      3.04,
      0.53,
      M.iron,
      false,
      false
    )
  }
  const tungsten: V = [32, 17.5, 7.6],
    green: V = [13.1, 25.2, 21.8]
  for (const [x, z, kind] of plantLights) {
    strip(x, z, 2.48, kind === 0 ? green : kind === 1 ? tungsten : [27, 8.76, 2.64], x < 40 || x === 48.66)
  }
  fixture('valve', [...VALVE], pi / 2)
  walls.push([39.67, 39.953, 17.416, 18.139])
  fixture('pump', [...PUMP], pi / 2)
  walls.push([39.69, 40.99, 21.27, 23.25])
  fixture('panel', [...CONTROL], pi / 2)
  walls.push([39.7, 40.372, 19.257, 20.303])
  fixture('plaque', [32.12, 2.59, 13.34], pi / 2, 0.68, '03')
  fixture('plaque', [41.03, 1.52, 26], pi, 1, '05')
  fixture('plaque', [56.58, 1.58, 6.72], -pi / 2, 1, '!')

  // Evacuation route. The two transverse links are separate fire doors.
  const eh = 3.13
  slab(56.9, 60.34, 5.32, 44.32, eh, M.vinyl, M.vault)
  barrier('z', 60.34, 5.32, 44.32, eh, -1, M.passage)
  barrier('x', 44.32, 56.9, 60.34, eh, -1, M.passage)
  partition('z', 56.74, 26, 44.32, eh, M.passage, [
    [28.0, 2.2, 2.36],
    [42.6, 2.2, 2.36],
  ])
  for (const z of [28, 42.6]) {
    slab(50.42, 56.58, z - 1.68, z + 1.68, 2.79, M.vinyl, M.vault)
    barrier('x', z - 1.68, 50.42, 56.58, 2.79, 1, M.passage)
    barrier('x', z + 1.68, 50.42, 56.58, 2.79, -1, M.passage)
    strip(53.59, z, 2.78, [15.22, 21.77, 22.1])
    fixture('fire', [56.906, 0, z], pi / 2)
  }
  for (let j = 0; j < 10; j++) {
    const z = 7.21 + 3.91 * j
    // Emergency fittings on two circuits. A single service tube has
    // survived opposite E-04, with weaker batteries on either side.
    const light: V =
      j === 0 || j === 9
        ? [27.85, 8.822, 4.94]
        : j === 3
          ? [5.48, 7.894, 9.12]
          : j === 2 || j === 5 || j === 8
            ? [9.68, 1.36, 0.78]
            : j === 6
              ? [13.81, 1.89, 0.93]
              : [26.55, 1.584, 1.019]
    strip(58.62, z, eh, light)
    fixture('redDoor', [60.325, 0, z], -pi / 2, 1, 'E-' + String(j + 1).padStart(2, '0'))
    if (j % 3 === 1) fixture('exitBox', [58.62, 2.517, z + 0.8], 0)
  }
  fixture('fire', [58.62, 0, 5.33])
  fixture('endDoor', [58.62, 0, 44.306], pi)
  for (const z of [8.09, 22.15]) fixture('fire', [56.906, 0, z], pi / 2, 0.88)
  // West of the emergency route, two companion corridors open into a
  // double-height lobby. The lift behind the eastern wall serves both levels.
  const hh = 3.16,
    at = 9.78,
    far = 50.1
  partition(
    'z',
    50.26,
    26.32,
    44.32,
    hh,
    M.brocade,
    [
      [28, 2.07, 2.35],
      [42.6, 2.07, 2.35],
    ],
    M.passage
  )
  barrier('x', 44.32, at, far, hh, -1, M.brocade)
  for (const z of [28, 42.6]) {
    const end = z > 35 ? 44.32 : 29.62
    const begin = z > 35 ? 41.02 : 26.32
    flat(at, far, begin, end, 0, M.velvet)
    roof(at, far, begin, end, hh, M.vault)
    for (let i = 0; i < 9; i++) {
      const x = 11.78 + i * 4.54
      if (i === 3 || i === 4) continue
      flat(
        x - 0.296,
        x + 0.296,
        z - 0.296,
        z + 0.296,
        hh - 0.214,
        M.indirect,
        -1,
        i === 5 || (i === 2 && z < 35) ? [3.367, 2.316, 1.125] : [10.53, 6.81, 3.259]
      )
      fixture('ceilingLamp', [x, hh, z], 0, i === 5 || (i === 2 && z < 35) ? 0.31 : 1)
    }
  }
  // The two shafts occupy the sealed blocks behind the original guest rooms.
  // Each has a back wall, and genuine doorways through to the corridors.
  for (const [x1, x2, holes, other] of [
    [at, 21.12, [15.38], M.facade],
    [32.62, far, [37.46], M.service],
  ] as const) {
    arch(
      'x',
      29.78,
      x1,
      x2,
      0,
      hh,
      0.32,
      M.brocade,
      holes.map((x) => [x, 1.772, 2.438]),
      false,
      other
    )
    for (const x of holes) {
      flat(x - 0.886, x + 0.886, 29.62, 29.94, 0, M.velvet)
      fixture('passDoor', [x, 0, 29.606], pi, 1, x < 21 ? '188' : 'STAIR')
    }
  }
  arch('x', 40.86, at, 21.12, 0, hh, 0.32, M.facade, [[19.06, 1.766, 2.438]], false, M.brocade)
  flat(18.177, 19.943, 40.7, 41.02, 0, M.velvet)
  fixture('passDoor', [19.06, 0, 41.028], 0, 1, '188')
  side('x', 41.02, 32.62, far, 0, hh, 1, M.brocade)
  walls.push([32.62, far, 40.7, 41.02], [32.62, 36.38, 29.94, 30.302], [36.01, 36.38, 29.94, 40.79])
  towers({ flat, roof, side, block, arch, light, basin, stairs, fixture, steps, walls })
  for (let i = 0; i < 11; i++) {
    const x = 11.7 + i * 3.68
    for (let j = 0; j < 4; j++) {
      const z = [26.34, 29.603, 41.038, 44.304][j],
        r = j % 2 ? pi : 0
      if ((j === 1 && (i === 1 || i === 7)) || (j === 2 && i === 2)) continue
      if ((j === 0 && (i === 4 || i === 8)) || (j > 0 && j < 3 && x > 20.24 && x < 33.5)) continue
      fixture('guestDoor', [x, 0, z], r, 1, '5' + ('0' + (i * 4 + j + 1)).slice(-2))
      if (i % 2 === 0 && j !== 3 && x < 47) {
        const sign = j % 2 ? -1 : 1
        const pos = x + sign * 1.13
        if (!(j === 0 && (Math.abs(pos - 27.1) < 1.32 || Math.abs(pos - 42.62) < 1.3))) {
          fixture('sconce', [pos, 1.91, z], r)
          side(
            'x',
            z + sign * 0.153,
            pos - 0.104,
            pos + 0.104,
            1.79,
            2.034,
            sign,
            M.indirect,
            0,
            [18, 10.3, 4.63]
          )
        }
      }
    }
  }
  for (const [x, z, r, tag] of [
    [28.56, 26.32, 0, '03'],
    [41.08, 26.32, 0, '02'],
    [10.34, 44.32, pi, 'FUN'],
    [50.1, 29.327, -pi / 2, '!'],
    [50.1, 41.292, -pi / 2, '!'],
  ] as const)
    fixture('plaque', [x, 1.62, z], r, 0.86, tag)
  const top = 6.86
  slab(21.12, 32.62, 29.62, 41.02, top, M.terrazzo, M.vault)
  barrier('z', 21.12, 29.62, 41.02, top, 1, M.brocade)
  for (const [z, s] of [
    [29.62, 1],
    [41.02, -1],
  ]) {
    side('x', z, 21.12, 32.62, hh, top, s, M.brocade)
    // Blue glass in the sealed transoms.
    for (let i = 0; i < 4; i++) {
      const x = 22.53 + i * 2.89
      side('x', z + s * 0.046, x - 0.92, x + 0.92, 4.1, 6.19, s, M.opal, 0, [0.21, 0.34, 0.55])
      fixture('transom', [x, 4.1, z + 0.06 * s], s > 0 ? 0 : pi)
    }
    for (const x of [22.16, 31.58]) {
      block('x', z + s * 0.86, x - 0.36, x + 0.36, 0, top, 0.72, M.panelling, true, true, false)
      fixture('post', [x, 0, z + s * 0.86], 0, top)
    }
    for (const x of [23.69, 30.04]) {
      flat(
        x - 0.28,
        x + 0.28,
        z - 1.9 * s - 0.28,
        z - 1.9 * s + 0.28,
        hh - 0.214,
        M.indirect,
        -1,
        [15, 9.8, 5.3]
      )
      fixture('ceilingLamp', [x, hh, z - 1.9 * s])
    }
  }
  for (const z of [32.42, 38.22]) {
    fixture('sconce', [32.607, 2.04, z], -pi / 2)
    side('z', 32.46, z - 0.12, z + 0.12, 1.92, 2.162, -1, M.indirect, 0, [25, 14.4, 7.4])
  }
  for (const z of [32.5, 35.32, 38.14]) {
    flat(21.716, 22.364, z - 0.282, z + 0.282, 3.41, M.opal, -1, [18.343, 11.739, 5.125])
    fixture('deskLamp', [22.04, 3.41, z], pi / 2)
  }
  for (let i = 0; i < 10; i++) {
    const ang = pi * i * 0.2,
      x = 26.98 + 1.377 * Math.sin(ang),
      z = 35.32 + 1.377 * Math.cos(ang)
    flat(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 3.98, M.indirect, -1, [16, 10.7, 4.98])
  }
  flat(26.52, 27.44, 34.86, 35.78, 4.827, M.indirect, -1, [8.4, 5, 3.21])
  fixture('chandelier', [26.98, 3.98, 35.32], 0, top)
  // Reception cabinet and counter cast soft contact shadows in the terrazzo.
  block('z', 23.44, 32.49, 38.15, 0, 1.04, 0.761, M.oak)
  block('z', 21.446, 31.97, 38.67, 0, 3.39, 0.65, M.oak)
  const counterBack = 23.44 - 0.761 / 2
  block('z', (22.13 + counterBack) / 2, 32.49, 33.02, 0, 1.04, counterBack - 22.13, M.oak)
  // Keep the staff opening below the hinged return. Both ends used to be
  // closed with a floor-high block, trapping the clerk inside the desk.
  block('z', 22.5295, 37.668, 38.095, 1.026, 1.055, 0.831, M.oak)
  fixture('staff-leaf', [22.5295, 0, 37.882], 0)
  fixture('reception', [23.44, 0, 35.32], pi / 2)
  fixture('bell', [...COUNTER], pi / 2)
  for (const z of [30.32, 40.31]) {
    fixture('pot', [21.57, 0, z])
    walls.push([21.38, 21.78, z - 0.184, z + 0.184])
  }
  fixture('porter-cart', [30.66, 0, 32.98], 0.226)
  walls.push([30.049, 31.271, 32.563, 33.397])
  fixture('case', [30.975, 0, 37.356], 1.318)
  walls.push([30.76, 31.19, 36.992, 37.72])
  // Worn leather waiting bench along the solid wall, clear of the lift.
  fixture('waiting', [32.178, 0, 38.277], -pi / 2)
  walls.push([31.846, 32.483, 37.474, 39.08])
  fixture('linen-cart', [20.882, 0, 26.873], 0.049)
  walls.push([20.204, 21.627, 26.544, 27.208])
  fixture('tea-505', [14.236, 0, 26.691], 0.09)
  walls.push([13.946, 14.526, 26.483, 26.899])
  fixture('room-tray', [25.467, 0, 44.037], -0.084)
  walls.push([25.18, 25.758, 43.835, 44.241])
  // Party room. A curtain runs along a raised dais, with two islands
  // of child-sized furniture and an aisle to either hotel entrance.
  const party = 4.18
  slab(-10, 9.46, 26.32, 44.32, party, M.party, M.ceiling)
  barrier('z', -10, 26.32, 44.32, party, 1, M.candy)
  barrier('x', 44.32, -10, 9.46, party, -1, M.candy)
  partition(
    'z',
    9.62,
    26.32,
    44.32,
    party,
    M.candy,
    [
      [28, 2.12, 2.44],
      [42.6, 2.12, 2.44],
    ],
    M.brocade
  )
  for (const x of [-7.62, -3.99, 0.04, 4.11, 7.64])
    for (const z of [28.72, 33.21, 37.46, 41.81]) {
      if ((x === -3.99 && z === 33.21) || (x === 4.11 && z === 37.46) || (x === 0.04 && z === 41.81)) continue
      light(
        x,
        z,
        party,
        x === -7.62
          ? [5.44, 8.68, 10.02]
          : z > 40
            ? [2.85, 1.99, 1.21]
            : x === 7.64 || (x === 0.04 && z < 36)
              ? [3.711, 3.19, 2.07]
              : [9.81, 8.126, 5.83],
        1.12,
        0.543
      )
    }
  for (const [x, z] of [
    [-4.88, 34.88],
    [3.85, 35.18],
  ]) {
    block('z', x, z - 3.68, z + 3.68, 0, 0.76, 1.52, M.white)
    fixture('partyTable', [x, 0, z], 0, 7.36)
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1]) {
        const askew = (x > 0 && s < 0 && i === 1) || (x < 0 && s > 0 && i === 5)
        const a = x + s * (1.132 + Math.sin(43.47 * i + s + z) * 0.079 + (askew ? 0.384 : 0)),
          b = z + (i - 3) * 0.99 + (askew ? 0.121 : 0)
        if (((i === 3 || i === 4) && s === 1 && x < 0) || (i === 2 && x > 0 && s < 0)) continue
        fixture('chair', [a, 0, b], (-s * pi) / 2 + (askew ? 0.802 : 0.173 * Math.sin(a * 2 + b)), 1, '')
        const pad = askew ? 0.252 : 0.215
        walls.push([a - pad, a + pad, b - pad, b + pad])
      }
  }
  block('z', -1.44, 35.58, 36.7, 0, 0.786, 1.12, M.white)
  fixture('cake', [...BIRTHDAY])
  block('x', 43.16, -5.7, 5.21, 0, 0.453, 2.32, M.oak)
  fixture('dais', [-0.245, 0, 44.31], pi)
  walls.push([-6.264, -5.7, 42.287, 43.093])
  fixture('party', [0, 0, 35.32])
  for (const [x, z] of [
    [-4.09, 29.32],
    [4.44, 41.28],
    [8.1, 35.73],
    [-9.34, 39.48],
  ]) {
    block('x', z, x - 0.275, x + 0.275, 0, party, 0.55, M.candy, true, true, false)
    fixture('partyPost', [x, 0, z])
  }
  for (const x of [-7.4, 6.9])
    for (const z of [28.4, 42.41]) {
      if ((x < 0 && z === 28.4) || (x > 0 && z === 42.41)) continue
      fixture('gifts', [x, 0, z], x < 0 ? 0.5 : -0.37)
      walls.push([x - 0.515, x + 0.515, z - 0.348, z + 0.348])
    }
  fixture('plaque', [-5.066, 1.54, 26.32], 0, 1, '04')
  fixture('plaque', [9.46, 1.54, 29.544], -pi / 2, 0.91, '05')
  fixture('plaque', [9.46, 1.54, 41.01], -pi / 2, 0.91, '05')
  // The lift cars coincide after a pure translation. Movement between the
  // two happens behind shut leaves. Relative position and direction survive.
  function lift(z: number, c: number, d: number, h: number, m: number) {
    arch('z', 32.78, c, d, 0, h, 0.32, m, [[z, 1.702, 2.323]], false, M.lift)
    flat(32.62, 32.94, z - 0.851, z + 0.851, 0, M.lift)
    slab(...carBounds(z), 2.54, M.lift, M.lift)
    barrier('x', z - 1.35, 32.94, 35.64, 2.54, 1, M.lift)
    barrier('x', z + 1.35, 32.94, 35.64, 2.54, -1, M.lift)
    barrier('z', 35.64, z - 1.35, z + 1.35, 2.54, -1, M.lift)
    light(34.29, z, 2.54, [8.136, 7.12, 4.68], 1.458, 1.28)
    fixture('car', [32.62, 0, z], -pi / 2)
  }
  lift(LOBBY, 29.62, 41.02, top, M.brocade)
  // A moonlit natatorium seen through a repeated Roman arcade.
  const mh = 9.14,
    n = -55.96,
    s = -30.68,
    l = 21.34,
    r = 32.62
  lift(MOON, n, s, mh, M.granite)
  barrier('x', s, l, r, mh, -1, M.granite)
  barrier('x', n, l, r, mh, 1, M.granite)
  side('z', l, n, s, 0, mh, 1, M.night, 0, [0.179, 0.328, 0.63])
  walls.push([l - 0.29, l + 0.365, n, s])
  roof(l, r, n, s, mh, M.granite)
  flat(l, r, n, n + 1.44, 0, M.granite)
  flat(l, r, s - 1.44, s, 0, M.granite)
  flat(l, 22.22, n + 1.44, s - 1.44, 0, M.granite)
  flat(30.62, r, n + 1.44, s - 1.44, 0, M.granite)
  basin(22.22, 30.62, n + 1.44, s - 1.44, 0.83)
  stairs(25.28, 28.56, n + 1.44, 1, 5, 0.415, 0.166)
  stairs(25.28, 28.56, s - 1.44, -1, 5, 0.415, 0.166)
  arch(
    'z',
    22.237,
    n,
    s,
    -0.83,
    mh,
    1.14,
    M.granite,
    Array.from({ length: 5 }, (_, i): Opening => [n + 2.528 + 5.056 * i, 3.873, 4.493, true])
  )
  for (let i = 0; i < 4; i++) {
    const z = n + 5.056 * (i + 1)
    block('x', z, 28.471, 29.612, -0.83, mh, 1.183, M.granite, true, true, false)
    block('x', z, 22.743, r, mh - 1.53, mh, 1.06, M.granite, false)
    fixture('cornice', [29.041, 0, z], 0, mh)
  }
  for (const b of [n + 1.97, n + 6.94, s - 1.97, s - 6.94]) {
    side('z', 32.421, b - 0.098, b + 0.098, 1.471, 1.966, -1, M.opal, 0, [26, 9.62, 2.34])
    fixture('lantern', [32.616, 1.71, b], -pi / 2)
    fixture('basinJet', [30.62, -0.475, b], -pi / 2)
    side('z', 30.614, b - 0.32, b + 0.32, -0.56, -0.389, -1, M.opal, 0, [0.86, 6.91, 10.73])
  }
  // A second pair of stair flights connects the landing of the lift to
  // the central opening. Surface, collision, depth and caustics use the
  // identical tread rectangles, including the last submerged riser.
  for (const [edge, sign] of [
    [22.22, 1],
    [30.62, -1],
  ]) {
    const a = MOON - 1.64,
      b = MOON + 1.64
    for (let j = 1; j < 5; j++) {
      const x0 = edge + sign * 0.415 * (j - 1),
        x1 = edge + sign * 0.415 * j
      const l = Math.min(x0, x1),
        r = Math.max(x0, x1),
        y = -j * 0.166
      flat(l, r, a, b, y, M.deck)
      side('z', x1, a, b, y - 0.166, y, sign, M.ceramic)
      side('x', a, l, r, -0.83, y, -1, M.ceramic)
      side('x', b, l, r, -0.83, y, 1, M.ceramic)
      steps.push([l, r, a, b, y])
    }
    fixture('stepRail', [edge, 0, MOON], (-sign * pi) / 2)
    for (const z of [MOON - 1.487, MOON + 1.487])
      walls.push([
        sign > 0 ? edge - 0.288 : edge - 1.881,
        sign > 0 ? edge + 1.881 : edge + 0.288,
        z - 0.029,
        z + 0.029,
      ])
  }
  for (const z of [n + 0.012, s - 0.012]) fixture('moonSeal', [26.92, 2.137, z], z < MOON ? 0 : pi)
  for (let i = 0; i < 5; i++) {
    const z = n + 2.528 + 5.056 * i
    fixture('seaRail', [21.71, 0, z], pi / 2)
    fixture('portal', [22.807, 0, z], pi / 2)
  }
  fixture('tripod', [24.156, 0, -55.135], 0.393)
  walls.push([23.852, 24.496, -55.46, -54.822])
  fixture('badClock', [32.603, 3.281, -43.32], -pi / 2)
  for (const z of [n + 1.44, s - 1.44]) {
    fixture('stepRail', [26.92, 0, z], z < MOON ? pi : 0)
    for (const x of [25.433, 28.407])
      walls.push([x - 0.029, x + 0.029, z < MOON ? z - 0.292 : z - 1.885, z < MOON ? z + 1.885 : z + 0.292])
  }
}
