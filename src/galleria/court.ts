import { Joinery, PI, TAU, sin, cos, random, k, type V, plus, scale, sub } from './kit.ts'
import { UP, seats, palms, trees, directory, marquees } from './plan.ts'
import { ivory, bronze, gold, teal, coal } from './structure.ts'
import { bench, understory } from './amenities.ts'
import { mannequins } from './fittings.ts'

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
// The light mapper indexes a patch along its first and last edges. A
// fan of trapezoids projected every corner of the basin onto a different
// part of the floor. Four right triangles and three rectangles keep all
// samples (including those under the shallow water) at their true sites.
function octagonalFloor(g: Joinery, r: number, y: number, paint: number, m: number) {
  const w = r * (Math.SQRT2 - 1)
  g.flat(-r, r, -w, w, y, paint, m)
  for (const s of [-1, 1]) {
    g.flat(-w, w, s < 0 ? -r : w, s < 0 ? -w : r, y, paint, m)
    for (const d of [-1, 1]) {
      const a: V = [s * w, y, d * w],
        b: V = [s * r, y, d * w],
        c: V = [s * w, y, d * r]
      if (s === d) g.panel(a, c, b, b, paint, m)
      else g.panel(a, b, c, c, paint, m)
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
    ])
    octagonalFloor(g, 2.53, 0.09, 0x73968a, k.mosaic)
    // The pump has been disconnected. The stained mineral line sits
    // above the last film of rainwater in the sunken tile pan.
    octagonalFloor(g, 2.527, 0.107, 0x63887a, k.water)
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
        // Flush drain covers in alternate bays. Two screws and an
        // oxidised retaining lip remain above the evaporating water.
        if (i % 2) {
          g.box(0, 0.101, 2.083, 0.476, 0.024, 0.174, 0x37342e, k.steel, 31)
          for (const s of [-1, 1]) {
            g.box(0, 0.116, 2.083 + s * 0.078, 0.479, 0.008, 0.022, copper, k.brass, 31)
            g.box(s * 0.212, 0.116, 2.083, 0.051, 0.008, 0.133, copper, k.brass, 31)
            g.rod(
              [s * 0.211, 0.119, 2.083],
              [s * 0.211, 0.122, 2.083],
              0.009,
              bronze,
              k.steel,
              6,
              0.008,
              true
            )
          }
          for (let j = -9; j <= 9; j++)
            g.flat(j * 0.019 - 0.005, j * 0.019 + 0.005, 2.017, 2.149, 0.116, 0x887b63, k.brass)
        }
        const r = 1.542
        g.rod([0, 0.186, r], [r * sin(PI / 4), 0.186, r * cos(PI / 4)], 0.021, copper, k.brass)
        g.rod([0, 0.088, r], [0, 0.225, r], 0.042, copper, k.brass, 9)
        g.rod([0, 0.222, r], [0, 0.333, r - 0.052], 0.026, gold, k.brass, 7, 0.014, true)
        g.rod([0, 0.31, r - 0.041], [0, 0.334, r - 0.053], 0.021, 0x737c65, k.steel, 6, 0.016, true)
        g.rod([0, 0.23, r], [0, 0.246, r - 0.01], 0.047, bronze, k.steel, 8, 0.047, true)
        g.rod([0, 0.235, 2.559], [0, 0.26, 2.422], 0.082, copper, k.steel, 12, 0.093, true)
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
    g.lathe(
      0,
      0,
      [
        [1.748, 0.132],
        [1.785, 0.135],
        [1.798, 0.119],
      ],
      0x927853,
      k.brass
    )
    g.lathe(
      0,
      0,
      [
        [1.899, 0.19],
        [1.92, 0.211],
        [1.958, 0.211],
      ],
      0xb59f70,
      k.brass
    )
    g.rod([0, 2.051, 0], [0, 2.058, 0], 0.042, 0x413c31, k.rubber, 12, 0.044, true)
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
  g.flat(-w / 2 + 0.146, w / 2 - 0.146, -w / 2 + 0.146, w / 2 - 0.146, y + 0.002, 0x684c34, k.mulch)
  const r = random(2115 + i * 3587 + (high ? 244 : 0))
  // Bark chippings are irregular even in the wells cleared by the nursery.
  const bits = random(151 + i * 303 + Number(high) * 93)
  g.detail(1, () => {
    for (let j = 0; j < (high ? 48 : 108); j++) {
      const x = (bits() - 0.5) * (w - 0.48),
        z = (bits() - 0.5) * (w - 0.48)
      const size = 0.01 + 0.069 * bits() ** 2,
        width = 0.008 + 0.014 * bits()
      const c = bits() > 0.5 ? 0x71533a : 0x523d28
      g.place(x, y + 0.002 + bits() * 0.003, z, bits() * TAU, () => {
        g.panel(
          [-size, 0, width * 0.5],
          [size * 0.79, 0, width],
          [size, 0.003, -width * 0.68],
          [-size * 0.62, 0.014, -width],
          c,
          k.palm
        )
      })
    }
  })
  if (high && (i === 1 || i === 3)) {
    g.group('foliage')
    g.detail(1, () => fig(g, y, r))
    return
  }
  if (high || i !== 1) {
    if ((i === 0 || i === 3) && !high) {
      g.rod([0.084, y, -0.06], [0.075, y + 0.223, -0.03], 0.137, 0x594738, k.palm, 13, 0.118, true)
      g.rod([-0.41, y, 0.183], [-0.386, y + 0.398, 0.142], 0.012, 0x71513b, k.steel, 7)
      understory(g, y, i)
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
      const point = (row: number, k: number): V => {
        const t = row / count
        const a = ((k % 11) * TAU) / 11 + t * 0.521
        const r = 0.115 + 0.053 * (1 - t) ** 3 + 0.061 * t ** 4 + 0.008 * sin(a * 3 + row * 1.571)
        return plus(at(t), [r * sin(a), 0.014 * sin(a * 2 - row * 0.61), r * cos(a)])
      }
      for (let v = 0; v < 11; v++) {
        const a = v / 11,
          b = (v + 1) / 11,
          c = j / count,
          d = (j + 1) / count
        const radial = (turn: number, t: number): V => [
          sin(TAU * turn + t * 0.521),
          0,
          cos(TAU * turn + t * 0.521),
        ]
        g.panel(
          point(j, v),
          point(j, v + 1),
          point(j + 1, v + 1),
          point(j + 1, v),
          0x88735a,
          k.palm,
          [radial(a, c), radial(b, c), radial(b, d), radial(a, d)],
          [a, c * 3, b, c * 3, b, d * 3, a, d * 3]
        )
      }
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
  })
  understory(g, y, i)
}
function mapStand(g: Joinery) {
  g.box(0, 0.081, 0, 2.124, 0.162, 0.464, bronze, k.steel)
  g.box(0, 1.096, 0, 2.04, 1.924, 0.261, teal, k.enamel)
  g.box(0, 2.108, 0, 2.118, 0.099, 0.312, gold, k.brass)
  g.detail(9, () => {
    // Hinged directory cabinet. There are two shallow access doors on
    // the ends, over the ballasts, and hinges along the two lower stiles.
    g.box(0, 0.036, 0, 2.129, 0.064, 0.471, 0x463f37, k.rubber, 15)
    g.box(0, 0.151, 0, 2.129, 0.017, 0.473, 0x807767, k.steel, 15)
    g.box(0, 2.055, 0, 2.114, 0.014, 0.333, 0x403832, k.rubber)
    g.box(0, 2.158, 0, 2.126, 0.016, 0.327, 0x908166, k.steel)
    for (const s of [-1, 1]) {
      g.place(s * 1.02, 0, 0, s * PI * 0.5, () => {
        g.box(0, 1.115, 0.007, 0.206, 1.648, 0.013, 0x382f2a, k.rubber)
        g.box(0, 1.115, 0.015, 0.195, 1.634, 0.009, 0x45615a, k.enamel)
        for (const t of [-1, 1]) {
          for (let n = 0; n < 7; n++) {
            const y = 1.115 + t * (0.536 + n * 0.027)
            g.front(0, y, 0.021, 0.132, 0.013, 0x211f1c, k.rubber)
            g.box(0, y + 0.009, 0.025, 0.133, 0.009, 0.012, 0x778277, k.enamel)
          }
          for (const y of [0.331, 0.933, 1.912])
            g.rod([t * 0.074, y, 0.018], [t * 0.074, y, 0.025], 0.006, 0xa89876, k.steel, 6, 0.005, true)
        }
        g.rod([0, 1.113, 0.019], [0, 1.113, 0.032], 0.022, 0xb09768, k.brass, 9, 0.019, true)
        g.front(0, 1.113, 0.033, 0.006, 0.022, coal, k.rubber)
      })
      g.place(0, 0, 0, s > 0 ? 0 : PI, () => {
        g.box(0, 1.28, 0.142, 1.881, 1.427, 0.063, bronze, k.steel)
        g.sign('directory', 0, 1.28, 0.177, 1.805, 1.36, 738, 555, k.neon, 0xffffff, 0.483)
        g.front(0, 1.28, 0.197, 1.819, 1.379, 0x6b7476, k.glass)
        g.box(0, 0.442, 0.144, 1.847, 0.051, 0.029, gold, k.brass)
        g.box(0, 0.372, 0.144, 1.847, 0.013, 0.029, gold, k.brass)
        for (const j of [-1, 1]) {
          g.box(j * 0.98, 1.099, 0.141, 0.021, 1.91, 0.033, gold, k.brass)
          g.box(j * 0.921, 1.28, 0.189, 0.038, 1.414, 0.042, 0x998872, k.steel)
          g.box(0, 1.28 + j * 0.696, 0.186, 1.802, 0.033, 0.044, 0x857059, k.steel)
          g.box(0, 1.28 + j * 0.669, 0.186, 1.798, 0.008, 0.027, coal, k.rubber)
          for (const y of [0.624, 1.343, 1.94])
            g.rod([j * 0.921, y, 0.207], [j * 0.921, y, 0.213], 0.007, bronze, k.steel, 6, 0.006, true)
          g.rod(
            [j * 0.673, 0.568, 0.196],
            [j * 0.673 + 0.094, 0.568, 0.196],
            0.015,
            gold,
            k.brass,
            9,
            0.015,
            true
          )
        }
        // A horizontal fluorescent sleeve on each face spills a little
        // light onto the tile. The long axis is world Z on both faces.
        g.lamp(0, 1.051, 0.258, 0xffecd3, 0.071, 0.821, -2)
      })
    }
  })
}
export function court(g: Joinery) {
  fountain(g)
  for (const [i, [x, z]] of palms.entries())
    g.place(x, 0, z, i * 0.031, () => (i === 0 ? mannequins(g) : planter(g, i, false)))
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
  for (const [i, [x, z]] of seats.entries()) g.place(x, 0, z, z > 0 ? PI : 0, () => bench(g, i))
  g.place(directory[0], 0, directory[1], -PI / 2, () => mapStand(g))
}

// Dusty ornamental figs bolted into the upper wells. Each little
// cluster shares a twig; a few are missing from the side facing the rail.
function fig(g: Joinery, y: number, r: () => number) {
  const leaf = (p: V, theta: number, lean: number, l: number) => {
    const a = sin(theta),
      b = cos(theta)
    const tint = [0x36452d, 0x43442b, 0x3e4c30, 0x535337, 0x595637, 0x4f472b][Math.floor(r() * 6)]
    const point = (j: number, d: number): V => {
      const t = j * 0.5
      const reach = l * t * 0.891
      const width = l * d * (j === 1 ? 0.218 : 0.153)
      const lift = 0.023 * sin(Math.PI * t) - 0.02 * t + 0.394 * width * sin(theta + lean)
      return plus(p, [
        a * reach - b * width,
        lean * l * t + lift - Math.abs(width) * 0.332,
        b * reach + a * width,
      ])
    }
    for (const i of [0, 1]) {
      const u = i * 0.5,
        v = u + 0.5
      for (const j of [-1, 1]) {
        const left = j < 0 ? -1 : 0,
          right = left + 1
        const w = i === 0 ? 0.701 : 1,
          z = i === 1 ? 0.701 : 1
        g.panel(
          point(i, left),
          point(i, right),
          point(i + 1, right),
          point(i + 1, left),
          tint,
          k.fig,
          undefined,
          [w * left, u, w * right, u, z * right, v, z * left, v]
        )
      }
    }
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
