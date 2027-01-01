import { type Joinery, type V, cross, k, sub, TAU, unit } from '../../../galleria/kit.ts'
import { cable, rounded } from '../concourse/hardware.ts'
import { stitch } from '../effigy/carving.ts'
import { brass, bronze, dark, ivory, rubber, sides } from './fabric.ts'

const teak = 0x995d37, oak = 0xc28d58, navy = 0x284354, cord = 0xe2cc9b

// Window numbers follow the leases in concourse/identity. A stopped
// shutter leaves the old brackets and a portion of the cabinet visible.
const drops: Record<number, number> = {
  0: 0.84, 1: 2.09, 3: 0.96, 5: 2.34, 6: 1.36, 7: 0.73, 9: 0.37,
  10: 0.28, 11: 0.64, 14: 2.16, 15: 1.04, 16: 1.48, 18: 2.27,
  19: 1.72, 20: 1.99, 22: 2.38, 24: 1.21,
}
export function shutterDrop(index: number) {
  return drops[index] ?? 2.653
}

// Both sails are cut from five widths of canvas. Hold the luff to
// the spar and bow the middle of each panel towards the street.
function sail(g: Joinery, jib: boolean) {
  function loft(u: number, t: number): V {
    const w = 1 - t, belly = Math.sin(Math.PI * u)
    const x = jib ? -0.111 - (1 - u) * (0.012 + w * 0.533) :
      -0.066 + u * (0.012 + w * 0.566 + 0.049 * Math.sin(t * Math.PI))
    const y = jib ? 1.31 - w * (0.915 - u * 0.024 + 0.021 * belly) :
      1.415 - w * (0.935 - u * 0.073 + 0.009 * belly)
    return [x, y, 0.006 + w * (0.021 * u + 0.072 * belly)]
  }
  const normal = (u: number, t: number) => unit(cross(
    sub(loft(u + 0.001, t), loft(u - 0.001, t)),
    sub(loft(u, t + 0.001), loft(u, t - 0.001))))
  const trim = jib ? 0xbc5938 : navy
  const cuts = [0, 0.036, 0.23, 0.44, 0.65, 0.687, 0.83, 1]
  for (let j = 1; j < cuts.length; j++) for (let i = 0; i < 5; i++) {
    const a = i / 5, b = a + 0.2, c = cuts[j - 1], d = cuts[j]
    const col = j === 1 || j === 5 ? trim : j % 2 ? 0xf9e8bc : 0xfff3d5
    g.panel(loft(a, c), loft(b, c), loft(b, d), loft(a, d), col, k.twill,
      [normal(a, c), normal(b, c), normal(b, d), normal(a, d)])
  }
  for (const u of [0, 1]) cable(g, cuts.map(t => loft(u, t)), 0.004, cord, k.cloth, 4)
  const tie = (u: number, t: number, end: V) => g.rod(loft(u, t), end, 0.003, cord, k.cloth, 4)
  tie(0, 1, [-0.087, jib ? 1.331 : 1.427, 0])
  tie(0, 0, jib ? [-0.701, 0.385, 0] : [-0.087, 0.451, 0])
  tie(1, 0, jib ? [-0.087, 0.403, 0] : [0.548, 0.531, 0.027])
}

function cutter(g: Joinery) {
  rounded(g, 0, 0.024, 0, 0.834, 0.048, 0.24, 0.044, 0x71432b, k.wood, 0.008)
  g.box(0, 0.024, 0.122, 0.201, 0.03, 0.005, brass, k.brass)
  for (const t of sides) g.lathe(t * 0.189, 0,
    [[0.048, 0.047], [0.063, 0.047], [0.079, 0.019], [0.119, 0.019], [0.138, 0.038]], brass, k.brass, 8)

  // Loft the keel and sheer independently. The boot stripe follows
  // the waterline, the varnished gunwale rises towards both ends.
  const stations = [
    [-0.672, 0.003, 0.36, -0.59, 0.274], [-0.433, 0.066, 0.312, -0.335, 0.156],
    [-0.24, 0.107, 0.296, -0.217, 0.128], [0, 0.121, 0.291, 0, 0.128],
    [0.247, 0.108, 0.297, 0.215, 0.128], [0.44, 0.078, 0.307, 0.366, 0.181],
    [0.602, 0.042, 0.331, 0.52, 0.224],
  ]
  const sections = stations.map(([x, w, y, keel, h]) => [
    [keel, h, w * 0.13], [0.38 * keel + 0.62 * x, 0.217 + (h - 0.128) * 0.54, w * 0.82],
    [0.32 * keel + 0.68 * x, 0.232 + (h - 0.128) * 0.54, w * 0.88],
    [x, y - 0.014, w], [x, y, w],
  ])
  const paint = [0xa34832, ivory, navy, oak]
  for (let i = 1; i < sections.length; i++) {
    const p = (j: number, r: number, sign: number): V => {
      const [x, y, z] = sections[i + j - 1][r]
      return [x, y, z * sign]
    }
    for (const t of sides) {
      const a = t === 1 ? 0 : 1, b = 1 - a
      for (let r = 0; r < 4; r++) {
        const A = p(a, r, t), B = p(b, r, t), C = p(b, r + 1, t), D = p(a, r + 1, t)
        const n = unit(cross(sub(B, A), sub(D, A)))
        g.panel(A, B, C, D, paint[r], r === 3 ? k.wood : k.enamel, [n, n, n, n])
        if (i === (t === 1 ? sections.length - 1 : 1))
          g.panel(B, p(b, r, -t), p(b, r + 1, -t), C, paint[r], k.wood)
      }
    }
    g.panel(p(0, 4, 1), p(1, 4, 1), p(1, 4, -1), p(0, 4, -1), oak, k.wood)
    g.panel(p(0, 0, -1), p(1, 0, -1), p(1, 0, 1), p(0, 0, 1), teak, k.wood)
  }
  g.box(0.135, 0.328, 0, 0.272, 0.075, 0.149, ivory, k.enamel, 15)
  g.box(0.135, 0.372, 0, 0.291, 0.016, 0.164, teak, k.wood)
  for (const x of [0.051, 0.135, 0.219]) g.front(x, 0.336, 0.076, 0.06, 0.033, navy, k.enamel)
  g.rod([-0.087, 0.29, 0], [-0.087, 1.482, 0], 0.017, oak, k.wood, 8, 0.009, true)
  g.rod([-0.087, 0.451, 0], [0.554, 0.532, 0.027], 0.012, teak, k.wood, 7, 0.009, true)
  g.rod([-0.53, 0.316, 0], [-0.702, 0.385, 0], 0.014, oak, k.wood, 6, 0.008, true)
  for (const x of [-0.702, 0.575]) g.rod([x, x < 0 ? 0.385 : 0.323, 0],
    [-0.087, 1.435, 0], 0.004, cord, k.cloth, 5)
  for (const x of [-0.207, 0.047]) g.rod([x, 0.29, -0.101], [-0.087, 1.415, -0.008], 0.003, bronze, k.brass, 4)
  sail(g, false)
  sail(g, true)
  g.panel([-0.08, 1.406, 0], [0.135, 1.439, 0.012], [0.131, 1.447, 0.011], [-0.08, 1.477, 0], 0xd5452c, k.cloth)
}

// A wall-mounted cork lifebuoy or a turned mahogany wheel. The axle
// seats into the back panel, 163.5 mm behind the cabinet centreline.
function marine(g: Joinery, buoy: boolean) {
  const R = buoy ? 0.366 : 0.344, r = buoy ? 0.094 : 0.038
  const normal = (a: number, b: number): V => [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)]
  const point = (a: number, b: number): V => [
    Math.sin(a) * (R + r * Math.cos(b)), Math.cos(a) * (R + r * Math.cos(b)), r * Math.sin(b)]
  for (let j = 0; j < 32; j++) for (let i = 0; i < 8; i++) {
    const a = TAU * (j - 1) / 32, b = a + TAU / 32, c = i * TAU / 8, d = c + TAU / 8
    const band = j % 8 < 2
    g.panel(point(a, c), point(a, d), point(b, d), point(b, c),
      buoy ? band ? ivory : 0xd84c25 : band ? oak : teak, buoy ? k.cloth : k.wood,
      [normal(a, c), normal(a, d), normal(b, d), normal(b, c)])
  }
  if (buoy) {
    const rope: V[] = []
    for (let i = 0; i <= 32; i++) {
      const a = TAU * i / 32, l = R + r + 0.045 - 0.047 * Math.cos(4 * a)
      rope.push([l * Math.sin(a), l * Math.cos(a), 0])
    }
    cable(g, rope, 0.012, cord, k.cloth, 6)
    for (const t of sides) g.rod([0.212 * t, 0.289, -0.164], [0.212 * t, 0.289, 0], 0.024, bronze, k.brass, 7)
  } else {
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8
      const p = (l: number): V => [l * Math.sin(a), l * Math.cos(a), 0]
      g.rod(p(0.083), p(0.328), 0.032, oak, k.wood, 7, 0.021)
      g.rod(p(0.371), p(0.406), 0.025, brass, k.brass, 7, 0.018)
      g.rod(p(0.406), p(0.502), 0.018, teak, k.wood, 7, 0.03, true)
    }
    g.rod([0, 0, -0.164], [0, 0, 0.058], 0.095, brass, k.brass, 16, 0.093, true)
    g.rod([0, 0, 0.058], [0, 0, 0.076], 0.044, navy, k.enamel, 8, 0.039, true)
  }
}

// Tapered quads need vertex samples. A rectangular irradiance chart
// would extend into the next facet on the shoulder of a bust or boot.
function ring(y: number, w: number, d: number, x = 0, n = 16): V[] {
  return Array.from({ length: n }, (_, i): V => {
    const a = i * TAU / n
    return [x + w * Math.sin(a), y, d * Math.cos(a)]
  })
}

// Opaline glass. The deep foot, shoulder, neck and rolled lip are
// modelled, including the inside edge visible when looking down.
function vessel(g: Joinery, x: number, h: number, r: number, col: number, style: number) {
  const profile = [
    [[0, 0.59], [0.07, 0.69], [0.25, 0.98], [0.38, 1], [0.53, 0.84],
      [0.72, 0.39], [0.79, 0.26], [0.95, 0.22], [0.99, 0.32]],
    [[0, 0.61], [0.05, 0.62], [0.16, 0.48], [0.39, 0.6], [0.64, 0.93],
      [0.79, 1], [0.89, 0.98], [0.97, 0.91], [0.99, 0.97]],
    [[0, 0.8], [0.052, 0.96], [0.56, 1], [0.65, 0.92], [0.72, 0.52],
      [0.757, 0.32], [0.937, 0.29], [0.953, 0.39], [0.99, 0.39]],
  ][style].map(([y, w]) => [y * h, w * r])
  const lip = profile[profile.length - 1][1]
  const bore = Math.max(lip * 0.61, lip - 0.017)
  stitch(g, profile.map(([y, w]) => ring(y, w, w, x)), col, k.glaze)
  g.lathe(x, 0, [[h * 0.99, lip], [h, lip - 0.004], [h, bore], [h - 0.017, bore]], col, k.glaze)
  g.lathe(x, 0, [[h - 0.017, bore], [h * 0.73, r * 0.13], [h * 0.71, 0]], 0x253e3e, k.enamel)
  if (style === 1) return
  const band = r * (style === 0 ? 0.267 : 0.331)
  g.lathe(x, 0, [[h * 0.79, band], [h * 0.81, band], [h * 0.81, band - 0.006]], brass, k.brass, 12)
}

// A flared velvet necklace form. Each chain sits on the same elliptical
// section as its support. It wraps to the sides just below the collar.
function necklace(g: Joinery, x: number, pedestal: number, velvet: number, jewel: number) {
  g.place(x, 0, 0, 0, () => {
    g.lathe(0, 0, [[0, 0.132], [0.024, 0.132], [0.046, 0.088], [0.046, 0.024],
      [pedestal, 0.024]], brass, k.brass, 10)
    g.place(0, pedestal, 0, 0, () => {
      const rows = [[0, 0.092, 0.071], [0.04, 0.131, 0.091], [0.19, 0.181, 0.106],
        [0.246, 0.197, 0.091], [0.314, 0.11, 0.078], [0.359, 0.085, 0.07], [0.424, 0.085, 0.07],
        [0.435, 0.067, 0.053], [0.435, 0.0001, 0.0001]]
      stitch(g, rows.map(([y, w, d]) => ring(y, w, d)), velvet, k.twill)
      const chain: V[] = [[0, 0.139, 0.109]]
      for (const t of sides) {
        const side: V[] = [[0.038 * t, 0.188, 0.106], [0.067 * t, 0.246, 0.089],
          [0.091 * t, 0.314, 0.054], [0.092 * t, 0.355, 0], [0.074 * t, 0.357, -0.044]]
        if (t < 0) chain.unshift(...side.reverse())
        else chain.push(...side)
      }
      cable(g, chain, 0.007, 0xe8bd71, k.brass, 5)
      g.rod([0, 0.111, 0.098], [0, 0.111, 0.118], 0.036, brass, k.brass, 10, 0.034, true)
      g.rod([0, 0.111, 0.118], [0, 0.111, 0.141], 0.029, jewel, k.glaze, 8, 0.013, true)
    })
  })
}

function valise(g: Joinery, x: number, width: number, height: number, col: number) {
  g.place(x, 0, 0, 0, () => {
    const band = col === navy ? 0xae7045 : 0x563326
    for (const t of sides) {
      const end = t * (width / 2 - 0.052)
      for (const side of sides) g.box(end, 0.011, 0.076 * side, 0.059, 0.022, 0.039, rubber, k.rubber, 15)
      g.box(end, 0.055, 0.123, 0.084, 0.062, 0.012, band, k.vinyl, 29)
      g.box(end, height - 0.033, 0.123, 0.084, 0.059, 0.012, band, k.vinyl, 29)
      const u = width * 0.285 * t
      g.box(u, height / 2 + 0.011, 0.121, 0.049, height - 0.022, 0.012, band, k.vinyl, 29)
      g.box(u, height + 0.003, 0, 0.049, 0.009, 0.253, band, k.vinyl, 29)
      g.box(u, height * 0.694, 0.131, 0.065, 0.062, 0.013, brass, k.brass, 29)
      g.box(u, height * 0.694, 0.139, 0.035, 0.03, 0.009, band, k.vinyl)
      g.box(t * 0.103, height + 0.011, 0, 0.052, 0.025, 0.08, brass, k.brass)
    }
    rounded(g, 0, height / 2 + 0.011, 0, width, height - 0.022, 0.235, 0.032, col, k.vinyl, 0.012)
    g.front(0, height * 0.69, 0.119, width - 0.065, 0.009, band, k.vinyl)
    g.box(0, height * 0.69, 0.126, 0.099, 0.067, 0.017, brass, k.brass)
    g.box(0, height * 0.69, 0.136, 0.042, 0.041, 0.013, bronze, k.brass)
    cable(g, [[-0.103, height + 0.02, 0], [-0.096, height + 0.081, 0], [-0.074, height + 0.094, 0],
      [0.074, height + 0.094, 0], [0.096, height + 0.081, 0], [0.103, height + 0.02, 0]], 0.016, band, k.vinyl, 6)
  })
}

// Side-on leather ankle boots. The sole, welt, toe box and rolled
// collar are separate sections, with an open dark lining in the shaft.
function boot(g: Joinery, x: number, col: number) {
  g.place(x, 0, 0, 0, () => {
    const rows = [[0, 0.011, 0.164, 0.065], [0.028, 0.011, 0.168, 0.072],
      [0.036, 0.011, 0.166, 0.071], [0.065, 0.01, 0.159, 0.07], [0.084, 0.004, 0.151, 0.066],
      [0.104, -0.037, 0.115, 0.064], [0.141, -0.068, 0.081, 0.06], [0.246, -0.079, 0.076, 0.056],
      [0.252, -0.079, 0.067, 0.048], [0.203, -0.079, 0.065, 0.046], [0.179, -0.079, 0.001, 0.001]]
    const sections = rows.map(([y, c, w, d]) => ring(y, w, d, c, 12))
    stitch(g, sections.slice(0, 3), rubber, k.rubber, j => j === 1 ? [oak, k.vinyl] : undefined)
    stitch(g, sections.slice(2, 8), col, k.vinyl)
    stitch(g, sections.slice(7, 9), oak, k.vinyl)
    stitch(g, sections.slice(8), rubber, k.rubber)
    for (let i = 0; i < 4; i++) {
      const x = 0.018 - i * 0.0043, y = 0.134 + i * 0.023
      g.rod([x - 0.029, y, -0.048], [x + 0.001, y, 0], 0.004, cord, k.twill, 4)
      g.rod([x + 0.001, y, 0], [x - 0.029, y, 0.048], 0.004, cord, k.twill, 4)
    }
  })
}

// All coordinates below are relative to the top of the sill. The
// shutter bar travels 154 mm in front of the stock centreline.
export function dressWindow(g: Joinery, index: number, bay: number, width: number) {
  const last = bay === 2
  const stand = (x: number, h: number, w: number, cloth: number, stock: () => void) => {
    // Recessed kick, upholstered riser and a thin metal reveal.
    g.box(x, 0.031, 0, w - 0.086, 0.062, 0.252, dark, k.laminate, 13)
    g.box(x, h / 2 + 0.013, 0, w - 0.03, h - 0.098, 0.282, cloth, k.cloth, 13)
    g.box(x, h - 0.03, 0, w - 0.022, 0.012, 0.287, brass, k.brass, 13)
    g.box(x, h - 0.012, 0, w, 0.024, 0.296, cloth, k.twill, 61)
    g.place(x, h, 0, 0, stock)
  }
  if (index === 9) {
    if (last) g.place(0, 1.131, 0, 0, () => marine(g, true))
    else stand(0, 0.477, 1.143, navy, () => cutter(g))
  } else if (index === 10) {
    if (bay === 1) {
      stand(0, 0.441, 1.17, 0x547275, () => {
        necklace(g, -0.26, 0.36, 0xe4d8b6, 0x21918b)
        necklace(g, 0.25, 0.15, navy, 0xd79241)
      })
    } else {
      const t = last ? 1 : -1
      stand(-0.331 * t, last ? 0.749 : 0.437, 0.548, 0xcac0a2, () => {
        vessel(g, -0.11, last ? 0.563 : 0.298, 0.114, last ? 0x5ca7b0 : 0xcf8243, 0)
        vessel(g, 0.134, last ? 0.303 : 0.444, 0.086, last ? 0xa2c4ab : 0x59949a, 2)
      })
      stand(0.261 * t, last ? 0.461 : 0.821, 0.625, 0x42646b, () => {
        vessel(g, 0, last ? 0.572 : 0.674, 0.144, last ? 0xd09046 : 0x65bcb5, last ? 0 : 1)
        vessel(g, t * 0.223, 0.261, 0.067, 0xb6d6c4, 2)
      })
    }
  } else if (index === 11) {
    if (last) g.place(0, 1.024, 0, 0, () => marine(g, false))
    else stand(0, 0.579, 1.216, 0x7a6550, () => {
      valise(g, -0.206, 0.682, 0.479, 0xb0673d)
      valise(g, 0.353, 0.344, 0.584, navy)
    })
  } else if (index === 7 && !last) {
    g.place(0, 1.074, 0, 0, () => marine(g, false))
  } else if (index === 0) {
    if (bay === 1) return
    for (const t of sides) stand(t * 0.285, t === (last ? -1 : 1) ? 0.661 : 0.401,
      0.474, last ? 0x53605e : 0x956c48, () => boot(g, 0, t === 1 ? 0x61392b : 0xb06a39))
  } else if (index === 3) {
    stand(0, last ? 0.562 : 0.413, last ? 0.77 : 1.21, 0x493234, () => {
      if (last) necklace(g, 0, 0.272, 0xe4d2ab, 0x3b7f6a)
      else {
        necklace(g, -0.257, 0.144, 0xd8c7a0, 0x9b473e)
        necklace(g, 0.234, 0.388, 0x673734, 0x96b4b0)
      }
    })
  } else if ((index === 15 && last) || (index === 16 && !bay)) {
    stand(0, 0.286, 0.926, navy, () => valise(g, 0, 0.716, 0.491, index === 15 ? 0xbd884e : 0x9e4932))
  } else if ((index === 6 && !bay) || (index === 24 && last)) {
    stand(0, 0.32, 0.75, 0x52716a, () => {
      vessel(g, -0.101, 0.477, 0.129, 0xd1a057, 1)
      vessel(g, 0.168, 0.316, 0.082, 0xb7c6aa, 0)
    })
  } else if (bay !== 1) {
    // Empty leased bays retain the adjustable shelving standards. Some
    // of the shelves have already been taken out for the next tenant.
    const w = width - 0.234
    const h = 2.628 - shutterDrop(index), shelf = h * (last ? 0.51 : 0.33)
    for (const t of sides) {
      const u = t * (w / 2 - 0.089)
      g.box(u, h / 2, -0.152, 0.034, h, 0.023, bronze, k.steel, 13)
      if ((index + bay) % 3) g.box(u, shelf - 0.027, -0.021, 0.025, 0.034, 0.24, dark, k.steel)
    }
    if ((index + bay) % 3) g.box(0, shelf, -0.013, w, 0.022, 0.249, 0x988b73, k.laminate)
  }
}
