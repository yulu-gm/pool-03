import { Joinery, PI, TAU, sin, cos, random, k, type V, plus, scale, sub } from './kit.ts'
import { UP, seats, palms, trees, directory, marquees } from './plan.ts'
import { ivory, bronze, gold, teal, coal } from './structure.ts'

function octagon(g: Joinery, profile: number[][], sides = 8) {
  const t = PI / sides
  for (let i = 0; i < sides; i++) {
    const p = (j: number, a: number): V => [
      (sin(a) * profile[j][1]) / cos(t),
      profile[j][0],
      (cos(a) * profile[j][1]) / cos(t),
    ]
    for (let j = 1; j < profile.length; j++) {
      const [, , c, m] = profile[j]
      const a = t * (2 * i - 1),
        b = t * (2 * i + 1)
      g.panel(p(j - 1, a), p(j - 1, b), p(j, b), p(j, a), c, m)
    }
  }
}
function fountain(g: Joinery) {
  g.group('basin')
  const ceramic = 0x648078,
    cap = 0xb7b0a2,
    copper = 0x58695c
  g.detail(18, () => {
    octagon(g, [
      [0.001, 2.755],
      [0.09, 2.755, bronze, k.steel],
      [0.09, 2.78, bronze, k.enamel],
      [0.421, 2.78, 0xc7beaa, k.stone],
      [0.421, 2.836, 0x746658, k.stone],
      [0.47, 2.836, 0xad9f91, k.stone],
      [0.47, 2.864, bronze, k.brass],
      [0.542, 2.864, cap, k.stone],
      [0.559, 2.846, ivory, k.stone],
      [0.559, 2.523, cap, k.stone],
      [0.544, 2.51, ivory, k.stone],
      [0.476, 2.51, cap, k.stone],
      [0.476, 2.53, bronze, k.brass],
      [0.09, 2.53, ceramic, k.mosaic],
      [0.09, 0.036, 0x669998, k.mosaic],
    ])
    // The pump has been disconnected. The stained mineral line sits
    // above the last film of rainwater in the sunken tile pan.
    octagon(g, [
      [0.107, 2.527],
      [0.107, 0.381, 0x3b7370, k.water],
    ])
    octagon(g, [
      [0.089, 0.672],
      [0.17, 0.672, 0x817266, k.stone],
      [0.17, 0.531, cap, k.stone],
      [0.667, 0.483, ceramic, k.mosaic],
      [0.683, 0.505, bronze, k.brass],
      [0.84, 0.971, 0x8d867a, k.tile],
      [0.926, 0.981, cap, k.stone],
      [0.941, 0.966, ivory, k.stone],
      [0.941, 0.839, cap, k.stone],
      [0.913, 0.816, ivory, k.stone],
      [0.746, 0.621, ceramic, k.mosaic],
      [0.746, 0.025, ceramic, k.mosaic],
    ])
  })
  g.detail(4, () => {
    for (let i = 0; i < 8; i++)
      g.place(0, 0, 0, (TAU * i) / 8, () => {
        for (const s of [-1, 1]) {
          g.box(s * 0.574, 0.5594, 2.681, 0.003, 0.001, 0.332, 0x7c6a58, k.cement)
          g.box(s * 0.575, 0.541, 2.865, 0.003, 0.037, 0.002, 0x674e40, k.cement)
        }
        const r = 1.542
        g.rod([0, 0.186, r], [r * sin(PI / 4), 0.186, r * cos(PI / 4)], 0.021, copper, k.brass)
        g.rod([0, 0.1, r], [0, 0.225, r], 0.042, copper, k.brass, 9)
        g.rod([0, 0.222, r], [0, 0.333, r - 0.052], 0.026, gold, k.brass, 7, 0.014, true)
        g.rod([0, 0.23, r], [0, 0.246, r - 0.01], 0.047, bronze, k.steel, 8, 0.047, true)
        g.rod([0, 0.235, 2.51], [0, 0.26, 2.422], 0.082, copper, k.steel, 12, 0.093, true)
        g.rod([0, 0.263, 2.421], [0, 0.269, 2.415], 0.067, 0x8fa595, k.enamel, 12, 0.065, true)
        if (i % 2) g.rod([0, 0.266, 2.4], [0, 0.09, 2.27], 0.012, bronze)
      })
    // Three clusters of oxidised organ pipes. Hollow, each with a flare,
    // a lip and a dark bore at a different height.
    for (let i = 0; i < 13; i++) {
      const t = (TAU * i) / 13,
        x = 0.331 * sin(t),
        z = 0.331 * cos(t),
        l = 1.13 + 0.284 * (1 + cos(t * 2 + 1.5)) + 0.071 * sin(t * 4.2)
      g.lathe(
        x,
        z,
        [
          [0.738, 0.056],
          [l - 0.18, 0.043],
          [l - 0.096, 0.048],
          [l - 0.01, 0.063],
          [l, 0.058],
          [l, 0.05],
          [l - 0.127, 0.038],
        ],
        i % 3 === 0 ? gold : copper,
        k.brass,
        9
      )
      g.rod([x, l - 0.065, z], [x, l - 0.055, z], 0.044, coal, k.rubber, 9, 0.044, true)
    }
    g.lathe(
      0,
      0,
      [
        [0.731, 0.211],
        [0.931, 0.234],
        [1, 0.183],
        [1.81, 0.112],
        [1.92, 0.202],
        [1.97, 0.205],
        [1.97, 0],
      ],
      copper,
      k.brass
    )
    g.rod([0, 1.97, 0], [0, 2.054, 0], 0.089, bronze, k.steel, 16, 0.068, true)
    const r = random(761)
    for (let j = 0; j < 82; j++) {
      const rad = 1.17 + 1.32 * r(),
        a = r() * TAU,
        x = rad * sin(a),
        z = rad * cos(a)
      g.rod(
        [x, 0.091, z],
        [x, 0.094, z],
        0.012 + 0.006 * r(),
        j % 3 ? 0x91583c : 0x8e8670,
        k.brass,
        6,
        0.015,
        true
      )
    }
  })
}
function planter(g: Joinery, i: number, high: boolean) {
  const w = high ? 1.21 : 1.998,
    y = high ? 0.615 : 0.514
  g.group('planter')
  g.box(0, 0.087, 0, w - 0.13, 0.171, w - 0.13, bronze, k.stone)
  g.box(0, y * 0.5 + 0.061, 0, w - 0.066, y - 0.122, w - 0.066, high ? 0xb2aca2 : 0xc4baa9, k.render)
  for (const s of [-1, 1]) {
    g.box(0, y, s * (w / 2 - 0.073), w, 0.114, 0.146, ivory, k.stone)
    g.box(s * (w / 2 - 0.073), y, 0, 0.146, 0.114, w - 0.292, ivory, k.stone)
  }
  g.flat(-w / 2 + 0.146, w / 2 - 0.146, -w / 2 + 0.146, w / 2 - 0.146, y + 0.002, 0x463324, k.cement)
  const r = random(2115 + i * 3587 + (high ? 244 : 0))
  // The nursery took the living trees when the last leases ended.
  if (high && (i === 1 || i === 3)) {
    g.group('foliage')
    g.detail(1, () => fig(g, y, r))
    return
  }
  if (high || i !== 1) {
    for (let j = 0; j < (i === 2 ? 4 : 17); j++) {
      const x = (r() - 0.5) * (w - 0.42),
        z = (r() - 0.5) * (w - 0.42)
      g.box(
        x,
        y + 0.012 + j * 0.00017,
        z,
        0.031 + r() * 0.053,
        0.022,
        0.028 + r() * 0.037,
        0x62523b,
        k.cement,
        31
      )
    }
    if ((i === 0 || i === 3) && !high) {
      g.rod([0.084, y, -0.06], [0.075, y + 0.223, -0.03], 0.137, 0x594738, k.wood, 13, 0.118, true)
      g.rod([-0.41, y, 0.183], [-0.386, y + 0.398, 0.142], 0.012, 0x71513b, k.steel, 7)
    }
    return
  }
  g.group('foliage')
  g.detail(1, () => {
    const h = 3.322 + r() * 0.49
    const bend = 0.075 + r() * 0.216
    const size = 1
    const at = (t: number): V => [bend * t * t, y + (h - y) * t, 0.139 * sin(t * 2.82 + i)]
    // The trunk scars twist around the axis instead of repeating in rings.
    const count = 30
    for (let j = 0; j < count; j++) {
      const p = at(j / count),
        q = at((j + 1) / count)
      const rad = (0.115 + 0.053 * Math.pow(1 - j / count, 3) + 0.061 * Math.pow(j / count, 4)) * size
      g.rod(p, q, rad + 0.017, 0x785438, k.wood, 9, rad * 0.94)
      if (j > count * 0.74)
        for (let b = 0; b < 3; b++) {
          const a = j * 4.1 + b * 2.1
          const btm = plus(p, [sin(a) * rad * 0.85, 0, cos(a) * rad * 0.85])
          const tip = plus(q, [sin(a) * rad * 1.24, 0.081 * r(), cos(a) * rad * 1.24])
          g.rod(btm, tip, 0.056 * size, 0x60462e, k.wood, 5, 0.093 * size, true)
        }
    }
    const crown = at(1),
      n = 22
    for (let j = 0; j < n; j++) {
      const t = (j + 0.51) / n,
        a = j * 2.39996 + r() * 0.448,
        dx = sin(a),
        dz = cos(a)
      const length = (0.37 + 1.42 * sin(t * 3.1)) * (0.86 + 0.344 * r()),
        warp = 0.39 * (r() - 0.5)
      const drop = (0.43 + 2.194 * t) * (0.871 + 0.219 * r()),
        rise = (1.27 - 0.752 * t) * (1.18 - 0.49 * r())
      const dead = j > n * 0.409 || j === 3
      const step = 36
      const frond = (u: number): V => {
        const across = length * u * (1.39 - 0.39 * u)
        const bend = warp * u * u + 0.029 * sin(5 * u + j)
        return plus(crown, [
          dx * across + dz * bend,
          rise * sin(u * 1.988) - drop * u * u * 1.04,
          dz * across - dx * bend,
        ])
      }
      const colors = dead
        ? [0x765338, 0x533c27, 0x79603a, 0x856c3d, 0x735637]
        : [0x5c653a, 0x364326, 0x4c4e27, 0x30391a, 0x5a5e2b]
      const color = colors[Math.floor(r() * colors.length)]
      const twist = r() - 0.5
      for (let l = 0; l < step; l++) {
        const u = l / step,
          p = frond(u),
          q = frond(u + 1 / step)
        const width = 0.016 * (1 - u) + 0.002
        const line: V = [-dz * width, 0, dx * width]
        g.panel(sub(p, line), plus(p, line), plus(q, line), sub(q, line), 0x68542f, k.leaf)
        if (l < 2) continue
        for (const s of [-1, 1]) {
          if (r() > (dead ? 0.812 : 0.96)) continue
          const reach =
            (0.121 + 0.414 * sin(PI * u)) * (0.836 + 0.251 * r()) * (dead && r() > 0.813 ? 0.423 : 1)
          const base = frond(u + r() * 0.018),
            pitch = 0.12 + r() * 0.201
          const weight = (dead ? 0.921 : 0.611) + 0.61 * t + 0.14 * sin(l * 2.45)
          const spread = 0.433 + 0.206 * sin(3.5 * u) + 0.177 * r()
          const v = r() * 0.025 + 0.008,
            wobble = sin(a + l * 0.233) * 0.093
          const blade = (h: number, edge: number): V => {
            const out = reach * (0.92 * h - 0.28 * h * h) * spread + edge * v * (1 - h * 0.89)
            const side = s * reach * h * (1 - h * 0.29 + 0.09 * sin(h * 4 + u * 2))
            const falter = reach * h * (pitch + s * twist + wobble - h * weight)
            return plus(base, [dx * out - dz * side, falter + 0.006 * edge, dz * out + dx * side])
          }
          for (let f = 0; f < 3; f++) {
            const lo = f / 3,
              hi = lo + 1 / 3
            g.panel(
              blade(lo, -1),
              blade(lo, 1),
              blade(hi, 1),
              blade(hi, -1),
              f === 2 && r() > 0.66 ? 0x6d532d : color,
              k.leaf
            )
          }
        }
      }
    }
    // Cast-iron plants left around the tree well, drying from the tips.
    for (let j = 0; j < 17; j++) {
      const a = r() * TAU,
        b = 0.454 * w * r(),
        base: V = [sin(a) * b, y, cos(a) * b]
      const dx = sin(a + j * 0.36),
        dz = cos(a + j * 0.36),
        l = 0.22 + r() * 0.546
      const left: V = [dz * 0.079, 0, -dx * 0.079],
        mid = plus(base, [dx * 0.142, l * 0.843, dz * 0.142])
      const tip = plus(base, [dx * l * 0.771, l * (0.722 + 0.43 * r()), dz * l * 0.771])
      const color = j % 4 === 0 ? 0x86542c : j % 3 === 1 ? 0x434f2e : 0x354221
      g.panel(base, sub(mid, left), tip, plus(mid, left), color, k.leaf)
    }
  })
}
function bench(g: Joinery) {
  const wood = 0x814f34
  for (const x of [-1.022, 1.022]) {
    g.box(x, 0.184, 0, 0.158, 0.368, 0.487, teal, k.enamel)
    g.box(x, 0.044, 0, 0.247, 0.086, 0.583, bronze, k.steel)
    g.box(x, 0.352, 0, 0.231, 0.052, 0.642, teal, k.steel)
    g.rod([x, 0.365, -0.258], [x, 0.86, -0.331], 0.041, teal, k.steel)
    g.rod([x, 0.365, 0.211], [x, 0.603, 0.231], 0.033, teal, k.steel)
    g.rod([x, 0.605, 0.235], [x, 0.605, -0.289], 0.041, teal, k.steel)
  }
  for (let j = 0; j < 6; j++) {
    g.box(0, 0.407, -0.263 + 0.104 * j, 2.784, 0.058, 0.091, wood, k.wood)
    if (j < 4) g.box(0, 0.501 + 0.097 * j, -0.24 - j * 0.016, 2.793, 0.079, 0.058, wood, k.wood)
    for (const x of [-1.033, 1.033])
      g.rod(
        [x, 0.432, -0.263 + 0.104 * j],
        [x, 0.437, -0.263 + 0.104 * j],
        0.008,
        bronze,
        k.brass,
        6,
        0.008,
        true
      )
  }
}
function mapStand(g: Joinery) {
  g.box(0, 0.081, 0, 2.124, 0.162, 0.464, bronze, k.steel)
  g.box(0, 1.096, 0, 2.04, 1.924, 0.261, teal, k.enamel)
  g.box(0, 2.108, 0, 2.118, 0.099, 0.312, gold, k.brass)
  for (const i of [-1, 1])
    g.place(0, 0, 0, i > 0 ? 0 : PI, () => {
      g.box(0, 1.28, 0.142, 1.881, 1.427, 0.063, bronze, k.steel)
      g.sign('directory', 0, 1.28, 0.177, 1.805, 1.36, 738, 555, k.neon, 0xffffff, 0.574)
      g.box(0, 0.442, 0.144, 1.847, 0.051, 0.029, gold, k.brass)
      g.box(0, 0.372, 0.144, 1.847, 0.013, 0.029, gold, k.brass)
      for (const j of [-1, 1]) g.box(j * 0.98, 1.099, 0.141, 0.021, 1.91, 0.033, gold, k.brass)
    })
}
export function court(g: Joinery) {
  fountain(g)
  for (const [i, [x, z]] of palms.entries()) g.place(x, 0, z, i * 0.031, () => planter(g, i, false))
  for (const [i, [x, z]] of trees.entries()) g.place(x, UP, z, i * 0.061, () => planter(g, i, true))
  g.group('seating')
  for (const [i, [x, z]] of marquees.entries())
    g.place(x, UP, z, z < 0 ? PI : 0, () => {
      const body = 0x34302b
      g.box(0, 0.054, 0, 1.106, 0.107, 0.436, body, k.steel, 31)
      g.box(0, 0.253, 0, 1.068, 0.407, 0.248, 0x655c4d, k.enamel)
      g.box(0, 0.379, 0, 1.067, 0.012, 0.256, 0x948a75, k.steel)
      g.box(0, 1.179, 0, 1.048, 1.511, 0.211, 0x857e72, k.steel)
      g.box(0, 1.958, 0, 1.082, 0.065, 0.252, body, k.enamel)
      for (const s of [-1, 1])
        g.place(0, 0, 0, s < 0 ? PI : 0, () => {
          g.box(0, 1.181, 0.106, 1.034, 1.486, 0.034, body, k.enamel)
          g.sign(
            s > 0 ? (i ? 'reelAd' : 'proofAd') : i ? 'poster7' : 'poster9',
            0,
            1.182,
            0.124,
            0.962,
            1.396,
            s > 0 ? 336 : 208,
            s > 0 ? 498 : 320
          )
          g.front(0, 1.182, 0.128, 0.966, 1.398, 0x494745, k.glass)
          for (const a of [-1, 1]) {
            g.box(0.509 * a, 1.19, 0.129, 0.019, 1.487, 0.013, 0xa09d92, k.steel)
            for (const y of [0.467, 1.283, 1.899])
              g.rod([0.505 * a, y, 0.134], [0.505 * a, y, 0.14], 0.0045, bronze, k.steel, 6, 0.0045, true)
          }
        })
    })
  for (const [x, z] of seats) g.place(x, 0, z, z > 0 ? PI : 0, () => bench(g))
  g.place(directory[0], 0, directory[1], -PI / 2, () => mapStand(g))
}

// Dusty ornamental figs bolted into the upper wells. Each little
// cluster shares a twig; a few are missing from the side facing the rail.
function fig(g: Joinery, y: number, r: () => number) {
  const leaf = (p: V, theta: number, lean: number, l: number) => {
    const a = sin(theta),
      b = cos(theta)
    const centre = plus(p, [l * 0.49 * a, lean * 0.54 * l + 0.029, b * l * 0.49])
    const tip = plus(p, [l * 0.97 * a, lean * l - 0.023, b * l * 0.97])
    const side: V = [-b * 0.229 * l, 0.012, a * 0.229 * l]
    const mid = plus(centre, [0, 0.021, 0])
    const tint = [0x293620, 0x353d1d, 0x383b21, 0x474d29, 0x595637, 0x4f472b][Math.floor(r() * 6)]
    g.panel(p, sub(centre, side), tip, mid, tint, k.leaf)
    g.panel(p, mid, tip, plus(centre, side), tint, k.leaf)
  }
  for (let i = 0; i < 3; i++) {
    const t = (TAU * i) / 3 + r() * 0.46,
      h = 1.316 + r() * 0.716
    const trunk = (u: number): V => [
      0.034 * sin(7 * u + t) + 0.274 * sin(t) * u,
      y + h * u,
      0.034 * cos(7 * u + t) + 0.274 * cos(t) * u,
    ]
    for (let j = 0; j < 10; j++) {
      const u = j / 10,
        p = trunk(u),
        q = trunk(u + 0.1)
      g.rod(p, q, 0.033 - 0.021 * u, 0x534534, k.wood, 6, 0.031 - 0.021 * u)
      if (j < 3 || r() < 0.19) continue
      for (let m = 0; m < 2; m++) {
        const a = t + (j % 2 ? 1 : -1) * m * 1.46 + r() - 0.5,
          l = 0.172 + 0.203 * r()
        const twig = plus(p, [l * sin(a), 0.202 + 0.226 * r(), l * cos(a)])
        g.rod(p, twig, 0.011, 0x594832, k.wood, 5, 0.003)
        for (let n = 0; n < 3; n++) {
          const b = 2.4 * n + a + r() * 0.67
          const base = plus(twig, [0.133 * sin(b), 0.111 + r() * 0.098, 0.133 * cos(b)])
          g.rod(twig, base, 0.0047, 0x534d2b, k.wood, 4, 0.0021)
          for (let v = 0; v < 6; v++)
            leaf(
              plus(base, scale(sub(twig, base), 0.071 * v)),
              b + v * 2.399,
              r() - 0.548,
              0.081 + 0.099 * r()
            )
        }
      }
    }
  }
}
