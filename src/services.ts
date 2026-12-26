import { type Kit, pi, black, steel, gold, ink, ivory, wood, red, dirX, dirZ, X } from './workshop'
import type { Plan } from './plan'

const green = 0x387367,
  yellow = 0xf6c430
export function services(k: Kit, item: Plan['sets'][number]) {
  const { kind, size: s, tag } = item
  const { at, rect, bevel, cyl, ring, box, ball, rod, pipe, text } = k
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
    case 'pier': {
      for (let j = 0; j < 4; j++)
        at(X, (j * pi) / 2, () => {
          const z = j % 2 ? 0.389 : 0.406
          text(tag, [0, 1.91, z], 0.644, 0.433, 0x153438, 24)
          text('B1', [0, 2.263, z], 0.316, 0.199, 0x203233, 24)
          for (const s of [-1, 1]) {
            box([0.346 * s, 0.361, z], [0.078, 0.722, 0.031], black, 6)
            for (let i = 0; i < 3; i++)
              box([0.346 * s, 0.156 + i * 0.207, z + 0.017], [0.071, 0.078, 0.008], yellow)
          }
        })
      break
    }
    case 'stop': {
      box([0, 0.064, 0], [1.68, 0.128, 0.236], black, 6)
      for (const i of [-0.594, 0, 0.594]) box([i, 0.111, 0], [0.226, 0.042, 0.241], yellow)
      break
    }
    case 'cone': {
      bevel([0, 0.035, 0], [0.391, 0.066, 0.391], black, 6, 0.019)
      cyl([0, 0.279, 0], 0.033, 0.445, 0xef5025, 0, X, 0.17, 22)
      cyl([0, 0.346, 0], 0.064, 0.111, ivory, 0, X, 0.099, 22)
      ring([0, 0.499, 0], 0.03, 0.007, 0xea4318, 0, dirZ, 15)
      cyl([0, 0.497, 0], 0.021, 0.014, ink)
      break
    }
    case 'duct': {
      box([0, 0, 0], [0.884, 0.259, s], 0x696e68, 1)
      for (let z = -s / 2 + 0.26; z < s / 2; z += 2.05) {
        box([0, 0.01, z], [0.906, 0.304, 0.061], 0x494944, 1)
        for (const a of [-1, 1]) box([a * 0.48, 0.237, z], [0.022, 0.789, 0.047], 0x6b7068, 1)
        box([0, -0.163, z], [1.03, 0.025, 0.049], 0x343331, 1)
      }
      for (const a of [0.653, 0.836]) cyl([a, 0.03, 0], 0.055, s, a > 0.75 ? red : 0x51524d, 7, dirZ)
      break
    }
    case 'way': {
      box(X, [2.12, 0.423, 0.075], 0x0c4343)
      for (const a of [-1, 1]) {
        text(tag, [0, 0, 0.042 * a], 1.389, 0.349, ivory, 3, 'sans-serif', [0, a < 0 ? pi : 0, 0])
        rod([a * 0.9, 0.21, 0], [a * 0.9, 1.056, 0], 0.013, steel)
        box([0, 0.181 * a, 0], [2.07, 0.017, 0.083], ivory)
      }
      break
    }
    case 'shutter': {
      box([0, 1.363, 0.074], [4.91, 2.688, 0.076], ink)
      box([0, 1.468, 0.132], [4.85, 2.56, 0.09], 0x788181, 19)
      box([0, 0.22, 0.171], [4.91, 0.063, 0.062], black)
      box([0, 2.826, 0.156], [5.22, 0.464, 0.237], 0x53483b, 7)
      for (const a of [-1, 1]) box([a * 2.47, 1.401, 0.136], [0.127, 2.78, 0.166], 0x656363, 7)
      text('B1', [0, 1.451, 0.181], 1.266, 0.738, 0xe4d7b5, 24)
      break
    }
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
    case 'pipes': {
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
      for (let x = -half + 1.04; x < half; x += 3.23) {
        box([x, 1.324, 0.062], [0.108, 2.44, 0.122], 0x514639, 7)
        for (let h of [0.302, 0.966, 1.702, 2.096]) box([x, h, 0.214], [0.064, 0.057, 0.422], steel, 7)
      }
      if (tag === 'feed') {
        let x = 0.071
        pipe(
          [
            [x, 0.475, 0.191],
            [x, 0.82, 0.349],
            [x, 1.123, 0.341],
            [x, 1.327, 0.311],
          ],
          0.037,
          0x916348,
          7
        )
        cyl([x, 1.498, 0.413], 0.048, 0.327, 0x5e4333, 7)
        cyl([x, 1.698, 0.414], 0.113, 0.127, black, 1, dirZ)
        cyl([x, 1.698, 0.482], 0.094, 0.012, ivory, 0, dirZ)
        rod([x, 1.698, 0.491], [x - 0.044, 1.74, 0.491], 0.005, red)
        for (let j = 0; j < 11; j++) {
          let r = (j / 10 - 0.5) * 4.16
          box([x + 0.079 * Math.sin(r), 1.698 + 0.079 * Math.cos(r), 0.493], [0.004, 0.016, 0.003], ink, 0, [
            0,
            0,
            -r,
          ])
        }
        valveWheel(k, [x, 1.245, 0.546], 0.151)
      }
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
    case 'pump': {
      bevel([0, 0.119, 0], [1.754, 0.228, 1.036], 0x58594e, 7, 0.04)
      cyl([0, 0.647, 0], 0.364, 1.39, 0x396458, 7, dirX)
      cyl([-0.503, 0.647, 0], 0.432, 0.19, 0x744532, 7, dirX)
      for (let i = 0; i < 17; i++) cyl([-0.267 + i * 0.056, 0.649, 0], 0.39, 0.022, 0x507563, 7, dirX)
      for (let x of [-0.62, 0.62]) box([x, 0.333, 0], [0.282, 0.285, 0.53], 0x475344, 7)
      pipe(
        [
          [-0.55, 0.671, 0],
          [-0.55, 1.455, 0],
          [-0.561, 1.678, -0.042],
          [-0.58, 1.824, -0.429],
          [-0.58, 1.824, -0.69],
        ],
        0.133,
        steel,
        7
      )
      cyl([-0.55, 1.329, 0], 0.172, 0.095, black, 7)
      valveWheel(k, [-0.55, 1.317, 0.241], 0.19)
      break
    }
    case 'panel': {
      box([0, 1, 0], [1.007, 2, 0.376], 0x365450, 1)
      box([0, 1, 0.203], [0.923, 1.915, 0.046], 0x686b5c, 7)
      box([0, 1.633, 0.237], [0.781, 0.368, 0.032], ink)
      for (let x of [-0.232, 0, 0.232]) {
        cyl([x, 1.643, 0.251], 0.082, 0.036, ivory, 0, dirZ)
        rod([x, 1.643, 0.274], [x - 0.041, 1.694, 0.274], 0.005, red)
        cyl([x, 1.24, 0.251], 0.054, 0.07, black, 1, dirZ)
        cyl([x, 1.24, 0.29], 0.038, 0.025, x === 0 ? [1.51, 0.063, 0.014] : [0.054, 0.446, 0.13], 5, dirZ)
      }
      box([0, 0.5, 0.228], [0.791, 0.439, 0.015], 0x423e38, 19)
      text('02', [0, 0.883, 0.243], 0.37, 0.198, ivory, 24)
      break
    }
    case 'valve': {
      cyl([0, 0, -0.103], 0.091, 0.294, 0x74482d, 7, dirZ)
      cyl([0, 0, 0.046], 0.028, 0.148, steel, 1, dirZ)
      box([0, 0.417, -0.231], [0.483, 0.198, 0.031], black)
      text('V–02', [0, 0.419, -0.21], 0.397, 0.169, ivory)
      break
    }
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
    case 'redDoor': {
      for (const a of kind === 'endDoor' ? [-1, 1] : [0])
        at([a * 0.526, 0, 0], 0, () => {
          box([0, 1.168, 0.026], [1.162, 2.336, 0.073], 0x28261f, 1)
          box([0, 1.114, 0.069], [1.037, 2.227, 0.048], 0x837d72, 1)
          box([0, 1.621, 0.101], [0.634, 0.429, 0.026], 0x332721, 1)
          rect([0, 1.621, 0.116], 0.547, 0.347, 0x0d1010)
          box([0, 0.134, 0.102], [0.933, 0.229, 0.042], steel, 1)
          box([0, 1.104, 0.124], [0.977, 0.131, 0.09], 0x484646, 1)
          box([0, 1.109, 0.172], [0.78, 0.08, 0.055], steel, 1)
          if (a === 0) text(String(100 + Math.floor(item.p[2])), [0, 1.272, 0.106], 0.219, 0.105, black)
        })
      if (kind === 'redDoor') {
        box([0.897, 1.344, 0.041], [0.171, 0.277, 0.084], red, 1)
        rect([0.897, 1.377, 0.085], 0.129, 0.094, ivory)
        box([0.927, 2.02, 0.067], [0.276, 0.299, 0.151], red)
        ball([0.927, 2.048, 0.159], [0.105, 0.092, 0.089], [2.9, 0.079, 0.018], 11)
      } else text('EXIT', [0, 2.579, 0.043], 0.771, 0.25, [1.73, 0.947, 0.683], 4)
      break
    }
  }
}

export function valveWheel({ ring, rod, cyl }: Kit, p: [number, number, number], r: number) {
  const [x, y, z] = p
  ring(p, r, 0.019, red, 7, X, 30)
  cyl(p, 0.057, 0.104, 0x7e261c, 7, dirZ)
  cyl([x, y, z + 0.059], 0.028, 0.037, steel, 1, dirZ, 0.028, 6)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * pi) / 5
    rod([x, y, z - 0.026], [x + r * Math.cos(a), y + r * Math.sin(a), z], 0.0126, red, 7)
  }
}
