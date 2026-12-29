import * as T from 'three'
import { type Kit, seeded, X, pi, dirZ } from './workshop'
import { court } from './courtLayout'
import type { V } from './plan'

function sandStand(k: Kit) {
  const { lathe, ring, rod, cyl } = k
  const enamel = 0x2d3834
  const lip = 0x987a52
  // Enamel cylindrical stand with the shallow sand pan that lifts out.
  lathe(
    X,
    [
      [0.128, 0.003],
      [0.168, 0.003],
      [0.17, 0.011],
      [0.166, 0.025],
      [0.153, 0.033],
      [0.146, 0.067],
      [0.142, 0.086],
      [0.142, 0.507],
      [0.152, 0.579],
      [0.162, 0.628],
      [0.169, 0.649],
      [0.163, 0.671],
      [0.153, 0.683],
      [0.141, 0.683],
      [0.117, 0.636],
      [0.093, 0.598],
    ],
    enamel,
    150,
    X,
    34
  )
  const rand = seeded(92382)
  for (let t = 0; t < 28; t++) {
    const a = (pi * 2 * t) / 28
    const p = (y: number): V => [0.142 * Math.cos(a), y, 0.142 * Math.sin(a)]
    rod(p(0.083), p(0.504), 0.0043, 0x353b39, 146, 0.0043, 5)
  }
  for (const [y, r, s] of [
    [0.077, 0.141, 0.008],
    [0.511, 0.143, 0.009],
    [0.663, 0.164, 0.007],
  ])
    ring([0, y, 0], r, s, lip, 149, dirZ, 32, 7)
  lathe(
    X,
    [
      [0.164, 0.671],
      [0.165, 0.687],
      [0.153, 0.693],
      [0.138, 0.693],
      [0.129, 0.687],
      [0.121, 0.642],
      [0.11, 0.637],
    ],
    0xb69c70,
    149,
    X,
    36
  )
  cyl([0, 0.641, 0], 0.121, 0.013, 0x928368, 29, X, 0.12, 28)
  for (let i = 0; i < 49; i++) {
    const r = Math.sqrt(rand()) * 0.108
    const a = rand() * 2 * pi
    const h = 0.003 + rand() * 0.003
    k.ball(
      [r * Math.sin(a), 0.647, r * Math.cos(a)],
      [h, 0.61 * h, 0.747 * h],
      i % 4 === 1 ? 0xc3b595 : 0x4e4537,
      29,
      X,
      5
    )
  }
  for (const p of [
    [-0.059, -0.064, 0.67],
    [0.017, 0.02, -0.57],
    [-0.012, 0.076, 0.39],
    [0.052, -0.067, 1.41],
  ]) {
    k.at([p[0], 0.645, p[1]], [0, p[2], 0.47 + rand() * 0.861], () => {
      rod(X, [0.014, 0, 0], 0.0043, 0xc2b396, 29, 0.0043, 7)
      rod([0.014, 0, 0], [0.03, 0, 0], 0.0044, 0xb58950, 29, 0.0045, 7)
      rod([0.03, 0, 0], [0.0306, 0, 0], 0.0037, 0x796150, 29, 0.0038, 7)
    })
  }
}
// A torn leaflet touches down at the fold. Each edge rolls independently.
// Keep the scatter to the drain and the shaded side of the planters.
function shard(k: Kit, rng: () => number, l: number) {
  const curl = 0.001 + 0.12 * l * rng()
  const reach = (0.051 + 0.116 * rng()) * l
  const taper = rng()
  const swerve = 0.17 * (rng() - 0.5)
  const g = new T.PlaneGeometry(1, 1, 2, 6)
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const t = uv.getY(i)
    const across = uv.getX(i) * 2 - 1
    const width = reach * (0.11 + 0.32 * taper + 0.856 * Math.sin(pi * t))
    const x = (t - 0.5) * l
    const y = curl * (t - 0.38) * (t - 0.38) + Math.abs(across) * 0.217 * width + 0.00062
    p.setXYZ(i, x, y, across * width + l * swerve * Math.sin(pi * t))
  }
  // Width follows +Z, length follows +X. Their cross product faces up.
  g.computeVertexNormals()
  const tint = [0x80672f, 0x705335, 0x746739, 0x625136, 0x493629, 0x9b773a, 0x48532c]
  const base = tint[Math.floor(rng() * tint.length)]
  k.add(g, X, [1, 1, 1], base, 151)
  g.dispose()
}
export function remains(k: Kit) {
  const rand = seeded(872699)
  const relative = (x: number, z: number, h = 0.0): V => [x - court.x, h, z - court.z]
  k.at(relative(...court.urn), 0, () => sandStand(k))
  const spots = [
    [12.656, 38.799, 0.151, 0.282, 8],
    [12.923, 38.28, 0.407, 0.254, 6],
    [11.833, 37.956, 0.34, 0.101, 8],
    [11.674, 36.38, 0.163, 0.231, 3],
    [12.671, 36.698, 0.104, 0.114, 3],
    [13.074, 32.641, 0.474, 0.243, 4],
    [18.134, 31.881, 0.115, 0.551, 5],
    [17.894, 32.805, 0.419, 0.287, 4],
    [19.383, 33.683, 0.061, 0.37, 4],
    [17.768, 37.742, 0.116, 0.193, 2],
    [14.114, 39.447, 0.368, 0.036, 3],
    [17.62, 40.091, 0.086, 0.19, 3],
  ]
  const placed: number[][] = []
  for (const [cx, cz, sx, sz, n] of spots)
    for (let j = 0; j < n; j++) {
      const x = cx + (2 * rand() - 1) * sx
      const z = cz + (2 * rand() - 1) * sz
      const d = 0.023 + Math.pow(rand(), 1.8) * 0.174
      const h = d / 2 + 0.014
      if (placed.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + h * 0.71)) continue
      const inChannel =
        Math.abs(Math.abs(x - court.x) - 4.271) < 0.081 + h ||
        Math.abs(Math.abs(z - court.z) - 4.282) < 0.081 + h
      if (inChannel) continue
      if (Math.abs(x - court.urn[0]) < h + 0.166 && Math.abs(z - court.urn[1]) < h + 0.166) continue
      if (
        [
          [11.642, 31.573],
          [19.17, 31.573],
          [11.642, 39.067],
        ].some(([a, b]) => Math.abs(x - a) < 0.822 + h && Math.abs(z - b) < 0.79 + h)
      )
        continue
      if (Math.abs(Math.abs(x - court.x) - court.seat) < h + 0.239 && Math.abs(z - 35.38) < h + 1.069)
        continue
      placed.push([x, z, h])
      k.at(relative(x, z), rand() * pi * 2, () => shard(k, rand, d))
      if (d > 0.116)
        for (let l = 0; l < 4; l++) {
          const r = 0.003 + 0.006 * rand()
          k.ball(
            relative(x + (rand() - 0.5) * d, z + 0.06, r * 0.28),
            [r, r * 0.39, r * 0.84],
            0x56432c,
            29,
            X,
            5
          )
        }
    }
}
