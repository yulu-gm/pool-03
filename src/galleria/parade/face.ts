import { type Joinery, type V, PI, abs, sin, cos, min, max, k, plus } from '../kit.ts'
import { skin, oval, bell, mix, arc } from './paper.ts'

// Head coordinates are in metres on the unpainted mask. The whole cast
// looks down a little, including the glass, lids, central ridge and hair.
// Neither pupil is billboarded or coupled to the position of the player.
export function mask([x, y, z]: V): V {
  // Register the brow and the hair at the crown, not at the chin.
  x *= 1.062
  y = 0.609 + 1.071 * (y - 0.609)
  const down = 0.213,
    bank = -0.072,
    yaw = 0.047
  const h = y * cos(down) - z * sin(down),
    d = y * sin(down) + z * cos(down)
  const r = x * cos(yaw) + d * sin(yaw)
  return [
    r * cos(bank) - h * sin(bank) - 0.024,
    3.796 + h * cos(bank) + r * sin(bank),
    d * cos(yaw) - x * sin(yaw) + 0.086,
  ]
}
const rose = 0xe5a08b,
  scarlet = 0xd55a60,
  dark = 0x2a1615
const socket = (u: number, s: number) => 0.166 - (s < 0 ? 0.097 : 0.108) * u + 0.009 * arc(u) + s * 0.007
function width(y: number) {
  const curve = Math.max(0.00004, 1 - (y / 0.601) ** 2)
  return 0.446 * Math.pow(curve, 0.41) * (1 - 0.11 * bell((y + 0.38) / 0.143) + 0.021 * bell(y / 0.1))
}
function under(x: number, y: number) {
  const t = abs(x),
    s = x < 0 ? -1 : 1,
    u = (t - 0.06) / 0.323
  const a = (t - 0.221) / 0.178,
    h = y - socket(u, s)
  const depth = 0.416 * Math.pow(max(0.00001, 1 - (y / 0.601) ** 2), 0.375)
  const plane = depth * Math.pow(max(0.0, 1 - (x / width(y)) ** 2), 0.373)
  const cheek = bell((t - 0.257) / 0.146) * bell((y + 0.046 + 0.146 * (t - 0.264)) / 0.085)
  const brow = bell((h - 0.156 + 0.083 * a * a) / 0.045) * bell(a / 1.12)
  const wrinkle = bell((y - 0.348 + 0.005 * sin(x * 28)) / 0.011) * bell(t / 0.24)
  return (
    plane +
    0.053 * cheek +
    0.041 * brow -
    0.103 * bell(a / 0.986) * bell(h / 0.119) +
    0.069 * bell((y + 0.263) / 0.197) * bell(t / 0.28) -
    0.037 * bell((t - 0.162 + 0.31 * (y + 0.228)) / 0.024) * bell((y + 0.229) / 0.105) +
    0.037 * bell(x / 0.066) * bell((y - 0.19) / 0.086) -
    0.005 * wrinkle +
    0.008 * sin(x * 14 + y * 8)
  )
}
function bump(x: number, y: number) {
  return (
    0.00163 * sin(31 * x - 17 * y) * cos(63 * y) +
    0.00136 * sin(68 * x + 39 * y) * sin(95 * y - 32 * x) +
    0.0017 * cos(22 * x + 24 * y)
  )
}
export function form(a: number, h: number): V {
  const y = 0.601 * sin(h),
    x = width(y) * sin(a),
    side = cos(a)
  const z = side < 0 ? 0.428 * side * cos(h) : under(x, y) * min(1, side * 7)
  return [x + 0.0029 * sin(12 * y), y, z + bump(x, y) * side]
}
const local = (u: number, v: number): V => {
  const t = u * 2 - 1,
    h = v * 2 - 1
  return form(PI * t * (0.57 + 0.43 * t * t), h * 1.568 * (0.71 + 0.29 * h * h))
}

// Each opening follows a pair of differently curved splines. Build the
// convex insert before turning the folded lip back into the socket.
function eyes(g: Joinery, s: number) {
  const left = s < 0
  const at = (u: number, side: number) => {
    const amp = Math.pow(arc(u), 0.729)
    const x = s * (0.06 + 0.32 * u)
    const y = socket(u, s) + side * amp * (side > 0 ? 0.081 : 0.072) * (left ? 1 : 0.976)
    const end = 0.441 - 0.175 * u + 0.032 * amp
    const depth = bell((x - s * (left ? 0.218 : 0.198)) / 0.097) * bell((y - (left ? 0.104 : 0.12)) / 0.109)
    const z = end + amp * (0.006 + 0.027 * (1 - side * side)) + 0.043 * depth * (1 - side * side)
    return [x, y, z] as V
  }
  skin(
    g,
    32,
    16,
    (u, v) => mask(at(u, 2 * v - 1)),
    0x947c68,
    k.vitreous,
    (_, u, v) => {
      const [x, y] = at(u, 2 * v - 1)
      return [x - s * (left ? 0.218 : 0.198), y - (left ? 0.104 : 0.12)]
    },
    false,
    left,
  )
  for (const edge of [-1, 1]) {
    const top = edge > 0
    const lip = (u: number, v: number): V => {
      const [x, y, z] = at(u, edge)
      const swell = arc(u) ** 0.52
      const r = swell * 0.87 + 0.13
      const tab = s * 0.003 * sin(u * 45.166) * arc(v)
      const X = x + s * (2 * u - 1) * 0.024 * v + tab
      const Y = y + edge * v * (top ? 0.114 : 0.078) * r + 0.006 * arc(v)
      const roll = top ? 0.036 : 0.027
      const Z =
        mix(z + 0.002, under(X, Y) - 0.011, v * v) +
        roll * arc(v ** 0.636) * r -
        0.014 * bell((v - 0.717) / 0.093) * swell +
        0.0022 * cos(u * 66) * arc(v)
      return mask([X, Y, Z])
    }
    skin(
      g,
      30,
      10,
      lip,
      top ? 0xe8ac96 : 0xe2a58a,
      k.lid,
      (_, u, v) => [u, edge * (0.01 + v)],
      false,
      s * edge < 0,
    )
    // Shadows of the individual painted lashes remain static on the
    // folded paper. They turn with the mask, even in a mirror.
    if (top) {
      for (let i = 0; i < 13; i++) {
        const u = 0.054 + 0.074 * i
        const spread = (i / 12 - 0.42) * 0.083
        const length = 0.283 + 0.249 * arc(i / 14 + 0.073)
        // Conform the painted strokes to the turned rim. Flat triangles
        // across the fold used to disappear halfway up the eyelid.
        skin(
          g,
          1,
          6,
          (a, b) => {
            const w = (a - 0.5) * (0.022 - 0.016 * b)
            const x = u + spread * b + w
            return plus(lip(x, length * b + 0.003), [0, 0.0003, 0.0039 + 0.006 * b * b])
          },
          0x352321,
          k.fibre,
          undefined,
          false,
          left,
        )
      }
    }
  }
  // The angular black brow is a separate piece. Its inner tip stands
  // proud of the nose and casts the narrow shadow in the reference.
  skin(
    g,
    26,
    4,
    (u, v) => {
      const x = s * (0.029 + 0.349 * u + 0.006 * (1 - v))
      const span = 0.033 * (1 - u ** 2.0) + 0.003 + 0.009 * bell((u - 0.15) / 0.22)
      const y =
        0.298 -
        0.078 * u +
        0.038 * arc(u) +
        0.004 * s +
        span * (v - 0.5) +
        0.0019 * cos(u * 32) -
        0.017 * bell(u / 0.088)
      return mask([x, y, under(x, y) + 0.009 + 0.012 * arc(v) + 0.004 * arc(u)])
    },
    0x402623,
    k.fibre,
    undefined,
    false,
    left,
  )
}

// The bridge has three planes and a blunt return under its tip. Each
// section is [height, half width of top, side flange, depth, return].
function nose(g: Joinery) {
  const sections = [
    [-0.221, 0.039, 0.104, 0.453, 0.384],
    [-0.195, 0.049, 0.118, 0.551, 0.408],
    [-0.166, 0.053, 0.127, 0.691, 0.422],
    [-0.139, 0.05, 0.118, 0.697, 0.428],
    [-0.113, 0.047, 0.109, 0.665, 0.427],
    [-0.041, 0.042, 0.099, 0.612, 0.419],
    [0.059, 0.029, 0.079, 0.526, 0.398],
    [0.162, 0.022, 0.063, 0.462, 0.377],
    [0.224, 0.023, 0.068, 0.445, 0.395],
    [0.258, 0.024, 0.066, 0.401, 0.393],
  ]
  const section = (u: number, v: number): V => {
    const i = Math.round(v * (sections.length - 1)),
      [y, tip, w, d, h] = sections[i]
    const f = (u - 0.5) * 2,
      t = abs(f),
      a = min(t * 2, 1),
      b = max(t * 2 - 1, 0)
    const x = Math.sign(f) * mix(a * tip, w, b) + 0.009 * (1 - v)
    return [x, y + 0.009 * a * (1 - v) - 0.018 * b * (1 - v), mix(d - 0.003 * a, h, b) + bump(x, y)]
  }
  for (let part = 0; part < 3; part++) {
    const lo = [0, 0.25, 0.75][part],
      hi = [0.25, 0.75, 1][part]
    skin(
      g,
      4,
      sections.length - 1,
      (u, v) => mask(section(mix(lo, hi, u), v)),
      [0xd47f5c, 0xe2a182, 0xc06e53][part],
      k.gesso,
      undefined,
      false,
    )
  }
  for (const s of [-1, 1]) {
    // Folded, flared nostrils. The bottom is a dark inset below the
    // turned-up ridge rather than a pair of black dots on the face.
    const curl = (u: number, v: number): V => {
      const a = (u - 0.5) * 2.94
      const rad = 0.072 + 0.021 * v
      const x = s * (0.102 + rad * sin(a) + 0.01 * v)
      const y = -0.194 + 0.005 * sin(a) + 0.067 * cos(a) + 0.014 * arc(v) + v * 0.032
      const z = 0.553 - 0.059 * sin(a) + 0.031 * cos(a) - 0.145 * v + 0.006 * arc(v)
      return [x, y, z]
    }
    skin(g, 16, 5, (u, v) => mask(curl(u, v)), 0xb76a48, k.gesso, undefined, false, s < 0)
    skin(
      g,
      16,
      3,
      (u, v) => {
        const [x, y, z] = curl(u, 0)
        return mask([x, y - 0.018 * v - 0.007 * arc(v), z - 0.064 * v])
      },
      0x914327,
      k.gesso,
      undefined,
      false,
      s > 0,
    )
    oval(g, [s * 0.095, -0.178, 0.504], [0.049, 0.019, 0.045], dark, k.gesso, 10, mask)
  }
}
function mouth(g: Joinery) {
  // The black slot, tongue and red lower lip are three distinct levels
  // under the moustache, visible from below when the operator nears it.
  oval(g, [0.002, -0.324, 0.423], [0.214, 0.115, 0.126], 0x210d12, k.mouth, 22, mask)
  oval(g, [-0.011, -0.326, 0.537], [0.07, 0.034, 0.038], 0xb74752, k.mouth, 16, mask)
  const p = [
    [-0.499, 0.11, 0.418],
    [-0.481, 0.127, 0.481],
    [-0.449, 0.146, 0.558],
    [-0.409, 0.157, 0.584],
    [-0.386, 0.166, 0.588],
    [-0.379, 0.166, 0.551],
    [-0.378, 0.164, 0.479],
  ]
  skin(
    g,
    25,
    p.length - 1,
    (u, v) => {
      const [y, w, z] = p[Math.round(v * (p.length - 1))]
      const a = u * 2 - 1
      return mask([
        w * a - 0.007,
        y + 0.015 * a * a + 0.004 * sin(4 * a) + 0.005 * a,
        z - 0.076 * a * a - 0.031 * a ** 8 - 0.004 * sin(5 * a),
      ])
    },
    scarlet,
    k.mouth,
    undefined,
    false,
  )
}
export function face(g: Joinery) {
  skin(
    g,
    84,
    61,
    (u, v) => mask(local(u, v)),
    rose,
    k.face,
    (_, u, v) => {
      const [x, y, z] = local(u, v)
      return [z < 0 ? x + 2 : x, y]
    },
  )
  for (const s of [-1, 1]) eyes(g, s)
  nose(g)
  mouth(g)
}
