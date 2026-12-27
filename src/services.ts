import { chock, cone, pier, roller, ductwork } from './parking'
import { panicDoor } from './doors'
import { circulation, cabinet, feedGauge, shutOff } from './machinery'
import { type Kit, pi, black, steel, gold, ivory, red, dirX, dirZ, X } from './workshop'
import type { Plan, V } from './plan'

const yellow = 0xf6c430
export function services(k: Kit, item: Plan['sets'][number]) {
  const { kind, size: s, tag } = item
  const { at, rect, cyl, box, rod, pipe, text } = k
  switch (kind) {
    case 'batten': {
      const len = 1.585
      box([0, 0.053, 0], [len, 0.1, 0.228], steel, 1)
      for (const a of [-1, 1]) {
        box([0.76 * a, -0.009, 0], [0.038, 0.09, 0.205], 0xc3bfa6, 1)
        rod([a * 0.596, 0.04, 0], [a * 0.596, 0.631, 0], 0.0091, black)
        box([0, -0.015, a * 0.096], [len, 0.057, 0.012], 0x675e4b, 1)
      }
      break
    }
    case 'pier':
      pier(k, tag)
      break
    case 'stop':
      chock(k)
      break
    case 'cone':
      cone(k)
      break
    case 'duct':
      ductwork(k, s)
      break
    case 'way': {
      box(X, [2.12, 0.423, 0.075], 0x0c4343)
      for (const a of [-1, 1]) {
        text(tag, [0, 0, 0.042 * a], 1.389, 0.349, ivory, 3, 'sans-serif', [0, a < 0 ? pi : 0, 0])
        rod([a * 0.9, 0.21, 0], [a * 0.9, 1.056, 0], 0.013, steel)
        box([0, 0.181 * a, 0], [2.07, 0.017, 0.083], ivory)
      }
      break
    }
    case 'shutter':
      roller(k)
      break
    case 'plaque': {
      const dark = tag === '!' ? 0x8b1a15 : tag === '05' ? 0x4c2820 : tag === 'FUN' ? 0xad272e : 0x1d4244
      box(X, [0.663 * s, 0.439 * s, 0.048], dark, 0)
      for (let i of [-1, 1]) {
        box([0, i * 0.19 * s, 0.028], [0.615 * s, 0.012, 0.01], 0xd0bd89, 14)
        for (let j of [-1, 1])
          cyl([j * 0.29 * s, i * 0.166 * s, 0.031], 0.012, 0.013, gold, 14, dirZ, 0.012, 7)
      }
      text(
        tag,
        [0, 0, 0.033],
        (tag === 'FUN' ? 0.533 : tag === '!' ? 0.18 : 0.451) * s,
        0.271 * s,
        ivory,
        3,
        tag === '05' ? 'serif' : 'sans-serif'
      )
      break
    }
    case 'elbows': {
      const [sx, sz, main, branch] = tag.split(',').map(Number)
      for (const [i, y] of [0.446, 1.255, 1.873, 2.206].entries()) {
        const r = [0.077, 0.14, 0.089, 0.051][i]
        const a = i === 1 && main ? 0.207 : r,
          b = i === 1 && branch ? 0.207 : r
        const tint = [0x554532, main ? 0x527168 : 0x914530, 0x988f7b, 0x605143][i]
        const curve: V[] = Array.from({ length: 11 }, (_, j) => [
          sx * (a + 0.104) * Math.cos((pi * j) / 20),
          y,
          sz * (b + 0.104) * Math.sin((pi * j) / 20),
        ])
        pipe(curve, Math.min(a, b) + 0.002, tint, 7, 18, 18)
        for (const end of [0, 1]) {
          const radius = end ? b : a,
            axis = end ? dirX : dirZ
          const p = curve[end ? 10 : 0],
            t = radius + 0.017
          cyl(p, t, 0.056, 0x5c4030, 7, axis, t, 20)
          for (const d of [-0.022, 0.022])
            cyl([p[0] + end * d, y, p[2] + (1 - end) * d], t + 0.006, 0.009, 0x906b4a, 7, axis, t + 0.006, 17)
          if (!end && a > b)
            cyl(
              [p[0], y, p[2] + sz * 0.058],
              sz > 0 ? b + 0.004 : a,
              0.117,
              tint,
              7,
              dirZ,
              sz > 0 ? a : b + 0.004,
              20
            )
        }
      }
      break
    }
    case 'pipes': {
      k.receive([0, 1.286, 0.00051], s - 0.02, 2.492, X, 43, 0.628, 0.609, 0.213)
      const half = s / 2,
        large = tag === 'main',
        a = large ? 0.207 : 0.14
      for (let i = 0; i < 4; i++) {
        const radius = [0.077, a, 0.089, 0.051][i]
        const y = [0.446, 1.255, 1.873, 2.206][i],
          z = radius + 0.104
        const coat = [0x554532, large ? 0x588475 : tag === 'feed' ? 0x9a442e : 0x985c3b, 0x9c947b, 0x615041][
          i
        ]
        cyl([0, y, z], radius, s, coat, 7, dirX, radius, 18)
        for (let x = -half + 0.319 + i * 0.22; x < half - 0.073; x += 3.23) {
          const t = i === 1 ? 0.041 : 0.016
          cyl([x, y, z], radius + t, 0.102, 0x482e20, 7, dirX, radius + t, 13)
          if (i !== 1) continue
          for (let a of [-1, 1])
            cyl([x + a * 0.043, y, z], radius + t + 0.012, 0.017, 0x886143, 7, dirX, radius + t + 0.012, 15)
          for (let j = 0; j < 7; j++) {
            const theta = (j * 2 * pi) / 7,
              r = radius + t - 0.018
            cyl(
              [x, y + r * Math.sin(theta), z + r * Math.cos(theta)],
              0.017,
              0.142,
              0x554238,
              1,
              dirX,
              0.017,
              6
            )
          }
          for (let d of [-0.204, -0.226])
            cyl([x + d, y, z], radius + 0.0017, 0.013, large ? ivory : yellow, 0, dirX, radius + 0.0017, 18)
        }
      }
      for (let support = -half + 1.04; support < half; support += 3.23) {
        const x = tag === 'feed' && Math.abs(support - 0.071) < 0.324 ? support + 0.517 : support
        box([x, 1.324, 0.062], [0.108, 2.44, 0.122], 0x514639, 7)
        for (let h of [0.302, 0.966, 1.702, 2.096]) box([x, h, 0.214], [0.064, 0.057, 0.422], steel, 7)
      }
      if (tag === 'feed') feedGauge(k)
      break
    }
    case 'overhead': {
      for (const z of [-0.873, -0.615, 0.53, 0.735]) {
        const r = z < -0.73 ? 0.106 : 0.071
        cyl([0, 0.037, z], r, s, z > 0.6 ? red : z > 0 ? steel : 0x655e4d, 7, dirX, r, 13)
      }
      for (let i = -s / 2 + 0.701; i < s / 2; i += 2.934) {
        box([i, -0.089, 0], [0.055, 0.031, 2.114], steel, 1)
        for (const sign of [-1, 1]) box([i, 0.12, sign], [0.033, 0.426, 0.033], black, 1)
      }
      for (let x = -s / 2; x < s / 2 - 3; x += 3.01) {
        for (let j = 0; j < 2; j++) {
          const z = 0.848 + j * 0.064
          pipe(
            [
              [x, 0.042, z],
              [x + 0.893, -0.162, z],
              [x + 1.725, -0.208 - j * 0.037, z],
              [x + 2.62, -0.103, z],
              [x + 3, 0.042, z],
            ],
            0.014,
            0x201d19,
            6,
            11,
            6
          )
        }
      }
      break
    }
    case 'pump':
      circulation(k)
      break
    case 'panel':
      cabinet(k)
      break
    case 'valve':
      shutOff(k)
      break
    case 'exitBox': {
      box(X, [0.883, 0.369, 0.139], black)
      for (const a of [-1, 1]) {
        at(X, a > 0 ? 0 : pi, () => {
          rect([0, 0, 0.071], 0.844, 0.322, [0.015, 0.583, 0.233], 5)
          text('EXIT', [0, 0, 0.076], 0.68, 0.226, [2.61, 2.86, 2.23], 4)
          box([0.319, 0.402, 0], [0.021, 0.483, 0.038], black, 1)
        })
      }
      break
    }
    case 'fire': {
      for (let a of [-1, 1]) {
        box([1.092 * s * a, 1.217, 0.042], [0.115, 2.437, 0.102], 0x6f554b, 1)
        box([1.035 * s * a, 1.176, -0.157], [0.042, 2.345, 0.339], black, 1)
      }
      box([0, 2.418, 0.042], [2.259 * s, 0.122, 0.102], 0x523835, 1)
      break
    }
    case 'endDoor':
      panicDoor(k, 2, '')
      break
    case 'redDoor':
      panicDoor(k, 1, String(100 + Math.floor(item.p[2])))
      break
  }
}
