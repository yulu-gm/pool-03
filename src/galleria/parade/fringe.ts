import {
  type V,
  type Joinery,
  k,
  plus,
  sub,
  cross,
  scale,
  unit,
  TAU,
  abs,
  sin,
  cos,
  random,
  max,
} from '../kit.ts'
import { arc, skin, bell, mix, cubic, lerp } from './paper.ts'
import { form, mask } from './face.ts'

// Cut-backed strips of black, glossy paper. The shingle beneath each
// strip remains matte. The tears are irregular in both width and length.
export function fringe(g: Joinery) {
  const rand = random(5160234),
    jitter = () => rand() - 0.5
  const dark = 0x1d1c1b
  const inks = [0x181619, 0x121113, 0x1c191b, 0x1c1b1b, 0x262426, 0x141414, 0x131314, 0x201e20]
  function tape(a: V, b: V, c: V, d: V, width: number, out: V, steps: number, thin = false) {
    const seed = rand() * TAU,
      roll = jitter(),
      rag = jitter()
    const direction = unit(sub(d, a))
    const right = unit(cross(direction, out))
    const tilt = unit(cross(right, direction))
    const col = inks[Math.floor(rand() * inks.length)]
    skin(
      g,
      thin ? 1 : 2,
      steps,
      (u, v) => {
        const t = v + (u - 0.5) * rag * 0.17 * v * v
        let q = cubic(a, b, c, d, t)
        const u2 = u * 2 - 1
        const angle = 2 * roll * v + 0.41 * sin(seed + v * 9)
        const w = 0.5 * width * (0.88 + 0.19 * cos(seed + v * 13) - 0.37 * v ** 5)
        const shift = 0.004 * cos(23 * v + seed) + 0.003 * sin(17 * v - seed)
        q = plus(q, scale(right, w * (u2 * cos(angle) + 0.15 * sin(v * 12 + seed))))
        const welt = w * (u2 * sin(angle) + 0.32 * arc(u)) + 0.0081 * sin(17 * t + seed) * arc(v)
        return mask(plus(q, scale(tilt, shift + welt)))
      },
      col,
      k.foil,
      (_, u, v) => [u, 0.91 * v + Math.floor(seed * 4)],
      false,
    )
  }
  // A dark backing stops light showing through the crown. The hairline
  // parts off centre, with a substantially lower edge on the right.
  const hairline = (a: number) => -0.23 + 1.48 * bell((a - 0.165) / 1.12) + 0.059 * cos(4 * a)
  const cap = (a: number, v: number): V => {
    const h = mix(hairline(a), 1.57, v)
    const head = form(a, h)
    const trim = 0.034 + 0.009 * cos(11 * a + v * 4) + 0.011 * sin(19 * a - 2 * v)
    return plus(head, [sin(a) * trim, 0.021 * sin(h), cos(a) * trim])
  }
  skin(g, 54, 12, (u, v) => mask(cap((u - 0.5) * TAU, v)), dark, k.fibre)
  function curtain(a: number, v: number): V {
    const sx = sin(a),
      cz = cos(a)
    const length = 1.49 + 0.125 * cos(5 * a) + 0.039 * sin(a * 9)
    const y = 0.382 - v * length
    const r =
      0.492 +
      0.036 * sin(4 * v) +
      0.064 * v -
      0.15 * bell((v + 0.08) / 0.245) +
      0.025 * cos(a * 14 + 2.11 * v)
    return [r * sx + 0.018 * sin(v * 6 + a * 11), y, r * cz - 0.055 - 0.044 * v]
  }
  const opening = (v: number) => 1.143 - 0.576 * v + 0.054 * cos(v * 7)
  skin(
    g,
    42,
    14,
    (u, v) => {
      const cut = opening(v)
      return mask(curtain(mix(cut, TAU - cut, u), v))
    },
    0x131112,
    k.fibre,
    undefined,
    false,
    true,
  )
  // Long locks start from the part rather than sprouting radially.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 31; i++) {
      const t = i / 30,
        z = mix(0.274, -0.419, t)
      const q = 0.137 - 0.125 * t + 0.022 * jitter()
      const h = 0.604 - 0.223 * max(0, -z / 0.42) ** 2 - 0.047 * max(0, z / 0.274) ** 2
      const start: V = [q, h, z]
      const end: V = [
        s * (0.398 + 0.104 * rand()) * (1 - 0.68 * t ** 3),
        -0.037 + 0.235 * rand(),
        z + 0.055 * cos(t * 4),
      ]
      const high: V = [s * 0.285, h + 0.039, z + 0.114 * cos(t * 3.7)]
      const roll: V = [s * (0.481 - 0.217 * t ** 3), 0.413, z + 0.123 * jitter()]
      tape(start, high, roll, end, 0.054 + 0.074 * rand(), [s * 0.3, 1, 0.35 - t], 8)
    }
    for (let i = 0; i < 15; i++) {
      const t = i / 14
      const first: V = [0.117 + 0.052 * jitter(), 0.537 + 0.091 * t, 0.279 - 0.174 * t]
      const last: V = [s * (0.383 + 0.089 * t), 0.072 + 0.127 * jitter(), 0.254 - 0.075 * t]
      tape(
        first,
        [s * 0.224, 0.508 + 0.118 * t, 0.36 - 0.087 * t],
        [s * 0.424, 0.363, 0.319 + 0.05 * jitter()],
        last,
        0.051 + 0.056 * rand(),
        [s * 0.48, 0.451, 1],
        8,
      )
    }
  }
  for (let i = 0; i < 182; i++) {
    const v = rand() * 0.69,
      open = opening(v)
    const a = mix(open, TAU - open, (i + rand()) / 182)
    const end = Math.min(1.089, v + 0.313 + 0.426 * rand()),
      lift = 0.014 + 0.078 * rand(),
      turn = jitter() * 0.376
    const point = (q: number, f: number): V => {
      const t = mix(v, end, q),
        angle = a + turn * q
      const out: V = [sin(angle), 0, cos(angle)]
      return plus(curtain(angle, t), scale(out, lift * f))
    }
    tape(
      point(0, -0.09),
      point(0.29, 1.85),
      point(0.72, 0.68),
      point(1, 1.34),
      0.031 + rand() * 0.104,
      [sin(a), 0, cos(a)],
      6,
      i % 3 === 1,
    )
  }
  // Several loose ends lift away from the edge of the rubberised hood.
  for (const s of [-1, 1])
    for (let i = 0; i < 14; i++) {
      const y = 0.32 - rand() * 0.869,
        z = 0.061 + 0.32 * rand(),
        l = 0.044 + 0.157 * rand()
      tape(
        [0.413 * s, y, z],
        [0.525 * s, y - 0.141, z + 0.047],
        [s * (0.521 + l * 0.476), y - 0.31, z - 0.03],
        [s * (0.5 + l), y - 0.31 - 0.205 * jitter(), z - 0.1 * rand()],
        0.012 + 0.042 * rand(),
        [s * 0.4, 0.21, 1],
        5,
        true,
      )
    }

  // A bell-shaped mass falls over the chest. The short moustache is a
  // separate layer, so that the lip and the opening stay clear from below.
  function beard(u: number, v: number): V {
    const t = u * 2 - 1,
      f = abs(t),
      a = 1 - f * f
    const x = t * (0.382 + 0.123 * arc(v) - 0.046 * v) + 0.027 * sin(3 * v)
    const y = -0.462 + 0.243 * f ** 1.74 - v * (0.61 + 0.027 * cos(t * 7) - 0.105 * f)
    const z = 0.381 + 0.084 * a + 0.027 * cos(v * 6 + t * 2.1) + 0.161 * v - 0.147 * f ** 3
    return [x, y, z]
  }
  skin(g, 27, 10, (u, v) => mask(beard(u, v)), dark, k.fibre, undefined, false, true)
  for (let i = 0; i < 156; i++) {
    const u = rand(),
      v = rand() * 0.73,
      end = Math.min(0.976 + rand() * 0.114, v + 0.398 + 0.352 * rand())
    const turn = jitter() * 0.146,
      puff = 0.039 + 0.086 * rand()
    const p = (t: number, f: number) =>
      plus(beard(u + t * turn, mix(v, end, t)), [0.041 * sin(i + t * 6) * t, 0, puff * f])
    tape(
      p(0, 0),
      p(0.26, 1.33),
      p(0.71, 0.76),
      p(1, 0.91),
      0.022 + 0.059 * rand(),
      [u - 0.5, 0.02, 1],
      7,
      i % 3 === 0,
    )
  }
  for (const s of [-1, 1]) {
    const corner = (u: number, v: number): V => {
      const x = s * (0.368 * u + 0.048 * v * u)
      const y = -0.154 + 0.009 * arc(u) - 0.149 * v - 0.133 * u * u - 0.051 * v * u + 0.011 * arc(u)
      const z = 0.558 - 0.207 * u * u + 0.031 * arc(v) + 0.011 * arc(u * 2)
      return [x, y, z]
    }
    skin(g, 18, 6, (u, v) => mask(corner(u, v)), dark, k.fibre, undefined, false, s > 0)
    for (let i = 0; i < 45; i++) {
      const u = (i + rand()) / 45,
        l = 0.813 + 0.242 * rand() + 0.683 * u
      const delta = 0.085 + 0.254 * rand(),
        dep = 0.014 + 0.042 * rand()
      const p = (t: number, h: number) => plus(corner(u + t * delta, t * l), [0, 0, dep * h])
      tape(
        p(0, 0.0),
        p(0.25, 1.18),
        p(0.61, 1.28),
        p(1, 0.71),
        0.018 + 0.047 * rand(),
        [s * u * 0.9, 0.3, 1],
        5,
        i % 3 === 2,
      )
    }
    // A different number of long face-framing pieces on either side is
    // intentional. The loose fall crosses one temple but leaves both eyes.
    for (let i = 0; i < (s > 0 ? 31 : 14); i++) {
      const t = rand(),
        x = ((s > 0 ? 0.269 : 0.366) + t * 0.105) * s
      const z = (s > 0 ? 0.424 : 0.329) - 0.095 * t + 0.026 * jitter()
      const a: V = [x, 0.326 + 0.172 * jitter(), z]
      const d: V = [x + s * 0.127 * jitter(), (s > 0 ? -0.76 : -0.658) - 0.437 * rand(), z + 0.178]
      tape(
        a,
        lerp([x, 0.049, z + 0.121], [x + s * 0.16, 0.061, z + 0.15], t),
        [x + s * 0.059, -0.55, z + 0.228],
        d,
        0.028 + 0.054 * rand(),
        [s * 0.36, 0.028, 1],
        9,
      )
    }
  }
}
