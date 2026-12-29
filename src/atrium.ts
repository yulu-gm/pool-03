import { railHardware, landingLight } from './landings'
import { threshold } from './millwork'
import { screw } from './hardware'

import { gardenBed, bench } from './garden'
import { type Kit, pi, black, steel, ivory, wood, dirZ, X, seeded } from './workshop'
import type { Plan } from './plan'

const cap = 0x92968e,
  frame = 0x3f4846,
  brass = 0xb68953,
  rail = 0x1d3a3b
export function atrium(k: Kit, o: Plan['sets'][number]) {
  const { kind, size: s, tag } = o
  const { rect, cyl, ring, box, ball, rod, text } = k
  const rand = seeded(Math.floor(o.p[0] * 247 + o.p[1] * 18364 + o.p[2] * 481))
  switch (kind) {
    case 'passDoor': {
      if (tag === '188') threshold(k)
      for (const a of [-1, 1]) {
        box([0.932 * a, 1.267, 0.021], [0.099, 2.535, 0.096], wood, 2)
        box([0.909 * a, 1.212, -0.159], [0.082, 2.424, 0.371], brass, 14)
      }
      box([0, 2.491, 0.026], [2.083, 0.113, 0.134], wood, 2)
      box([0, 2.651, 0.053], [0.916, 0.295, 0.129], 0x323023, 14)
      text(tag === 'STAIR' ? 'STAIR B' : tag, [0, 2.652, 0.121], 0.647, 0.198, 0xffdc9b, 4, 'serif')
      break
    }
    case 'motel': {
      const [floor, , col] = tag.split('-').map(Number)
      const low = floor < 2
      const color = rand() < 0.81 ? 0x353f44 : 0x777d75
      box([0, -0.883, 0.118], [1.948, 0.096, 0.227], cap, 26)
      if (floor < 4) {
        box([0, -0.791, 0.156], [1.731, 0.022, 0.04], 0x252d2a, 6)
        box([0, -0.773, 0.164], [1.709, 0.014, 0.016], 0x7f8882, 1)
        for (const a of [-1, 1]) {
          box([a * 0.832, 0, 0.115], [0.014, 1.635, 0.025], 0x2d3432, 6)
          box([a * 0.539, -0.849, 0.161], [0.096, 0.019, 0.027], 0x34342e, 6)
        }
      }
      if (low) box([0, -0.852, 0.224], [1.899, 0.016, 0.027], 0x8a948d, 26)
      for (const a of [-1, 1]) {
        box([a * 0.878, 0, 0.073], [0.079, 1.76, 0.145], color, 1)
        box([0, a * 0.841, 0.078], [1.73, 0.064, 0.143], frame, 1)
      }
      if (!s) {
        rect([0, 0, 0.046], 1.72, 1.67, 0x263639, 85)
      } else {
        // Thin timber blinds, some drawn, some left open.
        const open = tag === '3-2-1' || tag === '2-2-1' ? 0.065 : rand()
        // Only the low windows need projecting blades. The distant
        // ones are integrated in the pane shader at the sensor scale.
        const n = 2 + Math.floor(open * 11)
        if (low) {
          for (let i = 0; i < n; i++)
            box([0, 0.772 - i * 0.121, 0.083], [1.684, 0.028, 0.035], 0x736e62, 1, [-0.52, 0, 0])
          for (const x of [-0.586, 0.586])
            k.rod([x, 0.81, 0.104], [x, 0.787 - n * 0.121, 0.104], 0.0051, ivory, 8, 0.0051, 5)
          box([0, 0.791 - n * 0.121, 0.086], [1.686, 0.023, 0.058], color, 1)
          k.pipe(
            [
              [0.729, 0.776, 0.112],
              [0.733, -0.156, 0.116],
              [0.7, -0.35, 0.116],
              [0.69, 0.772, 0.112],
            ],
            0.004,
            0xe8ddad,
            8,
            13,
            4
          )
          k.cyl([0.699, -0.341, 0.115], 0.016, 0.049, 0xbab3aa, 27, X, 0.023, 9)
        }
        if (tag === '3-2-1' || tag === '2-2-1') {
          const lower = floor === 2
          for (const a of [-1, 1]) {
            const width = 0.381 + (lower ? 0.052 : -0.046) * a
            const x = a * (0.862 - width * 0.5)
            rect([x, 0, 0.061], width, 1.663, lower ? 0x917c60 : 0x78796f, 8)
            for (let i = 1; i < 6; i++)
              box([x + (i - 3) * width * 0.167, 0, 0.067], [0.038, 1.643, 0.023], 0x837969, 8, [0, 0.56, 0])
          }
        }
      }
      box([0, 0.0, 0.105], [0.055, 1.655, 0.087], frame, 1)
      if (low || col % 2 === 0) box([0, 0.411, 0.121], [1.686, 0.047, 0.087], color, 1)
      if (low) {
        k.shell(
          [0, 0, 0.149],
          [
            [0.072, 0.191, 0.008, 0],
            [0.068, 0.188, 0.007, 0.018],
          ],
          0x323734,
          26,
          X,
          2
        )
        k.pipe(
          [
            [0, 0.024, 0.149],
            [0, 0.024, 0.207],
            [0.024, 0.022, 0.225],
            [0.127, 0.022, 0.225],
          ],
          0.012,
          cap,
          1,
          11,
          8
        )
        for (let s of [-1, 1]) {
          screw(k, [0, s * 0.073, 0.167], 0.005, steel, X, true)
          box([s * 0.798, 0, 0.122], [0.022, 1.631, 0.022], 0x303332, 6)
          k.box([s * 0.444, -0.846, 0.174], [0.132, 0.013, 0.021], 0x262829, 6)
        }
        for (let y of [-0.811, 0.787]) box([0, y, 0.151], [1.762, 0.007, 0.03], steel, 1)
      }
      break
    }
    case 'sill': {
      const span = o.p[2] === 29.94 && Math.abs(o.p[1] - 9.63) < 0.01 ? 5.812 : s
      box([0, 0.19, 0.091], [span, 0.136, 0.171], 0x92938c, 1)
      box([0, 0.086, 0.07], [span, 0.061, 0.124], 0x413f38, 1)
      for (let x of [-s * 0.45, s * 0.45]) {
        cyl([x, 1.605, 0.131], 0.064, 3.21, 0x483f34, 7, X, 0.064, 10)
        cyl([x, 0.795, 0.131], 0.082, 0.083, steel, 1, X, 0.082, 10)
        if (o.p[1] < 14) {
          const band = 2.31 + 0.46 * rand()
          box([x, band, 0.061], [0.176, 0.163, 0.112], 0x454437, 7)
          cyl([x, band, 0.131], 0.072, 0.042, 0x777561, 1, X, 0.072, 10)
          for (const d of [-0.108, 0.108]) box([x + d, band, 0.018], [0.051, 0.089, 0.041], 0x504d41, 7)
        }
      }
      break
    }
    case 'hotel-seal': {
      if (o.p[0] === 12.7) {
        // Left behind when one of the enamel plates was removed.
        for (const dx of [-0.627, 0.627])
          for (const dy of [-0.283, 0.283]) cyl([dx, dy, 0.007], 0.011, 0.022, black, 7, dirZ, 0.013, 8)
        break
      }
      k.shade([0, -0.046, 0.003], 1.39, 0.752, 0.169, 0.61, X, 0.019)
      box([0, 0, 0.028], [1.426, 0.78, 0.044], 0x776243, 14)
      box([0, 0, 0.061], [1.386, 0.742, 0.112], 0x282d2c, 1)
      for (const a of [-1, 1]) box([0, 0.326 * a, 0.119], [1.32, 0.021, 0.024], brass, 14)
      for (const a of [-1, 1]) {
        box([0.655 * a, 0, 0.12], [0.011, 0.634, 0.009], brass, 14)
        for (const y of [-0.276, 0.276]) screw(k, [0.598 * a, y, 0.121], 0.013, brass)
      }
      text('188', [0, 0.016, 0.128], 0.944, 0.477, 0xf4e5ba, 3, 'serif')
      break
    }
    case 'atrium': {
      for (let i = -4; i <= 4; i++) {
        box([i * 1.213, 26.363, 0], [0.135, 0.341, 10.795], frame, 1)
        box([0, 26.164, i * 1.211], [10.584, 0.192, 0.136], 0x454b4d, 1)
        if (i % 2 === 0) {
          for (let j = 0; j < 7; j++) {
            const z = -5.21 + j * 1.48
            rod([i * 1.213, 26.173, z], [i * 1.213, 25.3, z + 0.74], 0.036, frame)
            rod([i * 1.213, 25.3, z + 0.74], [i * 1.213, 26.173, z + 1.48], 0.036, frame)
          }
          box([i * 1.213, 25.3, 0], [0.105, 0.118, 10.789], 0x484e50, 1)
        }
      }
      for (let x of [-4.263, 4.263])
        for (let z of [-1.967, 1.967]) {
          cyl([x, 0.746, z], 0.036, 1.478, 0x414642, 1)
          k.lathe(
            [x, 1.334, z],
            [
              [0.036, -0.07],
              [0.057, -0.018],
              [0.111, 0.022],
              [0.113, 0.037],
              [0.072, 0.079],
            ],
            frame,
            1
          )
          k.ring([x, 0.119, z], 0.072, 0.007, steel, 1, dirZ)
          for (let s of [-1, 1]) k.cyl([x + s * 0.092, 0.116, z], 0.012, 0.019, steel, 1, X, 0.012, 6)
          k.shade([x, 0.0009, z], 0.213, 0.213, 0.12, 0.766, [-pi / 2, 0, 0], 1)
          cyl([x, 0.057, z], 0.116, 0.114, black, 1)
          ball([x, 1.496, z], [0.155, 0.154, 0.155], [0.81, 0.554, 0.286], 5)
          ring([x, 1.502, z], 0.156, 0.009, frame, 1, dirZ)
        }
      for (const z of [-4.282, 4.282]) {
        box([0, 0.005, z], [8.613, 0.011, 0.159], 0x3e423e, 20)
      }
      for (const x of [-4.271, 4.271]) box([x, 0.005, 0], [0.18, 0.011, 8.404], 0x464640, 20)
      break
    }
    case 'green':
      gardenBed(k, o.p[0] + o.p[2])
      break
    case 'bench':
      bench(k)
      break
    case 'stair-run': {
      // Local +Z follows the upward run, +X points towards the central void.
      railHardware(k)
      const rise = 2.04
      const railAt = (z: number) => 1.066 + ((rise + 0.11) * (z + 0.156)) / 5.624
      for (let i = 0; i <= 12; i++) {
        const t = 0.44 * i,
          floor = Math.min(12, i + 1) * 0.17
        // Base plates lie on the treads at +63 mm. The upper cut of
        // every baluster follows the sloped handrail, not the next tread.
        for (let j = 0; j < (i === 12 ? 1 : 3); j++) {
          const z = t + 0.063 + (j * 0.44) / 3
          const lo = floor + (j ? -0.004 : i < 12 ? 0.012 : -0.007),
            hi = railAt(z)
          const w = j ? 0.017 : 0.033
          box([-0.037, (lo + hi) / 2, z], [w, hi - lo, w], rail, 26)
        }
      }
      for (let x of [-0.037, -3.063]) {
        rod([x, 1.066, -0.156], [x, rise + 1.176, 5.468], 0.042, rail, 1, 0.042, 9)
      }
      rod([-0.037, 0.239, 0.063], [-0.037, rise + 0.239, 5.343], 0.023, 0x323739, 1)
      for (let i = 0; i <= 8; i++) box([i * 0.169, 0.54, -0.035], [0.032, 1.084, 0.032], rail, 1)
      box([0.678, 1.073, -0.038], [1.433, 0.071, 0.077], rail, 1)
      break
    }
    case 'stair-wall': {
      landingLight(k)
      text('0' + (5 + (((Number(tag) % 3) + 3) % 3)), [0, 1.824, 0.013], 1.176, 0.826, 0x233837, 24)
      break
    }
    case 'stair-lobby': {
      box([0, 2.979, -1.038], [1.48, 0.091, 0.528], frame, 1)
      for (const x of [-0.524, 0.524]) {
        rod([x, 3.019, -1.038], [x, 3.9, -1.038], 0.009, steel, 1)
        cyl([x, 3.876, -1.038], 0.044, 0.042, frame, 1)
      }
      box([1.475, 2.723, 0.06], [0.076, 0.284, 0.649], frame, 1)
      rect([1.514, 2.729, 0.06], 0.608, 0.237, [0.026, 0.419, 0.211], 5, [0, pi / 2, 0])
      text('EXIT', [1.518, 2.724, 0.06], 0.436, 0.177, ivory, 4, 'sans-serif', [0, pi / 2, 0])
      break
    }
  }
}
