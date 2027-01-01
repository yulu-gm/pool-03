import { Joinery, k, PI, random } from '../../../galleria/kit.ts'
import { art, line, counter, sides, steel, grey, black, belt, type Fit } from './millwork.ts'
import { bench, returns, utilities } from './service-bench.ts'

function cartons(
  g: Joinery,
  x: number,
  z: number,
  count: number,
  seed: number,
  base = 0,
  returnsBay = false
) {
  const rand = random(seed * 389 + 229)
  for (let i = 0; i < count; i++) {
    const tint = [0xaa7951, 0x9d6c48, 0xb48a5d, 0xb28258, 0x9a734b][Math.floor(rand() * 5)]
    g.place(
      x + 0.02 * (rand() - 0.5),
      base + i * 0.485,
      z + 0.009 * (rand() - 0.5),
      (rand() - 0.5) * 0.029,
      () => {
        if (returnsBay && i > 0) return returns(g, i)
        g.box(0, 0.242, 0.0, 0.756, 0.484, 0.52, tint, k.cloth, 31)
        for (const s of sides) {
          g.front(0, 0.24, s * 0.261, 0.058 * s, 0.471, 0xbb956a, k.laminate)
          g.front(0.313 * s, 0.232, s * 0.262, 0.016 * s, 0.462, 0x684832, k.cloth)
          const d = seed + 3 * i + s
          art(
            g,
            'parcel' + ((seed + i) % 3),
            -(0.127 + 0.029 * (d % 3)) * s,
            0.232 + 0.103 * Math.sin(d),
            s * 0.262,
            0.193 * s,
            0.129,
            164,
            108
          )
          if (d % 4) art(g, 'arrows', 0.17 * s, 0.37, s * 0.262, 0.158 * s, 0.094, 128, 76)
          else g.front(0.131 * s, 0.207, s * 0.261, 0.057 * s, 0.401, 0xc69f76, k.laminate)
        }
        if (seed % 2)
          g.place(0, 0, 0, ((seed % 4 === 1 ? 1 : -1) * PI) / 2, () =>
            art(g, 'parcel' + ((seed + 2) % 3), -0.036, 0.247, 0.379, 0.191, 0.126, 164, 108)
          )
        g.flat(-0.029, 0.029, -0.262, 0.262, 0.485, 0xbb956a, k.laminate)
        g.flat(-0.372, 0.372, -0.007, 0.005, 0.4852, 0x6b4933, k.cloth)
        g.flat(0.307, 0.323, -0.262, 0.262, 0.4854, 0x765541, k.wood)
        g.flat(-0.323, -0.307, -0.262, 0.262, 0.4854, 0x765541, k.wood)
      }
    )
  }
}

// The offset cage carries a bolted rear board at eye level. The taller stack
// on the opposite edge actually breaks a sight ray along the delivery lane.
function trolley(f: Fit, x: number, z: number, direction: number, seed: number) {
  const { g } = f
  f.solid('dolly', x, z, 2.21, 0.7, 0.216)
  f.solid('backboard', x, z - direction * 0.28, 2.17, 0.066, 1.834, 0.211)
  const paint = seed % 2 ? 0x73817b : 0x777972
  for (const s of sides) {
    f.solid('cage', x + s * 1.071, z, 0.063, 0.695, 1.846, 0.21)
    f.solid('loads', x + s * 0.457, z, 0.791, 0.541, 0.216 + 0.485 * (s < 0 ? 2 : 3), 0.216)
    for (const t of sides) {
      const u = x + s * 0.952,
        v = z + t * 0.255
      g.rod([u - 0.028, 0.059, v], [u + 0.026, 0.059, v], 0.059, black, k.rubber, 9, 0.059, true)
      for (const q of sides) {
        g.box(u + q * 0.032, 0.097, v + 0.015, 0.009, 0.088, 0.069, grey, k.steel)
        g.rod([u + q * 0.027, 0.059, v], [u + q * 0.038, 0.059, v], 0.012, steel, k.steel, 6, 0.012, true)
      }
      g.box(u, 0.135, v + 0.023, 0.112, 0.028, 0.113, paint, k.enamel)
      g.box(x + s * 1.069, 1.02, z + t * 0.32, 0.046, 1.641, 0.044, paint, k.steel)
      g.box(x + s * 1.069, 1.031, z + t * 0.32, 0.058, 0.061, 0.053, steel, k.steel)
    }
    for (const y of [0.587, 1.018, 1.45, 1.831])
      g.box(x + s * 1.069, y, z, 0.051, 0.036, 0.677, paint, k.steel)
    for (let j = 0; j < 5; j++)
      g.rod(
        [x + s * 1.069, 0.214, z + (j - 2) * 0.103],
        [x + s * 1.069, 1.837, z + (j - 2) * 0.103],
        0.006,
        steel,
        k.steel,
        5
      )
    cartons(g, x + s * 0.457, z, s < 0 ? 2 : 3, seed + (s > 0 ? 2 : 0), 0.216)
  }
  g.box(x, 0.176, z, 2.21, 0.066, 0.7, paint, k.enamel)
  g.box(x, 0.212, z, 2.162, 0.008, 0.671, grey, k.rubber, 31)
  g.place(x, 0, z - direction * 0.283, direction > 0 ? PI : 0, () => {
    g.box(0, 1.015, 0, 2.112, 1.605, 0.039, paint, k.ribbed)
    for (const h of [0.236, 0.683, 1.451, 1.816]) g.box(0, h, 0.023, 2.149, 0.041, 0.028, steel, k.steel, 61)
    for (let j = 0; j <= 6; j++) {
      const px = (j - 3) * 0.319
      g.box(px, 1.027, 0.022, 0.019, 1.596, 0.017, grey, k.steel)
      for (const h of [0.236, 0.683, 1.451, 1.816]) g.front(px, h, 0.038, 0.012, 0.012, black, k.enamel)
    }
    g.box(-0.64, 1.161, 0.039, 0.642, 0.315, 0.017, grey, k.steel)
    art(g, 'route' + (seed % 3), -0.64, 1.161, 0.049, 0.618, 0.292, 224, 104)
    line(
      g,
      [
        [0.67, 0.913, 0.018],
        [0.67, 0.913, 0.075],
        [0.68, 0.913, 0.085],
        [0.935, 0.913, 0.085],
        [0.945, 0.913, 0.075],
        [0.945, 0.913, 0.018],
      ],
      0.011,
      belt,
      k.rubber
    )
    for (const x of [-0.91, 0.91]) art(g, 'hazard', x, 0.426, 0.022, 0.161, 0.051, 104, 32)
  })
}

export function freight(f: Fit) {
  const { g, room } = f
  const stock = room.id === 'stockRun'
  const spots = stock
    ? [
        [-15.43, 1],
        [-6.35, -1],
        [7.8, 1],
        [14.55, -1],
      ]
    : [
        [-10.49, 1],
        [-1.07, -1],
        [8.98, 1],
      ]
  for (const [i, [x, s]] of spots.entries()) {
    const pinch = x === -1.07 || x === 7.8
    const z = s * (pinch ? 0.17 : 0.94)
    if (pinch)
      for (const q of sides) {
        cartons(g, x + q * 0.465, s * 0.925, 3, 61 + i)
        f.solid('overflow', x + q * 0.465, s * 0.925, 0.797, 0.553, 1.455)
      }
    trolley(f, x, z, s, i + (stock ? 2 : 0))
  }
  utilities(g, stock)
}

function guard(f: Fit, wall: number, z: number, length: number, height: number, t: number) {
  const { g } = f,
    side = Math.sign(wall),
    x = wall - (side * t) / 2
  f.solid('bumper', x, z, t, length, height + 0.053, height - 0.053)
  g.box(x, height, z, t, 0.101, length, grey, k.steel)
  g.box(x - side * t * 0.395, height, z, t * 0.32, 0.073, length - 0.037, belt, k.rubber)
  for (const s of sides)
    g.box(x, height, z + s * (length / 2 - 0.021), t + 0.011, 0.109, 0.044, steel, k.steel)
  for (let j = 0; j < 7; j++) {
    const u = z + ((j - 3) * length) / 6.5
    g.box(wall, height, u, 0.077, 0.129, 0.081, grey, k.steel)
    g.rod(
      [x - side * t * 0.47, height, u],
      [x - side * t * 0.61, height, u],
      0.011,
      steel,
      k.steel,
      6,
      0.01,
      true
    )
  }
}

export function staff(f: Fit) {
  const { g, room } = f
  const west = room.id === 'phoneLink'
  for (let j = 0; j < 3; j++) {
    const x = -1.18 + j * 0.98
    counter(f, x, -4.297, 0.91, 0.68, 1.031, west ? 0x69746d : 0x886949, steel, 0xa8a28d)
    f.solid('clipboard', x, -4.56, 0.888, 0.072, 2.456, 1.031)
    g.place(x, 1.031, -4.52, 0, () => bench(g, west, j))
  }
  const px = west ? 1.462 : 1.405
  for (const z of [0.18, 0.799, 1.418]) {
    const n = z > 0.4 ? 3 : 2
    cartons(g, px, z, n, Math.round(z * 192) + (west ? 0 : 73), 0, !west && z > 1)
    f.solid('cartons', px, z, 0.782, 0.563, n * 0.485)
  }
  for (const y of [0.221, 0.79]) guard(f, west ? -2.09 : 2.09, 0, 9.39, y, 0.094)
}

export function passage(f: Fit) {
  const { g, room } = f
  const west = room.id === 'westCut',
    s = west ? 1 : -1
  for (const z of west ? [-1.97, 1.95] : [-2.56, -0.048]) {
    const x = -s * (room.w / 2 - 0.169)
    g.place(x, 1.347, z, (s * PI) / 2, () => {
      f.solid('frame', 0, 0, 1.123, 0.144, 0.968, -0.968)
      g.box(0, 0, 0, 1.123, 1.937, 0.138, grey, k.enamel)
      for (const q of sides) {
        g.box(0.524 * q, 0, 0.079, 0.071, 1.89, 0.03, steel, k.steel)
        g.box(0, 0.928 * q, 0.08, 1.081, 0.061, 0.031, steel, k.steel)
        g.box(0.516 * q, 0.1, 0.095, 0.023, 0.061, 0.015, black, k.rubber)
        g.front(0.516 * q, 0.1, 0.104, 0.003, 0.033, steel, k.steel)
      }
      const id = (west ? 0 : 2) + (z > -0.1 ? 1 : 0)
      art(g, 'poster' + id, 0, 0, 0.071, 0.976, 1.787, 232, 416, id === 1 ? 0 : 0.42)
      g.front(0, 0, 0.088, 0.981, 1.797, 0x8c9e9d, k.glass)
      if (id !== 1) g.lamp(0, 0.081, 0.149, 0xffebca, 0.094, 0.11, 0)
    })
  }
  for (const y of [0.26, 0.96]) guard(f, s * (room.w / 2 - 0.106), 0, 10.7, y, 0.106)
}
