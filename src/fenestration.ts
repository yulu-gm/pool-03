import { type Kit, seeded } from './workshop'
import { inset } from './reveals'
import type { Plan } from './plan'
import { screw } from './hardware'

const stone = 0xb2ac98,
  graphite = 0x333c3b,
  putty = 0x2e3331
export function windows(k: Kit, o: Plan['sets'][number]) {
  const { box, rod, rect, cyl } = k
  const [floor, side, bay] = o.tag.split('-').map(Number)
  const roll = seeded(1039534 + side * 9041 + floor * 3829 + bay * 1297)
  const low = floor <= 3
  const depth = inset(o.p[1], o.p[2])
  const hue = roll()
  const bronze = hue < 0.73 ? 0x48504e : hue < 0.91 ? 0x716c5d : 0x8b9085
  const pane = 0.041 - depth
  const open = depth && (floor === 0 ? bay === 1 && side === 1 : roll() < 0.149)
  const rail = 0.422
  // A continuous angled drip, end dams and dim concave bed joint.
  box([0, -0.875, 0.13 - depth * 0.5], [1.967, 0.101, 0.265 + depth], stone, 143)
  box([0, -0.92, 0.249], [1.959, 0.019, 0.048], 0xa69f8d, 143)
  box([0, -0.946, 0.112], [1.903, 0.035, 0.197], 0x837e71, 143)
  box([0, -0.805, 0.154], [1.811, 0.028, 0.211], 0x918d7e, 143, [-0.089, 0, 0])
  if (depth) {
    // These returns extend behind the cut by a few mm, forming a
    // closed pocket from every grazing angle.
    for (const s of [-1, 1]) {
      box([s * 0.885, 0.002, -0.073], [0.094, 1.662, 0.178], 0xaba68f, 143)
      box([s * 0.932, 0.016, 0.014], [0.031, 1.698, 0.039], 0xc1bba5, 143)
    }
    box([0, 0.848, -0.071], [1.897, 0.092, 0.191], 0xbab39d, 143)
    box([0, 0.901, 0.051], [1.956, 0.028, 0.098], 0xc5bea8, 143)
  } else {
    for (const s of [-1, 1]) box([s * 0.88, 0.0, 0.052], [0.094, 1.691, 0.113], stone, 143)
    box([0, 0.838, 0.053], [1.897, 0.088, 0.116], stone, 143)
  }
  for (const s of [-1, 1]) {
    box([s * 0.822, 0, pane + 0.025], [0.061, 1.609, 0.078], bronze, 144)
    box([0, s * 0.789, pane + 0.029], [1.59, 0.056, 0.082], bronze, 144)
    if (low) {
      box([s * 0.791, 0, pane + 0.017], [0.014, 1.538, 0.026], putty, 6)
      box([s * 0.813, 0, pane + 0.072], [0.023, 1.597, 0.017], graphite, 144)
      box([0, s * 0.759, pane + 0.019], [1.563, 0.014, 0.027], putty, 6)
      box([0, s * 0.777, pane + 0.076], [1.574, 0.023, 0.016], bronze, 144)
    }
  }
  if (!o.size) rect([0, 0, pane], 1.702, 1.646, 0x25302f, 85)
  if (o.tag === '3-2-1' || o.tag === '2-2-1') {
    for (const a of [-1, 1]) {
      const w = 0.358 + (floor === 2 ? 0.042 : -0.037) * a,
        x = a * (0.837 - w * 0.5)
      rect([x, 0, pane + 0.011], w, 1.568, floor === 2 ? 0x917c60 : 0x78796f, 8)
      for (let j = 1; j < 7; j++)
        box([x + ((j - 3.5) * w) / 6, 0, pane + 0.019], [0.038, 1.517, 0.021], 0x837969, 8, [0, 0.52, 0])
    }
  }
  // Central stile and projecting glazing beads. Some of the top lights
  // pivot outwards at the top hinge. The scissor arms stay at the sides.
  box([0, 0, pane + 0.039], [0.059, 1.528, 0.077], bronze, 144)
  if (floor < 5 || bay % 2 === 0 || open) box([0, rail, pane + 0.042], [1.584, 0.044, 0.084], bronze, 144)
  if (low) {
    box([0, 0, pane + 0.084], [0.039, 1.516, 0.016], graphite, 144)
    for (const a of [-1, 1]) {
      box([a * 0.392, rail + 0.016, pane + 0.091], [0.735, 0.014, 0.016], 0x797b6b, 144)
      box([a * 0.036, -0.173, pane + 0.024], [0.012, 1.154, 0.022], putty, 6)
      box([a * 0.405, -0.749, pane + 0.09], [0.719, 0.016, 0.019], graphite, 144)
      box([a * 0.59, -0.733, pane + 0.079], [0.085, 0.018, 0.017], 0x202826, 6)
    }
    const pivot = hue < 0.48 ? -1 : 1
    const keeper = hue < 0.35 ? 0x444942 : 0x716550
    const y = 0.036 + 0.097 * (hue - 0.5)
    box([0, y, pane + 0.101], [0.046, 0.114, 0.024], 0x423e36, 144)
    cyl([0.0, y, pane + 0.12], 0.015, 0.024, keeper, 144, [Math.PI / 2, 0, 0], 0.021, 7)
    const dx = 0.079 * pivot,
      dy = -0.022 + (0.38 - hue) * 0.038
    rod([0, y, pane + 0.133], [dx, y + dy, pane + 0.158], 0.009, keeper, 144, 0.012, 7)
    if (floor < 2) {
      for (const j of [-1, 1]) screw(k, [0.0, y + 0.042 * j, pane + 0.114], 0.004, 0x9a8b74)
      box([0.038 * pivot, y - 0.003, pane + 0.055], [0.023, 0.046, 0.026], graphite, 144)
    }
  }
  if (open) {
    const a = hue > 0.42 ? 1 : -1
    const angle = 0.307 + roll() * 0.327
    k.at([a * 0.412, 0.761, pane + 0.085], [-angle, 0, 0], () => {
      for (const s of [-1, 1]) {
        box([s * 0.358, -0.152, 0], [0.029, 0.303, 0.036], bronze, 144)
        box([0, -0.152 + s * 0.142, 0], [0.693, 0.022, 0.039], bronze, 144)
      }
      rect([0, -0.153, 0], 0.697, 0.283, 0x213331, 145)
    })
    for (const j of [-1, 1]) {
      const x = a * 0.412 + j * 0.331
      rod(
        [x, 0.439, pane + 0.076],
        [x, 0.761 - 0.25 * Math.cos(angle), pane + 0.085 + 0.25 * Math.sin(angle)],
        0.006,
        graphite,
        144,
        0.006,
        5
      )
    }
  }
  if (floor < 2) {
    box([0, -0.779, pane + 0.075], [1.629, 0.028, 0.057], bronze, 144)
    for (const s of [-1, 1]) {
      box([s * 0.454, -0.757, pane + 0.129], [0.129, 0.018, 0.025], 0x3b3f38, 26)
      for (const d of [-1, 1]) screw(k, [s * 0.812, d * 0.664, pane + 0.081], 0.005, 0x8c8878)
    }
  }
}
