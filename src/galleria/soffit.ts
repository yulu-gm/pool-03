import { Joinery, k, PI } from './kit.ts'
import { bronze } from './structure.ts'

// Old open-cell suspended ceiling under the mechanical returns at the
// turns. The shallow cells beneath the floor slab clear the trolley.
function louvre(g: Joinery, nx: number, nz: number, scale = 1) {
  const pitch = 0.319,
    w = nx * pitch,
    d = nz * pitch,
    paint = 0xbcb5a1
  g.detail(4, () => {
    g.flat(-w / 2, w / 2, -d / 2, d / 2, 0.041 * scale, 0x23231d, k.steel, true)
    for (const s of [-1, 1]) {
      g.box(s * (w / 2 + 0.034), 0, 0, 0.068, 0.422 * scale, d + 0.14, paint, k.enamel)
      g.box(0, 0, s * (d / 2 + 0.034), w, 0.422 * scale, 0.068, paint, k.enamel)
      g.box(s * (w / 2 - 0.017), -0.215 * scale, 0, 0.055, 0.028 * scale, d + 0.06, bronze, k.steel)
    }
    for (let i = 0; i < nx; i++) {
      const x = (i - nx / 2 + 0.5) * pitch
      if (i) g.box(x - pitch / 2, -0.08 * scale, 0, 0.027, 0.232 * scale, d, paint, k.enamel, 47)
      for (let j = 1; j < nz; j++) {
        const z = pitch * (j - nz * 0.5)
        g.box(x, -0.076 * scale, z, pitch - 0.027, 0.229 * scale, 0.023, paint, k.enamel, 35)
      }
    }
    for (const s of [-1, 1])
      g.rod(
        [s * (w * 0.5 - 0.064), 0.021 * scale, 0],
        [s * (w * 0.5 - 0.064), 0.226 * scale, 0],
        0.013,
        bronze,
        k.steel,
        6
      )
  })
}
export function soffits(g: Joinery) {
  g.group('upper-cells')
  g.place(6.315, 10.232, 10.23, 0, () => louvre(g, 11, 11))
  g.place(-6.315, 10.232, -10.06, 0, () => louvre(g, 11, 11))
  g.place(-19.354, 10.232, 2.313, PI * 0.5, () => louvre(g, 12, 10))
  g.place(19.245, 10.232, -2.383, PI * 0.5, () => louvre(g, 12, 10))
  g.group('lower-cells')
  g.place(-14.73, 4.589, 10.174, 0, () => louvre(g, 11, 10, 0.32))
  g.place(2.105, 4.589, -10.286, 0, () => louvre(g, 11, 10, 0.32))
}
