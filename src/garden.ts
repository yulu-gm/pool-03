import * as T from 'three'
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
    const blade = new T.PlaneGeometry(1, 1, 4, 9)
    const { position: p, uv } = blade.attributes
    const point = (t: number, s: number): V => {
      const env = Math.sin(Math.PI * t)
      const span = width * (0.014 + Math.pow(Math.max(0, env), 0.736) * (0.812 + t * 0.243))
      const wave = 1 + 0.033 * Math.sin(21 * t + turn * 17) * s
      const x = s * span * wave,
        phi = turn * t
      const ridge = (1 - Math.abs(s)) * 0.207 * span
      const y = height * (pivot + t * (1 - pivot)) + bow * env + ridge - 0.053 * Math.sin(t * 1.72) * t
      const z = -reach * (t * 0.927 + 0.073)
      return [x * Math.cos(phi) + turn * 0.055 * t * t, y + x * Math.sin(phi), z + 0.028 * env * s * s]
    }
    const bottom = point(0, 0)
    k.rod(X, bottom, 0.0054, 0x546137, 34, 0.0037, 6)
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...point(uv.getY(i), uv.getX(i) * 2 - 1))
    blade.computeVertexNormals()
    k.add(blade, X, [1, 1, 1], colour, 34)
    const ix = blade.index!.array
    for (let j = 0; j < ix.length; j += 3) {
      const tmp = ix[j + 1]
      ix[j + 1] = ix[j + 2]
      ix[j + 2] = tmp
    }
    blade.computeVertexNormals()
    k.add(blade, X, [1, 1, 1], colour, 34)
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
  k.box([0, 0.072, 0], [1.477, 0.144, 1.476], 0x392a19, 29)
  for (let i = 0; i < 4; i++)
    k.at(X, i * pi * 0.5, () => {
      k.box([0, 0.074, 0.725], [1.554, 0.192, 0.109], 0x9f9d8a, 12)
      k.box([0, 0.16, 0.722], [1.471, 0.023, 0.087], 0xbfbfaf, 12)
      k.box([0, 0.129, 0.667], [1.376, 0.046, 0.009], 0x6d6951, 7)
    })
  k.receive([0, 0.1444, 0], 1.341, 1.341, up, 103, 0.931, 0.371)
  k.at([0, 0.146, 0], 0, () => bed(k, 0.657, random, true))
  const colors = [0x315234, 0x425c2c, 0x2b4d37, 0x627535, 0x537348, 0x254328, 0x789050]
  for (let j = 0; j < 14; j++) {
    const x = ((j % 4) - 1.47) * 0.319 + random() * 0.089 - 0.043
    const z = (Math.floor(j / 4) - 1.37) * 0.337 + random() * 0.103 - 0.051
    const h = 0.354 + 0.201 * random(),
      a = random() * 2 * pi
    const v = 0.87 + random() * 0.243
    for (let i = 0; i < 7; i++) {
      const outer = i / 7,
        theta = a + i * 2.39996
      const reach = 0.08 + v * outer * 0.271
      const rise = 0.051 + h * (0.951 - outer) + 0.068 * random()
      frond(
        k,
        [x, 0.139, z],
        theta,
        reach,
        rise,
        0.085 + 0.074 * outer,
        0.054 + random() * 0.045,
        random() - 0.5,
        colors[(i + j * 3) % 7]
      )
    }
  }
}
export function bench(k: Kit) {
  const { box, pipe } = k
  const enamel = 0x39423f
  k.receive([0, -0.00455, 0], 2.12, 0.458, up, 85, 0.792, 0.267)
  for (const x of [-0.826, 0.826]) {
    box([x, 0.053, 0.006], [0.067, 0.112, 0.416], enamel, 26)
    box([x, 0.36, -0.199], [0.048, 0.675, 0.057], enamel, 26, [-0.088, 0, 0])
    pipe(
      [
        [x, 0.121, 0.139],
        [x, 0.243, 0.176],
        [x, 0.31, 0.119],
        [x, 0.321, -0.061],
        [x, 0.338, -0.194],
      ],
      0.024,
      enamel,
      26,
      17,
      10
    )
    for (const s of [-1, 1]) {
      box([x, 0.012, 0.167 * s], [0.115, 0.027, 0.089], enamel, 26)
      for (const sign of [-1, 1]) bolt(k, [x + 0.045 * sign, 0.027, 0.169 * s], 0.008)
    }
  }
  for (let i = 0; i < 5; i++) {
    const z = i * 0.095 - 0.186
    k.bevel([0, 0.123, z], [2.212, 0.045, 0.085], i % 3 ? 0x865735 : 0x775033, 2, 0.006)
    for (const x of [-0.826, 0.826]) screw(k, [x, 0.146, z], 0.006, steel, up)
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.345 + i * 0.092,
      z = -0.151 - i * 0.008
    k.bevel([0, y, z], [2.212, 0.078, 0.044], i % 2 ? 0x94643c : 0x855232, 2, 0.005, [-0.087, 0, 0])
    for (const x of [-0.826, 0.826]) screw(k, [x, y, z + 0.0226], 0.006, steel)
  }
}
