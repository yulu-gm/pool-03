import { Joinery, k, PI, type V } from './kit.ts'
import { handrail } from './structure.ts'
import {
  invert,
  top,
  toe,
  lowerReturn,
  upperReturn,
  beltRadius,
  pairs,
  skirtEdge,
  curbEdge,
} from './marketPlan.ts'

// The two drives share a plinth. 'u' is horizontal distance from the
// first riser, positive uphill. The landing combs, skirt, glazing, belt
// and collision volumes all use the same section, including both turns.
const span = toe - top,
  run = span / pairs,
  rise = -invert / pairs,
  start = -lowerReturn,
  end = span + upperReturn,
  radius = beltRadius,
  cap = 1.049,
  lower = start - radius - 0.072,
  upper = end + radius + 0.072,
  chrome = 0xb5afa2,
  nickel = 0x948f84,
  rubber = 0x232426,
  lane = (curbEdge + skirtEdge) * 0.5,
  breadth = curbEdge - skirtEdge

// Linear rake with tangent parabolic transitions to the landing flats.
function datum(u: number) {
  const ramp = (d: number, r: number) => (d <= -r ? 0 : d >= r ? d * 0.5 : (d + r) ** 2 / (8 * r))
  return u < span / 2 ? ramp(u, 0.584) : -invert - ramp(span - u, 0.287)
}
const divisions = [
  start,
  -0.584,
  -0.443,
  -0.302,
  -0.16,
  0,
  0.15,
  0.294,
  0.44,
  0.584,
  ...Array.from({ length: 6 }, (_, i) => 1.25 * (i + 1)),
  span - 0.287,
  span - 0.202,
  span - 0.11,
  span,
  span + 0.106,
  span + 0.199,
  span + 0.287,
  end,
]

// Narrow butt joints replace the row of vertical fence posts. Each
// curved return fits into the collar in front of its rubber inlet.
function balustrade(g: Joinery, x: number) {
  const belt: V[] = []
  const returnPane = (base: number, s: number) => {
    const c: V = [x, datum(base) + cap - radius, -base]
    const arc: V[] = []
    for (let i = 0; i <= 24; i++) {
      const a = PI * (s > 0 ? 1 - i / 24 : i / 24)
      arc.push([x, c[1] + radius * Math.cos(a), c[2] + s * radius * Math.sin(a)])
    }
    for (let i = 0; i < 24; i++) g.panel(c, arc[i], arc[i + 1], arc[i + 1], 0x87a5a0, k.glass)
    belt.push(...arc)
  }
  returnPane(start, 1)
  const at = (u: number, h: number): V => [x, datum(u) + h, -u]
  for (let i = 1; i < divisions.length; i++) {
    const a = divisions[i - 1],
      b = divisions[i]
    g.panel(at(a, 0.402), at(b, 0.402), at(b, cap), at(a, cap), 0x809a96, k.glass)
    if (i < divisions.length - 1) belt.push(at(b, cap))
    if (a >= 1 && a <= 7.5) g.box(x, datum(a) + 0.736, -a, 0.014, 0.594, 0.0065, 0x435755, k.enamel, 15)
    // Polished channel bonded to the top of the laminated glass.
    for (const s of [-1, 1]) {
      const u0 = s > 0 ? a : b,
        u1 = s > 0 ? b : a
      const p = (u: number, h: number): V => [x + s * 0.014, datum(u) + h, -u]
      g.panel(p(u0, 0.995), p(u1, 0.995), p(u1, 1.03), p(u0, 1.03), chrome, k.stainless)
    }
  }
  returnPane(end, -1)
  handrail(g, belt, true)
}

// Extruded folded sheet. The rounded shoulders and shadow gaps catch
// strips of the opal canopy even at the foot of the dark well.
type Profile = [number, number, number, number][]
function casing(g: Joinery, x0: number, x1: number, centre: boolean) {
  const shoulder = centre ? 0.042 : 0.055
  const profile: Profile = [
    [x0, -0.089, rubber, k.rubber],
    [x0, 0.117, 0x67655f, k.stainless],
    [x0, 0.243, 0x3b3933, k.rubber],
    [x0 + 0.004, 0.264, 0x868477, k.stainless],
    [x0 + 0.004, 0.366, chrome, k.stainless],
    [x0 + 0.009, 0.39, 0xd1caba, k.stainless],
    [x0 + 0.021, 0.411, chrome, k.stainless],
    [x0 + shoulder, 0.423, nickel, k.stainless],
    [x1 - shoulder, 0.423, chrome, k.stainless],
    [x1 - 0.021, 0.411, 0xd1caba, k.stainless],
    [x1 - 0.009, 0.39, chrome, k.stainless],
    [x1 - 0.004, 0.366, 0x868477, k.stainless],
    [x1 - 0.004, 0.264, 0x3b3933, k.rubber],
    [x1, 0.243, 0x67655f, k.stainless],
    [x1, 0.117, rubber, k.rubber],
    [x1, -0.089, rubber, k.rubber],
  ]
  const stations = [
    lower,
    lower + 0.023,
    lower + 0.086,
    lower + 0.169,
    ...divisions,
    upper - 0.169,
    upper - 0.086,
    upper - 0.023,
    upper,
  ]
  const xyz = (i: number, u: number): V => {
    const [x, h] = profile[i]
    const d = Math.min(u - lower, upper - u)
    const drop = d < 0.17 ? 0.142 * (1 - d / 0.17) ** 2 : 0
    return [x, datum(u) + h - drop * Math.max(0, h / 0.423), -u]
  }
  for (let i = 0; i + 1 < profile.length; i++) {
    const [, , color, m] = profile[i]
    for (let j = 1; j < stations.length; j++) {
      const u = stations[j - 1],
        v = stations[j]
      g.panel(xyz(i, u), xyz(i + 1, u), xyz(i + 1, v), xyz(i, v), color, m)
    }
  }
  for (const u of [lower, upper]) {
    const x = (x0 + x1) * 0.5,
      w = x1 - x0,
      up = u > 0
    g.place(x, up ? -invert : 0, -u, up ? PI : 0, () => {
      g.front(0, 0.091, 0, w, 0.182, 0x292926, k.rubber)
      g.front(0, 0.231, 0.0004, w - 0.009, 0.098, nickel, k.stainless)
      g.box(0, 0.154, 0.006, w - 0.017, 0.224, 0.031, 0x373633, k.enamel, 29)
      if (centre) {
        g.front(0, 0.165, 0.022, w - 0.048, 0.129, 0x655e50, k.steel)
        g.sign('safety', 0, 0.168, 0.024, 0.129, 0.096, 148, 104, k.ink)
      } else {
        const free = x > 0 !== up
        g.front(0, 0.19, 0.023, 0.147, 0.081, 0x111211, k.rubber)
        g.front(0, 0.191, 0.025, 0.093, 0.023, free ? 0x89ad78 : 0xdf712b, k.bulb, 0.609)
      }
    })
  }
}

function flights(g: Joinery, side: number) {
  const x = side * lane,
    x0 = x - breadth * 0.5,
    x1 = x + breadth * 0.5
  const w = breadth - 0.002
  for (let j = 0; j < pairs; j++) {
    const y = rise * (j + 1),
      z = -j * run
    g.front(x, y - rise * 0.5, z, breadth, rise, 0x4a4742, k.ribbed)
    g.flat(x0, x1, z - run, z, y, 0x625f57, k.ribbed)
    g.box(x, y - 0.002, z - 0.012, w, 0.009, 0.029, 0x876329, k.enamel, 31)
    for (const d of [-1, 1])
      g.box(
        x + d * (w * 0.5 - 0.028),
        y + 0.001,
        z - run * 0.5 - 0.018,
        0.021,
        0.004,
        run - 0.036,
        0x7f6336,
        k.enamel,
        31,
      )
  }
  for (const up of [false, true]) {
    // Flat steps disappear under a real comb. Inspection plates are
    // separated by transverse gaskets and two strips of inset bronze.
    g.place(x, up ? -invert : 0, up ? -span : 0, up ? PI : 0, () => {
      const count = up ? 1 : 2
      for (let j = 0; j < count; j++) {
        g.flat(-w * 0.5, w * 0.5, j * run, (j + 1) * run - 0.005, 0.005, 0x53514b, k.ribbed)
        g.box(0, 0.006, j * run + 0.009, w, 0.005, 0.018, 0x88652e, k.enamel, 31)
      }
      const foot = count * run
      g.flat(-w * 0.5, w * 0.5, foot, foot + 0.844, 0.008, 0x918979, k.comb)
      g.box(0, 0.009, foot + 0.044, w - 0.01, 0.012, 0.092, 0xb78b44, k.tread, 31)
      g.box(0, 0.01, foot + 0.837, w - 0.005, 0.009, 0.017, rubber, k.rubber, 31)
      for (const s of [-1, 1]) {
        g.box(s * (w * 0.5 - 0.014), 0.011, foot + 0.42, 0.027, 0.009, 0.838, chrome, k.stainless, 31)
        for (const z of [foot + 0.129, foot + 0.788])
          g.rod(
            [s * (w * 0.5 - 0.062), 0.007, z],
            [s * (w * 0.5 - 0.062), 0.01, z],
            0.011,
            0x3a3730,
            k.steel,
            8,
            0.01,
            true,
          )
      }
    })
  }
}

export function escalators(g: Joinery) {
  g.place(0, invert, toe, 0, () => {
    casing(g, -skirtEdge, skirtEdge, true)
    for (const d of [1, -1]) {
      const u = d > 0 ? 0.917 : 7.805
      const corner = (x: number, r: number): V => [x * d, datum(u + d * r) + 0.4265, -u - d * r]
      g.panel(
        corner(-0.076, -0.239),
        corner(0.076, -0.239),
        corner(0.076, 0.239),
        corner(-0.076, 0.239),
        0xc2bfae,
        k.ink,
        undefined,
        g.card('deckDecal', 90, 290),
      )
    }
    for (const side of [-1, 1]) {
      const outer = side * 1.749,
        inner = side * curbEdge
      casing(g, Math.min(outer, inner), Math.max(outer, inner), false)
      flights(g, side)
      for (const a of [0.113, 1.51]) {
        const x = side * a
        balustrade(g, x)
        for (const up of [false, true]) {
          const u = up ? end : start
          g.place(x, up ? -invert : 0, -u, up ? PI : 0, () => {
            g.box(0, 0.421, 0.206, 0.118, 0.064, 0.195, rubber, k.rubber, 31)
            g.box(0, 0.439, 0.305, 0.124, 0.041, 0.039, nickel, k.stainless, 31)
            if (a > 1) {
              g.box(0.096 * side * (up ? -1 : 1), 0.428, -0.142, 0.095, 0.014, 0.167, 0x4a4842, k.enamel, 31)
              g.rod(
                [0.096 * side * (up ? -1 : 1), 0.431, -0.119],
                [0.096 * side * (up ? -1 : 1), 0.468, -0.119],
                0.028,
                0xa43821,
                k.enamel,
                12,
                0.036,
                true,
              )
            }
          })
        }
      }
      const a = side < 0 ? -1.98 : 1.749,
        b = side < 0 ? -1.749 : 1.98
      for (let i = 1; i < divisions.length; i++) {
        const s = divisions[i - 1],
          t = divisions[i]
        g.panel(
          [a, datum(s) + 0.158, -s],
          [b, datum(s) + 0.158, -s],
          [b, datum(t) + 0.158, -t],
          [a, datum(t) + 0.158, -t],
          0x636360,
          k.stainless,
        )
      }
      for (const s of [start, end])
        g.place((a + b) * 0.5, s > 0 ? -invert : 0, -s, s > 0 ? PI : 0, () =>
          g.front(0, 0.079, 0, b - a, 0.158, nickel, k.steel),
        )
    }
  })
}
