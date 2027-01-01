import { type V, Joinery, k, PI, sin, cos } from './kit.ts'
import { startX, PORT, LINTEL } from './plan.ts'

const seal = 0x302e2b,
  steel = 0xbcb6a3,
  satin = 0x88867b,
  frame = 0x46605a,
  leaf = 0x4b6960
const clear = PORT - 0.137,
  soffit = 2.18,
  cap = 2.526

// An open leaf is a 44 mm hollow metal door. Its hinge knuckle stays
// fixed to the return. All fittings rotate with the leaf. In this space
// +z is the painted side facing the walkway, x=0 the hinge axis.
function folded(g: Joinery, s: number) {
  const c = 0.716 * s,
    x = 1.006 * s
  g.box(c, 1.094, -0.021, 1.42, 2.14, 0.044, leaf, k.enamel)
  g.detail(10, () => {
    // Zinc edge cap and three separated hinge leaves.
    g.box(1.421 * s, 1.092, -0.019, 0.013, 2.134, 0.053, 0x67796c, k.steel)
    for (const y of [0.26, 1.112, 1.923]) {
      g.box(0.023 * s, y, 0.003, 0.046, 0.136, 0.005, satin, k.steel, 61)
      g.rod([0, y - 0.07, 0.006], [0, y + 0.07, 0.006], 0.011, steel, k.steel, 8, 0.011, true, true)
      for (const v of [-0.043, 0.036])
        g.rod([0, y + v, 0.006], [0, y + v + 0.004, 0.006], 0.012, seal, k.rubber, 8)
    }
    // Wired lite. The bevels catch a narrow light line around the deep
    // rebate. The masonry immediately behind the open door stays in shade.
    g.box(x, 1.563, 0.009, 0.293, 0.724, 0.018, seal, k.rubber, 61)
    g.front(x, 1.563, 0.019, 0.251, 0.685, 0x20342f, k.wired)
    for (const s of [-1, 1]) {
      g.box(x + s * 0.139, 1.563, 0.016, 0.032, 0.736, 0.026, 0x716e5e, k.steel, 61)
      g.box(x, 1.563 + s * 0.355, 0.015, 0.246, 0.026, 0.024, 0x847c69, k.steel, 61)
      g.front(x + s * 0.121, 1.563, 0.024, 0.005, 0.687, 0x42413d, k.rubber)
      for (const t of [-0.308, 0, 0.308])
        g.front(x + s * 0.139, 1.563 + t, 0.03, 0.006, 0.006, seal, k.rubber)
    }
    // End brackets, the worn thumb line and the latch receiver of a
    // surface-mounted push pad. There is air behind the pad at both ends.
    g.box(0.819 * s, 0.989, 0.021, 1.13, 0.135, 0.045, 0x564f41, k.steel)
    g.box(0.805 * s, 0.992, 0.052, 1.066, 0.1, 0.026, satin, k.steel)
    for (const u of [0.304, 1.313]) {
      g.box(u * s, 0.993, 0.061, 0.132, 0.146, 0.104, 0x66645c, k.steel)
      g.box(u * s, 0.993, 0.116, 0.118, 0.116, 0.012, 0x716d5f, k.steel)
      g.front(u * s, 1.025, 0.123, 0.062, 0.008, 0x494439, k.rubber)
    }
    g.box(1.39 * s, 0.994, 0.042, 0.065, 0.184, 0.081, satin, k.steel)
    g.box(0.807 * s, 0.993, 0.105, 0.882, 0.088, 0.046, 0xad9f7d, k.brass, 15)
    for (const d of [-1, 1]) {
      const a = s * d > 0 ? 0.366 * s : 1.248 * s,
        b = s * d > 0 ? 1.248 * s : 0.366 * s
      g.panel(
        [a, 0.993 + d * 0.044, 0.128],
        [b, 0.993 + d * 0.044, 0.128],
        [b, 0.993 + d * 0.052, 0.117],
        [a, 0.993 + d * 0.052, 0.117],
        steel,
        k.steel,
      )
      g.box(0.807 * s, 0.993 + 0.048 * d, 0.094, 0.881, 0.009, 0.046, 0x8e846e, k.steel)
    }
    g.sign('pushBar', 0.807 * s, 0.993, 0.13, 0.188, 0.055, 162, 48, k.ink, 0xd2cebc)
    // Screws, bottom rail and replaceable kick plate. No card is laid
    // exactly on another surface.
    g.box(c, 0.206, 0.005, 1.381, 0.318, 0.006, 0x928c79, k.strike, 61)
    for (const v of [0.07, 0.341])
      for (let i = 0; i <= 6; i++) {
        const u = (0.048 + i * 0.2226) * s
        g.front(u, v, 0.009, 0.008, 0.008, 0x484740, k.steel)
      }
    g.box(c, 0.037, 0.004, 1.415, 0.016, 0.014, seal, k.rubber, 29)
    g.box(0.303 * s, 2.071, 0.042, 0.415, 0.112, 0.086, 0x666c60, k.steel, 61)
    g.box(0.307 * s, 2.071, 0.086, 0.367, 0.091, 0.009, satin, k.steel, 61)
    g.rod([0.443 * s, 2.121, 0.057], [0.443 * s, 2.152, 0.057], 0.022, steel, k.steel, 9, 0.021, true)
    g.rod([0.443 * s, 2.141, 0.057], [0.031 * s, 2.142, 0.086], 0.012, seal, k.steel, 7)
    g.box(0.034 * s, 2.141, 0.075, 0.041, 0.021, 0.09, 0x7a7769, k.steel)
  })
}

// A bent aluminium sill. The flutes follow the extrusion, across the
// opening rather than along the direction of travel.
function sill(g: Joinery) {
  const profile = [
    [-0.19, 0.001],
    [-0.157, 0.012],
    [-0.12, 0.014],
    [0.107, 0.014],
    [0.153, 0.011],
    [0.19, 0.001],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [a, y] = profile[i - 1],
      [b, h] = profile[i]
    g.panel(
      [-clear, h, b],
      [clear, h, b],
      [clear, y, a],
      [-clear, y, a],
      i === 3 ? 0x858176 : 0x99917e,
      k.strike,
    )
  }
  for (const s of [-1, 1]) {
    g.flat(-clear, clear, 0.074 * s - 0.007, 0.074 * s + 0.007, 0.015, seal, k.rubber)
    for (let j = -3; j <= 3; j++)
      g.rod(
        [j * 0.461, 0.011, s * 0.14],
        [j * 0.461, 0.014, s * 0.14],
        0.009,
        0x55544a,
        k.steel,
        7,
        0.009,
        true,
      )
  }
}

function waylight(g: Joinery, s: number) {
  const h = cap - soffit,
    mid = (soffit + cap) * 0.5
  g.box(0, mid, 0, 2 * clear, h, 0.256, 0x5d6157, k.steel, 35)
  for (const dir of [-1, 1])
    g.place(0, mid, dir * 0.128, dir > 0 ? 0 : PI, () => {
      // Flush glazed cassette. The sign is inside the clearance of both
      // jambs and the weather strip, so the border survives oblique views.
      const w = 2 * clear - 0.102,
        a = h - 0.048
      g.sign(dir * s < 0 ? 'mallway' : 'parkway', 0, 0, 0.008, w, a, 876, 94, k.neon, 0xf5f6ee, 0.78)
      for (const i of [-1, 1]) {
        g.box(0, i * (h / 2 - 0.0115), 0.014, 2 * clear - 0.003, 0.023, 0.026, satin, k.steel, 61)
        g.box(i * (clear - 0.025), 0, 0.011, 0.049, h - 0.046, 0.033, 0x5a625d, k.enamel, 61)
        for (const x of [-1.105, -0.41, 0.41, 1.105])
          g.front(x, i * (h / 2 - 0.0115), 0.028, 0.007, 0.007, seal, k.rubber)
      }
    })
}

function gate(g: Joinery, x: number, z: number, side: number, first: boolean) {
  g.place(x, 0, z, (side * PI) / 2, () => {
    g.detail(19, () => {
      // Extruded frame with folded stops. At the garage the casing laps
      // onto the outside face, 96 mm in front of the retaining wall.
      g.box(0, (cap + LINTEL) * 0.5, 0, 2 * PORT, LINTEL - cap, 0.289, frame, k.enamel, 47)
      for (const i of [-1, 1]) {
        const t = i * (PORT + clear) * 0.5
        g.box(t, cap * 0.5, 0, PORT - clear, cap, 0.288, frame, k.enamel, 15)
        for (const f of [-1, 1]) {
          g.box(t, cap * 0.5, f * 0.15, PORT - clear - 0.016, cap, 0.018, 0x41534f, k.steel, 15)
          g.box(i * (clear + 0.013), cap * 0.5, f * 0.163, 0.021, cap, 0.018, satin, k.steel, 15)
        }
        if (first) {
          g.box(i * (PORT + 0.009), 1.34, 0.106, 0.039, 2.678, 0.116, frame, k.enamel, 31)
          g.box(i * (PORT + 0.027), 1.337, 0.071, 0.014, 2.673, 0.044, seal, k.rubber, 15)
          const pivot = i * (clear - 0.005)
          for (const y of [0.26, 1.112, 1.923]) g.box(pivot, y, -0.173, 0.046, 0.144, 0.037, satin, k.steel)
          g.place(pivot, 0, -0.19, -i * (PI / 2 + 0.047), () => folded(g, -i))
        }
        g.box(i * (clear - 0.006), 1.091, 0.062, 0.016, 2.178, 0.023, seal, k.rubber, 15)
        g.box(i * (clear - 0.006), 1.09, 0.04, 0.017, 2.176, 0.023, 0x776e55, k.brass, 15)
      }
      for (const d of [-1, 1]) {
        g.box(
          0,
          (cap + LINTEL) * 0.5,
          d * 0.15,
          2 * PORT - 0.013,
          LINTEL - cap - 0.003,
          0.019,
          0x445a51,
          k.enamel,
        )
        g.box(0, cap + 0.009, d * 0.162, 2 * clear, 0.016, 0.016, satin, k.steel)
      }
      waylight(g, side)
      sill(g)
    })
  })
}

export function thresholds(g: Joinery) {
  gate(g, startX + 0.048, 0, -1, true)
  gate(g, -25.05, 4, 1, false)
  // A short part of the warm light from the parking bay falls into the
  // other bake. Its source is outside the opening, in the garage.
  g.lamp(startX - 1.58, 3.19, -0.49, 0xffcd97, 1.41, 0.585, 0.62)
  g.lamp(startX + 0.318, 2.321, 0, 0xb5ede2, 0.064, 1.284, -2)
  g.lamp(-25.292, 2.302, 4, 0xace5de, 0.056, 1.28, -2)
  g.lamp(-24.823, 2.303, 4, 0xbaddda, 0.043, 1.28, -2)
}
