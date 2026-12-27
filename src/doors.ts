import { type Kit, X, dirZ, dirX, black, ink, steel, ivory, red } from './workshop'
import { screw, hinge } from './hardware'
import { plate, graphic, type, fill, line, cream, ink as carbon, burgundy, stain } from './print'
import type { V } from './plan'

const graphite = 0x474a49,
  aluminium = 0x94918a
import { lightBox } from './wayfinding'
export function vision(k: Kit, p: V, w: number, h: number, finish = steel) {
  k.at(p, 0, () => {
    k.shade([0, -0.005, 0.00043], w + 0.055, h + 0.061, 0.024, 0.471)
    k.box(X, [w + 0.041, h + 0.041, 0.009], ink, 6)
    k.rect([0, 0, 0.005], w, h, 0x2d4041, 36)
    for (const s of [-1, 1]) {
      k.box([s * (w + 0.026) * 0.5, 0, 0.011], [0.033, h + 0.064, 0.022], finish, 26)
      k.box([0, s * (h + 0.026) * 0.5, 0.011], [w - 0.006, 0.033, 0.022], finish, 26)
      k.box([0, s * (h * 0.5 - 0.009), 0.008], [w - 0.01, 0.009, 0.006], black, 6)
      k.box([s * (w * 0.5 - 0.009), 0, 0.008], [0.009, h - 0.025, 0.006], black, 6)
      for (const j of [-1, 1])
        screw(k, [s * (w * 0.5 + 0.015), j * (h * 0.5 - 0.019), 0.022], 0.0046, aluminium)
    }
  })
}
export function closer(k: Kit, p: V, side: number, c = steel) {
  k.at(p, 0, () => {
    k.bevel(X, [0.276, 0.081, 0.063], c, 26, 0.009)
    k.cyl([0, -0.014, 0.027], 0.021, 0.286, c, 1, dirX, 0.021, 12)
    k.cyl([-0.078 * side, 0.035, 0.015], 0.018, 0.066, graphite, 1)
    k.box([side * 0.136, 0.098, -0.021], [0.101, 0.033, 0.021], graphite, 1)
    k.rod([-0.078 * side, 0.066, 0.015], [side * 0.091, 0.066, 0.134], 0.011, 0x707064, 1, 0.011, 7)
    k.rod([side * 0.091, 0.085, 0.134], [side * 0.14, 0.085, -0.017], 0.008, steel, 1, 0.008, 7)
    k.cyl([side * 0.091, 0.077, 0.134], 0.016, 0.045, steel, 1)
    for (const a of [-1, 1]) screw(k, [a * 0.113, 0.016, 0.032], 0.004, graphite)
  })
}
const pull = graphic('alarm', 100, 104, (g, w, h) => {
  fill(g, burgundy, 0, 0, w, h)
  type(g, 'FIRE', 50, 19, 31, cream, 83)
  line(g, cream, 2, 8, 37, 92, 37)
  type(g, 'PULL DOWN', 50, 54, 16, cream, 83)
  line(g, cream, 5, 50, 69, 50, 92)
  line(g, cream, 5, 38, 80, 50, 92, 62, 80)
  stain(g, w, h)
})
function alarm(k: Kit) {
  k.at([0.901, 1.324, 0.04], 0, () => {
    k.bevel(X, [0.168, 0.232, 0.091], 0x6a2b26, 7, 0.014)
    k.bevel([0, 0, 0.053], [0.149, 0.211, 0.036], red, 26, 0.008)
    k.print(pull, [0, 0.021, 0.072], 0.129, 0.148)
    k.box([0, -0.063, 0.092], [0.102, 0.024, 0.049], ivory, 26)
    for (const s of [-1, 1]) screw(k, [s * 0.058, -0.088, 0.071], 0.005)
    k.cyl([0, 0.964, 0], 0.011, 1.697, 0x796d64, 1)
    k.cyl([0, 1.781, 0], 0.027, 0.048, black, 6)
    for (const y of [0.145, 0.484, 0.934, 1.667]) {
      k.box([0, y, -0.011], [0.048, 0.022, 0.036], 0x605753, 7)
      k.cyl([0, y, 0], 0.015, 0.023, steel, 1)
    }
    k.bevel([0, 0.721, 0.027], [0.234, 0.359, 0.143], red, 26, 0.015)
    k.box([0, 0.754, 0.106], [0.202, 0.248, 0.016], 0x661b14, 27)
    k.ball([0, 0.754, 0.106], [0.083, 0.103, 0.074], [2.88, 0.091, 0.012], 11, X, 19)
    for (const sign of [-1, 1]) {
      const x = sign * 0.046
      k.pipe(
        [
          [x, 0.648, 0.104],
          [x, 0.679, 0.182],
          [x, 0.758, 0.194],
          [x, 0.841, 0.179],
          [x, 0.867, 0.103],
        ],
        0.0046,
        0x70524c,
        1,
        9,
        6
      )
    }
    k.print(plate('alarmLabel', 'FIRE', '', burgundy, cream, 104, 34), [0, 0.584, 0.101], 0.153, 0.048)
  })
}
const warning = plate('doorNotice', 'FIRE DOOR', 'KEEP  CLOSED', '#32444b', cream, 155, 66)
export function panicDoor(k: Kit, count: number, id: string, archive = false) {
  const { at, rect, box, bevel, shade, print } = k
  const w = archive ? 0.77 : 1.025,
    h = archive ? 2.343 : 2.245
  const span = count * (w + 0.009)
  const frame = archive ? 0x715139 : 0x634538
  const steelDoor = archive ? 0x796955 : 0x8c8477
  box([0, (h + 0.09) * 0.5, 0.026], [span + 0.141, h + 0.09, 0.069], frame, archive ? 33 : 26)
  box([0, h * 0.5, 0.064], [span + 0.024, h + 0.013, 0.014], 0x2f2924, 6)
  box([0, 0.012, 0.089], [span, 0.019, 0.157], aluminium, 1)
  for (let i = 0; i < count; i++) {
    const side = i ? 1 : -1
    at([(i - (count - 1) * 0.5) * (w + 0.01), 0, 0], 0, () => {
      bevel([0, h * 0.5 + 0.007, 0.084], [w, h - 0.014, 0.041], steelDoor, 26, 0.006)
      k.receive([0, h * 0.5 + 0.008, 0.10486], w - 0.014, h - 0.027, X, 104, 0.772, 0.224)
      for (const y of [0.283, h * 0.494, h - 0.28])
        hinge(k, [side * (w * 0.5 + 0.013), y, 0.091], 0.123, 0x989080, 0.009)
      closer(k, [side * (w * 0.5 - 0.213), h - 0.081, 0.137], side, graphite)
      vision(k, [0, 1.654, 0.105], w * 0.573, 0.347, 0x554e42)
      // Bolted kickplate and a sprung touch bar with a separate latch return.
      box([0, 0.146, 0.108], [w - 0.084, 0.223, 0.006], 0x88847c, 1)
      for (const s of [-1, 1]) {
        for (const j of [-1, 1]) screw(k, [s * (w * 0.5 - 0.064), 0.146 + j * 0.098, 0.111], 0.005)
        bevel([s * (w * 0.5 - 0.082), 1.023, 0.142], [0.101, 0.137, 0.085], graphite, 27, 0.008)
        for (const j of [-1, 1]) screw(k, [s * (w * 0.5 - 0.062), 1.023 + 0.043 * j, 0.185], 0.005)
      }
      shade([0, 1.004, 0.1051], w - 0.092, 0.119, 0.079, 0.499)
      box([0, 1.022, 0.126], [w - 0.116, 0.118, 0.043], 0x272822, 6)
      bevel([0, 1.023, 0.163], [w - 0.201, 0.082, 0.074], 0x928f83, 1, 0.013)
      rect([0, 1.036, 0.201], w - 0.224, 0.008, 0xb2aca4, 1)
      print(plate('push', 'PUSH   TO   OPEN', '', carbon, cream, 210, 38), [0, 1.013, 0.2014], 0.217, 0.033)
      if (count === 1) k.text(id, [0, 1.263, 0.106], 0.214, 0.103, black)
      else if (i === 0) print(warning, [0, 1.312, 0.106], 0.224, 0.091)
      if (i === count - 1) {
        k.cyl([-0.307 * side, 0.873, 0.116], 0.022, 0.016, steel, 1, dirZ, 0.024, 16)
        rect([-0.307 * side, 0.873, 0.1244], 0.004, 0.021, ink, 6)
      }
    })
  }
  if (count === 1) alarm(k)
  else if (!archive) k.at([0, 2.579, 0.079], 0, () => lightBox(k, true, true))
}
export function officeDoor(k: Kit) {
  vision(k, [0, 1.53, 0.065], 0.598, 0.291, 0x958571)
  k.receive([0, 1.073, 0.06499], 0.973, 2.096, X, 125, 0.691, 0.192)
  closer(k, [-0.287, 2.046, 0.097], -1, 0x837d6e)
  for (const y of [0.255, 1.012, 1.903]) hinge(k, [-0.508, y, 0.065], 0.122, steel, 0.009)
  k.print(
    plate('service', 'SERVICE', 'STAFF   ONLY', carbon, cream, 164, 61),
    [0, 1.257, 0.066],
    0.184,
    0.069
  )
  k.cyl([0.384, 1.099, 0.083], 0.026, 0.014, steel, 1, dirZ, 0.029)
  k.cyl([0.384, 0.982, 0.083], 0.019, 0.01, 0xb09b6e, 14, dirZ, 0.019)
  k.rect([0.384, 0.982, 0.0886], 0.004, 0.019, ink, 6)
  for (const y of [0.932, 1.138]) screw(k, [0.384, y, 0.081], 0.0043, steel)
  for (const x of [-0.449, 0, 0.449]) for (const y of [0.061, 0.224]) screw(k, [x, y, 0.078], 0.005)
}
