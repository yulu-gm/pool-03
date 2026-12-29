import { type Kit, X, dirZ, up } from './workshop'
import { bolt } from './hardware'
import { court } from './courtLayout'

const iron = 0x414845
const collar = 0x4b4e47
const head = 0x797468
const bore = 0.056

// One continuous cast-iron rainwater stack per side wall. The centreline
// falls on the solid pier between the two southern bays, beyond the end
// of the bridge. The pipe barrel clears the 176.5 mm string course.
export function rainLeader(k: Kit, wallX: number, span: number) {
  const { box, cyl, lathe } = k
  const reach = Math.abs(wallX - court.x) - court.leader
  const x = Math.sign(wallX - court.x) * (court.drainZ - court.z)
  // Box gutter tucked beneath the ends of the glazing bars.
  box([0, 25.941, 0.16], [span, 0.246, 0.32], 0x62655b, 7)
  box([0, 26.031, 0.323], [span, 0.041, 0.042], 0x515853, 26)
  box([0, 25.836, 0.321], [span, 0.022, 0.024], iron, 72)
  k.at([x, 0, reach], 0, () => {
    cyl([0, 12.892, 0], bore, 25.68, iron, 72, X, bore, 16)
    cyl([0, 25.764, -0.008], 0.101, 0.148, collar, 72, X, 0.067)
    cyl([0, 25.696, 0], 0.076, 0.032, iron, 7)

    // The slab sleeve carries the stack into the buried drain.
    k.shade([0, 0.0011, 0], 0.26, 0.26, 0.066, 0.82, up, 1)
    cyl([0, 0.015, 0], 0.127, 0.03, 0x353836, 76, X, 0.127, 20)
    lathe(
      [0, 0, 0],
      [
        [0.091, 0.028],
        [0.082, 0.044],
        [0.066, 0.108],
        [0.066, 0.154],
        [0.071, 0.16],
        [0.071, 0.184],
        [0.066, 0.188],
        [0.05, 0.188],
      ],
      collar,
      76,
      X,
      16
    )
    for (const a of [-0.075, 0.075]) for (const b of [-0.075, 0.075]) bolt(k, [a, 0.03, b], 0.009, head, up)

    // A square-head cleanout plug stands proud of the socket.
    cyl([0, 0.39, 0.048], 0.045, 0.067, iron, 72, dirZ)
    cyl([0, 0.39, 0.079], 0.052, 0.016, collar, 76, dirZ)
    cyl([0, 0.39, 0.089], 0.039, 0.006, 0x232422, 7, dirZ)
    cyl([0, 0.39, 0.093], 0.035, 0.008, 0x796a51, 7, dirZ)
    box([0, 0.39, 0.106], [0.03, 0.03, 0.019], 0x776447, 7, [0, 0, 0.183 * Math.sign(x)])

    for (let i = 0; i < 8; i++) {
      const y = 3.21 * i + 0.614
      const near = i === 0 || i === 2 || i === 3
      // The flared socket rests on the upper lip of the split clamp.
      lathe(
        [0, y, 0],
        [
          [0.053, 0.018],
          [0.066, 0.033],
          [0.067, 0.102],
          [0.073, 0.106],
          [0.073, 0.124],
          [0.069, 0.128],
          [0.052, 0.128],
        ],
        collar,
        72,
        X,
        near ? 16 : 10
      )
      for (const h of [y, y + 1.605]) {
        box([0, h, 0.009 - reach], [0.188, 0.086, 0.018], iron, 76)
        box([0, h, -(reach + 0.038) / 2], [0.042, 0.048, reach - 0.071], iron, 72)
        cyl([0, h, 0], 0.066, 0.046, 0x57574c, 76, X, 0.066, near ? 16 : 12)
        if (!near) continue
        for (const s of [-1, 1]) {
          bolt(k, [s * 0.067, h, 0.018 - reach], 0.012, head)
          for (const t of [-1, 1]) box([s * 0.081, h, t * 0.007], [0.043, 0.038, 0.011], collar, 7)
          cyl([s * 0.087, h, 0], 0.006, 0.038, head, 1, dirZ, 0.006, 8)
          bolt(k, [s * 0.087, h, 0.0125], 0.01, head)
        }
      }
    }
  })
}
