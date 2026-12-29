import type { Kit } from './workshop'
import { X, dirZ, pi, up } from './workshop'
import { bolt, screw } from './hardware'
import type { V } from './plan'
import { crossway } from './levels'

// The suspension rods are also the newels. Two separate runs of tube
// stop at the socket, instead of building two posts on the same corner.
export const ties = [10.751, 12.538, 18.325, 20.143] as const
export const beams = [34.239, 36.723] as const
const paint = 0x34413e,
  edge = 0x484e46,
  collar = 0x726045
const iron = 146,
  hand = 147
const half = 0.029
export function balustrade(k: Kit, level: number) {
  const [west, , front] = crossway[0],
    east = crossway[1][1]
  const { at, box, rod, cyl, bevel } = k
  const fixed = new Set<string>()
  function run(alongX: boolean, constant: number, anchors: readonly number[]) {
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i],
        b = anchors[i + 1]
      const bays = Math.max(1, Math.round((b - a) / 1.267))
      const spacing = (b - a) / bays
      for (let j = 0; j <= bays; j++) {
        const s = a + j * spacing
        const x = alongX ? s : constant,
          z = alongX ? constant : s
        const key = x.toFixed(3) + ':' + z.toFixed(3)
        const tie = ties.some((v) => Math.abs(v - x) < 0.001) && beams.some((t) => Math.abs(t - z) < 0.001)
        at([x, level, z], alongX ? 0 : -pi / 2, () => {
          if (!fixed.has(key)) {
            fixed.add(key)
            bevel([0, 0.013, 0], [0.127, 0.026, 0.108], edge, iron, 0.004)
            for (const t of [-1, 1]) {
              bolt(k, [t * 0.047, 0.026, 0.031], 0.008, 0x686458, up)
              bolt(k, [t * 0.047, 0.026, -0.031], 0.008, 0x686458, up)
            }
            if (!tie) {
              box([0, 0.537, 0], [0.045, 1.003, 0.045], paint, iron)
              bevel([0, 1.029, 0], [0.056, 0.028, 0.058], edge, iron, 0.003)
              cyl([0, 1.057, 0], 0.034, 0.064, collar, iron, X, 0.031, 14)
              cyl([0, 1.095, 0], 0.032, 0.013, 0x534a35, iron, X, 0.023, 14)
            } else {
              cyl([0, 0.531, 0], 0.033, 1.024, paint, iron, X, 0.033, 16)
              for (const y of [0.181, 0.453, 0.753, 1.057])
                cyl(
                  [0, y, 0],
                  y > 1 ? 0.046 : 0.038,
                  y > 1 ? 0.101 : 0.053,
                  y > 1 ? collar : edge,
                  iron,
                  X,
                  0.04,
                  16
                )
              cyl([0, 1.114, 0], 0.035, 0.018, edge, iron, X, 0.034, 16)
            }
            k.lathe(
              X,
              [
                [0.042, 0.025],
                [0.046, 0.031],
                [0.046, 0.052],
                [0.036, 0.059],
                [0.034, 0.108],
                [0.041, 0.12],
                [0.042, 0.132],
                [0.032, 0.137],
              ],
              edge,
              iron,
              X,
              12
            )
          }
          if (j === bays) return
          const len = spacing - 0.052
          // The kick plate is folded at the top. All rail joints fall
          // within sockets, including the narrower terminal bays.
          box([spacing / 2, 0.14, 0], [len, 0.124, 0.014], paint, iron)
          box([spacing / 2, 0.203, 0], [len, 0.012, 0.024], edge, iron)
          for (const h of [0.453, 0.753])
            rod([0.018, h, 0], [spacing - 0.018, h, 0], 0.013, paint, iron, 0.013, 10)
          if (spacing > 0.673) {
            box([spacing / 2, 0.615, 0], [0.017, 0.841, 0.017], edge, iron)
            cyl([spacing / 2, 1.023, 0], 0.017, 0.025, paint, iron, X, 0.021, 10)
          }
          rod([half, 1.057, 0], [spacing - half, 1.057, 0], 0.031, 0x805439, hand, 0.031, 20)
          for (const end of [0, spacing]) {
            const d = end ? -1 : 1
            const f = (offset: number, y: number): V => [end + d * offset, y, 0]
            rod(f(0.022, 1.057), f(0.061, 1.057), 0.036, collar, iron, 0.035, 16)
            rod(f(0.057, 1.057), f(0.066, 1.057), 0.036, 0x48412f, iron, 0.036, 16)
            screw(k, [end + d * 0.045, 1.057, 0.035], 0.0043, 0x86755c)
            for (const y of [0.453, 0.753]) rod(f(0.019, y), f(0.051, y), 0.02, edge, iron, 0.018, 10)
            cyl(f(0.052, 0.14), 0.012, 0.022, edge, iron, dirZ, 0.012, 7)
          }
        })
      }
    }
  }
  const a = west + 0.075,
    b = east - 0.075
  for (const x of [a, b]) run(false, x, [front + 0.181, beams[1]])
  for (const x of [ties[1], ties[2]]) run(false, x, [front + 0.181, beams[0]])
  run(true, beams[0], [ties[1], ties[2]])
  run(true, beams[1], [a, ...ties, b])
}
