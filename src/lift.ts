import { type Kit, ink, black, steel, gold, pi, X, dirZ } from './workshop'
import { graphic, plate, burgundy, type, cream, ink as carbon, line, stain, border, fill } from './print'
import { screw } from './hardware'

const bronze = 0x866138,
  trim = 0xb08953
const capacity = graphic('capacity', 246, 128, (g, w, h) => {
  fill(g, '#c7ab73', 0, 0, w, h)
  border(g, carbon, 4, 4, w - 8, h - 8, 2)
  type(g, 'GRAND   •   Nº 2', 123, 26, 21, carbon, w - 26, 'bold serif')
  line(g, carbon, 2, 17, 46, 229, 46)
  type(g, '10 PERSONS', 123, 65, 23, carbon, 213)
  type(g, '1,500 LB  /  680 KG', 123, 96, 21, carbon, 215)
  stain(g, w, h, 0.164)
})
const arrow = (up: boolean) =>
  graphic('lift' + up, 72, 72, (g) => {
    g.translate(36, 36)
    g.rotate(up ? 0 : pi)
    line(g, cream, 9, -21, 10, 0, -12, 21, 10)
  })
export function buttons(k: Kit, lobby: boolean) {
  const { at, box, bevel, cyl, ring, rect, print } = k
  bevel([0, 2.628, 0.025], [0.698, 0.332, 0.061], bronze, 14, 0.016)
  box([0, 2.628, 0.06], [0.636, 0.288, 0.016], 0x322619, 27)
  rect([0, 2.628, 0.069], 0.588, 0.253, 0x171714, 28)
  rect([0, 2.628, 0.0699], 0.23, 0.203, [2.41, 0.526, 0.118], 49)
  for (const s of [-1, 1]) {
    print(
      arrow(s === 1),
      [s * 0.213, 2.628, 0.07],
      0.111,
      0.107,
      X,
      lobby === s < 0 ? [0.508, 0.213, 0.091] : 0x704932,
      lobby === s < 0 ? 32 : 25
    )
    for (const a of [-1, 1]) screw(k, [a * 0.325, 2.628 + s * 0.118, 0.056], 0.007, trim)
  }
  at([-1.197, 1.331, 0.0], 0, () => {
    k.shade([0, -0.014, 0.002], 0.172, 0.441, 0.056, 0.516)
    bevel([0, 0, 0.028], [0.19, 0.471, 0.056], 0x382e22, 27, 0.009)
    bevel([0, 0, 0.058], [0.181, 0.458, 0.018], 0xae864d, 14, 0.005)
    for (const s of [-1, 1]) screw(k, [0, 0.203 * s, 0.068], 0.0065)
    ring([0, 0.025, 0.069], 0.054, 0.008, 0x71512a, 14, X, 30, 6)
    cyl([0, 0.025, 0.075], 0.049, 0.009, black, 6, dirZ, 0.051, 28)
    cyl([0, 0.025, 0.084], 0.041, 0.014, 0xb79d6b, 14, dirZ, 0.043, 24)
    cyl([0, 0.025, 0.093], 0.033, 0.006, [1.537, 0.577, 0.129], 50, dirZ, 0.033, 28)
    print(arrow(!lobby), [0, 0.025, 0.0965], 0.051, 0.051, X, 0x342614)
    print(plate('call', 'CALL', '', carbon, cream, 96, 32), [0, 0.123, 0.069], 0.101, 0.033)
    cyl([0, -0.117, 0.073], 0.024, 0.009, steel, 1, dirZ, 0.024, 15)
    rect([0, -0.117, 0.079], 0.006, 0.033, ink, 6, [0, 0, 0.514])
  })
  // Two paths milled into an aluminium threshold. The rubber wipers on
  // the leaves travel across the guide, not through the stone surround.
  box([0, 0.005, -0.155], [1.754, 0.014, 0.343], steel, 1)
  for (let j = 0; j < 9; j++)
    rect([0, 0.01248, -0.013 - 0.036 * j], 1.728, j === 4 || j === 6 ? 0.012 : 0.004, 0x383834, 6, [
      -pi / 2,
      0,
      0,
    ])
  at([0, 0, -0.34], pi, () => {
    bevel([0, 2.389, 0.016], [1.824, 0.157, 0.063], bronze, 14, 0.007)
    rect([0, 2.386, 0.048], 0.46, 0.121, 0x201916, 27)
    rect([0, 2.386, 0.04865], 0.113, 0.103, [1.791, 0.472, 0.125], 49)
    at([-1.098, 1.454, 0], 0, () => {
      bevel([0, 0, 0.019], [0.338, 1.169, 0.044], 0x423120, 27, 0.007)
      bevel([0, 0, 0.043], [0.323, 1.151, 0.017], trim, 14, 0.005)
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(k, [0.132 * sx, 0.542 * sy, 0.052], 0.0064)
      print(capacity, [0, 0.39, 0.0521], 0.246, 0.132)
      rect([0, 0.218, 0.0523], 0.236, 0.114, 0x59452b, 35)
      print(
        plate('lift' + lobby, lobby ? 'POOL  •  00' : 'HOTEL  •  05', '', carbon, cream, 176, 48),
        [0, 0.091, 0.0524],
        0.221,
        0.059
      )
      cyl([0, -0.055, 0.064], 0.078, 0.019, 0x392c22, 1, dirZ, 0.087, 32)
      ring([0, -0.055, 0.076], 0.061, 0.008, gold, 14, X, 30, 7)
      cyl([0, -0.055, 0.081], 0.049, 0.017, [1.995, 0.773, 0.189], 51, dirZ, 0.049, 32)
      print(arrow(!lobby), [0, -0.055, 0.09], 0.069, 0.069, X, 0x563317)
      for (const a of [-1, 1]) {
        cyl([a * 0.067, -0.232, 0.062], 0.038, 0.022, black, 27, dirZ, 0.04, 22)
        cyl([a * 0.067, -0.232, 0.079], 0.031, 0.019, steel, 1, dirZ, 0.031, 22)
        print(
          plate('op' + a, a < 0 ? '◀ | ▶' : '▶ | ◀', '', carbon, cream, 102, 38),
          [a * 0.067, -0.232, 0.089],
          0.051,
          0.019
        )
      }
      print(plate('buzzer', 'ALARM', '', burgundy, cream, 133, 41), [0, -0.329, 0.0525], 0.133, 0.042)
      cyl([0, -0.426, 0.066], 0.043, 0.028, black, 6, dirZ, 0.047, 23)
      cyl([0, -0.426, 0.084], 0.032, 0.02, 0x9f271a, 27, dirZ, 0.034, 22)
    })
  })
  for (const s of [-1, 1]) {
    for (const z of [-2.788, -1.61, -0.558])
      cyl([s * 1.299, 0.975, z], 0.054, 0.015, bronze, 14, [0, 0, pi / 2], 0.054, 16)
    box([s * 0.946, 0.975, -2.898], [0.051, 0.066, 0.159], trim, 14)
  }
  for (let j = 0; j < 7; j++) box([0, 0.187 + j * 0.022, -2.928], [1.118, 0.008, 0.033], 0x3c261d, 27)
}
export function liftLeaf(k: Kit, sign: number) {
  k.box([0, 1.175, 0], [0.861, 2.319, 0.078], 0x907654, 52)
  k.box([-sign * 0.426, 1.171, 0], [0.014, 2.319, 0.088], 0x181816, 6)
  k.box([-sign * 0.403, 1.176, 0], [0.023, 2.307, 0.091], 0xb3915d, 14)
  for (const x of [-0.31, -0.27, 0.27, 0.31]) k.box([x, 1.17, 0], [0.01, 2.307, 0.091], gold, 14)
  for (const y of [0.139, 2.193]) k.box([0, y, 0], [0.806, 0.032, 0.087], bronze, 14)
  for (const s of [-1, 1]) {
    k.box([0, 0.06, s * 0.045], [0.849, 0.092, 0.005], 0x74614a, 1)
    for (const x of [-0.36, 0, 0.36]) screw(k, [x, 0.056, s * 0.0476], 0.005, trim, [0, s > 0 ? 0 : pi, 0])
  }
}
