import { boardSites } from './fixtures.ts'
import { upperWorks } from './architecture.ts'
import { buildAnnex } from './annex.ts'
// Architectural drawing. The baker, render mesh and collision model share one set of dimensions.
export type V = [number, number, number]
export type Axis = 'x' | 'z'
export type Surface = {
  p: V
  u: V
  v: V
  n: V
  m: number
  hole: number
  emit: V
  bend?: [number, number]
  phase: number
  bakeOnly?: boolean
  receiver?: string
  poolStep?: 'run' | 'cheek' | 'landing' | 'mount'
}
export type AABB = [number, number, number, number]
export type Opening = [center: number, width: number, spring: number, round?: boolean]
export const SUN: V = [-0.86, 0.332, 0.461]
export const SEA = -0.115
export const M = {
  tile: 0,
  deck: 1,
  ceramic: 2,
  plaster: 3,
  paper: 4,
  carpet: 5,
  ceiling: 6,
  trim: 7,
  steel: 8,
  lamp: 9,
  sky: 10,
  blue: 11,
  concrete: 12,
  ink: 13,
  white: 14,
  black: 15,
  mint: 16,
  brass: 17,
  grate: 18,
  glass: 19,
  emergency: 20,
  rubber: 21,
  cement: 22,
  tarmac: 23,
  pier: 24,
  masonry: 25,
  iron: 26,
  passage: 27,
  vinyl: 28,
  brocade: 29,
  velvet: 30,
  oak: 31,
  terrazzo: 32,
  candy: 33,
  party: 34,
  granite: 35,
  night: 36,
  opal: 37,
  panelling: 38,
  lift: 39,
  vault: 40,
  gold: 41,
  facade: 42,
  service: 43,
  riser: 44,
  skylit: 45,
  coping: 46,
  conduit: 47,
  weave: 48,
  parchment: 49,
  shelves: 50,
  indirect: 51,
  distemper: 52,
  linoleum: 53,
  ramp: 54,
  bridge: 55,
  compositionTile: 56,
} as const
export const albedo: V[] = [
  [0.665, 0.69, 0.649],
  [0.61, 0.621, 0.562],
  [0.46, 0.706, 0.698],
  [0.67, 0.673, 0.64],
  [0.591, 0.493, 0.256],
  [0.239, 0.196, 0.124],
  [0.664, 0.653, 0.594],
  [0.25, 0.185, 0.102],
  [0.45, 0.47, 0.46],
  [0.75, 0.74, 0.71],
  [0, 0, 0],
  [0.045, 0.119, 0.16],
  [0.37, 0.37, 0.32],
  [0.13, 0.16, 0.165],
  [0.82, 0.825, 0.78],
  [0.036, 0.041, 0.044],
  [0.318, 0.493, 0.433],
  [0.3, 0.19, 0.1],
  [0.13, 0.15, 0.16],
  [0.22, 0.34, 0.32],
  [0.25, 0.37, 0.22],
  [0.111, 0.099, 0.072],
  [0.403, 0.412, 0.391],
  [0.19, 0.2, 0.192],
  [0.53, 0.54, 0.505],
  [0.33, 0.347, 0.331],
  [0.13, 0.129, 0.122],
  [0.575, 0.558, 0.503],
  [0.39, 0.383, 0.35],
  [0.323, 0.236, 0.159],
  [0.24, 0.071, 0.049],
  [0.119, 0.055, 0.028],
  [0.43, 0.375, 0.304],
  [0.712, 0.624, 0.47],
  [0.365, 0.39, 0.35],
  [0.19, 0.205, 0.215],
  [0, 0, 0],
  [0.9, 0.8, 0.6],
  [0.125, 0.06, 0.03],
  [0.22, 0.199, 0.161],
  [0.41, 0.388, 0.33],
  [0.49, 0.33, 0.14],
  [0.587, 0.583, 0.531],
  [0.378, 0.402, 0.386],
  [0.217, 0.231, 0.219],
  [0.531, 0.652, 0.783],
  [0.273, 0.306, 0.264],
  [0.247, 0.28, 0.246],
  [0.15, 0.099, 0.102],
  [0.61, 0.566, 0.399],
  [0.145, 0.077, 0.038],
  [0, 0, 0],
  [0.438, 0.452, 0.379],
  [0.335, 0.323, 0.273],
  [0.25, 0.25, 0.22],
  [0.143, 0.157, 0.144],
  [0.342, 0.346, 0.326],
]
const len = (a: V) => Math.hypot(...a)
const skyColor: V = [2.35, 3.23, 4.45]
// The two returned tube ends and alternate steps take the steel footplates.
export const railSeat = (i: number, count: number) => i === 0 || i === count - 1 || i % 2 === 1
export function buildPlan() {
  const faces: Surface[] = [],
    walls: AABB[] = [],
    water: AABB[] = [],
    steps: [...AABB, number][] = []
  // Each tiled stair cheek blocks walking for its full length. For water
  // and rail sockets it has the stepped top profile instead.
  const curbs: { wall: AABB; tops: [...AABB, number][] }[] = []
  const lamps: { p: V; c: V; sz: [number, number] }[] = [],
    offices: AABB[] = []
  const screens: [Axis, number, number, number][] = []
  const prop: { kind: string; p: V; r: number; size: number; tag: string }[] = []
  const add = (
    p: V,
    u: V,
    v: V,
    n: V,
    m: number,
    hole = 0,
    emit: V = [0, 0, 0],
    bend?: [number, number],
    phase = 0
  ) => {
    if (len(u) < 0.0002 || len(v) < 0.0002) return
    // Physical fixtures have their own visible lenses. Keep their diffuse
    // emission in the solver without drawing a second glowing rectangle.
    const bakeOnly = m === M.indirect
    faces.push({ p, u, v, n, m: bakeOnly ? M.opal : m, hole, emit, bend, phase, bakeOnly })
  }
  function flat(x0: number, x1: number, z0: number, z1: number, y = 0, m: number = M.deck, up = 1, emit?: V) {
    if (x1 <= x0 || z1 <= z0) return
    add([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, up, 0], m, 0, emit)
  }
  function roof(x0: number, x1: number, z0: number, z1: number, y: number, m: number = M.plaster) {
    flat(x0, x1, z0, z1, y, m, -1)
  }
  function side(
    d: Axis,
    t: number,
    a: number,
    b: number,
    y: number,
    h: number,
    s: number,
    m: number,
    hole = 0,
    emit?: V
  ) {
    if (b <= a || h <= y) return
    if (d === 'x') add([a, y, t], [b - a, 0, 0], [0, h - y, 0], [0, 0, s], m, hole, emit)
    else add([t, y, a], [0, 0, b - a], [0, h - y, 0], [s, 0, 0], m, hole, emit)
  }
  const zone = (d: Axis, a: number, b: number, l: number, r: number): AABB =>
    d === 'x' ? [a, b, l, r] : [l, r, a, b]
  const block = (
    d: Axis,
    t: number,
    a: number,
    b: number,
    y: number,
    h: number,
    w: number,
    m: number,
    collide = true,
    caps = true,
    top = true
  ) => {
    if (b - a < 0.0001) return
    const l = t - w / 2,
      r = t + w / 2,
      k = d === 'x' ? 'z' : 'x'
    const bounds = zone(d, a, b, l, r)
    side(d, l, a, b, y, h, -1, m)
    side(d, r, a, b, y, h, 1, m)
    if (caps) {
      side(k, a, l, r, y, h, -1, m)
      side(k, b, l, r, y, h, 1, m)
    }
    if (top) {
      flat(...bounds, h, m)
      if (y > 0.01) roof(...bounds, y, m)
    }
    if (collide) walls.push(bounds)
    if (collide && y <= 0.001 && h >= 2.7 && b - a > 2.1) screens.push([d, t, a, b])
  }
  const thing = (kind: string, p: V, r = 0, size = 1, tag = '') => prop.push({ kind, p, r, size, tag })
  const arch = (
    d: Axis,
    t: number,
    a: number,
    b: number,
    y: number,
    h: number,
    w: number,
    m: number,
    opens: Opening[] = [],
    caps = false,
    other = m
  ) => {
    const l = t - w / 2,
      r = t + w / 2,
      k = d === 'x' ? 'z' : 'x'
    let at = a
    const pier = (a: number, b: number) => {
      if (b - a < 0.0001) return
      side(d, l, a, b, y, h, -1, m)
      side(d, r, a, b, y, h, 1, other)
      walls.push(zone(d, a, b, l, r))
      if (y <= 0.001 && h >= 2.7 && b - a > 1.2) screens.push([d, t, a, b])
    }
    for (const [c, span, spring, round] of opens) {
      const rad = span / 2,
        left = c - rad,
        right = c + rad
      if (left < at - 0.00001 || right > b + 0.00001 || spring + (round ? rad : 0) > h + 0.00001)
        throw Error('Opening exceeds wall ' + [d, t, c])
      pier(at, left)
      side(k, left, l, r, y, spring, 1, m)
      side(k, right, l, r, y, spring, -1, m)
      side(d, l, left, right, spring, h, -1, m, round ? rad : 0)
      side(d, r, left, right, spring, h, 1, other, round ? rad : 0)
      if (!round) roof(...zone(d, left, right, l, r), spring, m)
      else {
        const N = 40,
          step = Math.PI / N
        for (let i = 0; i < N; i++) {
          const angle = i * step,
            x = c - rad * Math.cos(angle),
            f = spring + rad * Math.sin(angle),
            delta = rad * (Math.cos(angle) - Math.cos(angle + step)),
            dy = rad * (Math.sin(angle + step) - Math.sin(angle))
          const nx = Math.cos(angle + step * 0.5),
            ny = -Math.sin(angle + step * 0.5)
          const phase = angle * rad
          if (d === 'x')
            add(
              [x, f, l],
              [delta, dy, 0],
              [0, 0, w],
              [nx, ny, 0],
              m,
              0,
              undefined,
              [angle, angle + step],
              phase
            )
          else
            add(
              [l, f, x],
              [0, dy, delta],
              [w, 0, 0],
              [0, ny, nx],
              m,
              0,
              undefined,
              [angle, angle + step],
              phase
            )
        }
      }
      at = right
    }
    pier(at, b)
    if (caps) {
      side(k, a, l, r, y, h, -1, m)
      side(k, b, l, r, y, h, 1, m)
    }
  }
  function light(x: number, z: number, h: number, c: V = [12.5, 11.5, 8.1], sx = 1.15, sz = 0.55) {
    const y = h - 0.038
    block(
      'x',
      z,
      x - sx / 2 - 0.035,
      x + sx / 2 + 0.035,
      y + 0.005,
      h,
      sz + 0.07,
      M.steel,
      false,
      true,
      false
    )
    flat(
      x - sx / 2 - 0.035,
      x + sx / 2 + 0.035,
      z - sz / 2 - 0.035,
      z + sz / 2 + 0.035,
      y + 0.004,
      M.steel,
      -1
    )
    flat(x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2, y, M.lamp, -1, c)
    lamps.push({ p: [x, y, z], c, sz: [sx, sz] })
  }
  function skylight(x0: number, x1: number, z0: number, z1: number, h: number, well: number, frame = 0) {
    side('x', z0, x0, x1, h, h + well, 1, M.plaster)
    side('x', z1, x0, x1, h, h + well, -1, M.plaster)
    side('z', x0, z0, z1, h, h + well, 1, M.plaster)
    side('z', x1, z0, z1, h, h + well, -1, M.plaster)
    flat(x0, x1, z0, z1, h + well, M.sky, -1, skyColor)
    for (let i = 1; i <= frame; i++)
      block('x', z0 + ((z1 - z0) * i) / (frame + 1), x0, x1, h + well - 0.16, h + well, 0.078, M.steel, false)
  }
  function basin(x0: number, x1: number, z0: number, z1: number, depth = 0.83, officeStart?: number) {
    water.push([x0, x1, z0, z1])
    steps.push([x0, x1, z0, z1, -depth])
    // The back hall and office share one hydraulic domain. The concrete
    // side walls there are already built all the way down to the slab.
    flat(x0, officeStart ?? x1, z0, z1, -depth, M.ceramic)
    if (officeStart !== undefined) flat(officeStart, x1, z0, z1, -depth, M.compositionTile)
    side('x', z0, x0, x1, -depth, 0, 1, M.ceramic)
    side('x', z1, x0, x1, -depth, 0, -1, M.ceramic)
    if (officeStart === undefined) {
      side('z', x0, z0, z1, -depth, 0, 1, M.ceramic)
      side('z', x1, z0, z1, -depth, 0, -1, M.ceramic)
    }
  }
  function stairs(
    x0: number,
    x1: number,
    z: number,
    direction: number,
    count: number,
    run: number,
    rise: number
  ) {
    for (let i = 1; i < count; i++) {
      const a = z + direction * (i - 1) * run,
        b = a + direction * run
      const start = Math.min(a, b),
        end = Math.max(a, b)
      flat(x0, x1, start, end, -i * rise, M.deck)
      side('x', b, x0, x1, -(i + 1) * rise, -i * rise, direction, M.ceramic)
      side('z', x0, start, end, -count * rise, -i * rise, -1, M.ceramic)
      side('z', x1, start, end, -count * rise, -i * rise, 1, M.ceramic)
      steps.push([x0, x1, start, end, -i * rise])
    }
  }
  const pi = Math.PI
  // 03 — Day hall. Tall apertures have deep sills, so sunlight strikes the far wall in raking strips.
  const H = 7.6
  flat(-10, 10, 6.5, 12)
  flat(-10, 10, -9, -6.4)
  flat(-10, -6.4, -6.4, 6.5)
  flat(5.8, 10, -6.4, 6.5)
  roof(-10, 10, -9, 12, H)
  basin(-6.4, 5.8, -6.4, 6.5, 0.85)
  stairs(-2.65, 0.35, 6.5, -1, 5, 0.38, 0.17)
  stairs(1.3, 3.45, -6.4, 1, 5, 0.38, 0.17)
  for (const x of [-2.51, 0.21]) thing('rail', [x, 0, 6.5], 0, 1)
  thing('rail', [1.44, 0, -6.4], pi)
  thing('ladder', [-6.4, 0, 0.3], -pi / 2)
  thing('ladder', [2.45, 0, 6.5])
  thing('drain', [-6.565, 0.002, 0.05], pi / 2, 12.9)
  thing('drain', [-4.7, 0.002, 6.665], 0, 3.4)
  thing('drain', [3.37, 0.002, 6.665], 0, 4.3)
  thing('drain', [-2.96, 0.002, -6.69], 0, 6.88)
  thing('depth', [-5.14, 0.005, 6.925], 0, 1, '0.7 M')
  thing('depth', [2.48, 0.005, -6.89], pi, 1, '0.7 M')
  arch('z', 4.6, -9, 12, -0.85, H, 1.42, M.tile, [
    [-6.25, 3.6, 2.42, true],
    [-1.1, 3.6, 2.42, true],
    [4.05, 3.6, 2.42, true],
    [9.2, 3.6, 2.42, true],
  ])
  arch('x', -9.25, -10, 10, 0, H, 0.5, M.tile, [
    [-3.5, 5.4, 2.45, true],
    [6.8, 2.75, 2.65],
  ])
  arch('z', 10.25, -9, 12, 0, H, 0.5, M.tile, [
    [-1.2, 3.2, 2.53],
    [8.5, 2.4, 2.45],
  ])
  arch('x', 12.25, -10, 10, 0, H, 0.5, M.tile, [
    [-6.8, 3.25, 2.2, true],
    [6.8, 3.2, 2.6],
  ])
  thing('number', [1.57, 2.08, -8.985], 0, 1.36, '03')
  thing('ring', [3.877, 1.46, 6.64], -pi / 2, 1)
  thing('ring', [-9.98, 1.34, -5.08], pi / 2, 0.9)
  thing('number', [0.73, 1.72, 11.983], pi, 1, '03')
  thing('arrow', [9.185, 1.63, 11.994], pi, 0.7, '←')
  // Recessed western glazing, four blank strips of daylight and concrete mullions.
  side('z', -10, -9, 12, 0, 2.16, 1, M.tile)
  side('z', -10, -9, 12, 6.89, H, 1, M.plaster)
  walls.push([-10.4, -10, -9, 12])
  for (let j = 0; j < 4; j++) {
    const a = -9 + j * 5.25,
      b = a + 5.25,
      c = a + 0.87,
      e = b - 0.87
    side('z', -10, a, c, 2.16, 6.89, 1, M.tile)
    side('z', -10, e, b, 2.16, 6.89, 1, M.tile)
    flat(-10.86, -10, c, e, 2.16, M.tile)
    roof(-10.86, -10, c, e, 6.89)
    side('x', c, -10.86, -10, 2.16, 6.89, 1, M.plaster)
    side('x', e, -10.86, -10, 2.16, 6.89, -1, M.plaster)
    side('z', -10.86, c, e, 2.16, 6.89, 1, M.sky, 0, skyColor)
    block('z', -10.71, c, e, 5.89, 5.95, 0.105, M.steel, false)
    block('x', (c + e) * 0.5, -10.81, -10.7, 2.16, 6.89, 0.058, M.steel, false)
    block('z', -9.99, c - 0.04, e + 0.04, 2.11, 2.17, 0.114, M.white, false)
    block('x', b, -10, 3.89, H - 0.33, H, 0.31, M.plaster, false)
  }
  for (const z of [-6.25, -1.1, 4.05, 9.2]) light(7.67, z, H, [6.8, 7.28, 7.6], 0.23, 1.79)
  // Through the north arch, an antechamber, another arcade and a shallow reflecting basin.
  flat(-10, 3.3, -12.1, -9)
  roof(-10, 3.3, -12.1, -9.5, 5.65)
  side('z', -10, -30, -9.5, 0, 5.65, 1, M.tile)
  walls.push([-10.35, -10, -30, -9.5])
  arch('x', -12.43, -10, 3.3, 0, 5.65, 0.66, M.tile, [[-3.5, 4.2, 2.1, true]])
  flat(-10, 3.3, -12.76, -12.1)
  flat(-10, 3.3, -15.1, -12.76)
  flat(-10, 3.3, -30, -27.6)
  flat(-10, -8, -27.6, -15.1)
  flat(1, 3.3, -27.6, -15.1)
  basin(-8, 1, -27.6, -15.1, 0.65)
  stairs(-5, -2, -15.1, -1, 4, 0.4, 0.1625)
  roof(-10, -6.85, -30, -12.76, 5.65)
  roof(-1.15, 3.3, -30, -12.76, 5.65)
  roof(-6.85, -1.15, -30, -25.5, 5.65)
  roof(-6.85, -1.15, -18.85, -12.76, 5.65)
  skylight(-6.85, -1.15, -25.5, -18.85, 5.65, 0.99, 2)
  for (const x of [-7.43, -0.56])
    for (const z of [-25.48, -18.85]) block('x', z, x - 0.55, x + 0.55, -0.65, 5.65, 1.1, M.tile)
  for (const z of [-22.1, -17.5]) thing('ladder', [1, 0, z], pi / 2)
  arch('x', -30.28, -10, 3.3, 0, 10.7, 0.56, M.tile, [[-3.5, 3.4, 1.96, true]])
  flat(-10, 3.3, -30.56, -30)
  arch('z', 3.5, -30, -9.5, 0, 5.65, 0.4, M.tile, [
    [-27.65, 2.4, 2.48],
    [-14.45, 2.2, 2.48],
  ])
  thing('number', [-6.27, 1.85, -29.987], 0, 0.94, '02')
  thing('ring', [3.28, 1.31, -21.4], -pi / 2)
  for (let i = 0; i < 9; i++) {
    const x = -7.28 + 0.92 * i
    block('z', x, -26.6, -15.85, -0.648, -0.642, 0.072, M.blue, false, false)
  }
  // South wing: low changing hall opens onto a deep green colonnade and a service route.
  flat(-10, 10, 12, 15.7)
  roof(-10, 10, 12.5, 15.7, 4.18)
  arch('x', 16.03, -10, 10, 0, 4.18, 0.66, M.mint, [
    [-6.8, 3.25, 2.22, true],
    [1, 2.65, 2.55],
    [7.38, 2.25, 2.55],
  ])
  flat(-10, 10, 15.7, 16.36)
  arch('z', 10.25, 12.5, 26, 0, 4.18, 0.5, M.mint, [[21.8, 3.24, 2.42]])
  side('z', -10, 12.5, 26, 0, 4.18, 1, M.tile)
  walls.push([-10.35, -10, 12.5, 26])
  arch('x', 26.16, -10, 10, 0, 4.18, 0.32, M.mint, [[-6.8, 2.42, 2.42]], false, M.candy)
  flat(-8.01, -5.59, 26, 26.32, 0, M.mint)
  flat(-10, 10, 16.36, 17.3)
  flat(-10, 10, 24.54, 26)
  flat(-10, -8.75, 17.3, 24.54)
  flat(1.57, 10, 17.3, 24.54)
  basin(-8.75, 1.57, 17.3, 24.54, 0.54)
  stairs(-7.9, -5.64, 17.3, 1, 3, 0.39, 0.18)
  roof(-10, -8.75, 16.36, 26, 4.18)
  roof(-8.75, -5.05, 16.36, 21.8, 4.18)
  roof(-8.75, -5.05, 24.6, 26, 4.18)
  roof(-5.05, 10, 16.36, 26, 4.18)
  skylight(-8.75, -5.05, 21.8, 24.6, 4.18, 1.55)
  for (const x of [-4.5, -0.68, 3.14])
    for (const z of [18.39, 21.4, 24.4]) block('x', z, x - 0.53, x + 0.53, -0.54, 4.18, 1.06, M.mint)
  for (const x of [4.31, 6.4, 8.49]) block('z', x, 22.9, 26, 0, 2.56, 0.23, M.tile)
  for (const x of [4.31, 6.4, 8.49]) block('z', x, 16.36, 19.44, 0, 2.56, 0.23, M.tile)
  // Keep the fourth bay open. It is the through passage from the main pool.
  for (const [x, z] of [
    [5.34, 17.02],
    [5.34, 25.34],
    [7.44, 25.34],
  ])
    thing('shower', [x, 0, z], z > 20 ? pi : 0)
  thing('drain', [7.445, 0.002, 16.57], 0, 1.77)
  for (const z of [18.8, 22.86]) light(6.42, z, 4.18, [8.8, 13.8, 12.7])
  light(7, 13.85, 4.18, [14, 13.8, 10.7])
  light(-2.6, 13.85, 4.18, [4.1, 6.7, 6.68])
  thing('number', [-3.05, 1.78, 25.98], pi, 0.88, '04')
  thing('ring', [9.988, 1.38, 14.2], -pi / 2, 0.92)
  for (let i = 0; i < 8; i++) thing('locker', [-2.14 + i * 0.46, 0, 12.5])
  walls.push([-2.37, 1.31, 12.5, 12.96]) // Moving leaf is resolved by the walker.
  // Office plan is continued below.

  const oh = 2.76,
    ox = 31.8
  offices.push([3.7, ox, -30, -9.5], [10.5, ox, -9.5, 26])
  for (const area of offices) {
    flat(...area, 0, M.carpet)
    roof(...area, oh, M.ceiling)
  }
  flat(3.3, 3.7, -30, -9.5)
  flat(3.7, 10, -9.5, -9)
  flat(10, 10.5, -9, 26)
  // Inside faces of the thick masonry walls have wallpaper on the dry side.
  function lining(d: Axis, t: number, a: number, b: number, holes: [number, number][], s: number) {
    let k = a
    for (const [mid, span] of holes) {
      side(d, t, k, mid - span * 0.5, 0, oh, s, M.paper)
      k = mid + span * 0.5
    }
    side(d, t, k, b, 0, oh, s, M.paper)
  }
  lining(
    'z',
    3.704,
    -30,
    -9.5,
    [
      [-27.65, 2.4],
      [-14.45, 2.2],
    ],
    1
  )
  lining('x', -9.504, 3.7, 10.5, [[6.8, 2.75]], -1)
  lining(
    'z',
    10.504,
    -9.5,
    26,
    [
      [-1.2, 3.2],
      [8.5, 2.4],
      [21.8, 3.24],
    ],
    1
  )
  const paper = (d: Axis, t: number, a: number, b: number, w = 0.32) =>
    block(d, t, a, b, 0, oh, w, M.paper, true, true, false)
  // Sealed perimeter and returns at the wall junctions.
  arch('x', -30.28, 3.3, 32.1, 0, oh, 0.56, M.paper, [[16.2, 2.93, 2.38]])
  flat(3.3, 32.1, -30.56, -30, 0, M.carpet)
  arch('x', 26.16, 10, 32.12, 0, 3.16, 0.32, M.paper, [[27.1, 2.06, 2.45]], false, M.brocade)
  flat(26.07, 28.13, 26, 26.32, 0, M.velvet)
  arch(
    'z',
    ox + 0.16,
    -30,
    5.16,
    0,
    3.56,
    0.32,
    M.paper,
    [
      [-22.08, 2.6, 2.45],
      [-0.77, 2.28, 2.38],
    ],
    false,
    M.cement
  )
  arch('z', ox + 0.16, 5.16, 26, 0, 3.04, 0.32, M.paper, [[13.34, 1.96, 2.34]], false, M.masonry)
  for (const [c, w] of [
    [-22.08, 2.6],
    [-0.77, 2.28],
    [13.34, 1.96],
  ])
    flat(ox, 32.12, c - w / 2, c + w / 2, 0, M.tarmac)
  paper('x', -9.25, 10, 10.5, 0.5)
  paper('x', 12.25, 10, 10.5, 0.5)
  // Short walls alternate between long sight lines, niches and false twin rooms.
  paper('z', 9.3, -18.8, -9.5, 0.55)
  paper('x', -12.6, 11.7, 19.2)
  paper('x', -16.45, 6.47, 9.19)
  paper('x', -19.0, 3.7, 6.54)
  paper('x', -21.3, 8.85, 15.11)
  paper('z', 15.27, -21.46, -15.05)
  paper('z', 12.05, -30, -23.42)
  paper('x', -24.27, 3.7, 8.86)
  paper('x', -26.54, 14.67, 20.77)
  paper('z', 18.7, -23.7, -18.12)
  paper('x', -16.45, 17.3, 21.075)
  paper('z', 21.38, -16.61, -10.08, 0.61)
  paper('z', 25.38, -30, -20.9)
  paper('z', 28.7, -25.7, -15.11)
  paper('x', -18.61, 21.67, 28.8)
  paper('x', -22.56, 21.62, 23.02, 1.27)
  paper('x', -12.76, 24.36, 29.13, 0.88)
  paper('z', 13.16, -9.37, -3.76)
  paper('x', -3.97, 13.3, 17.94)
  paper('z', 18.1, -8.6, -3.8)
  paper('z', 13.16, 1.15, 6.73)
  paper('x', 4.18, 13.16, 19.18)
  paper('x', -1.53, 17.7, 21.48, 1.86)
  // The centre aisle came first. Two old duct chases are deeper than
  // the columns, and the last pair was boxed out for the return air.
  // Keep the east–west gaps clear for a second line of sight to B1.
  for (const [z, left, leftDepth, right, rightDepth] of [
    [-7.27, 24.34, 1.4, 29.97, 1.4],
    [-2.95, 24.63, 1.15, 30.082, 1.746],
    [1.37, 24.11, 1.421, 29.97, 1.4],
    [5.69, 24.34, 1.4, 29.68, 1.4],
    [10.01, 24.47, 1.725, 29.786, 1.482],
  ]) {
    paper('x', z, left, 25.77, leftDepth)
    paper('x', z, 28.54, right, rightDepth)
  }
  // Two lowered headers over the aisle. Only the exposed surfaces are
  // drawn. A second end face against the pilaster would share its plane.
  for (const [z, section, head] of [[5.69, 0.568, 2.384],[-7.646, 0.466, 2.481]]) {
    const a = z - section / 2, b = z + section / 2
    side('x', a, 25.77, 28.54, head, oh, -1, M.plaster)
    side('x', b, 25.77, 28.54, head, oh, 1, M.plaster)
    roof(25.77, 28.54, a, b, head)
  }
  paper('x', 9.14, 16.2, 21.69)
  paper('z', 21.52, 5.51, 15.46)
  paper('x', 12.44, 10.5, 18.57)
  paper('z', 13.66, 15.08, 19.21)
  paper('z', 17.83, 14.26, 21.09)
  paper('x', 21.25, 17.6, 22.85)
  paper('x', 23.46, 12.98, 15.79)
  paper('z', 25.36, 13.41, 19.74)
  paper('z', 25.36, 21.88, 26)
  paper('x', 16.26, 28.72, 31.8)
  paper('x', 21.06, 25.36, 29.32)
  // Fixtures sit in the lay-in ceiling grid. They are true area sources during the light bake.
  let seed = 273
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let j = 0; j < 15; j++) {
    let z = -28.5 + 3.6 * j
    for (let i = 0; i < 7; i++) {
      let x = 6.6 + i * 3.6
      if (x < 10.5 && z > -9.5) continue
      const fits = (x: number, z: number) =>
        !walls.some((w) => x > w[0] - 0.74 && x < w[1] + 0.74 && z > w[2] - 0.42 && z < w[3] + 0.42)
      let [a, b] =
        [
          [x, z],
          [x - 0.6, z],
          [x, z + 0.6],
          [x, z - 0.6],
          [x + 0.6, z],
        ].find(([u, v]) => fits(u, v)) || []
      if (a === undefined || b === undefined) continue
      if ((rnd() < 0.08 && x > 12) || (x > 24 && z > 12.3 && z < 21)) {
        thing('vent', [a, oh - 0.004, b])
        continue
      }
      // One switched circuit survives along the central aisle. Every other
      // ballast on the return is tired. Keep these in the indirect solution
      // so their colour bleeds around the corner too.
      const half =
        (i === 6 && [3, 6, 10].includes(j)) || (i === 3 && [4, 9, 11].includes(j)) || (i === 1 && j === 2)
      const shade =
        (i === 6 && j === 7) ||
        (i === 5 && [7, 10].includes(j)) ||
        (i === 2 && [1, 5, 8].includes(j)) ||
        (i === 4 && j === 12)
      const outer = x <= 11
      const returnRun = (i === 5 && (j === 6 || j === 9)) || (i === 3 && j === 10)
      const brightness = ((outer ? 1.01 : 0.68) + rnd() * 0.55) *
        (half ? 0.136 : shade ? 0.396 : returnRun ? 0.65 : 1)
      const replacement = (i === 5 && j === 8) || (i === 3 && j === 7) || (i === 6 && j === 5)
      light(
        a,
        b,
        oh,
        [
          (replacement ? 12.05 : returnRun ? 15.28 : 17.05) * brightness,
          (15.19 + rnd() * 1.86) * brightness,
          ((replacement ? 15.17 : returnRun ? 11.43 : outer ? 10.76 : 9.71) + rnd() * 3.18) * brightness,
        ],
        1.14,
        0.54
      )
    }
  }
  for (const [x, z] of [
    [7.2, -10.5],
    [5.4, -26.1],
    [12.6, -2.1],
    [11.4, 8.7],
    [12.6, 21.9],
    [12, -13.5],
    [27.6, -9.9],
    [27.6, 3.3],
    [27.6, 23.1],
    [28.8, 14.1],
  ]) {
    if (lamps.every((l) => Math.abs(x - l.p[0]) > 1.35 || Math.abs(z - l.p[2]) > 0.65))
      light(x, z, oh, z === 3.3 || z === -9.9 ? [14.14, 15.18, 14.56] : [17.51, 16.9, 11.62])
  }
  for (const f of faces.filter((f) => f.m === M.paper && f.p[1] === 0)) {
    if (len(f.u) < 1.1 || rnd() > 0.41) continue
    const k = 0.12 + rnd() * 0.71
    thing(
      'socket',
      [f.p[0] + f.u[0] * k + f.n[0] * 0.005, 0.295, f.p[2] + f.u[2] * k + f.n[2] * 0.005],
      Math.atan2(f.n[0], f.n[2])
    )
  }
  thing('exit', [6.8, 2.32, -9.63], pi)
  thing('exit', [10.59, 2.18, 8.5], pi / 2)
  thing('exit', [10.59, 2.18, 21.8], pi / 2)
  thing('exit', [3.81, 2.22, -27.65], pi / 2)
  thing('exit', [3.81, 2.22, -14.45], pi / 2)
  for (const [x, z, r] of [
    [29.6, -29.98, 0],
    [22.15, 25.98, pi],
    [5.74, -29.99, 0],
    [13.34, -6.87, pi / 2],
  ])
    thing('serviceDoor', [x, 0, z], r)
  // 01 — a deep light well. Two stairs share a raised gallery, reached from either wing.
  const west = -10,
    divide = 5.66,
    east = 20.48,
    north = -53.56,
    lip = -48.44,
    edge = -30.56
  const height = 10.7,
    balcony = 2.7,
    bottom = -0.54
  basin(west, east, lip, edge, 0.54, divide)
  stairs(-5.2, -1.8, edge, -1, 3, 0.43, 0.18)
  stairs(14.735, 17.665, edge, -1, 3, 0.43, 0.18)
  flat(west, east, north, lip, balcony, M.deck)
  steps.push([west, east, north, lip, balcony])
  side('x', lip, west, east, 0, balcony, 1, M.tile)
  faces[faces.length - 1].poolStep = 'landing'
  // A long tiled stair and its reverse behind the partition. Solid sides and the rail share a footprint.
  function flight(a: number, b: number) {
    const rise = 0.18,
      run = 0.44,
      count = 18,
      start = lip + count * run
    const cheeks: typeof curbs = [
      { wall: [a - 0.24, a, lip - 0.12, start - 0.054], tops: [] },
      { wall: [b, b + 0.24, lip - 0.12, start - 0.054], tops: [] },
    ]
    for (let i = 0; i < count; i++) {
      const lo = lip + i * run,
        hi = lo + run,
        y = balcony - (i + 1) * rise
      const runStart = faces.length
      if (i < count - 1) flat(a, b, lo, hi, y, M.deck)
      steps.push([a, b, lo, hi, y])
      if (i > 0) side('x', lo, a, b, y, y + rise, 1, M.tile)
      const cheekStart = faces.length
      for (const {
        wall: [l, r],
        tops,
      } of cheeks) {
        tops.push([l, r, lo, hi, y + 0.21])
        side('z', l, lo, hi, bottom, y + 0.21, -1, M.tile)
        side('z', r, lo, hi, bottom, y + 0.21, 1, M.tile)
        flat(l, r, lo, hi, y + 0.21, M.tile)
        side('x', hi, l, r, i === count - 1 ? bottom : y + 0.03, y + 0.21, 1, M.tile)
      }
      for (let j = runStart; j < faces.length; j++)
        faces[j].poolStep =
          j < cheekStart ? 'run' : faces[j].n[1] > 0 && railSeat(i, count) ? 'mount' : 'cheek'
    }
    curbs.push(...cheeks)
    for (const { wall } of cheeks) {
      walls.push(wall)
      thing('stairRail', [(wall[0] + wall[1]) / 2, balcony, lip])
    }
  }
  flight(-5.51, -1.49)
  flight(9.1, 12.38)
  for (const [a, b] of [
    [west, -5.51],
    [-1.49, 5.34],
    [5.98, 9.1],
    [12.38, east],
  ])
    block('x', lip - 0.13, a, b, balcony, balcony + 0.86, 0.26, M.tile)
  // Apertures on the upper level silhouette the parapets.
  arch('z', divide, north, edge, bottom, height, 0.64, M.tile, [
    [-51.03, 3.44, 5.14],
    [-44.33, 3.73, 2.37, true],
    [-35.58, 3.54, 2.34],
  ])
  side('x', edge, 3.3, 5.98, oh, height, -1, M.tile)
  side('x', edge, 5.98, east, oh, 3.08, -1, M.paper)
  walls.push([west - 0.37, west, north, edge])
  side('z', west, north, edge, bottom, 5.01, 1, M.tile)
  side('z', west, north, edge, 9.79, height, 1, M.plaster)
  for (let j = 0; j < 4; j++) {
    const a = north + 5.75 * j,
      b = a + 5.75,
      lo = a + 1.47,
      hi = b - 1.47
    side('z', west, a, lo, 5.01, 9.79, 1, M.plaster)
    side('z', west, hi, b, 5.01, 9.79, 1, M.plaster)
    side('x', lo, west - 0.8, west, 5.01, 9.79, 1, M.tile)
    side('x', hi, west - 0.8, west, 5.01, 9.79, -1, M.tile)
    flat(west - 0.8, west, lo, hi, 5.01, M.tile)
    roof(west - 0.8, west, lo, hi, 9.79)
    side('z', west - 0.8, lo, hi, 5.01, 9.79, 1, M.sky, 0, [1.79, 2.9, 4.3])
    block('x', b, west, 5.34, 9.45, height, 0.48, M.plaster, false)
  }
  roof(west, 5.34, north, edge, height)
  side('x', north, west, -5.51, balcony, height, 1, M.tile)
  side('x', north, -1.49, 5.98, balcony, height, 1, M.tile)
  side('x', north, -5.51, -1.49, balcony, 3.05, 1, M.tile)
  side('x', north, -5.51, -1.49, 7.94, height, 1, M.tile)
  side('x', north, -5.51, -1.49, 3.05, 7.94, 1, M.sky, 0, [5.7, 5.09, 4.39])
  walls.push([west, east, north - 0.38, north])
  // Projecting piers keep the entry in deep shade next to the tall, washed-out stair.
  for (const x of [-7.71, 0.71, 3.85])
    for (const z of [-45.52, -39.77, -34.02]) block('x', z, x - 0.68, x + 0.68, bottom, height, 1.36, M.tile)
  thing('number', [-7.73, 4.83, north + 0.017], 0, 1.12, '01')
  thing('clerestory', [-3.5, 3.05, north + 0.013])
  thing('ring', [-9.98, 1.18, -36.86], pi / 2)
  // Through the side passage the same water continues under office lights.
  const eastCeil = 5.45,
    lowCeil = 2.72
  side('x', north, 5.98, east, balcony, eastCeil, 1, M.paper)
  side('z', east, north, edge, bottom, eastCeil, -1, M.paper)
  walls.push([east, east + 0.35, north, edge])
  roof(5.98, east, north, -39.52, eastCeil, M.ceiling)
  roof(5.98, east, -39.52, edge, lowCeil, M.ceiling)
  side('x', -39.52, 5.98, east, lowCeil, eastCeil, -1, M.paper)
  flat(5.98, east, -39.84, -39.52, lowCeil, M.trim)
  arch('x', -39.68, 5.98, east, bottom, lowCeil, 0.32, M.paper, [
    [10.7, 3.64, 2.42],
    [18.6, 2.61, 2.19],
  ])
  for (const [x, z] of [
    [8.5, -51.3],
    [15.0, -50.1],
    [18.6, -51.9],
    [10.8, -44.7],
    [18.6, -42.9],
  ])
    light(x, z, eastCeil, [11.43, 9.91, 7.06])
  for (const [x, z] of [
    [7.8, -35.1],
    [10.8, -37.5],
    [13.2, -32.1],
    [16.2, -35.7],
    [19.2, -37.5],
  ])
    light(
      x,
      z,
      lowCeil,
      x === 13.2 ? [3.86, 4.47, 3.11] : x === 7.8 ? [7.18, 8.303, 6.16] : [11.82, 10.6, 7.96]
    )
  for (const z of [-37.7, -33.45])
    for (const x of [9.47, 13.28, 17.66]) block('x', z, x - 0.523, x + 0.523, bottom, lowCeil, 1.12, M.paper)
  block('z', 14.48, -46.65, -41.72, bottom, eastCeil, 0.43, M.paper)
  block('x', -45.98, 17.12, east, bottom, eastCeil, 0.34, M.paper)
  thing('exit', [16.2, 2.12, -30.73], pi)
  thing('threshold', [16.2, 0, edge + 0.022])
  // The old enamel boards are part of the building, even before the
  // tape is found. Arrows read from the visitor's side of the wall.
  thing('wayplate', [-2.475, 1.709, 11.995], pi, 1, 'change')
  thing('wayplate', [-4.21, 1.763, 15.696], pi, 1, 'bank')
  thing('wayplate', [21.355, 1.721, 8.223], -pi / 2, 1, 'b1')
  thing('wayplate', [20.219, 1.718, -0.594], 0, 1, 'park')
  // Frosted service window, behind partly dropped aluminium blinds. One
  // opening in a run of blank partitions. The light is visible on this side only.
  side('x', 4.363, 14.872, 17.808, 1.088, 2.232, 1, M.opal, 0, [0.468, 0.657, 0.731])
  // An arch can straddle both shader families. Its finish, not the
  // room that happened to commission it, selects the atlas and program.
  // Keep the service hatch (opal) and flooded composition tile on the
  // office shader. Group only the reverse walls and annex thresholds.
  const reverse = new Set<number>([M.candy, M.brocade, M.velvet, M.cement, M.masonry, M.tarmac])
  const adjoining: Surface[] = []
  let annexStart = 0
  for (const f of faces) {
    if (reverse.has(f.m)) adjoining.push(f)
    else faces[annexStart++] = f
  }
  faces.length = annexStart
  faces.push(...adjoining)
  const sets: typeof prop = []
  const fixture: typeof thing = (kind, p, r = 0, size = 1, tag = '') => sets.push({ kind, p, r, size, tag })
  fixture('key-board', [21.36, 0, 6.718], -pi / 2)
  walls.push([21.22, 21.36, 5.802, 7.634])
  fixture('nightHatch', [16.34, 0, 4.34])
  walls.push([14.761, 17.919, 4.34, 4.506])
  // A second file pedestal, matching the one on the dry side, is trapped
  // against a pier. Its top drawer is just clear of the high water line.
  fixture('ledgerChest', [13.938, -0.54, -36.813], 0.194, 1, 'wet')
  walls.push([13.599, 14.267, -37.195, -36.362])
  fixture('ledgerChest', [13.179, 0, -12.073], -0.072, 1, 'dry')
  fixture('ledgerChest', [12.617, 0, -12.082], 0.021)
  walls.push([12.361, 13.462, -12.405, -11.688])
  for (const [x, z, width, height, turn] of [
    [31.96, -22.08, 2.6, 2.45, pi / 2],
    [31.96, -0.77, 2.28, 2.38, pi / 2],
    [31.96, 13.34, 1.96, 2.34, pi / 2],
    [27.1, 26.16, 2.06, 2.45, 0],
    [9.62, 28, 2.12, 2.44, -pi / 2],
    [9.62, 42.6, 2.12, 2.44, -pi / 2],
  ])
    fixture('reveal', [x, 0, z], turn, width, String(height))
  for (const [x, z, r, w] of boardSites)
    fixture('scar', [x + 0.002 * Math.sin(r), 0, z + 0.002 * Math.cos(r)], r, w)
  for (const f of faces) {
    if (f.m !== M.paper || f.p[1] !== 0 || Math.abs(f.n[1]) > 0.001 || len(f.u) < 0.163) continue
    const [x, , z] = f.p
    fixture('cove', [x + f.u[0] * 0.5, 0, z + f.u[2] * 0.5], Math.atan2(f.n[0], f.n[2]), len(f.u))
  }
  buildAnnex({ flat, roof, side, block, arch, light, basin, stairs, fixture, steps, walls })
  const upperStart = faces.length
  upperWorks({ flat, roof, side, block }, faces, add)
  return { faces, walls, water, steps, curbs, lamps, offices, prop, annexStart, upperStart, sets, screens }
}
export type Plan = ReturnType<typeof buildPlan>
export const contains = (a: AABB, x: number, z: number) => x >= a[0] && x <= a[1] && z >= a[2] && z <= a[3]
export function ground(plan: Plan, x: number, z: number) {
  let y = 0
  for (const [a, b, c, d, h] of plan.steps) if (x >= a && x <= b && z >= c && z <= d) y = h
  return y
}
