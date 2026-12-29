import * as T from 'three'
import { type Kit, dirZ, X, ink, seeded } from './workshop'
import { graphic, type, fill, line, stain, border, circle } from './print'

// The operator sees the same missing visitor disc here, in the transfer
// register, and finally on the handrail at the north steps.
export const pane = { x: 21.254, y: 1.56, z: 6.718, width: 1.72, height: 1.058 }
const bright = 0xb49558,
  bronze = 0x715433,
  oak = 0x714833,
  felt = 0x34413e
const label = graphic('time-office', 390, 43, (g, w, h) => {
  fill(g, '#242d2c', 0, 0, w, h)
  border(g, '#aa9566', 3, 3, w - 6, h - 6, 1)
  type(g, 'VISITORS    /    BRASS CHECKS', w / 2, h / 2, 23, '#cfbc91', w - 28, 'bold sans-serif')
  stain(g, w, h, 0.052)
})
const sheet = graphic('check-issue', 304, 405, (g, w, h) => {
  const blue = '#676d63',
    pen = '#39495d'
  fill(g, '#d8c9a5', 0, 0, w, h)
  type(g, 'MUNICIPAL  BATHS', w / 2, 24, 23, '#514a3d', w - 30, 'bold serif')
  type(g, 'GATE   •   CHECKS   ISSUED', w / 2, 52, 14, '#514a3d', w - 38, 'bold monospace')
  type(g, 'JUL   1998', 239, 82, 17, '#814334', 100, 'bold monospace')
  type(g, 'FORM   12 B', 58, 83, 12, blue, 94, 'monospace')
  for (const x of [11, 55, 101, 236, 293]) line(g, blue, 1, x, 101, x, 365)
  for (let j = 0; j <= 11; j++) line(g, blue, 1, 11, 101 + 24 * j, 293, 101 + 24 * j)
  for (const [x, t] of [
    [32, 'DAY'],
    [78, 'NO.'],
    [169, 'NAME'],
    [264, 'BACK'],
  ] as const)
    type(g, t, x, 113, 13, blue, 49, 'bold monospace')
  const log = [
    ['10', '032', 'J HALL', '18.12'],
    ['13', '036', 'W COLE', '15.00'],
    ['15', '037', 'J HALL', '16.23'],
    ['17', '041', 'D MERCER', ''],
  ]
  for (let j = 0; j < log.length; j++) {
    for (let m = 0; m < 4; m++)
      if (log[j][m])
        type(
          g,
          log[j][m],
          [31, 78, 166, 264][m],
          137 + j * 24,
          17,
          j === 3 ? '#253c60' : pen,
          [30, 38, 121, 52][m],
          j === 2 ? 'pen:gate' : 'pen:dan'
        )
  }
  type(g, 'PLEASE    RETURN    TO    FRONT    DESK', w / 2, 384, 12, '#634339', w - 24, 'bold monospace')
  stain(g, w, h, 0.091)
})
const caution = graphic('counterslip', 179, 63, (g, w, h) => {
  fill(g, '#b79d72', 0, 0, w, h)
  type(g, 'RETURN  TO  05', 88, 20, 17, '#40281e', 151, 'bold monospace')
  type(g, 'BEFORE  LEAVING', 89, 42, 15, '#53342a', 151, 'monospace')
  stain(g, w, h, 0.16)
})
const ticket = (n: number, dark = false) =>
  graphic('check-' + n + (dark ? 'd' : ''), 55, 26, (g, w, h) => {
    fill(g, dark ? '#9d7d47' : '#cfb77d', 0, 0, w, h)
    if (dark) {
      circle(g, '#49381f', w / 2, h / 2, 12)
      circle(g, '#b89650', w / 2, h / 2, 11.3)
    }
    type(g, String(n).padStart(3, '0'), w / 2, h / 2, 20, '#34291c', 46, 'bold monospace')
  })
function curledForm(k: Kit) {
  // A single brass tack, two unsupported edges and a horizontal fold.
  const geo = new T.PlaneGeometry(0.292, 0.39, 12, 22)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    const w = 0.195 - y
    const bow = 0.0047 * Math.sin(25 * x + 0.9) * w + 0.0015 * Math.sin(y * 41) * w
    const fold = 0.0021 * Math.exp(-Math.abs(y + 0.036) * 100)
    pos.setZ(
      i,
      0.002 + fold + bow + w * w * (0.12 + 0.072 * Math.sin(x * 17)) + 0.004 * (1 - Math.cos(x * 22))
    )
  }
  geo.computeVertexNormals()
  k.shade([-0.615, 1.638, 0.0267], 0.324, 0.426, 0.026, 0.561, [0, 0, 0.061], 0.012)
  k.wrap(sheet, geo, [-0.622, 1.659, 0.027], [1, 1, 1], 0xf4ede3, [0, 0, 0.061])
  geo.dispose()
  k.cyl([-0.634, 1.836, 0.031], 0.004, 0.009, bronze, 1, dirZ)
  k.cyl([-0.634, 1.836, 0.038], 0.009, 0.005, 0x7d2417, 26, dirZ)
  k.print(caution, [-0.612, 1.274, 0.0274], 0.218, 0.077, [0, 0, -0.021])
  for (const x of [-0.696, -0.525]) k.cyl([x, 1.293, 0.029], 0.0045, 0.004, bright, 14, dirZ)
}
export function timeBoard(k: Kit) {
  const { box, bevel, rod, ring, shade } = k
  const rng = seeded(703)
  const y = pane.y
  // Rim, loose velvet on the backing and two recessed sliding panes.
  k.receive([0, y, 0.0014], 2.31, 1.618, X, 110, 0.825, 0.312, 0.133)
  box([0, y, 0.014], [1.756, 1.094, 0.024], felt, 8)
  k.receive([0, y, 0.02645], 1.718, 1.064, X, 201, 0.83, 0.119, 0.0)
  for (const s of [-1, 1]) {
    bevel([0.884 * s, y, 0.056], [0.049, 1.164, 0.111], oak, 33, 0.0031)
    bevel([0, y + 0.555 * s, 0.056], [1.72, 0.054, 0.111], s === 1 ? oak : 0x785035, 2, 0.003)
    box([0.86 * s, y, 0.1], [0.009, 1.064, 0.016], bronze, 14)
    box([0, y + 0.529 * s, 0.1], [1.715, 0.008, 0.016], bright, 14)
    box([0, y + 0.549 * s, 0.112], [1.746, 0.003, 0.003], bronze, 14)
    bevel([0.879 * s, y, 0.112], [0.01, 1.158, 0.005], 0x573622, 33, 0.001)
    for (const i of [-1, 1]) {
      k.cyl([0.89 * s, y + 0.505 * i, 0.112], 0.0047, 0.003, bronze, 14, dirZ)
      box([0.89 * s, y + 0.505 * i, 0.1137], [0.007, 0.0014, 0.0009], ink, 6, [0, 0, s * i * 0.458])
    }
  }
  // Light falls off into the top rebate.
  shade([0, 2.081, 0.0268], 1.692, 0.147, 0.069, 0.54, X, 0.036)
  bevel([-0.397, y, 0.107], [0.022, 1.05, 0.016], 0x826e4a, 14, 0.002)
  box([-0.397, y, 0.096], [0.025, 1.05, 0.004], ink, 6)
  k.cyl([-0.396, 1.497, 0.118], 0.019, 0.016, bronze, 14, dirZ)
  k.cyl([-0.396, 1.497, 0.128], 0.014, 0.005, bright, 14, dirZ)
  box([-0.396, 1.497, 0.131], [0.0035, 0.017, 0.001], ink, 6)
  k.print(label, [0.188, 1.967, 0.031], 0.633, 0.07)
  box([0.188, 1.967, 0.028], [0.639, 0.076, 0.005], bronze, 14)
  for (const x of [-0.107, 0.484]) k.cyl([x, 1.968, 0.032], 0.003, 0.002, bright, 14, dirZ)
  curledForm(k)
  const present = [31, 32, 34, 36, 38, 39, 40, 42, 43, 45, 47, 48, 49, 50, 51, 53]
  for (let j = 0; j < 3; j++) {
    const y = 1.833 - 0.247 * j
    box([0.224, y, 0.032], [1.145, 0.046, 0.012], 0x74593c, 2)
    shade([0.224, y - 0.026, 0.0266], 1.162, 0.045, 0.019, 0.46)
    for (let i = 0; i < 8; i++) {
      const x = -0.26 + 0.139 * i,
        n = 31 + j * 8 + i
      box([x, y, 0.038], [0.07, 0.032, 0.006], bronze, 14)
      k.print(
        ticket(n),
        [x, y, 0.0414],
        0.06,
        0.026,
        [0, 0, (rng() - 0.5) * 0.079],
        n === 41 ? 0xfff4eb : 0xece3cf
      )
      // Hooks are individually bent. The empty 041 hook carries no red tie.
      const o = (rng() - 0.5) * 0.006
      rod([x, y - 0.039, 0.026], [x + o, y - 0.046, 0.069], 0.0027, bright, 14, 0.0027, 6)
      rod([x + o, y - 0.046, 0.069], [x + o, y - 0.032, 0.075], 0.0027, bright, 14, 0.0028, 6)
      if (!present.includes(n)) continue
      const tint = [0x9c794b, 0xb28a51, 0x7d653f, 0xc19958][i % 4]
      k.at([x + o, y - 0.045, 0.059], (rng() - 0.5) * 0.72, () => {
        ring([0, -0.018, 0], 0.017, 0.0019, tint, 14, X, 13, 4)
        k.cyl([0, -0.062, 0.003], 0.032, 0.0034, tint, 14, dirZ, 0.032, 19)
        k.cyl([0, -0.038, 0.005], 0.0034, 0.002, ink, 6, dirZ, 0.0034, 8)
        ring([0, -0.061, 0.0048], 0.028, 0.00091, bright, 14, X, 18, 3)
        k.print(ticket(n, true), [0, -0.064, 0.0052], 0.039, 0.0185, X, 0xbfa978)
        if (n % 5 === 1 || n === 39) {
          rod([0, -0.035, -0.002], [0.014, -0.112, -0.01], 0.0025, 0x84422f, 8, 0.003, 5)
          rod([0.014, -0.112, -0.01], [0.018, -0.137, -0.006], 0.0057, 0x67271c, 8, 0.008, 6)
        }
      })
      shade([x + 0.009, y - 0.122, 0.0269], 0.093, 0.102, 0.035, 0.37, X, 0.82)
    }
  }
  // Strips left by a former holder, keys in the bottom groove.
  for (let j = 0; j < 5; j++)
    box([-0.79 + 0.075 * j, 1.136, 0.0268], [0.051, 0.031, 0.001], 0x53503c, 8, [0, 0, rng() * 0.09])
  for (let j = 0; j < 2; j++) {
    ring([0.608 + j * 0.071, 1.049, 0.054], 0.012, 0.003, bronze, 14, [1.56, 0, 0], 12, 4)
    box([0.639 + j * 0.071, 1.05, 0.054], [0.041, 0.004, 0.011], bright, 14)
  }
}
