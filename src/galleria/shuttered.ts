import { Joinery, k, random, type V } from './kit.ts'
import { stallWidth } from './plan.ts'
import { bronze, coal, gold } from './structure.ts'

const zinc = 0x968b76,
  tape = 0xb5a178

// An old two-inch length of packing tape. Roughly cut ends, independent
// angles on each corner and an oxidised patch where the adhesive dried.
function tab(g: Joinery, x: number, y: number, z: number, tilt: number, c = tape) {
  const corner = (u: number, v: number): V => [x + u - v * tilt, y + v + u * tilt, z]
  g.panel(
    corner(-0.096, -0.02),
    corner(0.087, -0.02),
    corner(0.095, 0.021),
    corner(-0.085, 0.021),
    c,
    k.cloth
  )
}

// Removable lease partitions. Keep the construction hatch behind the
// street line and away from the shop signs, so the route is unchanged.
export function hatch(g: Joinery, code: number, span: number) {
  const door = code === 5 || code === 10 || code === 19
  if (!door) {
    g.box(0, 0.074, 0.151, span, 0.148, 0.041, 0x635951, k.rubber, 31)
    tab(g, 1.083, 1.827, 0.137, 0.215)
    tab(g, 1.591, 1.885, 0.137, -0.054)
    return
  }
  const x = (span / 7) * (code === 10 ? 1 : -2)
  const height = 2.178
  const paint = code === 10 ? 0xaca99c : 0x928e82
  g.place(x, 0, 0.133, 0, () => {
    g.detail(6, () => {
      g.box(0, height / 2, 0.006, 1.109, height, 0.015, 0x585147, k.rubber, 31)
      g.box(0, height / 2, 0.014, 1.016, height - 0.047, 0.014, paint, k.render, 31)
      g.box(0, height - 0.003, 0.017, 1.119, 0.057, 0.042, zinc, k.wood)
      for (const d of [-1, 1]) {
        g.box(0.538 * d, height * 0.5 - 0.01575, 0.017, 0.041, height - 0.0315, 0.042, zinc, k.wood, 15)
        const len = span / 2 - 0.557 - d * x
        g.box(d * (0.557 + len / 2), 0.074, 0.018, len, 0.148, 0.041, 0x635951, k.rubber, 31)
      }
      for (const v of [0.313, 1.014, 1.985]) {
        g.box(-0.468, v, 0.027, 0.136, 0.05, 0.016, bronze, k.steel)
        g.box(-0.514, v, 0.034, 0.023, 0.097, 0.015, zinc, k.steel)
        for (const u of [-0.479, -0.433]) g.front(u, v, 0.036, 0.009, 0.01, coal)
      }
      g.box(0.472, 1.048, 0.031, 0.146, 0.051, 0.019, bronze, k.steel)
      g.rod([0.449, 1.038, 0.05], [0.449, 1.059, 0.05], 0.016, zinc, k.steel, 6, 0.016, true)
      g.box(0.449, 1.016, 0.049, 0.052, 0.047, 0.027, gold, k.brass)
      if (code === 10) {
        g.front(0, 1.612, 0.025, 0.337, 0.107, 0x6c655b)
        g.front(0, 1.612, 0.028, 0.321, 0.091, coal, k.rubber)
        for (let i = -2; i <= 2; i++) g.front(0.044 * i, 1.612, 0.032, 0.004, 0.097, zinc, k.steel)
      } else {
        tab(g, 0.132, 1.632, 0.024, -0.234)
        tab(g, -0.136, 1.468, 0.024, 0.018)
      }
    })
  })
}

function kraft(g: Joinery, code: number, x: number, s: number) {
  const r = random(2219 + code * 109 + s * 31)
  for (const d of [-1, 1]) {
    const mid = x + d * 0.704
    const a = mid - 0.637,
      b = mid + 0.637
    const h = 2.673 - r() * 0.067
    const start = 0.524 + r() * 0.101
    const loose = d === -1 && s === 1
    const c = code === 2 ? (d === 1 ? 0xb79664 : 0xb29972) : s === 1 ? 0xada486 : 0xa9a496
    // Each sheet is only attached at the top. The centre bows inwards
    // and the corner of one pane has fallen below the steel crosspiece.
    const at = (i: number, top: boolean): V => {
      const t = i / 4
      const y = top ? h + 0.033 * t - (loose ? t * t * t * 0.508 : 0) : start + 0.036 * t
      const sag = top ? 0.009 + 0.021 * Math.sin(t * Math.PI) : 0.058 + r() * 0.077
      const drop = loose ? 0.224 * t * t * t : 0
      return [a + t * (b - a) - drop * 0.221, y, -sag - drop]
    }
    let p = at(0, false),
      q = at(0, true)
    for (let i = 1; i <= 4; i++) {
      const v = at(i, false),
        w = at(i, true)
      g.panel(p, v, w, q, c, k.sail)
      p = v
      q = w
    }
    tab(g, a + 0.051, h - 0.007, -0.002, 0.57)
    tab(g, b - 0.039, h + 0.023, -0.002, -0.462)
    if (loose) tab(g, b - 0.047, h - 0.213, -0.002, 1.53, 0xab9d7e)
  }
}

// Bare peg strips at the rear of a vacated island. A few brackets and
// the fallen shelf are still visible through the front glass.
function shelves(g: Joinery, x: number, code: number) {
  for (const d of [-1, 0, 1]) {
    const u = x + d * 0.935
    g.box(u, 1.609, -1.349, 0.054, 2.132, 0.073, zinc, k.steel, 29)
    for (let j = 0; j < 11; j++) g.front(u, 0.751 + j * 0.171, -1.305, 0.017, 0.047, coal, k.rubber)
    if (d !== 1) g.box(u, 1.616, -1.147, 0.029, 0.066, 0.381, zinc, k.steel)
  }
  if (code === 0) {
    g.box(x - 0.47, 1.662, -1.101, 1.282, 0.033, 0.439, 0x797263, k.steel)
    g.box(x - 0.47, 1.662, -0.871, 1.282, 0.048, 0.021, gold, k.brass)
  } else {
    g.place(x, 0.537, -0.772, 0.163, () => {
      g.box(0, 0, 0, 1.93, 0.049, 0.415, 0x8b8273, k.steel, 31)
      g.box(0, 0.027, 0.213, 1.93, 0.079, 0.024, bronze, k.brass)
    })
  }
}
export function vacant(g: Joinery, x: number, code: number, s: number) {
  g.detail(7, () => {
    if (code === 2 || (code === 9 && s < 0) || (code === 17 && s > 0)) kraft(g, code, x, s)
    else if (code === 0 || code === 9 || code === 14) shelves(g, x, code)
  })
}

// Lock shoes, slotted jambs and a dark brush strip. Keep the steel at
// the original jamb line rather than putting padlocks in the footpath.
export function roller(g: Joinery, code: number, frame: number) {
  const gap = stallWidth / 2
  g.detail(7, () => {
    g.box(0, 0.056, -0.026, stallWidth, 0.112, 0.089, frame, k.steel, 31)
    g.box(0, 0.036, 0.026, stallWidth, 0.041, 0.015, coal, k.rubber, 15)
    g.box(0, 0.259, -0.049, 0.246, 0.172, 0.038, bronze, k.steel)
    g.box(0, 0.259, -0.029, 0.163, 0.119, 0.022, frame, k.brass)
    g.rod([0, 0.241, -0.018], [0, 0.241, 0.003], 0.027, zinc, k.steel, 8, 0.023, true)
    g.front(0, 0.241, 0.005, 0.007, 0.029, coal)
    for (const d of [-1, 1]) {
      g.box(d * (gap - 0.055), 1.507, -0.058, 0.051, 3.012, 0.063, bronze, k.steel, 13)
      g.box(d * (gap - 0.076), 1.507, -0.022, 0.01, 3.012, 0.014, zinc, k.steel, 13)
      const x = d * 0.829
      g.box(x, 0.227, -0.051, 0.272, 0.093, 0.03, frame, k.steel)
      g.box(x, 0.231, -0.031, 0.217, 0.056, 0.016, coal, k.rubber)
      g.box(x, 0.243, -0.012, 0.241, 0.027, 0.037, zinc, k.steel)
    }
    if (code % 3 === 0) {
      g.sign('closed', 0.71, 1.62, -0.052, 0.658, 0.479, 288, 210)
      tab(g, 0.398, 1.839, -0.047, 0.689)
      tab(g, 1.01, 1.829, -0.047, -0.85)
    }
  })
}
