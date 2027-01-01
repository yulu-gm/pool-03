import { Joinery, type V, k, PI } from './kit.ts'

// Surface-mounted 4 ft fluorescent. One emitting line under the two
// lamps drives the offline transport. The enamel tray shields the ceiling.
export function stripLight(
  g: Joinery,
  x: number,
  y: number,
  z: number,
  transverse: boolean,
  watts: number,
  color = 0xbcf3dc,
  worn = false,
  fine = false,
) {
  g.place(x, y, z, transverse ? PI / 2 : 0, () => {
    g.detail(4, () => {
      const paint = worn ? 0x89867b : 0xabafa3
      g.box(0, -0.036, 0, 1.258, 0.066, 0.171, paint, k.enamel, 47)
      g.box(0, -0.0705, 0, 1.175, 0.007, 0.154, 0xd6d4bf, k.enamel, 47)
      for (const s of [-1, 1]) {
        g.box(s * 0.613, -0.094, 0, 0.042, 0.069, 0.143, 0x847e6b, k.steel, 47)
        g.box(s * 0.623, -0.073, 0, 0.023, 0.071, 0.161, paint, k.enamel, 15)
        if (fine) g.box(s * 0.47, -0.018, 0, 0.031, 0.036, 0.192, 0x74786d, k.steel, 47)
        const u = s * 0.086
        const a: V = [-0.627 * s, -0.034, u],
          b: V = [0.627 * s, -0.034, u],
          c: V = [0.627 * s, -0.095, u * 1.229],
          d: V = [-0.627 * s, -0.095, u * 1.229]
        g.panel(b, a, d, c, paint, k.steel)
        g.panel(a, b, c, d, 0xc5c6bc, k.enamel)
        // Linear emitters don't use a light chart. A small dark area at
        // each electrode is visible through the scuffed diffuser.
        const on = watts > 0 && !(worn && s === 1)
        const zz = s * 0.038
        const m = on ? k.bulb : k.enamel
        const shade = on ? color : 0x868578
        const end = on ? 0xc5d4c7 : 0x605c52
        const tube = (a: number, b: number, t: number, energy: number) => {
          const r = 0.018
          for (let i = 0; i < 6; i++) {
            const at = (q: number, j: number): V => [
              q,
              -0.106 + r * Math.sin((j * PI) / 3),
              zz + r * Math.cos((j * PI) / 3),
            ]
            g.panel(
              at(a, i),
              at(b, i),
              at(b, i + 1),
              at(a, i + 1),
              t,
              m,
              undefined,
              undefined,
              on ? energy : 1,
            )
          }
        }
        if (fine) {
          tube(-0.554, 0.554, shade, worn ? 4.5 : 6.2)
          for (const side of [-1, 1]) {
            const a = side * 0.554,
              b = side * 0.591
            tube(Math.min(a, b), Math.max(a, b), end, 1.59)
            g.box(side * 0.594, -0.104, zz, 0.013, 0.047, 0.044, 0xb0aa95, k.steel)
          }
        } else tube(-0.598, 0.598, shade, worn ? 4.5 : 6.2)
      }
    })
  })
  if (watts > 0) g.lamp(x, y - 0.127, z, color, watts, 0.589, transverse ? -2 : -1)
}
