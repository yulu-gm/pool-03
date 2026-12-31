import { Joinery, k, type V, PI, TAU, cos, sin, sub, unit, cross, random } from './kit.ts'

const bone = 0xd5c4a1,
  steel = 0x898780,
  oak = 0x986138
const yarn = [
  0x5a6d64, 0xb47756, 0x968874, 0x607b78, 0x894546, 0x4b566a, 0xbb9c75, 0xcebea0, 0x564752, 0x637797,
]
const shade = (c: number, f: number) =>
  [16, 8, 0].reduce((sum, bit) => sum + (Math.min(255, Math.floor(((c >> bit) & 255) * f)) << bit), 0)

// A ring is shared by the pattern above and below. In particular, the
// seam at 2 pi uses the exact vertex at 0, even on a buckled hem.
function tailor(g: Joinery, rings: V[][], dye: number[], weave = 0) {
  const n = rings[0].length
  const normals = rings.map((ring, j) =>
    ring.map((_, i) => {
      const high = rings[Math.max(0, j - 1)][i],
        low = rings[Math.min(j + 1, rings.length - 1)][i]
      return unit(cross(sub(high, low), sub(ring[(i + 1) % n], ring[(i + n - 1) % n])))
    })
  )
  for (let j = 1; j < rings.length; j++) {
    const top = rings[j - 1],
      bot = rings[j]
    for (let i = 0; i < n; i++) {
      const t = (i + 1) % n
      const a = bot[i],
        b = top[i],
        c = top[t],
        d = bot[t]
      g.panel(
        a,
        b,
        c,
        d,
        dye[j - 1],
        weave ? k.twill : k.cloth,
        [normals[j][i], normals[j - 1][i], normals[j - 1][t], normals[j][t]],
        weave ? [a[2] + weave, a[1], b[2] + weave, b[1], c[2] + weave, c[1], d[2] + weave, d[1]] : undefined
      )
    }
  }
}
function loop(n: number, get: (t: number) => V) {
  return Array.from({ length: n }, (_, i) => get((i * TAU) / n))
}
function hanger(g: Joinery, empty: boolean) {
  const wire = 0x9a9484
  let last: V = [0, empty ? 1.535 : 1.501, 0]
  for (let m = 0; m <= 7; m++) {
    const a = -1.04 + m * 0.693,
      p: V = [0, 1.666 + sin(a) * 0.034, cos(a) * 0.032]
    g.rod(last, p, 0.0039, wire, k.steel, 5)
    last = p
  }
  for (const s of [-1, 1]) {
    if (empty) g.rod([0, 1.546, 0], [0, 1.456, s * 0.209], 0.012, oak, k.wood, 6, 0.014, true)
    else g.rod([0, 1.51, 0], [0, 1.397, s * 0.191], 0.008, oak, k.wood, 6, 0.009)
  }
  if (empty) g.rod([0, 1.456, -0.209], [0, 1.456, 0.209], 0.006, oak, k.wood, 6)
}

function jacket(g: Joinery, seed: number, priced: boolean) {
  const r = random(seed * 31 + 5469)
  const phase = r() * TAU,
    wave = r() * 9 + 11,
    f = seed % 4
  const hem = 0.568 + r() * 0.213,
    c = yarn[(seed * 3 + Math.floor(r() * 3)) % yarn.length]
  const dark = shade(c, 0.694),
    lit = shade(c, 1.124),
    neck = shade(c, 0.43)
  const pull = (y: number, z: number) => 0.012 * sin(phase + 6.4 * y + 22 * z) * Math.min(1, 2.1 * (1.57 - y))
  const body = [
    [1.548, 0.081, 0.033],
    [1.455, 0.222, 0.037],
    [1.354, 0.233, 0.04],
    [1.216, 0.225, 0.037],
    [1.014, 0.211, 0.029],
    [(hem + 1.014) / 2, 0.223, 0.033],
    [hem + 0.016, 0.238, 0.031],
    [hem, 0.24, 0.031],
  ]
  const points = body.map(([y, w, depth], i) =>
    loop(16, (t) => {
      const side = sin(t),
        front = cos(t)
      const z = w * side
      const a = Math.pow(Math.abs(front), 0.55) * Math.sign(front)
      const fold = sin(phase + side * wave + 0.54 * sin(y * 11 + side)) * Math.min(0.012, (1.548 - y) * 0.025)
      const x = pull(y, z) + a * (depth + fold)
      const edge = i > 5 ? 0.019 * cos(t * 3 + phase) + 0.011 * sin(t + 1) : 0
      const drop =
        i === 0
          ? 0.043 * Math.max(front, 0)
          : i === 1
            ? 0.031 * Math.abs(front)
            : 0.0048 * sin(phase + t * 2 + y * 9)
      return [x, y - drop + edge, z]
    })
  )
  tailor(g, points, [c, c, c, c, c, c, lit], f)
  const neckRing = points[0]
  const band = loop(16, (t) => [0.035 * cos(t), 1.586 - 0.044 * Math.max(cos(t), 0), 0.078 * sin(t)])
  const collar = loop(16, (t) => [0.047 * cos(t), 1.524 - 0.041 * Math.max(cos(t), 0), 0.112 * sin(t)])
  // Fold the collar back over the yoke. The inside carries the maker's tab.
  for (let j = 0; j < 16; j++) {
    const b = (j + 1) % 16
    g.panel(neckRing[j], neckRing[b], band[b], band[j], neck, k.cloth)
    g.panel(collar[j], band[j], band[b], collar[b], lit, k.cloth)
    g.panel([-0.01, 1.466, 0], neckRing[b], neckRing[j], neckRing[j], neck, k.cloth)
  }
  g.panel(
    [-0.027, 1.523, 0.024],
    [-0.027, 1.523, -0.024],
    [-0.029, 1.557, -0.024],
    [-0.029, 1.557, 0.024],
    bone,
    k.cloth
  )
  for (const s of [-1, 1]) {
    const tab: V[] = [
      [0.04, 1.532, s * 0.01],
      [0.042, 1.55, s * 0.077],
      [0.044, 1.439, s * 0.106],
      [0.048, 1.484, s * 0.02],
    ]
    if (s < 0) tab.reverse()
    g.panel(tab[0], tab[1], tab[2], tab[3], lit, k.cloth)
    const len = f === 1 ? 0.242 : 0.545 + r() * 0.061
    const ys = [1.456, 1.384, 1.296, 1.428 - len, 1.374 - len]
    const profile = [
      [0.194, 0.042, 0.026],
      [0.229, 0.069, 0.042],
      [0.251, 0.061, 0.036],
      [0.273, 0.047, 0.029],
      [0.272, 0.044, 0.026],
    ]
    const tube = profile.map(([x, w, b], i) =>
      loop(8, (t) => {
        const z = (x + 0.016 * sin(i * 0.88 + phase) * i * 0.25) * s + w * sin(t)
        const y = ys[i] - (i === 0 ? 0.026 * s : 0.008) * sin(t) + 0.009 * cos(2 * t + phase + i * 0.41)
        return [b * cos(t) + pull(y, z) + 0.004 * cos(t * 3 + phase), y, z]
      })
    )
    tailor(g, tube, [c, c, c, dark], f)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      g.panel([0, 1.451, 0.19 * s], tube[0][j], tube[0][i], tube[0][i], c, k.cloth)
      g.panel([0, ys[4] + 0.025, s * 0.273], tube[4][i], tube[4][j], tube[4][j], neck, k.cloth)
    }
  }
  // Pressed placket follows the centre fold. Buttons sit on the same
  // piece of cloth, so they do not disappear when the cut changes.
  const front = points.map((r) => r[0])
  const placket = (j: number, s: number): V => [front[j][0] + 0.003, front[j][1], s * 0.012]
  for (let j = 1; j < front.length; j++) {
    g.panel(placket(j, 1), placket(j, -1), placket(j - 1, -1), placket(j - 1, 1), lit, k.cloth)
    if (j === front.length - 1 || j === 1) continue
    const [x, y] = front[j]
    g.box(x + 0.004, y, 0, 0.004, 0.011, 0.012, f === 2 ? 0x5a3e27 : bone, k.enamel, 8)
  }
  g.panel(
    [0.04, 1.156, 0.146],
    [0.051, 1.165, 0.051],
    [0.053, 1.294, 0.051],
    [0.049, 1.295, 0.146],
    c,
    k.cloth
  )
  g.panel(
    [0.05, 1.269, 0.149],
    [0.054, 1.267, 0.055],
    [0.052, 1.295, 0.055],
    [0.051, 1.296, 0.149],
    lit,
    k.cloth
  )
  if (priced) {
    g.rod([0.036, 1.514, -0.069], [0.062, 1.408, -0.105], 0.0013, bone, k.cloth, 4)
    g.panel(
      [0.065, 1.328, -0.077],
      [0.063, 1.333, -0.134],
      [0.06, 1.418, -0.126],
      [0.062, 1.414, -0.069],
      0xffffff,
      k.ink,
      undefined,
      g.card('ticketPrice', 62, 96)
    )
  }
}

export function hanging(g: Joinery, index: number) {
  const r = random(324 + 13 * index)
  const positions =
    index === 1
      ? []
      : index === 3
        ? Array.from({ length: 14 }, (_, i) => -0.945 + i * 0.144 + sin(i * 1.413) * 0.008)
        : index % 2
          ? [-0.861, -0.673, -0.489, 0.354, 0.543]
          : [-0.913, -0.733, -0.555, -0.322, 0.602]
  for (const [j, x] of positions.entries()) {
    const angle = (r() - 0.5) * (index === 3 ? 0.061 : 0.114) + (j === 0 ? PI : 0)
    g.place(x + (r() - 0.5) * 0.006, 0, 0, angle, () => {
      const empty = j === 1 && index !== 3
      hanger(g, empty)
      if (!empty) jacket(g, index * 19 + j, j === 0 || j === positions.length - 1)
    })
  }
}

// Soft folded stock. A rounded fold at the front, a turned down collar
// and a paper size band catch the light above a stack on the counter.
export function stacks(g: Joinery) {
  const r = random(471)
  for (let j = 0; j < 7; j++) {
    const x = 0.862 * (j - 3) + 0.089 * r(),
      z = r() * 0.43 - 0.208
    const count = j === 3 ? 1 : 2 + Math.floor(4 * r())
    let elevation = 1.034
    for (let i = 0; i < count; i++) {
      const c = yarn[(j * 5 + Math.floor(i * 0.7)) % yarn.length],
        h = 0.061 + r() * 0.016
      g.place(x + 0.019 * r(), elevation, z + 0.028 * r(), 0.189 * (r() - 0.49), () => {
        const ring = (a: number, b: number, y: number) =>
          loop(12, (t) => {
            const flat = (v: number) => Math.sign(v) * Math.abs(v) ** 0.32
            return [a * flat(cos(t)), y, b * flat(sin(t))]
          })
        const edge = ring(0.156, 0.19, h - 0.009)
        tailor(
          g,
          [edge, ring(0.16, 0.204, h * 0.59), ring(0.154, 0.195, 0.009), ring(0.148, 0.183, 0)],
          [c, c, c]
        )
        for (let l = 0; l < 12; l++) {
          const u = edge[l],
            v = edge[(l + 1) % 12]
          g.panel([0, h, 0], v, u, u, c, k.cloth)
        }
        if (i < count - 1) return
        g.box(0, h + 0.001, 0.044, 0.021, 0.008, 0.28, shade(c, 1.08), k.cloth, 31)
        for (const z of [0.037, 0.163])
          g.rod([0, h + 0.005, z], [0, h + 0.009, z], 0.006, bone, k.enamel, 7, 0.006, true)
        const top = loop(12, (t) => [0.081 * cos(t), h + 0.053 - 0.01 * sin(t), -0.094 + 0.057 * sin(t)])
        const low = loop(12, (t) => [0.099 * cos(t), h, -0.092 + 0.074 * sin(t)])
        tailor(g, [top, low], [shade(c, 1.188)])
        for (let l = 0; l < 12; l++) {
          const u = top[l],
            v = top[(l + 1) % 12]
          g.panel([0, h + 0.011, -0.099], v, u, u, shade(c, 0.59), k.cloth)
        }
        g.panel(
          [-0.126, h + 0.002, 0.111],
          [-0.073, h + 0.002, 0.126],
          [-0.049, h + 0.002, 0.044],
          [-0.102, h + 0.002, 0.028],
          0xffffff,
          k.ink,
          undefined,
          g.card('ticketPrice', 62, 96)
        )
      })
      elevation += h - 0.004
    }
  }
}
