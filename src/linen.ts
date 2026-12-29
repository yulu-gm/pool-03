import * as T from 'three'
import { type Kit, seeded, X, dirZ, up, pi } from './workshop'
import type { V } from './plan'
import { bolt, screw } from './hardware'
import { graphic, fill, line, type } from './print'

const chrome = 0xa6a8a1,
  rubber = 0x302e2b,
  black = 0x242225,
  buff = 0xb08245
const { sin, cos, sign, pow, abs } = Math
const rounded = (x: number, exponent: number) => sign(x) * pow(abs(x), exponent)
// Coordinates on the fabric are retained through all the folds, keeping
// the woven bands registered to the free edge. Bake a back face for the
// open sheets, including the inside of the linen sack.
function cloth(
  k: Kit,
  U: number,
  VV: number,
  colour: number,
  m: number,
  point: (u: number, v: number) => V,
  two = false
) {
  const geo = new T.PlaneGeometry(1, 1, U, VV)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...point(uv.getX(i), uv.getY(i)))
  function finish() {
    geo.computeVertexNormals()
    k.add(geo, X, [1, 1, 1], colour, m)
  }
  finish()
  if (two) {
    const ix = geo.index!.array
    for (let i = 0; i < ix.length; i += 3) {
      const swap = ix[i + 1]
      ix[i + 1] = ix[i + 2]
      ix[i + 2] = swap
    }
    finish()
  }
  geo.dispose()
}

// A folded bath sheet has a broad bend at the fold and two thin rolled
// edges at the other end. Vary the set of each layer and its end hems.
function folded(k: Kit, w: number, h: number, d: number, seed: number, colour: number) {
  const phi = seed * 2.277
  for (const layer of [0, 1]) {
    const cy = (0.256 + 0.49 * layer) * h
    const top = layer === 1
    cloth(k, 25, 28, colour, 157, (u, v) => {
      const a = (u - 0.5) * pi,
        b = 2 * pi * (v - 0.25)
      const cap = rounded(cos(a), 0.168)
      const x = sin(a)
      const rz = rounded(cos(b), 0.236) * cap
      const ry = rounded(sin(b), 0.494) * cap
      const soft = sin(8.21 * x + phi + 2.8 * rz) + 0.51 * sin(15.3 * x + 1.8 * phi - 6.24 * rz)
      const end = sin(rz * 11.6 + phi)
      return [
        x * w * (top ? 0.491 : 0.495) + 0.0019 * end + 0.003 * rz * (top ? 1 : -1),
        cy + ry * h * 0.271 + h * (0.014 * soft + 0.018 * end) + 0.00091 * cos(33 * x + phi),
        rz * d * (top ? 0.478 : 0.493) + 0.0023 * soft + 0.0022 * end - 0.00076 * sin(x * 29 + phi),
      ]
    })
  }
}
function sack(k: Kit) {
  const centre = 0.524
  const profile = (u: number, v: number): V => {
    const t = 2 * pi * u
    const height = 0.258 + 0.718 * v
    const belly = sin(pi * v)
    const pinch = cos(t * 8 + 0.784 * sin(t * 5) + 1.221 * v)
    const sag = 0.022 * (1 - cos(8 * t)) + 0.061 * pow(abs(cos(t)), 12)
    const gusset = 0.0145 * sin(19 * t + 0.677 * sin(5 * v + t) + v * 3.27) * pow(v, 1.67)
    const fold = 0.008 * sin(16 * t + 0.91 * sin(v * 8) + sin(5 * t + 0.18 * v)) + 0.007 * pinch
    const wrinkle = 0.013 * sin(v * 27 + 1.41 * sin(t * 3 + v) + 4 * t) * pow(1 - v, 1.53)
    const r = fold * (0.411 + 0.747 * v) + wrinkle + 0.021 * sin(5 * t + v * 4.1) * belly + gusset
    return [
      centre + rounded(cos(t), 0.547) * (0.133 + 0.024 * belly + r * 0.61),
      height - pow(v, 3) * sag + 0.012 * sin(8 * t + v * 5.7) * belly - 0.037 * (1 - v) * abs(sin(t)),
      -rounded(sin(t), 0.545) * (0.207 + 0.072 * belly + r),
    ]
  }
  cloth(k, 88, 27, 0xb4844a, 158, profile, true)
  const edge = Array.from({ length: 65 }, (_, i) => profile(i / 64, 1))
  k.pipe(edge, 0.007, 0x74542e, 158, 88, 6)
  for (const s of [-1, 1]) {
    for (const t of [0.125, 0.25, 0.375]) {
      const j = s === -1 ? t : 1 - t
      const [x, y, z] = profile(j, 0.969)
      const p: V = [x, y, z + s * 0.0053]
      k.ring(p, 0.009, 0.0024, 0xa58153, 14, X, 16, 6)
      const theta = t === 0.125 ? -1 : 1
      const hook: V[] = [
        p,
        [x + 0.009 * theta, y - 0.01, z + s * 0.011],
        [x + 0.011 * theta, y + 0.011, s * 0.231],
        [x + 0.005 * theta, 1.009, s * 0.251],
        [x, 1.031, s * 0.237],
        [x - 0.002 * theta, 1.027, s * 0.22],
        [x - 0.002 * theta, 1.009, s * 0.212],
        [x, 1, s * 0.21],
      ]
      k.pipe(hook, 0.0027, chrome, 161, 22, 6)
    }
  }
  // Creased, loose linen protruding through the mouth of the sack.
  for (let i = 0; i < 4; i++) {
    const y = 0.817 + 0.032 * i
    k.at([centre - 0.012 + 0.008 * i, y, 0.031 * cos(4 * i)], 0.074 * i, () => {
      cloth(
        k,
        22,
        23,
        i % 2 ? 0xaca38a : 0xcec5b4,
        157,
        (u, v) => {
          const a = (u - 0.5) * pi,
            b = pi * 2 * v
          const fold = sin(9 * a - 2.313 * i + b) + 0.672 * sin(b * 5 + a * 2.9)
          return [0.111 * sin(a), 0.057 * cos(a) * cos(b) + 0.018 * fold, 0.164 * cos(a) * sin(b)]
        },
        true
      )
    })
  }
}

function drying(k: Kit) {
  // Three stages in arc length: inside drop, contact arc, outside drop.
  // Loft the towel about a 32 mm rail. The free hem fans out further
  // than the compressed loop on the rail.
  const radius = 0.0227,
    left = 0.332,
    len = left + pi * radius + 0.561
  const curve = (u: number, v: number): V => {
    const s = v * len - left,
      theta = Math.max(0, Math.min(pi, s / radius))
    const fall = -Math.min(s, 0) + Math.max(0, s - pi * radius)
    const z = (u - 0.5) * 0.337
    const phase = 7.7 * pi * u + 0.884 * fall + 0.62 * Math.sin(8.24 * u - 2.74 * fall)
    const slack = Math.min(1, fall * 4.23)
    const ripple = sin(phase) + 0.482 * cos(2.27 * phase) + 0.265 * cos(3.2 * phase + 0.715)
    return [
      -0.605 + cos(theta) * (radius + slack * (0.018 + 0.021 * ripple + 0.009 * sin(6.28 * u))),
      1.034 +
        radius * sin(theta) -
        fall +
        slack * (0.006 * cos(9 * u + 0.31) + 0.008 * ripple - 0.007 * pow(abs(u - 0.5) * 2, 3)),
      z * (1 + 0.093 * slack) - 0.008 + fall * 0.031 + 0.004 * sin(phase + 0.27) * slack,
    ]
  }
  cloth(k, 41, 47, 0xece1c5, 159, curve, true)
  for (const v of [0, 1])
    k.pipe(
      Array.from({ length: 31 }, (_, i) => curve(i / 30, v)),
      0.0026,
      0xd8cbac,
      157,
      40,
      5
    )
}
function caster(k: Kit, x: number, z: number, turn: number) {
  const { box, lathe, cyl, rod } = k
  k.at([x, 0, z], turn, () => {
    box([0, 0.161, 0], [0.103, 0.017, 0.078], 0x55534f, 1)
    cyl([0, 0.145, 0], 0.042, 0.017, 0x82766a, 1)
    for (const s of [-1, 1]) {
      box([0.013, 0.105, s * 0.031], [0.042, 0.087, 0.008], 0x8b8881, 161, [0, 0, 0.32])
      cyl([0.026, 0.067, s * 0.019], 0.041, 0.009, 0x827967, 1, dirZ, 0.045)
      cyl([0.026, 0.067, s * 0.024], 0.028, 0.004, 0x504f4a, 1, dirZ)
      bolt(k, [0.026, 0.067, s * 0.035], 0.012, chrome, s > 0 ? X : [0, pi, 0])
    }
    rod([0.026, 0.067, -0.043], [0.026, 0.067, 0.043], 0.008, chrome, 161)
    lathe(
      [0.026, 0.067, 0],
      [
        [0.043, -0.014],
        [0.048, -0.02],
        [0.06, -0.019],
        [0.066, -0.016],
        [0.067, -0.011],
        [0.067, 0.011],
        [0.066, 0.016],
        [0.06, 0.019],
        [0.048, 0.02],
        [0.043, 0.014],
      ],
      rubber,
      160,
      dirZ,
      22
    )
    cyl([0.026, 0.067, 0.0], 0.046, 0.037, 0x39352e, 7, dirZ)
  })
}
const roll = (k: Kit, x: number, y: number, z: number) => {
  k.lathe(
    [x, y, z],
    [
      [0.02, -0.05],
      [0.057, -0.05],
      [0.059, -0.047],
      [0.059, 0.046],
      [0.056, 0.049],
      [0.021, 0.049],
      [0.02, 0.048],
    ],
    0xf6ecd5,
    164,
    X,
    31
  )
  k.lathe(
    [x, y, z],
    [
      [0.019, 0.048],
      [0.019, -0.049],
    ],
    0xb59168,
    29,
    X,
    21
  )
  const spin = 1.73 * sin(21.647 * x - 8.124 * z + y)
  k.at([x, y, z], spin, () => {
    // The tail follows the roll, then springs away from the last turn.
    cloth(
      k,
      8,
      10,
      0xf9eeda,
      164,
      (u, v) => {
        const a = u * 1.17 - 0.714,
          r = 0.0597 + 0.0068 * u * u * u + 0.0007 * cos(5.45 * v) * u
        return [r * sin(a), (v - 0.5) * 0.0953 - 0.0027 * u, r * cos(a)]
      },
      true
    )
  })
}
const bottle = (large: boolean) =>
  graphic('linen-label' + large, 172, 98, (g, w, h) => {
    const pigment = large ? '#1d4e47' : '#803025'
    fill(g, '#d5ceae', 0, 0, w, h)
    fill(g, pigment, 0, 0, w, 13)
    type(g, 'G R A N D', 86, 29, 16, '#464039', 108, 'bold serif')
    type(g, large ? 'HAND SOAP' : 'POLISH', 86, 51, 18, pigment, 109, 'bold serif')
    for (let i = 0; i < 4; i++) line(g, '#918766', 1.42, 37, 67 + i * 4.24, 135 - i * 3, 67 + i * 4.24)
    fill(g, pigment, 0, h - 8, w, 8)
  })
const card = graphic('linen-cart', 224, 302, (g, w, h) => {
  const blue = '#34484d',
    brown = '#705347'
  fill(g, '#e8e0ca', 0, 0, w, h)
  type(g, 'THE GRAND', w / 2, 24, 18, brown, 169, 'bold serif')
  type(g, 'H O U S E K E E P I N G', w / 2, 42, 10, blue)
  line(g, brown, 1, 12, 53, w - 12, 53)
  type(g, 'ROOM', 36, 67, 11, blue)
  for (let j = 0; j < 4; j++) type(g, ['SV', 'OC', 'T', 'INSP.'][j], 79 + 37 * j, 67, 9, blue)
  for (let i = 0; i < 11; i++) {
    const y = 78 + i * 19
    line(g, '#b4a795', 1, 14, y, 210, y)
    if (i < 10) type(g, String(501 + i), 34, y + 9, 13, brown)
    if (i < 4 || i === 5) line(g, blue, 1.8, 72, y + 11, 75, y + 15, 87, y + 3)
    if (i === 4) line(g, blue, 1.9, 103, y + 9, 113, y + 14, 124, y + 3)
    if (i === 3 || i === 0) line(g, blue, 1.6, 153, y + 16, 163, y + 5)
  }
  for (const x of [13, 59, 96, 133, 170, 210]) line(g, '#aaa494', 1, x, 59, x, 268)
  type(g, '5 WEST', 46, 282, 11, brown)
})
function amenities(k: Kit) {
  const { at, cyl, box, lathe, bevel } = k
  // White half-gallon jug, an amber pump bottle and a stack of soap boxes.
  for (const [x, z, h, r, tone] of [
    [-0.228, -0.118, 0.215, 0.061, 0xb4b080],
    [-0.077, -0.123, 0.168, 0.048, 0x715126],
  ]) {
    at([x, 0, z], 0, () => {
      lathe(
        X,
        [
          [0, 0],
          [0.91 * r, 0],
          [r, 0.012],
          [r, h * 0.719],
          [0.941 * r, h * 0.81],
          [0.018, h * 0.91],
          [0.018, h],
          [0.0, h],
        ],
        tone,
        163,
        X,
        23
      )
      cyl([0, h * 0.395, 0], r + 0.0009, h * 0.396, 0xe5ddc3, 29, X, r + 0.0009, 23)
      const tag = new T.CylinderGeometry(
        r + 0.00135,
        r + 0.00135,
        h * 0.387,
        24,
        4,
        true,
        -1.317 + 0.37 * sin(23 * x),
        2.47
      )
      k.wrap(bottle(x < -0.1), tag, [0, h * 0.396, 0], [1, 1, 1], 0xffffff, X, 25)
      tag.dispose()
      cyl([0, h, 0.0], 0.021, 0.03, 0x343936, 27)
      if (x < -0.1) {
        cyl([0, h + 0.025, 0], 0.006, 0.025, 0xa89b72, 161)
        bevel([0.019, h + 0.038, 0.0], [0.061, 0.008, 0.014], 0x262928, 27, 0.002)
        k.pipe(
          [
            [-0.055, h * 0.731, 0],
            [-0.092, h * 0.74, 0.0],
            [-0.095, h * 0.93, 0.0],
            [-0.02, h * 0.909, 0.0],
          ],
          0.009,
          0xbeb990,
          163,
          17,
          8
        )
      }
    })
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < (i === 0 ? 2 : 3); j++) {
      const z = -0.125,
        y = 0.014 + 0.0281 * j
      at([0.046 + i * 0.105, y, z], 0.035 * (i - j), () => {
        bevel(X, [0.101, 0.028, 0.079], 0xd4c8a4, 29, 0.004)
        box([-0.017, 0.0, 0.0], [0.023, 0.0286, 0.0798], 0x7e4941, 29)
        box([0.019, 0.0144, 0.0], [0.025, 0.0006, 0.022], 0x946c48, 29)
      })
    }
  // A stack on a fibreboard clip. Printed faces are real light receivers.
  at([0.114, 0.003, 0.107], 0.076, () => {
    bevel(X, [0.191, 0.006, 0.254], 0x704328, 2, 0.002)
    box([0, 0.004, 0.001], [0.171, 0.003, 0.235], 0xb6a289, 29)
    k.print(card, [0.0, 0.0058, 0.001], 0.171, 0.235, up, 0xf3ebd6, 87)
    bevel([0, 0.011, -0.11], [0.084, 0.011, 0.032], 0x737571, 161, 0.003)
    box([0, 0.017, -0.109], [0.059, 0.002, 0.014], black, 6)
    for (const side of [-1, 1]) k.cyl([side * 0.036, 0.017, -0.107], 0.003, 0.002, chrome, 161)
  })
  at([-0.017, 0.005, 0.119], -0.147, () => {
    cyl(X, 0.0047, 0.17, 0xe9ac38, 29, dirZ, 0.0047, 7)
    cyl([0, 0, -0.091], 0.0045, 0.013, 0xbd976e, 29, dirZ, 0.0005, 7)
    cyl([0, 0, 0.083], 0.005, 0.012, chrome, 161, dirZ)
    cyl([0, 0, 0.092], 0.005, 0.007, 0xa85748, 29, dirZ)
  })
  for (let i = 0; i < 2; i++)
    at([-0.196, 0.0, 0.061 + i * 0.111], -0.059 + i * 0.107, () =>
      folded(k, 0.186, 0.057, 0.107, 8 + i, 0x88998b)
    )
}
export function linenCart(k: Kit) {
  const { at, box, bevel, cyl, rod, pipe } = k
  const random = seeded(39057)
  // Non-marking bumpers wrap the whole wheelbase. Each swivel and
  // trailing hub rotates about its own kingpin.
  for (const x of [-0.371, 0.462])
    for (const s of [-1, 1]) caster(k, x, 0.201 * s, x < 0 ? 0.074 + s * 0.081 : 2.754 + s * 0.26)
  bevel([0.117, 0.19, 0], [1.222, 0.046, 0.587], rubber, 160, 0.016)
  bevel([0.117, 0.213, 0.0], [1.196, 0.025, 0.573], 0x696a62, 1, 0.009)
  for (const s of [-1, 1]) {
    box([s * 0.339, 0.606, 0], [0.024, 0.767, 0.528], 0x855633, 33)
    box([s * 0.341, 0.632, 0.264], [0.029, 0.81, 0.019], 0x6e6756, 161)
    for (const side of [-1, 1]) {
      rod([s * 0.353, 0.223, side * 0.232], [s * 0.353, 1.016, side * 0.232], 0.015, chrome, 161, 0.015, 12)
      for (const y of [0.287, 0.722, 0.938]) {
        cyl([s * 0.353, y, side * 0.232], 0.018, 0.043, 0x665643, 161)
        bolt(k, [s * 0.369, y, side * 0.232], 0.006, chrome, [0, (s * pi) / 2, 0])
      }
    }
    for (const y of [0.258, 0.495, 0.735, 0.953]) screw(k, [s * 0.341, y, 0.2745], 0.005, chrome)
  }
  box([0, 0.59, -0.256], [0.655, 0.735, 0.014], 0x53351f, 2)
  for (const [h, depth] of [
    [0.237, 0.023],
    [0.477, 0.017],
    [0.726, 0.017],
    [0.963, 0.029],
  ]) {
    box([0.0, h - depth * 0.5, 0.006], [0.655, depth, 0.518], 0x7b4d2d, 2)
    box([0.0, h - depth * 0.5, 0.267], [0.654, depth + 0.001, 0.007], 0x907454, 1)
  }
  const ecru = [0xf0e5ce, 0xe8dbc7, 0xe9e1d4, 0xd5ccb9, 0xe5d9c3, 0xc9bc9e]
  for (const x of [-0.159, 0.159])
    for (const [y, num, thick] of [
      [0.237, 3, 0.068],
      [0.477, x < 0 ? 4 : 3, 0.051],
      [0.726, x < 0 ? 2 : 0, 0.072],
    ]) {
      for (let i = 0; i < num; i++) {
        const seed = random() * 931
        const depth = 0.377 + random() * 0.051
        const w = 0.279 + random() * 0.019
        at(
          [x + 0.013 * (random() - 0.5), y + i * thick, 0.019 + random() * 0.018],
          0.045 * (random() - 0.5),
          () => {
            folded(k, w, thick, depth, seed, ecru[Math.floor(5 * random())])
          }
        )
      }
    }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 3; j++) roll(k, 0.091 + 0.126 * i, 0.776, -0.089 + 0.126 * j)
  roll(k, 0.131, 0.876, 0.126)
  roll(k, 0.186, 0.876, -0.051)
  for (const s of [-1, 1]) {
    box([0, 0.991, s * 0.257], [0.657, 0.056, 0.012], 0x433d34, 27)
    box([0.0, 1.022, s * 0.257], [0.661, 0.009, 0.014], 0x948572, 161)
    box([s * 0.34, 0.996, 0.0], [0.017, 0.04, 0.503], 0x534841, 27)
  }
  pipe(
    [
      [0.353, 0.964, -0.232],
      [0.358, 1.005, -0.232],
      [0.417, 1.014, -0.232],
      [0.614, 1.014, -0.232],
      [0.677, 1.014, -0.201],
      [0.686, 1.014, -0.122],
      [0.686, 1.014, 0.122],
      [0.677, 1.014, 0.201],
      [0.614, 1.014, 0.232],
      [0.417, 1.014, 0.232],
      [0.358, 1.005, 0.232],
      [0.353, 0.964, 0.232],
    ],
    0.014,
    chrome,
    161,
    41,
    10
  )
  for (const s of [-1, 1])
    pipe(
      [
        [-0.356, 0.712, s * 0.232],
        [-0.46, 0.86, s * 0.232],
        [-0.605, 0.992, s * 0.232],
        [-0.605, 1.034, s * 0.21],
        [-0.605, 1.034, s * 0.171],
      ],
      0.015,
      chrome,
      161,
      18,
      10
    )
  rod([-0.605, 1.034, -0.175], [-0.605, 1.034, 0.175], 0.016, 0x6d6354, 161)
  for (const s of [-1, 1]) cyl([-0.353, 1.016, s * 0.232], 0.015, 0.011, rubber, 6)
  drying(k)
  sack(k)
  at([0, 0.963, 0], 0, () => amenities(k))
}
