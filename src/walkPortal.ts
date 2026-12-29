import { screw } from './hardware'
import { passageHeight, serviceLining } from './levels'
import type { AABB, V } from './plan'
import { type Kit, pi, steel, up } from './workshop'

export function servicePassage(k: Kit, [a, b, lo, hi]: AABB, floor: number) {
  const { at, box, bevel, receive } = k
  const w = (hi - lo) / 2,
    t = (b - a) / 2,
    head = passageHeight
  const paint = 0x646c62,
    lining = 0x474f49,
    bumper = 0x3b423e
  at([(a + b) / 2, floor, (lo + hi) / 2], pi / 2, () => {
    // Wrap each reveal with a pressed steel liner and a central return.
    // Both sides are visible, including from the head of the stair.
    const span = 2 * w - 0.072
    bevel([0, head - 0.014, 0], [2 * w + 0.012, 0.04, 2 * t + 0.014], lining, 26, 0.003)
    box([0, head - 0.04, 0], [span, 0.017, 0.045], bumper, 6)
    for (const s of [-1, 1]) {
      bevel([s * (w - 0.013), (head - 0.035) / 2, 0], [0.042, head - 0.035, 2 * t + 0.013], lining, 26, 0.003)
      bevel([s * (w - 0.041), (head - 0.05) / 2, 0], [0.018, head - 0.076, 0.045], paint, 26, 0.003)
      box([s * (w - 0.051), (head - 0.051) / 2, 0], [0.004, head - 0.081, 0.031], bumper, 6)
      at([0, 0, s * t], s === 1 ? 0 : pi, () => {
        bevel([0, head + 0.007, 0.011], [2 * w + 0.118, 0.091, 0.025], paint, 26, 0.003)
        box([0, head + 0.044, 0.006], [2 * w + 0.126, 0.024, 0.012], lining, 26)
        receive([0, head + 0.159, 0.00072], 2 * w + 0.214, 0.31, [0, 0, 0], 66, 0.62, 0.143, 0.042)
        for (const side of [-1, 1]) {
          const x = side * (w + 0.009)
          const height = head - 0.039
          bevel([x, height / 2, 0.011], [0.098, height - 0.004, 0.025], paint, 26, 0.003)
          box([x + 0.046 * side, height / 2, 0.006], [0.017, height - 0.008, 0.013], lining, 26)
          box([x - 0.041 * side, height / 2, 0.024], [0.009, height - 0.01, 0.006], lining, 26)
          // Lower wear guard, returned edge and countersunk anchors.
          bevel([x, 0.148, 0.028], [0.103, 0.294, 0.011], 0x827e70, 1, 0.002)
          for (const y of [0.035, 0.262])
            for (const dx of [-0.031, 0.031]) screw(k, [x + dx, y, 0.0335], 0.0045, steel)
          for (const y of [0.51, 1.247, 2.094]) screw(k, [x, y, 0.0238], 0.0057, steel)
          receive([side * (w + 0.124), height / 2, 0.00072], 0.246, height, [0, 0, 0], 78, 0.68, 0.19, 0.029)
        }
      })
    }
    bevel([0, 0.006, 0], [span, 0.012, t * 2 + 0.096], 0x80796c, 1, 0.004)
    for (const s of [-1, 1]) {
      for (const dz of [-0.014, 0.0, 0.014])
        box([0, 0.0123, s * (t + dz)], [span - 0.014, 0.0019, 0.004], lining, 26)
      for (const dx of [-0.443, 0, 0.443]) screw(k, [dx * span, 0.0124, s * (t - 0.039)], 0.0054, steel, up)
    }
    receive([0, 0.00071, 0], 2 * w + 0.481, 0.924, up, 68, 0.78, 0.232, 0.086)
  })
}

// The frame straddles two lighting environments. The inside casings and
// hinge mortises belong to the corridor; the returns face the skylight.
export function walkPortal(k: Kit, x: number, floor: number) {
  const { box, bevel, lining, receive } = k
  const reveal = 0.83,
    lintel = 2.27
  const paint = 0x616c65,
    edge = 0x384541,
    seal = 0x282b27
  const back: V = [0, pi, 0]
  k.at([x, floor, serviceLining], 0, () => {
    for (const s of [-1, 1]) {
      const side = s * reveal
      lining(x + side + s * 0.034, () => {
        bevel([side, 1.132, 0.014], [0.089, 2.264, 0.089], paint, 26, 0.0035)
        box([side + s * 0.019, 1.139, -0.013], [0.098, 2.274, 0.029], edge, 26)
        bevel([side + s * 0.015, 1.136, -0.029], [0.091, 2.264, 0.01], paint, 26, 0.0022)
        box([side - s * 0.043, 1.13, 0.021], [0.018, 2.226, 0.034], edge, 26)
        box([side - s * 0.052, 1.128, 0.006], [0.008, 2.217, 0.009], seal, 6)
        // Blanking plates and slotted fasteners in the old hinge rebates.
        for (const y of [0.264, 1.194, 2.016]) {
          bevel([side, y, -0.036], [0.046, 0.118, 0.006], 0x756f60, 1, 0.0015)
          for (const dy of [-0.039, 0.039]) screw(k, [side, y + dy, -0.0395], 0.005, steel, back)
        }
        bevel([side, 0.065, -0.036], [0.104, 0.127, 0.011], edge, 7, 0.0017)
      })
      // A turned lip covers the edge of the exterior skin at z=29.94.
      bevel([side, 1.135, 0.068], [0.107, 2.268, 0.051], paint, 26, 0.003)
      box([side - s * 0.048, 1.132, 0.064], [0.017, 2.228, 0.026], edge, 26)
      receive([side + s * 0.13, 1.18, -0.0008], 0.256, 2.351, back, 82, 0.68, 0.183, 0.034)
    }
    lining(x, () => {
      bevel([0, lintel + 0.038, 0.013], [1.794, 0.077, 0.094], paint, 26, 0.003)
      box([0, lintel - 0.018, 0.012], [1.57, 0.043, 0.082], edge, 26)
      box([0, lintel - 0.039, 0.006], [1.548, 0.009, 0.008], seal, 6)
    })
    bevel([0, lintel + 0.02, 0.079], [1.771, 0.099, 0.071], paint, 26, 0.003)
    receive([0, 2.494, -0.0008], 1.647, 0.445, back, 91, 0.61, 0.152, 0.061)
    receive([0, 0.00072, -0.162], 2.012, 0.412, up, 79, 0.76, 0.21, 0.071)
    // Ribbed aluminium saddle. Keep the fixing slots clear of the grooves.
    bevel([0, 0.008, 0.017], [1.571, 0.016, 0.194], 0x7d7b6c, 26, 0.004)
    for (const z of [-0.027, -0.011, 0.005, 0.021, 0.037, 0.053])
      box([0, 0.0167, z], [1.532, 0.002, 0.004], 0x4f534c, 1)
    for (const t of [-0.72, -0.247, 0.247, 0.72]) screw(k, [t, 0.0164, -0.054], 0.0057, steel, up)
  })
}
