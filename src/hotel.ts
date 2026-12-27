import { settee, breakfast } from './foyer'
import { buttons } from './lift'
import { foyerPot } from './garden'
import { roomLock, suitcase, pigeonholes } from './grand'
import { frontDesk, serviceBell } from './reservations'
import { sconce, tableLamp } from './lamps'
import { type Kit, pi, steel, gold, ink, wood, dirX, dirZ, X, up, black } from './workshop'
import type { Plan, V } from './plan'
import { LOBBY } from './annex'

const bronze = 0x946539,
  walnut = 0x61311c,
  teak = 0x925133
export function hotel(k: Kit, item: Plan['sets'][number]) {
  const { kind, size: s, tag } = item
  const { at, rect, bevel, cyl, ring, box, ball, rod, pipe, text } = k

  function frame(p: V, w: number, h: number, t: number, b: number, c: number, mat = 2) {
    const [x, y, z] = p
    for (const a of [-1, 1]) {
      box([x + a * (w - t) * 0.5, y, z], [t, h, b], c, mat)
      box([x, y + a * (h - t) * 0.5, z], [w - t * 2, t, b], c, mat)
    }
  }
  switch (kind) {
    case 'guestDoor': {
      box([0, 1.217, 0.041], [1.347, 2.434, 0.082], walnut, 2)
      box([0, 1.171, 0.087], [1.138, 2.342, 0.048], ink)
      box([0, 1.161, 0.111], [1.089, 2.301, 0.028], teak, 33)
      for (const [y, h] of [
        [0.513, 0.681],
        [1.623, 1.051],
      ]) {
        frame([0, y, 0.137], 0.792, h, 0.047, 0.029, walnut)
        frame([0, y, 0.154], 0.821, h + 0.017, 0.013, 0.016, teak)
        rect([0, y, 0.127], 0.737, h - 0.151, 0x814026, 2)
      }
      for (let j of [-1, 1]) {
        box([0.638 * j, 1.22, 0.094], [0.054, 2.442, 0.056], teak, 2)
        box([0.578 * j, 1.135, 0.112], [0.024, 2.27, 0.036], bronze, 14)
        box([0.661 * j, 0.146, 0.084], [0.142, 0.292, 0.116], walnut, 2)
      }
      for (let i = 0; i < 3; i++)
        box(
          [0, 2.427 + 0.039 * i, 0.092],
          [1.397 + i * 0.048, 0.04, 0.11 + 0.037 * i],
          i === 1 ? teak : walnut,
          2
        )
      box([0, 0.114, 0.137], [1.017, 0.17, 0.023], bronze, 14)
      roomLock(k, tag)
      break
    }
    case 'ceilingLamp': {
      cyl([0, -0.044, 0], 0.357, 0.083, walnut, 2, X, 0.389, 24)
      cyl([0, -0.13, 0], 0.31, 0.113, [0.893 * s, 0.591 * s, 0.325 * s], 5, X, 0.322, 32)
      cyl([0, -0.187, 0], 0.299, 0.037, [4.267 * s, 2.938 * s, 1.672 * s], 5, X, 0.285, 36)
      for (let y of [-0.207, -0.107]) ring([0, y, 0], 0.305, 0.019, bronze, 14, dirZ, 24)
      cyl([0, -0.237, 0], 0.04, 0.071, gold, 14)
      for (let a of [-1, 1]) box([0, -0.222, 0], [0.598, 0.011, 0.015], gold, 14, [0, a * pi * 0.25, 0])
      break
    }
    case 'sconce':
      sconce(k)
      break
    case 'transom': {
      frame([0, 1.049, 0], 2.12, 2.283, 0.11, 0.119, walnut)
      frame([0, 1.049, 0.054], 1.943, 2.106, 0.051, 0.103, gold, 14)
      for (const y of [0.56, 1.463]) box([0, y, 0.015], [1.891, 0.059, 0.124], walnut, 2)
      for (const x of [-0.49, 0, 0.49]) box([x, 1.064, 0.021], [0.042, 2.14, 0.129], walnut, 2)
      for (let i = 0; i < 3; i++) {
        box(
          [0, -0.128 - i * 0.082, 0.077],
          [2.264 + i * 0.067, 0.082, 0.48 - i * 0.083],
          i === 1 ? bronze : walnut,
          i === 1 ? 14 : 2
        )
      }
      break
    }
    case 'post': {
      for (const y of [0, 0.215, 0.286, 1.15, 3.21, s - 0.28, s - 0.169]) {
        const w = y === 0 || y === 3.21 || y > s - 0.3 ? 0.978 : 0.86
        box(
          [0, y + 0.057, 0],
          [w, y === 0 ? 0.26 : 0.113, w],
          y === 1.15 || y === 0.215 || y === 3.21 ? bronze : teak,
          2
        )
      }
      for (let j = 0; j < 4; j++)
        at(X, (j * pi) / 2, () => {
          frame([0, 2.183, 0.399], 0.612, 1.815, 0.046, 0.055, wood)
          frame([0, 4.997, 0.399], 0.612, 3.043, 0.046, 0.055, wood)
        })
      break
    }
    case 'deskLamp': {
      // Opal panes seated inside the brass retaining lip. Each back
      // plate bolts directly to the wall at x = 21.12.
      bevel([0, 0.072, 0], [0.632, 0.129, 0.739], 0x583c27, 14, 0.019)
      bevel([0, 0.153, 0], [0.538, 0.049, 0.662], bronze, 14, 0.012)
      for (const a of [-1, 1]) {
        box([0.29 * a, 0.009, 0], [0.022, 0.045, 0.682], bronze, 14)
        box([0, 0.008, 0.333 * a], [0.564, 0.043, 0.025], bronze, 14)
        for (const z of [-0.204, 0.204]) box([0.303 * a, 0.061, z], [0.037, 0.117, 0.034], gold, 14)
        rod([a * 0.127, 0.173, -0.112], [a * 0.127, 0.288, -0.112], 0.013, bronze, 14)
      }
      box([0, 0.041, 0.366], [0.616, 0.023, 0.017], gold, 14)
      bevel([0, 0.355, -0.886], [0.217, 0.562, 0.074], walnut, 33, 0.015)
      box([0, 0.282, -0.48], [0.046, 0.047, 0.756], bronze, 14)
      box([0, 0.282, -0.114], [0.287, 0.048, 0.048], bronze, 14)
      rod([0, 0.598, -0.867], [0, 0.291, -0.219], 0.018, bronze, 14)
      cyl([0, 0.557, -0.842], 0.042, 0.045, bronze, 14, dirZ)
      break
    }
    case 'chandelier': {
      cyl([0, (s - 3.98) / 2, 0], 0.032, s - 3.98, bronze, 14)
      for (let i = 0; i < 12; i++) {
        const y = 0.98 + i * 0.147
        ring([0, y, 0], 0.067, 0.019, bronze, 14, i % 2 ? [0, pi / 2, 0] : X, 13, 5)
      }
      cyl([0, 0.288, 0], 0.443, 0.229, [1.871, 1.143, 0.49], 5, X, 0.397, 30)
      ball([0, 0.094, 0], [0.427, 0.228, 0.427], bronze, 14)
      ball([0, -0.074, 0], [0.077, 0.16, 0.077], gold, 14)
      for (const [r, y] of [
        [0.479, 0.395],
        [0.452, 0.234],
        [0.331, 0.183],
        [1.344, 0.158],
        [1.342, 0.018],
      ]) {
        ring([0, y, 0], r, 0.032, bronze, 14, dirZ, 49, 9)
      }
      for (let i = 0; i < 10; i++)
        at(X, i * pi * 0.2, () => {
          pipe(
            [
              [0, 0.24, 0.37],
              [0, 0.024, 0.631],
              [0, -0.15, 0.856],
              [0, -0.149, 1.14],
              [0, -0.019, 1.376],
              [0, 0.14, 1.377],
            ],
            0.031,
            gold,
            14
          )
          cyl([0, 0.149, 1.377], 0.157, 0.281, [2.861, 1.78, 0.83], 5, X, 0.202, 19)
          for (const [r, y] of [
            [0.207, 0.014],
            [0.169, 0.295],
          ])
            ring([0, y, 1.377], r, 0.012, bronze, 14, dirZ, 18, 6)
          ball([0, -0.114, 1.355], [0.052, 0.128, 0.052], gold, 14)
          for (let j = 0; j < 5; j++) {
            const theta = (j * 2 * pi) / 50,
              r = 1.342,
              h = 0.173 + 0.128 * Math.sin((pi * j) / 5)
            const x = Math.sin(theta) * r,
              z = Math.cos(theta) * r
            cyl([x, -h / 2, z], 0.022, h, 0xc2bb8a, 1, X, 0.018, 6)
            cyl([x, -h - 0.049, z], 0.043, 0.091, 0xeaddb2, 1, X, 0.006, 6)
          }
          if (i % 2 === 0)
            pipe(
              [
                [0, 0.13, 1.34],
                [0, 0.484, 0.77],
                [0, 1.06, 0.047],
              ],
              0.017,
              bronze,
              14,
              13,
              7
            )
        })
      break
    }
    case 'reception': {
      bevel([0, 1.067, 0], [5.91, 0.092, 0.938], teak, 2, 0.016)
      for (let x = -2.193; x < 2.26; x += 1.102) frame([x, 0.544, 0.397], 1.064, 0.762, 0.049, 0.048, teak)
      for (let y of [0.114, 0.95]) box([0, y, 0.409], [5.713, 0.046, 0.055], bronze, 14)
      pigeonholes(k)
      // A roll-top cashier partition in the left bay. Its return stands
      // behind the lamp and the book, leaving the bell bay open.
      at([2.519, 1.04, -0.96], pi / 2, () => {
        bevel([0, 0.531, 0], [1.487, 1.078, 0.079], walnut, 33, 0.009)
        for (const s of [-1, 1]) {
          frame([0, 0.566, s * 0.043], 1.372, 0.877, 0.041, 0.042, teak, 2)
          frame([0, 0.566, s * 0.063], 1.248, 0.743, 0.014, 0.012, bronze, 14)
        }
        bevel([0, 1.073, 0], [1.48, 0.051, 0.122], teak, 2, 0.007)
        bevel([0, 0.067, 0], [1.437, 0.151, 0.108], teak, 2, 0.009)
      })
      at([1.891, 1.113, -0.288], 0, () => {
        bevel([0, 0.483, 0], [2.153, 0.966, 0.069], walnut, 33, 0.013)
        bevel([0, 0.492, 0.035], [1.996, 0.775, 0.018], 0x3b2016, 2, 0.008)
        for (let i = -32; i <= 32; i++) {
          const x = i * 0.029
          bevel([x, 0.499, 0.054], [0.026, 0.744, 0.026], i % 5 ? 0x683822 : 0x733c23, 33, 0.006)
        }
        frame([0, 0.493, 0.067], 2.032, 0.784, 0.034, 0.046, teak)
        frame([0, 0.493, 0.089], 2.061, 0.823, 0.008, 0.011, bronze, 14)
        for (let s of [-1, 1]) {
          bevel([1.023 * s, 0.504, 0.019], [0.104, 1.022, 0.157], walnut, 33, 0.006)
          bevel([1.023 * s, 0.131, 0.019], [0.109, 0.223, 0.165], teak, 33, 0.004)
          bevel([1.023 * s, 0.974, 0.019], [0.109, 0.071, 0.165], bronze, 14, 0.004)
        }
        bevel([0, 1.003, 0.018], [2.217, 0.067, 0.211], teak, 2, 0.011)
        bevel([0, 0.083, 0.026], [2.18, 0.168, 0.144], walnut, 2, 0.012)
        bevel([-0.117, 0.491, 0.074], [0.716, 0.201, 0.031], bronze, 14, 0.012)
        bevel([-0.117, 0.491, 0.088], [0.678, 0.163, 0.011], 0x2f2420, 6, 0.006)
        text('CASHIER', [-0.117, 0.49, 0.096], 0.526, 0.083, 0xddbd78, 3, 'serif')
        for (let j of [-1, 1]) ball([-0.117 + j * 0.32, 0.49, 0.096], [0.007, 0.007, 0.005], gold, 14)
      })
      box([0, 5.258, -2.284], [4.251, 1.311, 0.069], walnut, 2)
      frame([0, 5.258, -2.227], 4.196, 1.264, 0.043, 0.069, gold, 14)
      text('GRAND', [0, 5.385, -2.229], 2.943, 0.641, 0xffde97, 3, 'serif')
      text('★   ★   ★   ★   ★', [0, 4.913, -2.224], 1.864, 0.186, gold, 3, 'serif')
      box([0, 0.658, 0.454], [1.814, 0.374, 0.049], 0x482a1a, 2)
      frame([0, 0.658, 0.481], 1.773, 0.332, 0.016, 0.017, bronze, 14)
      text('R E C E P T I O N', [0, 0.659, 0.494], 1.476, 0.19, 0xe5bf83, 3, 'serif')
      frontDesk(k)
      for (const a of [-1, 1]) {
        at([a * 2.363, 1.113, 0], 0, () => tableLamp(k, true))
      }
      break
    }
    case 'bell':
      serviceBell(k)
      break
    case 'pot':
      foyerPot(k, item.p[2])
      break
    case 'waiting':
      settee(k)
      break
    case 'room-tray':
      breakfast(k)
      break
    case 'staff-leaf': {
      // Lift-up writing leaf with a separate half-height staff gate.
      bevel([0.006, 1.084, 0], [0.868, 0.058, 0.462], teak, 2, 0.008)
      box([0, 1.054, 0.219], [0.855, 0.02, 0.022], bronze, 14)
      for (const s of [-1, 1]) {
        bevel([s * 0.403, 0.528, 0], [0.058, 1.056, 0.467], walnut, 33, 0.007)
        box([s * 0.402, 1.023, 0], [0.087, 0.041, 0.474], teak, 2)
        box([s * 0.402, 0.092, 0], [0.066, 0.092, 0.474], teak, 2)
        for (const q of [-1, 1]) cyl([s * 0.402, 0.49 + q * 0.321, 0.242], 0.007, 0.012, bronze, 14, dirZ)
        at([0.435, 1.115, s * 0.143], 0, () => {
          box([0, 0, 0], [0.123, 0.004, 0.062], bronze, 14)
          cyl([0, 0.004, 0], 0.009, 0.072, gold, 14, dirZ)
          for (const a of [-1, 1])
            for (const b of [-1, 1]) cyl([a * 0.043, 0.003, b * 0.017], 0.004, 0.004, gold, 14)
        })
      }
      at([0, 0.547, 0.159], 0, () => {
        bevel(X, [0.72, 0.833, 0.047], walnut, 33, 0.009)
        frame([0, 0, 0.03], 0.644, 0.757, 0.041, 0.022, teak)
        frame([0, 0, 0.04], 0.578, 0.686, 0.009, 0.01, bronze, 14)
        for (const s of [-1, 1]) {
          box([0.37, 0.29 * s, 0.054], [0.117, 0.073, 0.007], bronze, 14)
          cyl([0.367, 0.29 * s, 0.061], 0.011, 0.091, gold, 14)
        }
        box([-0.334, 0.326, 0.067], [0.174, 0.047, 0.019], bronze, 14)
        cyl([-0.33, 0.326, 0.081], 0.009, 0.176, gold, 14, dirX)
        cyl([-0.291, 0.326, 0.103], 0.011, 0.035, gold, 14, dirZ)
      })
      break
    }
    case 'porter-cart': {
      // Brass hotel luggage dolly. The two cases are seated on felt and
      // aligned with the dolly, with clearance to both side hoops.
      k.receive([0, 0.00063, 0], 1.735, 1.192, up, 96, 0.886, 0.537, 0.134)
      k.shade([0, 0.0019, 0], 1.04, 0.528, 0.16, 0.407, up, 0.142)
      bevel([0, 0.186, 0], [1.124, 0.062, 0.638], black, 6, 0.026)
      bevel([0, 0.205, 0], [1.097, 0.04, 0.624], bronze, 14, 0.017)
      bevel([0, 0.224, 0], [1.068, 0.013, 0.602], 0x4c4335, 8, 0.006)
      for (const a of [-1, 1]) {
        const x = 0.481 * a
        for (const s of [-1, 1]) {
          const z = s * 0.236
          at([a * 0.434, 0.056, z], a < 0 ? 0.138 * s : 0, () => {
            cyl(X, 0.056, 0.046, black, 6, dirZ, 0.056, 17)
            cyl(X, 0.03, 0.052, steel, 1, dirZ, 0.029, 13)
            for (const b of [-1, 1]) box([0, 0.042, b * 0.03], [0.029, 0.087, 0.008], bronze, 14)
            cyl([0, 0.093, 0], 0.041, 0.024, steel, 1)
          })
          cyl([x, 0.281, z], 0.031, 0.106, bronze, 14)
          cyl([x, 0.777, z], 0.019, 0.956, 0xb68946, 14)
          cyl([x, 1.23, z], 0.026, 0.069, bronze, 14)
          pipe(
            [
              [x, 1.256, z],
              [x, 1.392, z],
              [a * 0.441, 1.471, z],
              [a * 0.352, 1.519, z],
              [a * 0.282, 1.519, z],
            ],
            0.019,
            0xb98a43,
            14,
            12,
            8
          )
          ball([x, 0.311, z], [0.037, 0.026, 0.037], gold, 14)
        }
        for (const y of [0.384, 1.182, 1.359]) cyl([x, y, 0], 0.016, 0.471, bronze, 14, dirZ)
        cyl([0, 1.519, 0.236 * a], 0.019, 0.576, bronze, 14, dirX)
        cyl([0.258 * a, 1.519, 0], 0.015, 0.47, bronze, 14, dirZ)
      }
      cyl([0, 1.517, 0], 0.022, 0.487, bronze, 14, dirZ)
      ball([0, 1.559, 0], [0.033, 0.046, 0.033], gold, 14)
      at([-0.067, 0.2305, 0.131], 0.027, () => suitcase(k, 0))
      at([0.106, 0.2305, -0.121], -0.029, () => suitcase(k, 1))
      break
    }
    case 'case':
      suitcase(k, item.p[2] > 35 ? 2 : item.p[0] < 30.7 ? 1 : 0)
      break
    case 'car': {
      const lobby = Math.abs(item.p[2] - LOBBY) < 0.5
      for (const a of [-1, 1]) {
        box([0.94 * a, 1.226, 0.026], [0.175, 2.45, 0.213], walnut, 2)
        box([0.864 * a, 1.174, -0.114], [0.073, 2.355, 0.388], bronze, 14)
        box([1.02 * a, 1.214, 0.125], [0.039, 2.432, 0.06], gold, 14)
        box([1.328 * a, 1.15, -1.669], [0.063, 1.415, 2.66], walnut, 2)
        cyl([1.233 * a, 0.975, -1.664], 0.034, 2.46, gold, 14, dirZ)
        for (let z of [-0.566, -1.61, -2.778])
          rod([1.23 * a, 0.975, z], [1.352 * a, 0.975, z], 0.024, bronze, 14)
        for (let z = -2.692; z < -0.41; z += 0.675)
          box([1.294 * a, 1.184, z], [0.013, 1.533, 0.014], gold, 14)
        box([a * 1.288, 1.884, -1.667], [2.592, 0.046, 0.038], bronze, 14, [0, pi / 2, 0])
      }
      box([0, 2.408, 0.06], [2.093, 0.166, 0.165], walnut, 2)
      buttons(k, lobby)
      box([0, 1.188, -2.992], [2.638, 1.548, 0.033], walnut, 2)
      box([0, 1.162, -2.96], [2.34, 1.348, 0.046], 0x45312b, 2)
      frame([0, 1.164, -2.92], 2.298, 1.278, 0.036, 0.033, bronze, 14)
      text('GRAND', [0, 1.536, -2.924], 1.288, 0.264, gold, 3, 'serif')
      text('★  ★  ★  ★  ★', [0, 1.263, -2.924], 0.949, 0.097, bronze)
      cyl([0, 0.976, -2.844], 0.034, 2.438, bronze, 14, dirX)
      for (const x of [-0.743, 0, 0.743]) box([x, 2.491, -1.682], [0.031, 0.045, 1.312], steel, 1)
      break
    }
    case 'lantern': {
      box([0, 0, 0.107], [0.315, 0.711, 0.209], 0x493926, 14)
      cyl([0, 0, 0.25], 0.143, 0.572, [3.69, 1.591, 0.403], 5, X, 0.153, 21)
      for (const y of [-0.27, -0.147, 0.012, 0.161, 0.268])
        ring([0, y, 0.245], 0.162, 0.014, bronze, 14, dirZ, 21, 7)
      for (const x of [-0.123, 0.123]) box([x, 0, 0.366], [0.025, 0.612, 0.025], bronze, 14)
      break
    }
  }
}
