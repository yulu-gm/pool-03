import { panicDoor } from './doors'
import { editSuite, chute } from './dubbing'
import { cassette, cartons, securityCamera, fixedCamera, endTitle } from './records'
import { tableLamp } from './lamps'
import { shelving } from './bindery'
import { receiver } from './analogue'
import { disconnect, spool } from './disconnect'
import { type Kit, pi, black, steel, gold, ink, ivory, dirX, dirZ } from './workshop'
import type { Plan, V } from './plan'
const oak = 0x875533,
  edge = 0xb88951,
  walnut = 0x5f3821,
  coal = 0x151b1c,
  paper = 0xd8ca9f
const green: V = [0.183, 2.63, 1.81]
export function storage(k: Kit, item: Plan['sets'][number]) {
  const { kind, p, size: s, tag } = item
  const { box, at, rod, bevel, cyl, text, pipe } = k
  switch (kind) {
    case 'spool':
      spool(k)
      break
    case 'guide-lamp': {
      bevel([0, 0, 0.023], [0.421, 0.193, 0.047], 0x232727, 6, 0.009)
      box([0, 0, 0.049], [0.386, 0.154, 0.012], 0x16574a, 5)
      text(tag, [0, 0.012, 0.061], 0.24, 0.164, green, 4)
      for (const sign of [-1, 1]) cyl([0.168 * sign, 0, 0.062], 0.007, 0.013, ink, 1, dirZ, 0.007, 6)
      break
    }
    case 'greenExit': {
      box([0, 0, 0.071], [0.916, 0.312, 0.168], 0x453b2b, 7)
      box([0, 0, 0.158], [0.842, 0.267, 0.04], tag === 'EXIT' ? 0x9d2215 : 0x18584a, 5)
      text(tag, [0, 0, 0.184], 0.617, 0.223, [1.23, 1.147, 0.73], 4)
      break
    }
    case 'dark-sign': {
      text('06', [0, 0, 0.012], 1.214, 0.69, 0xe0d5b7, 24)
      break
    }
    case 'breaker':
      disconnect(k)
      break
    case 'wire-run': {
      const a = s / 2
      for (let i = 0; i < 4; i++) {
        const z = -1.234 + i * 0.189,
          y = i % 2 ? -0.13 : 0
        cyl([0, y, z], i === 2 ? 0.067 : 0.051, s, i === 2 ? 0x672912 : 0x2b3334, 7, dirX)
        for (let x = -a + 0.1; x < a; x += 2.39) {
          cyl([x, y, z], 0.075, 0.063, 0x655643, 7, dirX)
          if (y === 0) box([x, -0.132, z], [0.052, 0.128, 0.077], 0x4b4539, 7)
        }
        for (const d of [-1, 1]) {
          cyl([d * (a - 0.011), y, z], 0.089, 0.024, 0x423e35, 7, dirX, 0.089, 16)
          cyl([d * (a - 0.034), y, z], 0.074, 0.029, 0x756a58, 7, dirX, 0.074, 16)
        }
      }
      for (let x = -a + 0.1; x < a; x += 2.39) {
        box([x, -0.224, -0.97], [0.073, 0.058, 0.895], black, 1)
        for (const t of [-1.378, -0.557]) {
          rod([x, -0.284, t], [x, 0.31, t], 0.011, steel, 1)
          cyl([x, -0.263, t], 0.021, 0.022, 0x695f4a, 1, [0, 0, 0], 0.021, 6)
          cyl([x, 0.289, t], 0.035, 0.041, 0x4c4b44, 7, [0, 0, 0], 0.038, 10)
        }
        if (x < 9 && x > -9 && (p[2] > -34 || x < -6.792 || x > -0.224))
          pipe(
            [
              [x + 0.073, -0.043, -1.224],
              [x + 0.161, -0.295, -0.961],
              [x + 0.955, -0.413, -0.85],
              [x + 1.943, -0.274, -0.88],
              [x + 2.293, -0.153, -1.056],
            ],
            0.022,
            ink,
            6,
            9,
            6
          )
      }
      break
    }
    case 'archive-door': {
      box([0, 2.465, 0], [3.477, 0.175, 0.155], walnut, 2)
      for (const a of [-1, 1]) {
        box([a * 1.641, 1.222, 0], [0.116, 2.444, 0.101], oak, 2)
        box([a * 1.631, 1.211, -0.155], [0.115, 2.422, 0.329], walnut, 2)
        box([a * 1.655, 1.231, -0.303], [0.151, 2.461, 0.126], edge, 2)
      }
      for (const side of [-1, 1])
        rod([side * 0.803, 2.412, 1.046], [side * 0.803, 2.926, 1.046], 0.014, gold, 14)
      bevel([0, 2.305, 1.046], [1.985, 0.284, 0.113], walnut, 2, 0.016)
      box([0, 2.306, 1.107], [1.927, 0.249, 0.014], 0x30231e, 26)
      for (const a of [-1, 1]) {
        box([0, 2.305 + a * 0.119, 1.116], [1.933, 0.011, 0.009], gold, 14)
        box([a * 0.957, 2.305, 1.116], [0.011, 0.238, 0.009], gold, 14)
      }
      text('ARCHIVE', [0, 2.304, 1.117], 1.59, 0.183, [1.936, 1.182, 0.657], 4, 'serif')
      break
    }
    case 'light-pan': {
      for (const a of [-1, 1]) {
        box([0.175 * a, 0.007, 0], [0.025, 0.029, 1.54], 0xaaa9a2, 1)
        box([0, 0.007, a * 0.774], [0.398, 0.035, 0.023], 0xbebfb1)
      }
      for (let i = -6; i <= 6; i++) box([0, -0.004, i * 0.11], [0.343, 0.017, 0.006], 0x696859, 1)
      break
    }
    case 'stack':
      shelving(k, s, tag)
      break
    case 'fixed-camera':
      fixedCamera(k, tag)
      break
    case 'cam':
      securityCamera(k, p[2] < -50 ? item.r : item.r - pi, p[2] < -50 ? '07' : '08')
      break
    case 'return-air': {
      box([0, 0, 0], [1.046, 0.034, 0.583], 0x3a3a36)
      for (let i = -6; i <= 6; i++)
        box([0, -0.018, i * 0.041], [1.031, 0.022, 0.027], 0x888477, 1, [0.489, 0, 0])
      for (let s of [-1, 1]) {
        box([0, -0.011, s * 0.298], [1.087, 0.028, 0.028], paper)
        box([s * 0.536, -0.011, 0], [0.029, 0.028, 0.591], paper)
      }
      break
    }
    case 'archive-box':
      cartons(k, p[0])
      break
    case 'the-end': {
      box([0, 3.42, 0.087], [4.925, 0.114, 0.709], walnut, 2)
      box([0, 3.386, 0.461], [4.889, 0.133, 0.035], oak, 2)
      endTitle(k)
      for (let x of [-2.662, 2.662]) {
        box([x, 1.811, 0], [0.113, 3.622, 0.298], oak, 2)
        box([x, 1.81, 0.164], [0.029, 3.62, 0.036], edge, 2)
      }
      break
    }
    case 'vhs-counter': {
      k.receive([0, 0.96882, 0], 5.078, 1.309, undefined, 215, 0.91, 0.619)
      box([0, 0.925, 0], [5.081, 0.087, 1.311], edge, 2)
      box([0, 0.846, 0.632], [5.026, 0.061, 0.041], walnut, 2)
      for (let i = -15; i <= 15; i++) box([i * 0.159, 0.421, 0.633], [0.116, 0.791, 0.064], oak, 2)
      box([0, 0.573, 0.696], [1.787, 0.368, 0.071], coal, 1)
      chute(k)
      text('RETURNS', [0, 0.573, 0.735], 1.507, 0.197, ivory, 3, 'serif')
      for (const a of [-1, 1]) {
        const n = a > 0 ? 2 : 6
        for (let j = 0; j < n; j++)
          at(
            [a * ((a > 0 ? 1.476 : 0.883) + j * 0.004), 0.981 + j * 0.0245, a > 0 ? -0.081 : 0.263],
            a * 0.067 * j,
            () => cassette(k, 3 + j + (a > 0 ? 0 : 4), j === n - 1)
          )
        at([a * (a > 0 ? 0.747 : 1.276), 0.981, a > 0 ? 0.212 : 0.379], a * -0.417, () =>
          cassette(k, a > 0 ? 6 : 0, true)
        )
        at([a * 1.933, 0.9685, 0], 0, () => tableLamp(k))
      }
      break
    }
    case 'editing': {
      editSuite(k, p[0], p[2])
      break
    }
    case 'deadEnd':
      panicDoor(k, 2, '', true)
      break
    case 'master':
      receiver(k)
      break
  }
}
