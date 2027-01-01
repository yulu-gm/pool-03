import { Joinery, TAU, cos, k, plus, random, sin, unit, type V } from './kit.ts'
import { bronze } from './structure.ts'

const lacquer = [0x735f4c, 0x685643, 0x755c48, 0x685248, 0x73594a],
  steel = 0x807865

// Extrude the worn profile of a plank in X. The rear slats follow the
// rake of the uprights and the seat has a slight dip under its load.
function plank(g: Joinery, back: boolean, row: number, c: number) {
  const y = back ? 0.502 + row * 0.096 : 0.407 + (row - 2) ** 2 * 0.0011
  const z = back ? -0.231 - row * 0.015 : -0.263 + row * 0.104
  const a = back ? 0.041 : 0.028,
    b = back ? 0.023 : 0.046
  const bevel = 0.006,
    half = 1.391
  const theta = back ? -0.156 : 0.011 * (2 - row)
  const profile = [
    [-a + bevel, b],
    [a - bevel, b],
    [a, b - bevel],
    [a, -b + bevel],
    [a - bevel, -b],
    [-a + bevel, -b],
    [-a, -b + bevel],
    [-a, b - bevel],
  ]
  function at(side: number, j: number): V {
    const [h, d] = profile[j % 8]
    return [side * half, y + h * cos(theta) - d * sin(theta), z + h * sin(theta) + d * cos(theta)]
  }
  for (let i = 0; i < 8; i++) g.panel(at(-1, i), at(1, i), at(1, i + 1), at(-1, i + 1), c, k.wood)
  for (const d of [-1, 1]) {
    for (const cap of [
      [0, 1, 4, 5],
      [1, 2, 3, 4],
      [5, 6, 7, 0],
    ]) {
      const [i, j, l, m] = d < 0 ? cap : cap.reverse()
      g.panel(at(d, i), at(d, j), at(d, l), at(d, m), c, k.wood)
    }
    const x = d * 1.029
    if (back) g.rod([x, y, z + 0.021], [x, y, z + 0.027], 0.009, steel, k.steel, 6, 0.008, true)
    else g.rod([x, y + 0.026, z], [x, y + 0.031, z], 0.009, steel, k.steel, 6, 0.008, true)
  }
}
export function bench(g: Joinery, i: number) {
  const paint = i === 3 ? 0x523d36 : 0x364c47
  g.detail(7, () => {
    for (const x of [-1.029, 1.029]) {
      g.box(x, 0.018, 0, 0.187, 0.036, 0.58, bronze, k.steel, 31)
      g.box(x, 0.042, 0, 0.134, 0.023, 0.432, paint, k.enamel, 31)
      for (const d of [-1, 1]) {
        g.rod([x, 0.051, d * 0.148], [x, 0.323, d * 0.078], 0.052, paint, k.enamel, 7, 0.044)
        g.rod([x, 0.032, d * 0.257], [x, 0.046, d * 0.257], 0.022, steel, k.steel, 6, 0.021, true)
      }
      g.box(x, 0.332, 0, 0.081, 0.087, 0.418, paint, k.steel)
      g.box(x, 0.354, 0, 0.114, 0.058, 0.582, paint, k.enamel)
      g.rod([x, 0.334, -0.245], [x, 0.844, -0.331], 0.033, paint, k.steel, 8, 0.028, true, true)
      g.box(x, 0.449, 0.255, 0.087, 0.015, 0.069, paint, k.steel)
      const rail: V[] = [
        [x, 0.451, 0.255],
        [x, 0.567, 0.242],
        [x, 0.606, 0.221],
        [x, 0.627, 0.176],
        [x, 0.64, -0.309],
      ]
      for (let j = 1; j < rail.length; j++) {
        const a = rail[j - 1],
          b = rail[j]
        g.rod(a, b, 0.024, paint, k.enamel, 8, 0.024, false, true)
        if (j < rail.length - 1)
          g.lathe(
            x,
            b[2],
            [
              [b[1] - 0.024, 0.003],
              [b[1], 0.025],
              [b[1] + 0.024, 0.003],
            ],
            paint,
            k.steel,
            7
          )
      }
    }
    g.box(0, 0.343, -0.197, 2.074, 0.061, 0.038, paint, k.steel)
    for (let j = 0; j < 6; j++) {
      plank(g, false, j, lacquer[(j * 3 + i) % 5])
      if (j < 4 && !(i === 3 && j === 2)) plank(g, true, j, lacquer[(j + i * 3) % 5])
    }
  })
}

// Desiccated cast-iron plants and the last few shoots of an understory.
// Two narrow surfaces share the midrib. Brown tips curl down with the
// weight of a blade. All of them stay inside the existing stone coping.
export function understory(g: Joinery, y: number, index: number) {
  const r = random(1893 + index * 716)
  const dry = index !== 1
  const positions =
    index === 0
      ? [
          [0.42, 0.33],
          [-0.3, -0.35],
          [-0.26, 0.54],
        ]
      : index === 1
        ? [
            [-0.33, 0.25],
            [0.37, 0.32],
            [0.35, -0.32],
            [-0.41, -0.33],
          ]
        : [
            [-0.32, -0.29],
            [0.38, 0.34],
          ]
  const palette = dry
    ? [0x635637, 0x847146, 0x4e532e, 0x615638, 0x7f5c33]
    : [0x384525, 0x545529, 0x485731, 0x565b32, 0x505326]
  g.group('foliage')
  g.detail(2, () => {
    for (const [x, z] of positions) {
      const n = 8 + Math.floor(4 * r())
      for (let j = 0; j < n; j++) {
        const a = j * 2.399 + r() * 0.45
        const tilt = 0.083 + 0.275 * r()
        const angle = dry ? 1.079 + 2.418 * r() : 0.478 + 1.793 * r()
        const length = 0.373 + 0.419 * r()
        const width = 0.018 + 0.027 * r()
        const color = palette[Math.floor(r() * palette.length)]
        const twist = -0.846 + 1.648 * r()
        const age = dry ? 0.414 + r() * 0.57 : 0.057 + r() * 0.146
        const steps = 9
        let p: V = [x * 0.691 + 0.086 * sin(a), y, z * 0.685 + 0.086 * cos(a)]
        const ribs: { p: V; n: V }[][] = []
        for (let i = 0; i <= steps; i++) {
          const t = i / steps,
            u = a + twist * t
          const b = tilt + angle * Math.pow(t, 1.27)
          const w = width * (0.091 + 0.925 * sin(Math.PI * Math.pow(t, 1.228)))
          const l = length / steps
          // Integrate a curved centreline. The free end turns down and
          // back on itself, whereas the petiole stays nearly vertical.
          if (i) p = plus(p, [l * sin(u) * sin(b), l * cos(b), l * cos(u) * sin(b)])
          const row: { p: V; n: V }[] = []
          for (const d of [-1, 0, 1]) {
            const wave = 0.119 * sin(t * 12.06 + u) * Math.abs(d) + 0.423 * twist * t * d
            const side = (1 + 0.161 * sin(2.7 * i + u * d)) * w * d
            const fold = (0.323 * Math.abs(d) + wave) * w
            const n = unit([
              -sin(u) * cos(b) - 0.32 * d * cos(u),
              sin(b),
              -cos(u) * cos(b) + 0.32 * d * sin(u),
            ])
            row.push({ p: plus(p, [cos(u) * side, fold, -sin(u) * side]), n })
          }
          ribs.push(row)
        }
        for (let i = 0; i < steps; i++) {
          for (const d of [0, 1]) {
            const a = ribs[i][d + 1],
              b = ribs[i][d],
              c = ribs[i + 1][d],
              e = ribs[i + 1][d + 1]
            const lo = i / steps,
              hi = (i + 1) / steps
            const x = Math.floor(age * 100) * 4 + d * 2
            g.panel(
              a.p,
              b.p,
              c.p,
              e.p,
              color,
              k.sword,
              [a.n, b.n, c.n, e.n],
              [x + 1, lo, x, lo, x, hi, x + 1, hi]
            )
          }
        }
      }
      if (dry) {
        const a = r() * TAU
        g.rod(
          [x, y, z],
          [x + 0.042 * sin(a), y + 0.337 + r() * 0.163, z + 0.113 * cos(a)],
          0.009,
          0x655232,
          k.wood,
          5,
          0.003
        )
      }
    }
  })
}
