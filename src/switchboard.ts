import * as T from 'three'
import { type Studio, X, up, steel, pi } from './workshop'
import { screw } from './hardware'
import { segment } from './puppet'
import { graphic, type as ink, fill, border, line, stain } from './print'

const label = graphic('05-selector', 496, 285, (g, w, h) => {
  fill(g, '#d8d2b5', 0, 0, w, h)
  border(g, '#3a3125', 4, 4, w - 8, h - 8, 4)
  ink(g, 'LINE   00', 155, 68, 48, '#84291c', 228, 'bold serif')
  line(g, '#3a3125', 2.5, 35, 116, 260, 116)
  ink(g, 'DESK   05', 156, 239, 29, '#443222', 202, 'bold serif')
  ink(g, 'ON', 361, 40, 39, '#792315', 155, 'bold serif')
  ink(g, 'OFF', 361, 247, 39, '#29211b', 155, 'bold serif')
  stain(g, w, h, 0.19)
})
export function switchboard(studio: Studio, parent: T.Group) {
  const unit = new T.Group()
  unit.position.set(23.583, 1.114, 35.873)
  unit.rotation.y = pi / 2 + 0.039
  parent.add(unit)
  segment(studio, unit, X, (k) => {
    k.shade([0, 0.001, 0], 0.326, 0.204, 0.041, 0.86, up, 0.48)
    k.bevel([0, 0.028, 0], [0.249, 0.053, 0.152], 0x24211e, 47, 0.009)
    k.bevel([0, 0.051, 0], [0.239, 0.019, 0.144], 0x4c483c, 7, 0.006)
    k.print(label, [0, 0.061, 0], 0.233, 0.138, up)
    for (const x of [-0.106, 0.106])
      for (const z of [-0.058, 0.058]) screw(k, [x, 0.062, z], 0.0052, steel, up)
    k.cyl([-0.046, 0.068, 0.014], 0.021, 0.012, 0x5f5335, 1, X, 0.023, 29)
    k.cyl([-0.046, 0.076, 0.014], 0.018, 0.008, 0x411614, 47, X, 0.017, 29)
    k.ring([-0.046, 0.078, 0.014], 0.018, 0.0021, 0x917c4e, 14, up, 26)
    for (const s of [-1, 1]) k.ball([s * 0.051, 0.004, 0.04], [0.018, 0.005, 0.017], 0x161714, 6)
    k.bevel([0.053, 0.062, 0], [0.061, 0.009, 0.056], 0x976a3a, 14, 0.003)
    k.bevel([0.053, 0.066, 0], [0.039, 0.006, 0.049], 0x201b1b, 6, 0.002)
    k.cyl([0.053, 0.067, 0], 0.016, 0.019, 0x5d554a, 1, X, 0.018, 8)
    for (const x of [0.03, 0.076]) screw(k, [x, 0.068, 0], 0.004, steel, up)
    for (const s of [-1, 1])
      k.pipe(
        [
          [s * 0.026, 0.029, -0.069],
          [s * 0.026, 0.027, -0.132],
          [s * 0.049, 0.005, -0.198],
          [s * 0.103, 0.004, -0.293],
          [s * 0.096, 0.004, -0.513],
          [s * 0.069, -0.01, -0.625],
          [s * 0.069, -0.47, -0.651],
        ],
        0.0048,
        0x292524,
        6,
        29,
        7
      )
  })
  const arm = segment(studio, unit, [0.053, 0.079, 0], (k) => {
    k.ball(X, [0.012, 0.013, 0.012], 0xb1afa4, 1)
    k.cyl([0, 0.024, 0], 0.0064, 0.041, steel, 1, X, 0.0088)
    k.cyl([0, 0.042, 0], 0.014, 0.018, 0x33241a, 47, X, 0.011)
    k.bevel([0, 0.058, 0], [0.052, 0.029, 0.024], 0x322721, 47, 0.009)
    for (let j = 0; j < 6; j++)
      k.bevel([-0.018 + 0.007 * j, 0.073, 0], [0.002, 0.0017, 0.014], 0x604838, 6, 0.0007)
  })
  const pilot = segment(studio, unit, [-0.046, 0.079, 0.014], (k) =>
    k.ball(X, [0.016, 0.009, 0.016], [2.76, 0.083, 0.016], 5, X, 21)
  )
  return {
    unit,
    arm,
    control(value: number, ring: number) {
      arm.rotation.x = -0.57 + 1.18 * value
      pilot.visible = value < 0.514
      pilot.scale.setScalar(1 + 0.29 * ring)
    },
  }
}
