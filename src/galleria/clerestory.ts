import { Joinery, k, PI } from './kit.ts'
import { columns } from './plan.ts'
import { deck, loftX, loftZ, lantern, mezzanine } from './rim.ts'

const rubber = 0x262621,
  enamel = 0xadab9e,
  metal = 0x75766e
// A shuttered maintenance gallery beyond the second parapet. Its piers
// follow the concourse grid all the way into the clerestory. The gaps in
// the screen and the no-longer-level roller blinds cast real shadows.
export function clerestory(g: Joinery) {
  deck(g, true)
  const top = 14.933,
    h = top - mezzanine
  g.detail(5, () => {
    for (const side of [-1, 1]) {
      for (const x of columns) {
        g.box(x, (top + mezzanine) / 2, side * 7.98, 0.663, h, 0.663, 0xc4c6bc, k.casing, 15)
        g.box(x, top - 0.161, side * 7.98, 0.788, 0.337, 0.788, 0xb8b7ac, k.enamel, 47)
        g.box(x, top - 0.364, side * 7.98, 0.716, 0.07, 0.716, metal, k.enamel)
      }
      for (const cross of [false, true]) {
        const L = cross ? loftX : loftZ
        g.place(
          cross ? 0 : side * loftX,
          mezzanine,
          cross ? side * loftZ : 0,
          cross ? (side < 0 ? 0 : PI) : -side * PI * 0.5,
          () => {
            g.front(0, h * 0.5, 0, 2 * L, h, 0x37352e, k.paint)
            g.box(0, 3.274, 0.085, 2 * L - (cross ? 0.34 : 0), 0.983, 0.17, 0x55554f, k.enamel, 49)
            g.box(0, 2.777, 0.112, 2 * L - (cross ? 0.458 : 0), 0.055, 0.234, metal, k.steel, 49)
            g.box(0, 0.053, 0.076, 2 * L - (cross ? 0.304 : 0), 0.106, 0.152, metal, k.steel, 17)
            const n = cross ? 19 : 11,
              pitch = (2 * L) / n
            for (let j = 0; j < n; j++) {
              const x = -L + (j + 0.5) * pitch
              const raised = j % 5 === 1 || j % 7 === 4
              const y = raised ? 0.254 + 0.21 * (j % 6) : 0.115
              if (j) g.box(x - pitch * 0.5, 1.435, 0.191, 0.068, 2.72, 0.114, metal, k.steel, 15)
              if (j % 6 !== 2)
                g.front(
                  x,
                  (y + 2.795) * 0.5,
                  0.143,
                  pitch - 0.064,
                  2.795 - y,
                  raised ? 0x585958 : 0x77766c,
                  k.blind,
                )
              if (raised) g.box(x, y, 0.153, pitch - 0.077, 0.046, 0.027, metal, k.enamel)
              if (j % 3 === 1) {
                g.box(x, 3.196, 0.183, 1.134, 0.299, 0.035, rubber, k.steel)
                g.front(x, 3.196, 0.202, 1.067, 0.222, 0x4c4e48, k.blind)
              }
            }
            for (let j = 0; j < (cross ? 6 : 3); j++) {
              const x = L * ((j + 0.5) / (cross ? 3 : 1.5) - 1)
              g.box(x, h - 0.066, 0.662, 1.523, 0.129, 0.398, enamel, k.enamel, 47)
              g.flat(x - 0.661, x + 0.661, 0.507, 0.821, h - 0.138, 0x666760, k.rubber, true)
            }
          },
        )
      }
    }
  })
  lantern(g)
}
