import { type Kit, X, up, pi, steel, black, ivory, dirX, dirZ, seeded } from './workshop'
import { graphic, fill, type, line, border, circle, serviceLabel } from './print'
import { STOREY } from './towers'
const metal = 0x4a504a
const drawing = graphic('lineplan', 492, 272, (g, w, h) => {
  const c = '#3b5860',
    cream = '#ccb887',
    red = '#934235'
  fill(g, '#d7cda6', 0, 0, w, h)
  border(g, c, 11, 11, w - 22, h - 22, 1.72)
  type(g, 'PORT ALDER  •  MUNICIPAL WORKS', w * 0.333, 28, 12, c, 241, 'bold serif')
  type(g, 'LX    62   /   4', w - 83, 28, 13, c, 88, 'bold monospace')
  line(g, c, 1, 11, 41, 481, 41)
  for (let i = 0; i < 3; i++) {
    let y = 73 + i * 59
    border(g, c, 35, y - 13, 57, 28)
    type(g, ['00', '04', '05'][i], 63, y + 1, 16, c, 44, 'bold monospace')
    line(g, c, 1.6, 92, y - 5, 128, y - 5, 139, y + 5, 181, y + 5, 181, y - 7, 304, y - 7)
    line(g, c, 1.3, 92, y + 7, 128, y + 7, 139, y - 4, 162, y - 4, 162, y + 16, 301, y + 16)
    for (let j = 0; j < 4; j++) {
      let x = 183 + j * 32
      circle(g, c, x, y - 7, 3)
      circle(g, c, x, y + 16, 3)
      line(g, c, 1, x, y - 6, x, y + 3, x + 8, y + 3, x + 8, y - 6)
    }
    border(g, c, 304, y - 16, 57, 42)
    type(g, 'KR ' + (i + 3), 332, y + 4, 13, c, 46, 'bold monospace')
    line(g, c, 1.33, 361, y + 5, 389 + i * 18, y + 5, 389 + i * 18, 225, 459, 225)
    line(g, red, 1.73, 126, y - 2, 131, y - 2, 136, y + 6, 141, y + 6)
  }
  line(g, c, 1.25, 11, 230, 481, 230)
  type(g, 'P.B.X.    /    LOCAL   CIRCUITS', 140, 245, 12, c, 226, 'bold monospace')
  type(g, '6 / 94', 428, 245, 14, red, 74, 'pen:gate')
  g.globalAlpha = 0.3
  fill(g, cream, 136, 11, 7, 246)
  fill(g, '#836d48', 143, 11, 1, 246)
  g.globalAlpha = 1
})
export const roster = graphic('dutyRoster', 153, 201, (g, w, h) => {
  const c = '#505245'
  fill(g, '#dccfad', 0, 0, w, h)
  type(g, 'A   /   SHIFT', w * 0.51, 19, 13, c, 124, 'bold monospace')
  border(g, c, 11, 35, 131, 134, 1)
  const rnd = seeded(1137)
  for (let i = 0; i < 9; i++) {
    const y = 49.6 + i * 14.9
    line(g, c, 0.86, 11, y, 141, y)
    type(g, String(i + 1), 21, y - 6, 10, c, 19)
    for (let x of [33, 86]) line(g, c, 0.55, x, y - 15, x, y)
    if (i > 6) continue
    for (let j = 0; j < 2; j++) {
      let x = 47 + 54 * j
      if (rnd() > 0.76) continue
      line(
        g,
        '#354356',
        1.5,
        x - 4,
        y - 4,
        x + 5,
        y - 8,
        x - 6,
        y - 2 - rnd() * 10,
        x + 8,
        y - 4,
        x + 12,
        y - 10,
        x + 16,
        y - 8,
        x + 22,
        y - 5
      )
    }
  }
  line(g, '#925747', 1.3, 23, 183, 121, 183)
})
// Local coordinates of the wall behind the line test bench.
export function patchBoard(k: Kit) {
  const { box, cyl, at, rod, print } = k
  at([-0.591, 2.175, -0.622], 0, () => {
    k.shade([0.01, -0.041, -0.005], 1.904, 1.005, 0.104, 0.354)
    box([0, 0, 0.013], [1.71, 0.912, 0.034], 0x88663b, 2)
    print(drawing, [-0.124, 0, 0.032], 1.376, 0.781)
    for (const s of [-1, 1]) {
      box([0, 0.451 * s, 0.034], [1.737, 0.039, 0.039], metal, 1)
      box([0.853 * s, 0, 0.034], [0.034, 0.878, 0.039], metal, 1)
      for (const y of [-0.353, 0.353]) cyl([s * 0.853, y, 0.053], 0.007, 0.01, steel, 1, dirZ)
      cyl([-0.121 + s * 0.66, 0.363, 0.035], 0.006, 0.009, metal, 1, dirZ)
    }
    at([0.679, 0.142, 0.034], [0, 0, -0.069], () => {
      print(roster, X, 0.251, 0.335)
      cyl([0, 0.159, 0.005], 0.008, 0.014, 0x9e281b, 26, dirZ)
    })
    box([0.294, -0.427, 0.069], [0.767, 0.014, 0.063], steel, 1)
    rod([0.277, -0.409, 0.076], [0.439, -0.409, 0.077], 0.004, 0xa02d23, 26, 0.004, 6)
    rod([0.439, -0.409, 0.077], [0.457, -0.409, 0.077], 0.004, ivory, 29, 0.0003, 6)
  })
  for (const x of [-2.423, 2.053]) {
    box([x, 2.071, -0.605], [0.051, 3.178, 0.044], metal, 26)
    for (let y of [1.03, 1.779, 2.38, 3.014]) box([x, y, -0.587], [0.073, 0.017, 0.033], steel, 1)
  }
  for (let i = 0; i < 3; i++) {
    let x = -2.186 + i * 0.619
    k.pipe(
      [
        [x, 1.396, -0.406],
        [x, 1.428, -0.498],
        [x + 0.087, 1.529, -0.57],
        [-2.288 - i * 0.046, 1.558 + i * 0.044, -0.569],
        [-2.419, 1.673 + i * 0.044, -0.579],
      ],
      0.0093,
      i ? 0x373734 : 0x613f31,
      6,
      23,
      6
    )
    print(
      serviceLabel(['T-00', 'T-04', 'T-05'][i], 'LINE   MONITOR', 'P.A.'),
      [x, 1.208, 0.282],
      0.104,
      0.041
    )
  }
}
export function waitingBench(k: Kit) {
  const { box, bevel, rod, cyl, at } = k
  at([34.323, 2 * STOREY, 15.693], pi, () => {
    k.receive([0, 0.00061, 0], 1.965, 0.991, up, 88, 0.806, 0.61, 0.137)
    box([0, 0.337, 0], [1.424, 0.074, 0.132], metal, 1)
    for (const x of [-0.566, 0.566]) {
      for (const z of [-0.188, 0.185]) {
        cyl([x, 0.012, z], 0.035, 0.023, black, 6)
        rod([x, 0.017, z], [x, 0.336, z * 0.346], 0.021, steel, 1)
      }
      rod([x, 0.317, -0.236], [x, 0.317, 0.237], 0.024, metal, 1)
      rod([x, 0.307, -0.19], [x, 0.768, -0.264], 0.018, steel, 1)
      for (const y of [0.542, 0.713]) rod([x, y, -0.237], [x * 0.69, y, -0.235], 0.016, metal, 1)
    }
    for (const s of [-1, 1]) {
      const x = 0.354 * s,
        c = s < 0 ? 0x506b59 : 0x496452
      bevel([x, 0.397, -0.002], [0.682, 0.084, 0.506], c, 15, 0.039)
      bevel([x, 0.356, -0.002], [0.646, 0.036, 0.472], 0x323e32, 26, 0.012)
      bevel([x, 0.633, -0.207], [0.682, 0.371, 0.074], c, 15, 0.034, [-0.119, 0, 0])
      bevel([x, 0.623, -0.249], [0.623, 0.312, 0.017], 0x574832, 33, 0.007, [-0.119, 0, 0])
      for (const a of [-1, 1]) cyl([x + 0.219 * a, 0.65, -0.262], 0.012, 0.014, steel, 1, dirZ)
      rod([x - 0.306, 0.412, 0.248], [x + 0.306, 0.412, 0.248], 0.0036, 0x39463b, 6)
    }
    for (const x of [-0.709, 0.709]) {
      rod([x, 0.339, 0.14], [x, 0.571, 0.157], 0.016, steel, 1)
      rod([x, 0.328, -0.128], [x, 0.588, -0.161], 0.016, steel, 1)
      bevel([x, 0.593, 0], [0.071, 0.041, 0.391], 0x5f4731, 2, 0.015)
    }
  })
}
export function returnsShelf(k: Kit) {
  const { box, rod, cyl, print } = k
  for (const s of [-1, 1]) {
    box([1.292 * s, 1.628, -0.49], [0.034, 0.402, 0.034], metal, 1)
    rod([1.292 * s, 1.441, -0.47], [1.292 * s, 1.791, -0.247], 0.013, metal, 1, 0.013, 8)
    cyl([1.292 * s, 1.493, -0.471], 0.006, 0.008, steel, 1, dirZ)
  }
  // Drip tray and drain grid under the spigot.
  box([-0.437, 0.933, 0.273], [0.269, 0.028, 0.172], 0x473f32, 6)
  box([-0.437, 0.949, 0.273], [0.24, 0.008, 0.137], steel, 1)
  for (let j = 0; j < 9; j++) box([-0.537 + 0.025 * j, 0.954, 0.273], [0.009, 0.003, 0.118], black, 6)
  print(serviceLabel('67–08', 'URN   /   120 V', 'PA'), [-0.433, 1.264, 0.186], 0.112, 0.046, [0, -0.183, 0])
}
