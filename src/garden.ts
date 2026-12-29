import * as T from 'three'
import { court } from './courtLayout'
import { type Kit, seeded, X, up, dirZ, pi, steel, gold } from './workshop'
import { bolt, screw } from './hardware'
import type { V } from './plan'

// A leaf is modelled from the petiole to the tip. Its transverse crease,
// twist and arch are part of the mesh, so the silhouette also reads edge-on.
function frond(
  k: Kit,
  root: V,
  yaw: number,
  reach: number,
  height: number,
  bow: number,
  width: number,
  turn: number,
  colour: number
) {
  k.at(root, yaw, () => {
    const pivot = 0.223
    const blade = new T.PlaneGeometry(1, 1, 6, 13)
    const { position: p, uv } = blade.attributes
    const point = (t: number, s: number): V => {
      const env = Math.sin(Math.PI * t)
      const span = width * (0.014 + Math.pow(Math.max(0, env), 0.706) * (0.664 + t * 0.282))
      const wave = 1 + 0.061 * Math.sin(22 * t + turn * 14) * s + 0.019 * Math.sin(29 * t + turn)
      const x = s * span * wave,
        phi = turn * (0.34 + 1.769 * t) + 0.116 * Math.sin(5.83 * t)
      const ridge = -Math.abs(s) * 0.213 * span + 0.033 * env * s * s
      const y = height * (pivot + t * (1 - pivot)) + bow * env - 0.051 * Math.sin(t * 1.72) * t
      // Roll the margins about the sloping central vein, rather than
      // forcing the pucker into a single plane when the leaf is upright.
      const slope = Math.atan2(height * (1 - pivot) + bow * pi * Math.cos(pi * t), reach)
      const curl = ridge * Math.cos(phi) + x * Math.sin(phi)
      const z = -reach * (t * 0.927 + 0.073)
      return [
        x * Math.cos(phi) + turn * 0.081 * t * t,
        y + curl * Math.cos(slope),
        z + curl * Math.sin(slope),
      ]
    }
    const bottom = point(0, 0)
    k.rod(X, bottom, 0.0054, 0x546137, 34, 0.0037, 6)
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...point(uv.getY(i), uv.getX(i) * 2 - 1))
    blade.computeVertexNormals()
    k.add(blade, X, [1, 1, 1], colour, 154)
    const ix = blade.index!.array
    for (let j = 0; j < ix.length; j += 3) {
      const tmp = ix[j + 1]
      ix[j + 1] = ix[j + 2]
      ix[j + 2] = tmp
    }
    blade.computeVertexNormals()
    k.add(blade, X, [1, 1, 1], colour, 155)
    blade.dispose()
  })
}
function bed(k: Kit, r: number, random: () => number, square: boolean) {
  const colors = [0x5b3d24, 0x60402a, 0x261e15, 0x807353, 0x6a6755, 0x40332b]
  for (let i = 0; i < (square ? 86 : 26); i++) {
    const l = 0.009 + 0.018 * random()
    const x = (random() * 2 - 1) * r,
      z = (random() * 2 - 1) * r
    if (!square && Math.hypot(x, z) > r) continue
    k.ball([x, 0, z], [l, l * 0.56, l * 0.689], colors[i % 6], 29, [0, random() * pi, 0], 6)
  }
}
export function foyerPot(k: Kit, seed: number) {
  const random = seeded(seed * 239)
  k.receive([0, 0.00039, 0], 1.102, 1.104, up, 86, 0.78, 0.422, 0.141)
  k.shade([0, 0.0004, 0], 0.42, 0.42, 0.119, 0.429, up, 1)
  k.lathe(
    X,
    [
      [0.183, 0],
      [0.225, 0.013],
      [0.231, 0.026],
      [0.229, 0.041],
      [0.204, 0.047],
      [0.189, 0.043],
      [0.18, 0.052],
      [0.198, 0.081],
      [0.251, 0.386],
      [0.244, 0.396],
      [0.244, 0.414],
      [0.267, 0.421],
      [0.268, 0.474],
      [0.26, 0.487],
      [0.228, 0.487],
      [0.214, 0.443],
    ],
    0x994f32,
    12,
    X,
    36
  )
  for (const [r, y] of [
    [0.223, 0.038],
    [0.245, 0.397],
    [0.267, 0.426],
    [0.263, 0.481],
  ])
    k.ring([0, y, 0], r, 0.006, gold, 14, dirZ, 31, 5)
  k.cyl([0, 0.439, 0], 0.219, 0.021, 0x3c2e20, 29, X, 0.219, 32)
  k.at([0, 0.451, 0], 0, () => bed(k, 0.201, random, false))
  for (let i = 0; i < 27; i++) {
    const a = 2.39996 * i
    const spread = i / 28
    const r = 0.038 + 0.102 * spread
    const h = 1.252 - 0.932 * spread + 0.152 * random()
    const len = 0.112 + 0.363 * spread + 0.083 * random()
    const colour = [0x43552a, 0x3e5c32, 0x5b6b31, 0x2e4528, 0x70713d][i % 5]
    frond(
      k,
      [-r * Math.sin(a), 0.431, -r * Math.cos(a)],
      a,
      len,
      h,
      0.097 + 0.27 * spread,
      0.054 + random() * 0.047,
      random() * 0.921 - 0.46,
      colour
    )
  }
}
export function gardenBed(k: Kit, seed: number) {
  const random = seeded(373 + Math.floor(seed * 816))
  k.box([0, 0.072, 0], [1.477, 0.144, 1.476], 0x392a19, 156)
  for (let i = 0; i < 4; i++)
    k.at(X, i * pi * 0.5, () => {
      // Butt the end caps into the two full rails. In particular, the
      // top faces must never overlap at the mitres.
      const end = i % 2
      k.box([0, 0.073, 0.719], [end ? 1.33 : 1.548, 0.146, 0.106], 0x838377, 12)
      k.bevel([0, 0.158, 0.723], [end ? 1.309 : 1.584, 0.024, 0.134], 0xb2ad9b, 12, 0.005)
      k.box([0, 0.129, 0.657], [end ? 1.291 : 1.312, 0.046, 0.012], 0x504b38, 7)
    })
  k.receive([0, 0.1444, 0], 1.341, 1.341, up, 103, 0.931, 0.371)
  k.at([0, 0.146, 0], 0, () => bed(k, 0.657, random, true))
  const bark = seeded(Math.round(294 + seed * 475))
  // Fallen pieces of dry pine bark between shoots. Set the cut below
  // the level of the soil so that none of the curls float.
  for (let i = 0; i < 263; i++) {
    const side = 0.008 + 0.017 * bark(),
      y = 0.004 + 0.01 * bark()
    const pigment = [0x604028, 0x6a5034, 0x49331d, 0x88664c, 0x352414][i % 5]
    const at: V = [(bark() - 0.5) * 1.263, 0.144 + y * 0.239, (bark() - 0.5) * 1.264]
    k.box(at, [side, y, side * (0.94 + 1.73 * bark())], pigment, 156, [
      0.34 * bark(),
      bark() * pi,
      (bark() - 0.5) * 0.46,
    ])
  }
  const colors = [0x354b35, 0x475637, 0x2c4734, 0x728048, 0x4e623c, 0x283928, 0x687641]
  const high = seed > 49 && seed < 51
  const concentration = high ? 0.286 : -0.173
  for (let j = 0; j < 14; j++) {
    const x = ((j % 4) - 1.47) * 0.319 + random() * 0.089 - 0.043
    const z = (Math.floor(j / 4) - 1.37) * 0.337 + random() * 0.103 - 0.051
    const h =
        0.179 + 0.238 * random() + 0.432 * Math.max(0, 1 - 1.55 * Math.hypot(x - concentration, z - 0.17)),
      a = random() * 2 * pi
    const v = 0.87 + random() * 0.243
    for (let i = 0; i < 7; i++) {
      const outer = i / 7,
        theta = a + i * 2.39996
      const reach = 0.059 + v * outer * 0.383
      const rise = 0.057 + h * (1.19 - outer) + 0.089 * random()
      frond(
        k,
        [x, 0.139, z],
        theta,
        reach,
        rise,
        0.085 + 0.074 * outer,
        0.054 + random() * 0.045,
        random() - 0.5,
        outer > 0.71 && j % 3 === 1 ? 0x897138 : colors[(i + j * 3) % 7]
      )
    }
  }
  // A clump of narrow older leaves sits behind the softer new growth.
  const yaw = seed * 37
  for (let i = 0; i < 17; i++) {
    const t = i / 17
    frond(
      k,
      [-0.09, 0.142, -0.13],
      yaw + i * 2.4,
      0.086 + t * 0.507,
      (high ? 1.113 : 0.756) * (1 - 0.813 * t),
      0.116 + t * 0.159,
      0.029 + 0.016 * random(),
      random() * 0.643 - 0.35,
      colors[i % 5]
    )
  }
}
// The 417 mm in-situ concrete beam already carries the seat. Stainless
// battens hold the slats clear of standing water. +Z faces the aisle.
export function bench(k: Kit, west: boolean) {
  const { bevel, pipe, rod } = k
  const enamel = 0x35403d,
    metal = 0x858377
  k.receive([0, 0.00046, 0], 2.12, 0.458, up, 85, 0.94, 0.337)
  const slats = [0x81593e, 0x705038, 0x996a47, 0x85664c, 0x906044, 0x946845]
  const board = (i: number) => slats[(i + (west ? 3 : 0)) % slats.length]
  // The backing strips are continuous under all six boards. A second
  // pair of plates anchors the two armrests to the ends of the stone.
  for (const side of [-1, 1]) {
    const x = side * 0.843
    bevel([x, 0.007, 0], [0.057, 0.014, 0.443], enamel, 26, 0.003)
    bevel([side * 1.016, 0.009, 0.003], [0.085, 0.018, 0.424], enamel, 26, 0.003)
    for (const dz of [-0.148, 0.078, 0.196]) bolt(k, [side * 1.016, 0.018, dz], 0.009, metal, up)
    pipe(
      [
        [side * 1.016, 0.015, 0.133],
        [side * 1.016, 0.207, 0.176],
        [side * 1.016, 0.259, 0.156],
        [side * 1.016, 0.278, 0.085],
        [side * 1.016, 0.269, -0.171],
        [side * 1.016, 0.241, -0.206],
        [side * 1.016, 0.016, -0.183],
      ],
      0.0185,
      enamel,
      26,
      27,
      10
    )
    // Bronze collars where the tube meets the baseplate.
    for (const dz of [0.134, -0.183]) k.cyl([side * 1.016, 0.027, dz], 0.026, 0.018, metal, 1, X, 0.027, 12)
    rod([x, 0.008, -0.2], [x, 0.446, -0.293], 0.022, enamel, 26, 0.021, 10)
    bevel([x, 0.015, -0.179], [0.086, 0.027, 0.083], enamel, 26, 0.006)
  }
  for (let i = 0; i < 6; i++) {
    const z = -0.165 + i * 0.074
    bevel([0, 0.032, z], [1.927, 0.036, 0.067], board(i), court.slatFinish, 0.005)
    for (const x of [-0.843, 0.843]) screw(k, [x, 0.05, z], 0.0065, metal, up)
  }
  // Roll the front lip over the edge of the precast concrete. The wood
  // darkens below the overhang and across the gaps behind the battens.
  for (let i = 0; i < 2; i++) {
    const y = -0.028 - 0.074 * i
    bevel([0, y, 0.247], [1.921, 0.067, 0.026], board(i + 3), court.slatFinish, 0.004)
    for (const x of [-0.843, 0.843]) screw(k, [x, y, 0.26], 0.0065, metal)
  }
  for (let i = 0; i < 5; i++) {
    const y = 0.137 + 0.067 * i,
      z = -0.159 - 0.212 * (y - 0.008)
    const a: V = [-0.209, 0, 0]
    bevel([0, y, z], [1.944, 0.061, 0.041], board(i + 2), court.slatFinish, 0.004, a)
    for (const x of [-0.843, 0.843]) screw(k, [x, y + 0.0042, z + 0.0201], 0.007, steel, a)
  }
}
