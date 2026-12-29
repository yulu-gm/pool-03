import { paperCut } from './paperCut'
import { type Kit, X, dirZ, up, pi, seeded } from './workshop'
import { graphic, fill, line, type, circle, stain } from './print'
import { chips } from './remnants'
import type { Plan } from './plan'

// Damage is confined to damp plaster and exposed trolley corners. A loose
// strip follows the same irregular outline as the plaster it uncovered.
const lining = graphic('tear-backing', 96, 211, (g, w, h) => {
  const r = seeded(3751)
  fill(g, '#a5956f', 0, 0, w, h)
  for (let i = 0; i < 132; i++) {
    const x = r() * w,
      y = r() * h
    line(g, i % 3 ? '#534b3430' : '#e7cd8b3e', 0.5 + r() * 2.7, x, y, x + (r() - 0.5) * 3.8, y + r() * 29)
  }
  stain(g, w, h, 0.28)
})
function torn(k: Kit, o: Plan['sets'][number]) {
  const { face, base, width, length, side } = paperCut(o)
  k.wrap(lining, base, X, [1, 1, 1], [1.48, 1.39, 1.21])
  // The reverse is old glue, not a mirrored copy of the leaf motif.
  const ix = face.index!
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i)
    ix.setX(i, ix.getX(i + 1))
    ix.setX(i + 1, a)
  }
  face.computeVertexNormals()
  k.add(face, [0, 0, -0.00041], [1, 1, 1], 0xb6a681, 29)
  k.shade(
    [side * 0.036 * width, -0.72 * length, 0.0015],
    width * 0.727,
    length * 0.492,
    0.201 * width,
    0.363,
    X,
    0.42
  )
  k.receive([0, -0.53 * length, 0.0018], width + 0.18, length + 0.198, X, 248, 0.865, 0.199, 0.059)
  base.dispose()
  face.dispose()
}
const control = graphic('drift-wheel', 149, 149, (g, w, h) => {
  circle(g, '#2e2a23', w / 2, h / 2, 75)
  circle(g, '#968463', w / 2, h / 2, 70)
  circle(g, '#302a22', w / 2, h / 2, 68)
  g.save()
  g.translate(74.5, 74.5)
  for (let i = -15; i <= 15; i++) {
    const a = 0.066 * i,
      x = Math.sin(a),
      y = -Math.cos(a)
    line(
      g,
      '#eee5c5',
      i % 5 === 0 ? 2.2 : 0.9,
      51 * x,
      51 * y,
      (i % 5 === 0 ? 65 : 59) * x,
      (i % 5 === 0 ? 65 : 59) * y
    )
    if (i % 5 === 0) type(g, String(70 + i), 40 * x, 40 * y, 11, '#dfd6b7', 19, 'bold sans-serif')
  }
  type(g, 'ROOM', 0, 20, 10, '#ebdcb2', 66)
  type(g, 'TEMP', 0, 32, 10, '#ebdcb2', 66)
  g.restore()
  stain(g, w, h, 0.093)
})
function thermostat(k: Kit) {
  const { cyl, box, bevel } = k
  k.receive([0, 0, 0.0011], 0.443, 0.453, X, 263, 0.875, 0.182, 0.061)
  k.shade([0.002, -0.018, 0.0014], 0.18, 0.174, 0.042, 0.54, X, 0.42)
  bevel([0, 0, 0.008], [0.139, 0.166, 0.016], 0x846d4a, 7, 0.005)
  bevel([0, 0, 0.019], [0.133, 0.159, 0.011], 0xc1ab7b, 27, 0.004)
  for (const q of [-1, 1]) {
    cyl([0, q * 0.068, 0.026], 0.0048, 0.003, 0x827050, 1, dirZ, 0.0048, 11)
    box([0, q * 0.068, 0.0278], [0.007, 0.0012, 0.001], 0x16171b, 6, [0, 0, 0.942 * q])
  }
  cyl([0, 0, 0.037], 0.059, 0.025, 0x362e22, 6, dirZ, 0.062, 31)
  cyl([0, 0, 0.046], 0.062, 0.017, 0x95794d, 14, dirZ, 0.059, 31)
  cyl([0, 0, 0.055], 0.055, 0.011, 0x473b28, 1, dirZ, 0.056, 31)
  k.print(control, [0, 0, 0.0608], 0.106, 0.106)
  k.ring([0, 0, 0.0611], 0.054, 0.0022, 0xc9a66c, 14, X, 28, 5)
  k.rod([-0.003, -0.009, 0.0623], [0.01, 0.037, 0.0623], 0.00115, 0xac3d11, 26, 0.00074, 6)
  cyl([0, 0, 0.063], 0.005, 0.004, 0xc7b490, 1, dirZ, 0.006, 13)
  for (let j = 0; j < 27; j++) {
    const a = (j * 2 * pi) / 27
    box([0.061 * Math.sin(a), 0.061 * Math.cos(a), 0.046], [0.002, 0.002, 0.013], 0x755832, 14, [0, 0, -a])
  }
}
export function oldPaste(k: Kit, o: Plan['sets'][number]) {
  const id = Math.round((o.p[0] + o.p[2] + 40) * 213)
  const line = o.tag === 'line',
    edge = o.tag === 'edge'
  torn(k, o)
  if (line) k.at([-0.325, -0.737, 0], 0, () => thermostat(k))
  if (!edge) {
    chips(k, [-0.026, -o.p[1], 0.044], 0.139, 0.198, 9, id, 'wall')
    if (line) {
      k.shade([-0.046, -o.p[1] + 0.00065, 0.115], 0.088, 0.051, 0.019, 0.48, up, 0.48)
      k.box([-0.049, -o.p[1] + 0.002, 0.116], [0.075, 0.0018, 0.04], 0xa99060, 29, [0, 0.56, 0])
    }
  }
}
