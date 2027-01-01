import { Joinery, PI, TAU, k, sin, cos, unit, type V } from './kit.ts'
import { bronze, gold, coal } from './structure.ts'

// Bend the two sides of the shopfront through a ninety degree return.
// The bases are small ceramic tesserae, divided by hairline alloy trims.
function bow(g: Joinery, s: number, radio: boolean, tint: number) {
  const r = 0.896,
    axis = 1.254 + r,
    z = -0.814
  const base = radio ? 0x3a7474 : 0xa38651,
    cap = radio ? 0x763526 : 0x3a4741
  const contour = (a: number, h: number, o: number): V => [
    s * (axis - (r + o) * sin(a)),
    h,
    z + (r + o) * cos(a),
  ]
  const sections = [
    [0.002, 0.086, -0.013, coal, k.rubber],
    [0.086, 0.314, 0.012, base, k.mosaic],
    [0.314, 0.342, 0.034, gold, k.brass],
    [0.342, 0.383, 0.009, cap, k.enamel],
    [0.383, 0.401, 0.007, gold, k.brass],
    [0.403, 2.743, 0, 0x425249, k.glass],
    [2.743, 2.784, 0.018, bronze, k.brass],
    [2.784, 2.951, 0.011, tint, k.enamel],
    [2.951, 2.977, 0.017, gold, k.brass],
    [2.977, 3.241, 0.014, cap, k.enamel],
    [3.241, 3.269, 0.028, bronze, k.brass],
  ]
  const span = 4.175 - axis
  for (const [a, b, o, t, m] of sections) {
    if (m === k.glass) g.front(s * (axis + span / 2), (a + b) * 0.5, z + r, span, b - a, t, m)
    else g.box(s * (axis + span / 2), (a + b) * 0.5, z + r + o - 0.062, span, b - a, 0.124, t, m, 51)
    const parts = m === k.glass ? 9 : 12
    for (let j = 0; j < parts; j++) {
      const lo = (PI * 0.5 * j) / parts,
        hi = (PI * 0.5 * (j + 1)) / parts
      const u = s === 1 ? hi : lo,
        v = s === 1 ? lo : hi
      const N = (a: number): V => [-s * sin(a), 0, cos(a)]
      g.panel(
        contour(u, a, o),
        contour(v, a, o),
        contour(v, b, o),
        contour(u, b, o),
        t,
        m,
        [N(u), N(v), N(v), N(u)],
        m === k.glass ? [r * u, a, r * v, a, r * v, b, r * u, b] : undefined,
      )
      if (m !== k.glass) {
        g.panel(contour(u, b, o), contour(v, b, o), contour(v, b, -0.086), contour(u, b, -0.086), t, m)
      }
    }
  }
  for (const v of [0, PI / 6, PI / 3, PI / 2]) {
    const [x, , d] = contour(v, 1, 0.007)
    g.rod([x, 0.402, d], [x, 2.782, d], 0.018, 0x534638, k.brass, 8)
  }
  g.box(3.776 * s, 1.59, 0.079, 0.032, 2.387, 0.069, bronze, k.steel)
  // An empty jewellery plinth and the pin holes of removed display racks.
  g.box(s * 2.982, 0.204, -0.669, 2.365, 0.372, 1.321, 0x766456, k.wood)
  for (let j = 0; j < 5; j++) {
    const x = s * (1.912 + 0.512 * j)
    g.box(x, 1.751, -1.518, 0.037, 2.635, 0.091, gold, k.brass)
    for (let i = 0; i < 7; i++) g.front(x, 0.743 + i * 0.276, -1.464, 0.014, 0.043, coal, k.rubber)
  }
  if (!radio) {
    for (let j = 0; j < 2; j++) {
      const x = s * (2.581 + j * 0.797),
        h = (1 + j) * 0.234
      g.box(x, 0.39 + h / 2, -0.822, 0.718, h, 0.719, 0x805d48, k.enamel)
      g.box(x, 0.405 + h, -0.822, 0.744, 0.041, 0.736, 0xb5aba2, k.render)
    }
    g.sign('poster' + (s < 0 ? 5 : 7), 2.87 * s, 1.917, -1.356, 1.217, 1.861, 208, 320)
  } else {
    // The place selling television sets has no power left, even when
    // the public corridor is live. One of the stands is bare.
    for (let j = 0; j < 2; j++) {
      const x = s * (2.469 + j * 0.91),
        h = 0.616 + 0.291 * j
      g.box(x, 0.39 + h * 0.5, -0.659, 0.852, h, 0.818, 0x574132, k.wood)
      g.box(x, 0.405 + h, -0.659, 0.867, 0.03, 0.821, 0x544e41, k.steel)
      if (j === 1 && s < 0) continue
      g.place(x, h + 0.659, -0.738, s * (j ? 0.19 : -0.161), () => {
        receiver(g, j)
      })
    }
  }
}
// Deep cabinet, pressed trim, then the curved lead glass. With the
// receiver unplugged, only the shopfront and skylight cross its face.
function receiver(g: Joinery, model: number) {
  const bakelite = model ? 0x574a39 : 0x585955
  g.box(0, 0, -0.033, 0.578, 0.394, 0.434, 0x302c28, k.enamel)
  g.box(0, 0, 0.225, 0.62, 0.446, 0.129, bakelite, k.enamel)
  g.box(0, 0.219, 0.221, 0.612, 0.007, 0.145, 0x908d7e, k.steel)
  for (const x of [-0.213, 0.213])
    for (const z of [-0.17, 0.15]) g.box(x, -0.222, z, 0.093, 0.034, 0.072, 0x1f2221, k.rubber, 15)
  const shape = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), 0.362)
  const rings = [
    [0.0001, 0.0001, 0.338, 0x20312f, k.mirror],
    [0.087, 0.057, 0.335, 0x20312f, k.mirror],
    [0.146, 0.112, 0.329, 0x20312f, k.mirror],
    [0.206, 0.149, 0.321, 0x20312f, k.mirror],
    [0.232, 0.172, 0.311, 0x1e2b2b, k.mirror],
    [0.234, 0.174, 0.314, 0x161a17, k.rubber],
    [0.244, 0.182, 0.326, 0x423d37, k.enamel],
    [0.251, 0.189, 0.326, 0x938a78, k.steel],
    [0.258, 0.196, 0.299, 0x36342f, k.enamel],
    [0.258, 0.196, 0.287, bakelite, k.enamel],
  ]
  const n = 20
  const at = (i: number, j: number): V => [
    -0.039 + rings[j][0] * shape(sin(((i % n) * TAU) / n)),
    0.006 + rings[j][1] * shape(cos(((i % n) * TAU) / n)),
    rings[j][2],
  ]
  const normal = ([x, y]: V) => unit([(x + 0.039) * 1.16, (y - 0.006) * 1.935, 1])
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const a = at(i, j - 1),
        b = at(i + 1, j - 1),
        c = at(i + 1, j),
        d = at(i, j)
      const [, , , tint, m] = rings[j]
      g.panel(a, b, c, d, tint, m, m === k.mirror ? [normal(a), normal(b), normal(c), normal(d)] : undefined)
    }
  g.box(0.263, 0.012, 0.291, 0.079, 0.396, 0.011, 0x353331, k.enamel)
  for (let i = 0; i < 12; i++) g.front(0.263, 0.184 - 0.014 * i, 0.298, 0.061, 0.006, 0x141614, k.rubber)
  for (const y of [-0.028, -0.108]) {
    g.rod([0.263, y, 0.296], [0.263, y, 0.308], 0.032, 0x8e8675, k.steel, 10, 0.029, true)
    g.rod([0.263, y, 0.308], [0.263, y, 0.321], 0.026, 0x22231f, k.rubber, 10, 0.025, true)
    g.box(0.263, y, 0.324, 0.007, 0.039, 0.008, 0x565449, k.enamel)
  }
  g.front(0.263, -0.164, 0.298, 0.041, 0.013, 0xa0967d, k.enamel)
  g.box(-0.037, -0.207, 0.294, 0.086, 0.015, 0.011, 0x9d9681, k.steel)
}
export function curvedBay(g: Joinery, code: number) {
  const radio = code === 18
  const tint = radio ? 0x46716e : 0x416466
  g.detail(8, () => {
    for (const s of [-1, 1]) bow(g, s, radio, tint)
    // Setback security gate and shallow vestibule between the curved panes.
    g.box(0, 1.53, -0.982, 2.55, 3.06, 0.051, 0x2a2723, k.shutter, 15)
    for (const s of [-1, 1]) {
      g.box(1.26 * s, 1.522, -0.877, 0.086, 3.044, 0.181, bronze, k.steel)
      g.box(1.407 * s, 1.49, -0.993, 0.454, 2.98, 0.064, 0x5b483f, k.enamel, 15)
    }
    g.flat(-1.15, 1.15, -0.858, -0.151, 0.006, 0x433631, k.carpet)
    g.box(0, 0.067, -0.93, 2.408, 0.134, 0.058, 0x585047, k.steel)
    g.box(0, 2.962, -0.404, 2.573, 0.533, 1.146, 0x49392c, k.enamel)
    g.box(0, 2.99, 0.177, 2.471, 0.364, 0.037, gold, k.brass)
    g.sign('shut' + code, 0, 2.99, 0.202, 2.445, 0.335, 486, 74)
    g.rod([-0.115, 0.081, -0.886], [0.115, 0.081, -0.886], 0.015, 0x635e53, k.steel, 7, 0.015, true)
    // The rails run in front of the recess, turning into each jamb.
    for (let i = 0; i < 20; i++) {
      const y = 0.215 + 0.121 * i
      g.rod([-1.217, y, -0.887], [1.217, y, -0.887], 0.007, 0x76736a, k.steel, 5)
    }
  })
}
