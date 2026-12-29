import { type Kit, X, up, dirZ, pi } from './workshop'
import { bolt } from './hardware'
import { remains } from './remains'
import { court } from './courtLayout'

export function courtHardware(k: Kit) {
  remains(k)
  const { box, lathe, cyl, ring, ball, at } = k
  const dark = 0x283535,
    cap = 0x505651,
    gasket = 0x242523
  for (const x of [-court.bollard, court.bollard]) {
    for (const z of [-court.lampZ, court.lampZ])
      at([x, 0, z], 0, () => {
        // Base casting and sleeve. The anchor bolts land on the stone,
        // outside the continuous run of channel grating.
        k.shade([0, 0.00074, 0], 0.36, 0.36, 0.165, 0.803, up, 1)
        lathe(
          X,
          [
            [0.033, 0.002],
            [0.133, 0.003],
            [0.137, 0.009],
            [0.135, 0.023],
            [0.128, 0.031],
            [0.094, 0.031],
            [0.081, 0.047],
            [0.074, 0.066],
            [0.071, 0.138],
            [0.058, 0.152],
            [0.044, 0.177],
          ],
          dark,
          26,
          X,
          22
        )
        for (const s of [-1, 1])
          for (const t of [-1, 1]) bolt(k, [0.08 * s, 0.031, 0.08 * t], 0.009, cap, up, true)
        cyl([0, 0.733, 0], 0.039, 1.168, dark, 26, X, 0.044, 18)
        for (const y of [0.181, 1.277]) ring([0, y, 0], 0.043, 0.006, cap, 1, dirZ, 20, 5)
        lathe(
          X,
          [
            [0.034, 1.236],
            [0.05, 1.241],
            [0.051, 1.301],
            [0.076, 1.333],
            [0.116, 1.368],
            [0.12, 1.395],
            [0.108, 1.399],
          ],
          dark,
          26,
          X,
          22
        )
        ring([0, 1.394, 0], 0.117, 0.005, gasket, 6, dirZ, 23, 5)
        // Two-piece opal diffuser with a narrow, rolled weather cap.
        ball([0, court.lampY, 0], [0.151, 0.147, 0.151], [0.72, 0.512, 0.279], 5, X, 26)
        lathe(
          X,
          [
            [0.148, 1.512],
            [0.164, 1.516],
            [0.166, 1.528],
            [0.147, 1.538],
            [0.134, 1.548],
            [0.124, 1.552],
          ],
          dark,
          26,
          X,
          28
        )
        cyl([0, 1.641, 0], 0.032, 0.018, cap, 1, X, 0.057, 16)
        cyl([0, 1.652, 0], 0.012, 0.011, dark, 26, X, 0.014, 12)
      })
  }
  // Return the trench into the three planting beds and mitre the
  // exposed corner. Grates sit down inside separate angle frames.
  const drain = (x: number, z: number, span: number, angle: number) =>
    at([x, 0, z], angle, () => {
      for (const s of [-1, 1]) box([0, 0.004, 0.075 * s], [span, 0.009, 0.009], 0x66615a, 1)
      const n = Math.round(span / 0.596)
      const len = span / n
      for (let i = 0; i < n; i++) {
        const pos = len * (i + 0.5) - span / 2
        box([pos, 0.003, 0], [len - 0.005, 0.008, 0.141], i % 4 === 1 ? 0x5e5b53 : 0x454a48, 20)
        for (const s of [-1, 1]) box([pos + s * (len * 0.5 - 0.013), 0.008, 0], [0.019, 0.003, 0.137], cap, 1)
      }
    })
  drain(-0.044, -4.282, 5.884, 0)
  drain(0.682, 4.282, 7.337, 0)
  drain(-4.271, 0, 5.898, pi / 2)
  drain(4.271, 0.626, 7.148, pi / 2)
}
