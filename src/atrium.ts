import * as T from 'three'
import { type Kit, pi, black, steel, gold, ink, ivory, wood, red, dirX, dirZ, X, seeded } from './workshop'
import type { Plan, V } from './plan'

const tau = 2 * pi
const cap = 0x92968e,
  frame = 0x3f4846,
  brass = 0xb68953,
  rail = 0x1d3a3b
export function atrium(k: Kit, o: Plan['sets'][number]) {
  const { kind, size: s, tag } = o
  const { at, rect, bevel, cyl, ring, box, ball, rod, pipe, text } = k
  const rand = seeded(Math.floor(o.p[0] * 247 + o.p[1] * 18364 + o.p[2] * 481))
  switch (kind) {
    case 'passDoor': {
      for (const a of [-1, 1]) {
        box([0.932 * a, 1.267, 0.021], [0.099, 2.535, 0.096], wood, 2)
        box([0.909 * a, 1.212, -0.159], [0.082, 2.424, 0.371], brass, 14)
      }
      box([0, 2.491, 0.026], [2.083, 0.113, 0.134], wood, 2)
      box([0, 2.651, 0.053], [0.916, 0.295, 0.129], 0x323023, 14)
      text(tag, [0, 2.652, 0.121], 0.647, 0.198, 0xffdc9b, 4, 'serif')
      break
    }
    case 'motel': {
      const [floor, face, col] = tag.split('-').map(Number)
      const low = floor < 2
      const color = rand() < 0.81 ? 0x353f44 : 0x777d75
      box([0, -0.883, 0.091], [1.948, 0.096, 0.281], cap, 1)
      for (const a of [-1, 1]) {
        box([a * 0.878, 0, 0.073], [0.079, 1.76, 0.145], color, 1)
        box([0, a * 0.841, 0.078], [1.73, 0.064, 0.143], frame, 1)
      }
      if (!s) {
        rect([0, 0, 0.046], 1.72, 1.67, rand() < 0.54 ? 0x15202b : 0x314554, 1)
        if (rand() < 0.43) {
          const dark = rand() > 0.74 ? 0x727b78 : 0x495151
          box([-0.44, 0.036, 0.059], [0.78, 1.449, 0.019], dark, 19)
        }
      } else {
        // Thin timber blinds, some drawn, some left open.
        const open = tag === '3-2-1' || tag === '2-2-1' ? 0.065 : rand()
        const n = 2 + Math.floor(open * 11)
        for (let i = 0; i < n; i++)
          box([0, 0.772 - i * 0.121, 0.083], [1.678, 0.046, 0.047], frame, 1, [-0.69, 0, 0])
        if (open < 0.3 || tag === '3-2-1') {
          rect([-0.603, 0, 0.063], 0.443, 1.611, 0x847467, 8)
          rect([0.626, 0, 0.063], 0.392, 1.611, 0x847467, 8)
        }
      }
      box([0, 0.0, 0.105], [0.055, 1.655, 0.087], frame, 1)
      if (low || col % 2 === 0) box([0, 0.411, 0.121], [1.686, 0.047, 0.087], color, 1)
      if (low) {
        box([0.071, -0.011, 0.126], [0.089, 0.036, 0.092], cap, 1)
        for (let y of [-0.811, 0.787]) box([0, y, 0.151], [1.762, 0.007, 0.03], steel, 1)
      }
      break
    }
    case 'sill': {
      box([0, 0.19, 0.085], [s, 0.136, 0.183], 0x92938c, 1)
      box([0, 0.086, 0.064], [s, 0.061, 0.136], 0x413f38, 1)
      for (let x of [-s * 0.45, s * 0.45]) {
        cyl([x, 1.605, 0.131], 0.064, 3.21, 0x483f34, 7, X, 0.064, 10)
        cyl([x, 0.795, 0.131], 0.082, 0.083, steel, 1, X, 0.082, 10)
      }
      break
    }
    case 'hotel-seal': {
      box([0, 0, 0.061], [1.386, 0.742, 0.112], 0x282d2c, 1)
      for (const a of [-1, 1]) box([0, 0.326 * a, 0.119], [1.32, 0.021, 0.024], brass, 14)
      text('188', [0, 0.036, 0.128], 1.177, 0.552, 0xf4e5ba, 3, 'serif')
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
          cyl([x, 0.057, z], 0.116, 0.114, black, 1)
          ball([x, 1.496, z], [0.155, 0.154, 0.155], [1.54, 1.226, 0.773], 5)
          ring([x, 1.502, z], 0.156, 0.007, frame, 1, dirZ)
        }
      for (const z of [-4.282, 4.282]) {
        box([0, 0.005, z], [8.613, 0.011, 0.159], 0x3e423e, 20)
        for (const x of [-4.271, 4.271]) box([x, 0.005, 0], [0.18, 0.01, 8.633], 0x464640, 20)
      }
      break
    }
    case 'green': {
      box([0, 0.026, 0], [1.518, 0.059, 1.518], 0x2b261e, 0)
      for (let i = 0; i < 4; i++)
        at(X, i * pi * 0.5, () => box([0, 0.074, 0.725], [1.558, 0.192, 0.109], 0x9f9d8a, 1))
      for (let j = 0; j < 42; j++) {
        const angle = j * 2.391
        const r = rand() * 0.631
        at([r * Math.sin(angle), 0.066, r * Math.cos(angle)], angle, () => {
          const h = 0.18 + rand() * 0.531
          rod(X, [0, h * 0.81, r * 0.38], 0.007, 0x203420)
          for (let i = 0; i < 3; i++) {
            const a = rand() * tau
            ball(
              [Math.cos(a) * 0.107, h * (0.56 + 0.21 * i), Math.sin(a) * 0.106 + r * 0.19],
              [0.061, 0.213, 0.027],
              rand() > 0.22 ? 0x365439 : 0x596f35,
              0,
              [a, Math.cos(a), a * 0.41],
              6
            )
          }
        })
      }
      break
    }
    case 'bench': {
      for (let x of [-0.796, 0.796]) {
        box([x, 0.164, 0.0], [0.066, 0.303, 0.449], 0x363637, 1)
        box([x, 0.413, -0.196], [0.053, 0.724, 0.066], 0x3d4040, 1)
      }
      for (let i = 0; i < 5; i++) box([0, 0.107, i * 0.097 - 0.188], [2.197, 0.053, 0.084], wood, 2)
      for (let i = 0; i < 4; i++) box([0, 0.368 + i * 0.107, -0.166], [2.197, 0.093, 0.042], wood, 2)
      break
    }
    case 'stair-run': {
      // Local +Z follows the upward run, +X points towards the central void.
      const rise = 2.04
      for (let i = 0; i <= 12; i++) {
        const z = i * 0.44,
          y = i * 0.17
        const x = -0.031
        box([x, y + 0.536, z], [0.033, 1.106, 0.033], rail, 1)
        if (i < 12)
          for (let j = 1; j < 3; j++) box([x, y + 0.619, z + 0.147 * j], [0.017, 0.976, 0.017], rail, 1)
      }
      for (let x of [-0.037, -3.063]) {
        rod([x, 1.066, -0.156], [x, rise + 1.176, 5.468], 0.042, rail, 1, 0.042, 9)
      }
      rod([-0.037, 0.218, 0], [-0.037, rise + 0.218, 5.28], 0.023, 0x323739, 1)
      for (let i of [1, 4, 7, 10]) {
        box([-3.106, 1.067 + i * 0.17, i * 0.44], [0.279, 0.042, 0.043], frame, 1)
      }
      for (let i = 0; i <= 8; i++) box([i * 0.169, 0.54, -0.035], [0.032, 1.084, 0.032], rail, 1)
      box([0.678, 1.073, -0.038], [1.433, 0.071, 0.077], rail, 1)
      break
    }
    case 'stair-wall': {
      box([0, 2.865, 0.051], [1.736, 0.347, 0.13], steel, 1)
      for (const a of [-1, 1]) box([0.813 * a, 2.921, 0.122], [0.077, 0.329, 0.174], frame, 1)
      box([0, 2.902, 0.141], [1.619, 0.012, 0.06], frame, 1)
      text('05', [0, 1.824, 0.013], 1.176, 0.826, 0x233837, 24)
      box([1.199, 1.292, 0.053], [0.19, 0.289, 0.081], red, 1)
      rect([1.201, 1.331, 0.096], 0.125, 0.088, ivory)
      for (let i = 0; i < 2; i++) cyl([1.176 + i * 0.056, 2.82, 0.038], 0.014, 2.743, frame, 1, X, 0.014, 8)
      break
    }
    case 'stair-lobby': {
      box([0, 2.979, -1.038], [1.48, 0.091, 0.528], frame, 1)
      box([1.023, 2.669, 0.044], [0.062, 0.286, 0.623], black, 1)
      rect([1.078, 2.664, 0.044], 0.586, 0.239, [0.026, 0.626, 0.317], 5, [0, pi / 2, 0])
      text('OUT', [1.083, 2.663, 0.04], 0.48, 0.171, ivory, 4, 'sans-serif', [0, pi / 2, 0])
      break
    }
  }
}
