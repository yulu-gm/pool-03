// Kentia palms for the old indoor court. The frond follows a curved
// rachis. Paired leaflets are folded, tapered and swept towards its tip.
// Both faces carry their own sky visibility in the transport solution.
import * as T from 'three'
import { type Kit, X, pi, seeded } from './workshop'
import type { V } from './plan'

const { sin, cos } = Math
const along = (p: V, a: number, r: number, y: number): V => [p[0] + sin(a) * r, p[1] + y, p[2] + cos(a) * r]
const ochre = 0x766042

function leaflets(
  k: Kit,
  limit: (p: V) => V,
  rand: () => number,
  spine: (t: number) => V,
  yaw: number,
  length: number,
  old: number,
  leaf: number
) {
  const xyz: number[] = [],
    uv: number[] = [],
    ids: number[] = []
  const n = Math.round(19 * length)
  for (let i = 0; i < n; i++)
    for (let side of [-1, 1]) {
      if (rand() < 0.035 + old * 0.017) continue
      const t = 0.153 + (0.823 * (i + rand() * 0.56)) / n
      const foot = spine(t)
      const a = yaw + side * (1.45 - 0.896 * t + 0.27 * (rand() - 0.5))
      const size = (0.389 + 0.27 * rand()) * (0.58 + 0.42 * sin(pi * t)) * (1 - 0.337 * t) * length
      // A leaflet initially runs upwards from its attachment. Its tangent
      // then turns out and down continuously under the increasing moment.
      const drop = (0.193 + old * 0.554 + 0.271 * rand()) * size
      const lift = (0.071 + 0.119 * rand()) * size
      const sweep = (rand() - 0.5) * 0.314
      const fold = rand() * 0.641 - 0.307
      const breadth = (0.0125 + 0.0156 * rand()) * (0.8 + 0.2 * length)
      const spin = 0.55 * sin(a * 5 + t * 123 + old * 0.67)
      const curl = (0.64 + 0.34 * sin(t * 57.9 + a)) * side
      const slices = size > 0.428 ? 9 : size > 0.243 ? 7 : 5
      for (let j = 0; j <= slices; j++) {
        const v = j / slices
        const w =
          breadth *
          (0.104 * (1 - v) + Math.pow(Math.max(0, sin(v * pi)), 0.638) * (0.992 + 0.112 * cos(v * pi)))
        const d = a + sweep * v
        const p = along(
          foot,
          d,
          size * (v - 0.109 * v * v - 0.212 * v * v * v),
          lift * sin(pi * v) - drop * v * v + 0.011 * curl * sin(2 * pi * v)
        )
        const first = xyz.length / 3
        const roll = fold + v * (spin + 0.37 * curl) + 0.093 * sin(v * 7 + t * 38)
        for (const s of [-1, 0, 1]) {
          const delta = Math.max(0.00024, w) * s
          const wave = 0.047 * sin(v * 10 + t * 94)
          const ridge = Math.abs(delta) * (0.253 + 0.071 * cos(v * 4) + wave)
          xyz.push(
            ...limit([
              p[0] + cos(d) * delta * cos(roll),
              p[1] + delta * sin(roll) + ridge,
              p[2] - sin(d) * delta * cos(roll),
            ])
          )
          uv.push((s + 1) / 2, v)
        }
        if (j > 0) for (let q = first; q < first + 2; q++) ids.push(q - 3, q, q - 2, q - 2, q, q + 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ids)
  g.computeVertexNormals()
  k.add(g, X, [1, 1, 1], leaf, 140)
  const faces = g.index!.array
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i]
    faces[i] = faces[i + 1]
    faces[i + 1] = a
  }
  g.computeVertexNormals()
  k.add(g, X, [1, 1, 1], leaf, 141)
  g.dispose()
}
export function palms(k: Kit, p: V) {
  const large = p[2] > 35
  const rand = seeded(Math.round(p[0] * 1456 + p[2] * 5809))
  const colours = [0x50652c, 0x354f28, 0x486126, 0x516b33, 0x38552c, 0x455734, 0x2c482e]
  const bend = Math.atan2(15.45 - p[0], 35.32 - p[2])
  // Constrain outer tips to the well, leaving space for open windows.
  const fold = (v: number, span: number) => {
    const t = v / span
    return t > 0.67 ? span * (0.67 + 0.33 * Math.tanh((t - 0.67) / 0.33)) : v
  }
  const limit = ([x, y, z]: V): V => [
    x < 0 ? -fold(-x, p[0] - 10.668) : fold(x, 20.224 - p[0]),
    y,
    z < 0 ? -fold(-z, p[2] - 30.442) : fold(z, 40.168 - p[2]),
  ]
  const heights = large
    ? [2.49, 2.229, 1.591, 1.137]
    : p[0] > 15
      ? [2.03, 1.343, 1.12]
      : [1.384, 1.037, 0.738]
  heights.forEach((h, index) => {
    const theta = bend + index * 2.4 + 0.142
    const root = along([0, 0.148, 0], theta, 0.077 + index * 0.046, 0)
    const width = 0.032 + 0.005 * rand() + (index === 0 ? 0.013 : 0)
    const trunk = (t: number) =>
      along(along(root, theta, 0.246 * t + 0.071 * sin(pi * t), h * t), bend, 0.12 * t, 0)
    const segments = Math.ceil(h / 0.127)
    for (let i = 0; i < segments; i++) {
      const t = i / segments,
        b = trunk(t)
      const r = width * (1.072 - 0.409 * t)
      const c = i < segments - 4 ? [0x8c805a, 0x83714c, 0x756744][i % 3] : 0x60652b
      k.rod(b, trunk((i + 1) / segments), r, c, 142, r * 0.917, 9)
      k.rod(b, trunk((i + 0.079) / segments), r * 1.066, 0x443c28, 142, r * 1.032, 10)
    }
    const count = index === 0 ? 13 : 8
    const s = large && index === 0 ? 1.559 : index < 2 ? 1.297 : 0.936
    for (let i = 0; i < count; i++) {
      const age = i / count
      const a = i * 2.39996 + bend + index * 1.125 + 0.13 * rand()
      const base = trunk(1 - age * Math.min(0.31, 0.236 / h))
      // The bright side faces into the court. Wall-bound shoots stay
      // shorter and more upright, inside the window and drain planes.
      let ratio = 0.5 + 0.5 * cos(a - bend)
      let L = s * (0.932 + 0.123 * rand()) * (0.721 + 0.336 * ratio)
      if (index >= 2 || h < 1.2) L *= 0.776
      const reach = L * (0.331 + 1.029 * Math.pow(age, 0.627))
      const rise = L * (1.16 - 1.435 * age + 0.137 * rand())
      const bow = L * (0.179 + 0.286 * age)
      const lean = 0.18 * (rand() - 0.5)
      // Apply wall clearance just once to both sides of the attachment.
      const spine = (t: number) =>
        along(base, a + lean * t, reach * t * (0.776 + 0.224 * t), t * rise + bow * sin(pi * t))
      const dry = i === count - 1 && index === 2
      const col = dry ? 0x817035 : colours[Math.floor(rand() * colours.length)]
      for (let j = 0; j < 8; j++) {
        const t = j / 8
        k.rod(
          limit(spine(t)),
          limit(spine((j + 1) / 8)),
          L * (0.0108 - 0.009 * t),
          dry ? ochre : 0x747636,
          142,
          L * (0.0108 - (0.009 * (j + 1)) / 8),
          5
        )
      }
      leaflets(k, limit, rand, spine, a, L, age, col)
    }
  })
}
