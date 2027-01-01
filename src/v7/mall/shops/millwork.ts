import { Joinery, k, PI, cos, sin, type V } from '../../../galleria/kit.ts'
import { obstacle, type Survey } from '../../shared/space.ts'
import type { Room } from '../plan.ts'

export type Fit = {
  g: Joinery
  room: Room
  solid: (
    id: string,
    x: number,
    z: number,
    w: number,
    d: number,
    top: number,
    bottom?: number,
    glass?: boolean
  ) => void
}
export function fitting(g: Joinery, room: Room, survey: Survey): Fit {
  let i = 0
  return {
    g,
    room,
    solid(id, x, z, w, d, top, bottom = 0, glass = false) {
      // Keep the collider on the same transform as a quarter-turned case or shelf.
      const [X, Y, Z] = g.here(x, 0, z)
      const [ax, , az] = g.vector([w, 0, 0])
      const [bx, , bz] = g.vector([0, 0, d])
      const b = obstacle(
        'shop:' + room.id + ':' + id + ':' + ++i,
        X,
        Z,
        Math.abs(ax) + Math.abs(bx),
        Math.abs(az) + Math.abs(bz),
        top + Y,
        bottom + Y
      )
      if (glass) b.transparent = true
      survey.block(b)
    },
  }
}

export const sides = [-1, 1]
export const brass = 0xbb9962,
  bronze = 0x816446,
  oak = 0x956747,
  walnut = 0x72472e,
  chalk = 0xe6dfcd,
  buff = 0xcebea1,
  steel = 0x93918a,
  grey = 0x625e54,
  black = 0x252525,
  belt = 0x353333,
  sea = 0x386966,
  garnet = 0x982f21

export function art(
  g: Joinery,
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  px = 192,
  py = 64,
  light = 0
) {
  g.sign('shops:' + key, x, y, z, w, h, px, py, light ? k.neon : k.print, 0xffffff, light || 1)
}
// Lower edge toward the customer. angle=0 reads on a worktop, PI/2 on a wall.
export function label(
  g: Joinery,
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  px: number,
  py: number,
  angle = 0,
  light = 0
) {
  const Y = (sin(angle) * h) / 2,
    Z = (cos(angle) * h) / 2
  g.panel(
    [x - w / 2, y - Y, z + Z],
    [x + w / 2, y - Y, z + Z],
    [x + w / 2, y + Y, z - Z],
    [x - w / 2, y + Y, z - Z],
    0xffffff,
    light ? k.neon : k.print,
    undefined,
    g.card('shops:' + key, px, py),
    light || 1
  )
}
export function line(g: Joinery, points: V[], r: number, col = black, material: number = k.rubber, facets = 6) {
  for (let i = 1; i < points.length; i++) g.rod(points[i - 1], points[i], r, col, material, facets)
}

// A continuous bullnose cap above a dark toe kick. The sliding leaves open on the staff side.
export function counter(
  f: Fit,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  face = oak,
  edge = brass,
  top = buff
) {
  const { g } = f
  f.solid('counter', x, z, w, d, h)
  g.place(x, 0, z, 0, () => {
    g.box(0, 0.064, 0, w - 0.116, 0.128, d - 0.106, belt, k.rubber, 15)
    g.box(0, h / 2 + 0.031, 0, w - 0.05, h - 0.176, d - 0.048, face, k.wood)
    const n = Math.max(1, Math.round(w / 0.76)),
      stride = (w - 0.108) / n
    for (let i = 0; i < n; i++) {
      const u = stride * (i - (n - 1) / 2)
      g.box(u, h / 2 + 0.035, -d / 2 + 0.016, stride - 0.008, h - 0.243, 0.02, face, k.wood, 14)
      if (h >= 0.65) {
        g.box(u + stride * 0.293, h - 0.222, -d / 2 + 0.003, 0.09, 0.031, 0.009, grey, k.enamel)
        g.box(u + stride * 0.293, h - 0.214, -d / 2 - 0.006, 0.103, 0.013, 0.012, edge, k.brass)
      }
    }
    for (const y of [0.138, h - 0.071]) g.box(0, y, 0, w - 0.029, 0.018, d - 0.031, edge, k.brass, 31)
    g.box(0, h - 0.033, 0, w, 0.05, d, top, k.stone, 47)
    g.box(0, h - 0.006, 0, w - 0.008, 0.012, d - 0.008, top, k.stone, 31)
  })
}

export function register(f: Fit, x: number, h: number, z: number, angle = 0) {
  const { g } = f
  g.place(x, h, z, angle, () => {
    f.solid('register', 0, 0, 0.47, 0.435, 0.461)
    g.box(0, 0.013, 0, 0.431, 0.026, 0.392, black, k.rubber, 15)
    g.box(0, 0.066, 0, 0.461, 0.08, 0.411, 0xb6ae99, k.enamel)
    g.box(0, 0.067, 0.207, 0.421, 0.061, 0.012, black, k.rubber)
    g.box(0, 0.067, 0.212, 0.414, 0.055, 0.011, buff, k.enamel, 29)
    g.box(-0.05, 0.065, 0.227, 0.126, 0.015, 0.034, belt, k.rubber)
    g.rod([0.141, 0.065, 0.214], [0.141, 0.065, 0.221], 0.012, brass, k.brass, 8, 0.01, true)
    g.box(0, 0.114, -0.01, 0.434, 0.016, 0.389, grey, k.steel)
    g.box(0, 0.184, -0.121, 0.424, 0.15, 0.162, buff, k.enamel)
    g.box(0, 0.274, -0.13, 0.417, 0.058, 0.141, 0xbbb6a9, k.enamel)
    g.box(0, 0.255, -0.047, 0.413, 0.077, 0.038, belt, k.rubber)
    art(g, 'display', 0.049, 0.255, -0.027, 0.24, 0.057, 144, 36, 0.24)
    g.box(0, 0.3, -0.037, 0.414, 0.013, 0.047, chalk, k.enamel)
    const deckY = (t: number) => 0.136 + (0.193 - t) * 0.34
    g.panel(
      [-0.206, 0.136, 0.193],
      [0.206, 0.136, 0.193],
      [0.206, 0.216, -0.043],
      [-0.206, 0.216, -0.043],
      grey,
      k.enamel
    )
    for (const s of sides) {
      g.box(0.207 * s, 0.125, 0.078, 0.011, 0.025, 0.239, buff, k.enamel)
      const cheek: V[] = [
        [0.207 * s, 0.216, -0.043],
        [0.207 * s, 0.136, 0.193],
        [0.207 * s, 0.12, 0.193],
        [0.207 * s, 0.12, -0.043],
      ]
      if (s > 0) cheek.reverse()
      g.panel(cheek[0], cheek[1], cheek[2], cheek[3], buff, k.enamel)
      for (let j = 0; j < 5; j++)
        g.box(0.212 * s, 0.194, -0.111 - j * 0.014, 0.004, 0.062, 0.006, belt, k.rubber, 15)
    }
    g.box(0, 0.129, 0.188, 0.421, 0.016, 0.015, buff, k.enamel)
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 5; j++) {
        const u = 0.044 * (i - 4),
          t = 0.166 - 0.045 * j
        const col = i === 8 ? garnet : i < 3 ? buff : i === 7 ? sea : belt
        g.box(u, deckY(t) + 0.008, t, 0.038, 0.023, 0.039, col, k.enamel, 31)
        g.flat(u - 0.005, u + 0.005, t - 0.0017, t + 0.0017, deckY(t) + 0.0198, i < 3 ? grey : chalk)
      }
    g.box(-0.104, 0.313, -0.132, 0.139, 0.022, 0.081, grey, k.enamel)
    g.box(-0.104, 0.324, -0.132, 0.102, 0.006, 0.018, black, k.rubber)
    label(g, 'receipt', -0.104, 0.377, -0.157, 0.085, 0.113, 96, 128, 1.128)
    g.rod([0.097, 0.288, -0.157], [0.097, 0.393, -0.157], 0.015, belt, k.enamel)
    g.box(0.097, 0.421, -0.157, 0.217, 0.08, 0.065, buff, k.enamel)
    g.place(0, 0, 0, PI, () => {
      g.box(-0.097, 0.421, 0.19, 0.201, 0.064, 0.015, black, k.rubber)
      art(g, 'display', -0.097, 0.421, 0.199, 0.174, 0.049, 144, 36, 0.22)
      art(g, 'register', 0.08, 0.219, 0.205, 0.19, 0.061)
    })
  })
}

// Adjustable wall case. Shelves are separate from the back, leaving the drawn stock lit.
export function bay(
  f: Fit,
  x: number,
  z: number,
  w: number,
  h: number,
  n: number,
  fill: (tier: number, y: number, pitch: number) => void,
  frame = oak
) {
  const { g } = f
  f.solid('bay', x, z + 0.018, w, 0.543, h)
  g.place(x, 0, z, 0, () => {
    const pitch = (h - 0.207) / n
    g.box(0, 0.081, 0, w - 0.079, 0.162, 0.429, belt, k.enamel, 15)
    g.box(0, (h - 0.024) / 2, -0.221, w - 0.018, h - 0.024, 0.035, frame, k.wood)
    for (const s of sides) {
      g.box(s * (w / 2 - 0.019), h / 2 + 0.048, 0.03525, 0.038, h - 0.144, 0.4775, frame, k.wood)
      g.box(s * (w / 2 - 0.018), h / 2 + 0.068, 0.278, 0.032, h - 0.154, 0.014, bronze, k.brass, 15)
      g.box(s * (w / 2 - 0.0465), h / 2 + 0.071, -0.194, 0.017, h - 0.154, 0.019, grey, k.steel)
    }
    for (let j = 0; j <= n; j++) {
      const y = 0.188 + j * pitch
      g.box(0, y - 0.019, 0.022, w - 0.077, 0.038, 0.474, buff, k.laminate)
      g.box(0, y - 0.018, 0.261, w - 0.078, 0.039, 0.017, brass, k.brass)
      if (j < n) fill(j, y, pitch)
    }
    g.box(0, h - 0.012, 0.016, w, 0.024, 0.52, frame, k.wood)
  })
}

// A single surface for the low-iron panes, with a narrow real edge under the extrusions.
export function showcase(
  f: Fit,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  h: number,
  stocked: () => void
) {
  const { g } = f
  counter(f, x, z, w, d, y, walnut, brass, 0x827662)
  f.solid('vitrine', x, z, w, d, y + h, y, true)
  g.place(x, y, z, 0, () => {
    const a = w / 2 - 0.026,
      b = d / 2 - 0.027
    g.flat(-a, a, -b, b, 0.004, 0x3c4a46, k.cloth)
    for (const s of sides) {
      g.front(0, h / 2, s * b, 2 * a * s, h - 0.04, 0xb2cece, k.glass)
      g.wall(a * s, h / 2, 0, 2 * b, h - 0.04, (s * PI) / 2, 0xb2cece, k.glass)
      for (const q of sides) {
        g.box(a * s, h / 2, b * q, 0.024, h, 0.026, brass, k.brass)
        g.box(a * s, 0.023, b * q, 0.037, 0.046, 0.044, bronze, k.steel, 31)
      }
      for (const v of [0.015, h - 0.012]) {
        g.box(a * s, v, 0, 0.024, 0.024, d - 0.08, brass, k.brass, 60)
        g.box(0, v, b * s, w - 0.076, 0.024, 0.027, brass, k.brass, 51)
      }
    }
    g.flat(-a, a, -b, b, h - 0.006, 0xc5d7d2, k.glass)
    g.box(0, h - 0.03, -b + 0.023, w - 0.111, 0.018, 0.035, steel, k.steel)
    g.flat(-a + 0.042, a - 0.042, -b + 0.013, -b + 0.034, h - 0.04, 0xfce7be, k.bulb, true, 1.5)
    const n = Math.ceil(w / 1.35)
    for (let j = 0; j < n; j++)
      g.lamp(((j - (n - 1) / 2) * (w - 0.09)) / n, h - 0.055, -b + 0.023, 0xffe3b9, 0.089, 0.099)
    stocked()
  })
}
