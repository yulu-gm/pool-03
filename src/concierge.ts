import * as T from 'three'
import { type Studio, pi, black, steel, gold, ivory, ink, red, dirZ, X } from './workshop'
import { between, segment, shell, tripod, vec } from './puppet'

const burgundy = 0x692032,
  braid = 0xd1a260,
  deep = 0x291722,
  trousers = 0x251e24
const { sin, cos, abs } = Math
// An attendant in a bell coat. All visible faces are smooth porcelain.
// Each hand has a separate wrist and five articulated silhouettes.
export function concierge(studio: Studio) {
  const root = new T.Group(),
    hips = new T.Group()
  root.add(hips)
  const coat = segment(studio, hips, [0, 0, 0], (k) => {
    shell(
      k,
      [
        [-0.132, 0.136, 0.099],
        [-0.127, 0.204, 0.143],
        [-0.11, 0.207, 0.146],
        [0.014, 0.194, 0.127],
        [0.134, 0.174, 0.119],
        [0.262, 0.195, 0.128],
        [0.353, 0.231, 0.149],
        [0.426, 0.238, 0.131],
        [0.477, 0.187, 0.11],
        [0.508, 0.094, 0.094],
        [0.513, 0.074, 0.077],
      ],
      burgundy,
      16,
      0.016,
      32
    )
    shell(
      k,
      [
        [-0.11, 0.212, 0.151],
        [-0.095, 0.211, 0.15],
      ],
      braid,
      14
    )
    shell(
      k,
      [
        [0.468, 0.117, 0.109],
        [0.505, 0.123, 0.107],
        [0.539, 0.107, 0.094],
      ],
      deep,
      16
    )
    shell(
      k,
      [
        [0.529, 0.112, 0.099],
        [0.541, 0.112, 0.099],
      ],
      braid,
      14
    )
    k.cyl([0, 0.562, 0.004], 0.068, 0.163, 0xceac85, 17, X, 0.071)
    for (const s of [-1, 1]) {
      k.ball([s * 0.211, 0.421, 0], [0.099, 0.052, 0.114], deep, 16)
      k.ball([s * 0.215, 0.455, 0.01], [0.093, 0.017, 0.107], gold, 14)
      k.pipe(
        [
          [s * 0.111, 0.456, 0.088],
          [s * 0.087, 0.349, 0.144],
          [s * 0.069, 0.157, 0.115],
          [s * 0.079, -0.078, 0.139],
        ],
        0.0067,
        braid,
        14,
        16,
        6
      )
      for (const [y, z] of [
        [0.393, 0.133],
        [0.316, 0.138],
        [0.232, 0.126],
        [0.142, 0.119],
        [0.052, 0.126],
        [-0.038, 0.133],
      ]) {
        const x = 0.105 - Math.sin(y * 6.1) * 0.015
        k.ball([s * x, y, z], [0.017, 0.017, 0.011], gold, 14, X, 9)
      }
      k.box([s * 0.139, 0.027, 0.1], [0.101, 0.023, 0.021], deep, 16, [0, s * 0.52, s * -0.23])
    }
    k.box([-0.147, 0.361, 0.115], [0.097, 0.039, 0.012], gold, 14, [0, -0.493, 0])
    k.text('05', [-0.148, 0.36, 0.125], 0.061, 0.033, ink, 3, 'serif', [0, -0.493, 0])
  })
  const head = segment(studio, coat, [0, 0.542, 0.036], (k) => {
    shell(
      k,
      [
        [0.004, 0.013, 0.019, 0.048],
        [0.013, 0.042, 0.049, 0.045],
        [0.038, 0.064, 0.076, 0.026],
        [0.073, 0.084, 0.094, 0.014],
        [0.105, 0.093, 0.103, 0.008],
        [0.144, 0.096, 0.106, 0.004],
        [0.181, 0.091, 0.104, 0],
        [0.215, 0.078, 0.093, 0],
        [0.244, 0.048, 0.061],
        [0.257, 0.003, 0.005],
      ],
      0xf2d8b2,
      17,
      0,
      32
    )
    for (const a of [-1, 1]) k.ball([a * 0.09, 0.111, -0.005], [0.014, 0.029, 0.018], 0xd6ad90, 17)
    k.at([0, 0.196, 0], [0.07, 0.02, -0.036], () => {
      k.cyl([0, 0.048, 0], 0.106, 0.092, burgundy, 16, X, 0.097, 27)
      k.cyl([0, 0.008, 0], 0.102, 0.023, deep, 16, X, 0.101, 27)
      k.cyl([0, 0.092, 0], 0.107, 0.011, braid, 14, X, 0.108, 27)
      k.cyl([0, 0.026, 0], 0.103, 0.009, braid, 14, X, 0.102, 27)
      k.ball([0, 0.059, 0.102], [0.022, 0.021, 0.006], gold, 14)
      k.ball([0, 0.001, 0.074], [0.098, 0.009, 0.072], 0x2f191c, 1, [0.047, 0, 0], 24)
    })
  })
  const limbs = [-1, 1].map((s) => {
    const thigh = segment(studio, root, [0, 0, 0], (k) => {
      k.ball([0, -0.433, 0], [0.078, 0.094, 0.082], trousers, 16, X, 14)
      shell(
        k,
        [
          [-0.47, 0.074, 0.087],
          [-0.376, 0.084, 0.092],
          [-0.34, 0.08, 0.081],
          [-0.289, 0.081, 0.094],
          [-0.128, 0.093, 0.112],
          [-0.046, 0.103, 0.116],
          [0.067, 0.08, 0.093],
        ],
        trousers,
        16,
        0.027,
        15
      )
      k.rod([s * 0.091, -0.042, 0], [s * 0.078, -0.43, 0], 0.005, gold, 16)
    })
    const shin = segment(studio, root, [0, 0, 0], (k) => {
      shell(
        k,
        [
          [-0.431, 0.074, 0.085],
          [-0.41, 0.076, 0.078],
          [-0.362, 0.059, 0.061],
          [-0.333, 0.067, 0.066],
          [-0.269, 0.064, 0.074],
          [-0.15, 0.081, 0.082],
          [-0.04, 0.074, 0.079],
          [0.043, 0.078, 0.086],
        ],
        trousers,
        16,
        0.036,
        15
      )
      k.rod([s * 0.078, -0.015, 0], [s * 0.066, -0.412, 0], 0.005, gold, 16)
    })
    const shoe = segment(studio, root, [0, 0, 0], (k) => {
      k.ball([0, 0.056, 0.054], [0.073, 0.052, 0.157], 0x231c1c, 1)
      k.ball([0, 0.103, -0.007], [0.071, 0.069, 0.086], 0x21191a, 1)
      k.bevel([0, 0.023, 0.046], [0.141, 0.044, 0.283], ink, 6, 0.019)
      for (let j = 0; j < 4; j++)
        k.rod(
          [-0.041, 0.126 - j * 0.006, 0.041 + j * 0.014],
          [0.041, 0.126 - j * 0.006, 0.043 + j * 0.014],
          0.004,
          black
        )
    })
    const arm = segment(studio, root, [0, 0, 0], (k) => {
      k.ball([0, -0.319, 0], [0.061, 0.069, 0.067], burgundy, 16, X, 14)
      shell(
        k,
        [
          [-0.336, 0.056, 0.064],
          [-0.29, 0.064, 0.072],
          [-0.171, 0.071, 0.093],
          [-0.047, 0.083, 0.097],
          [0.024, 0.081, 0.089],
          [0.067, 0.037, 0.049],
          [0.073, 0.013, 0.013],
        ],
        burgundy,
        16,
        0.047,
        17
      )
      k.cyl([0, -0.123, 0], 0.087, 0.011, braid, 14)
    })
    const forearm = segment(studio, root, [0, 0, 0], (k) => {
      shell(
        k,
        [
          [-0.274, 0.053, 0.058],
          [-0.251, 0.057, 0.058],
          [-0.137, 0.059, 0.067],
          [-0.079, 0.066, 0.068],
          [0.014, 0.068, 0.062],
          [0.043, 0.023, 0.02],
        ],
        burgundy,
        16,
        0.027,
        17
      )
      k.cyl([0, -0.266, 0], 0.053, 0.043, ivory, 16)
      k.cyl([0, -0.226, 0], 0.059, 0.059, deep, 16)
      for (const y of [-0.197, -0.247]) k.cyl([0, y, 0], 0.061, 0.009, braid, 14)
    })
    const hand = segment(studio, root, [0, 0, 0], (k) => {
      k.ball([0, -0.051, 0], [0.032, 0.066, 0.047], 0xf1e8ce, 16)
      for (let i = 0; i < 4; i++) {
        const z = (i - 1.5) * 0.02,
          y = -0.147 + 0.009 * abs(i - 2)
        k.pipe(
          [
            [0, -0.081, z],
            [-s * 0.004, y + 0.022, z * 1.167],
            [-s * 0.022, y, z * 1.043],
            [-s * 0.034, y + 0.005, z * 0.93],
          ],
          0.0096,
          0xf1e8ce,
          16,
          7,
          6
        )
      }
      k.rod([-0.021 * s, -0.043, 0.018], [-0.041 * s, -0.078, 0.062], 0.017, 0xece2ca, 16, 0.013)
      if (s < 0) {
        k.ring([0.026, -0.131, 0.034], 0.035, 0.005, gold, 14, X, 15)
        k.rod([0.026, -0.158, 0.034], [0.026, -0.301, 0.034], 0.007, gold, 14)
        k.box([0.047, -0.287, 0.034], [0.041, 0.022, 0.016], gold, 14)
        k.bevel([0.026, -0.196, 0.049], [0.066, 0.111, 0.012], 0x8a2523, 0, 0.01)
        k.text('00', [0.026, -0.197, 0.058], 0.051, 0.044, ivory)
      }
    })
    return { s, thigh, shin, shoe, arm, forearm, hand }
  })
  const a = vec(0, 0, 0),
    b = vec(0, 0, 0),
    joint = vec(0, 0, 0),
    axis = vec(0, 0, 1)
  function animate(t: number, phase: number, pace: number, look: number, nod: number) {
    const breath = sin(2.12 * t) * 0.005
    const sway = cos(phase) * pace
    const h = 0.942 + breath - 0.029 * abs(sway)
    hips.position.set(sway * 0.034, h, 0)
    coat.rotation.set(0.027 + 0.081 * nod, 0.126 * sway, 0.014 * pace * sin(phase))
    head.rotation.set(
      0.023 + nod * 0.269 + 0.031 * sin(1.23 * t),
      look - 0.126 * sway,
      -0.083 * nod + 0.021 * cos(t * 1.646)
    )
    for (const { s, thigh, shin, shoe, arm, forearm, hand } of limbs) {
      const angle = phase + (s < 0 ? pi : 0),
        lift = Math.max(0, -sin(angle)) * pace
      a.set(s * 0.109 + hips.position.x, h - 0.011, 0)
      b.set(s * 0.134, 0.096 + 0.107 * lift, cos(angle) * 0.294 * pace)
      tripod(a, b, 0.459, 0.422, axis.set(0, 0.22, 1), joint)
      between(thigh, a, joint, 0.447)
      between(shin, joint, b, 0.424)
      shoe.position.set(b.x, b.y - 0.096, b.z)
      shoe.rotation.set(0.22 * lift, -s * 0.081, 0)
      a.set(s * 0.238 + hips.position.x, h + 0.388, -s * 0.039 * sway)
      b.set(s * 0.273 + hips.position.x, h - 0.178 + 0.081 * Math.abs(sway), 0.079 - s * 0.252 * sway)
      if (s === -1) {
        b.z += 0.327 * nod
        b.y += 0.34 * nod
      }
      tripod(a, b, 0.311, 0.281, axis.set(0.23 * s, 0.17, -1), joint)
      between(arm, a, joint, 0.321)
      between(forearm, joint, b, 0.279)
      hand.position.copy(b)
      hand.rotation.set(-0.081 + pace * 0.211 * sin(angle), -0.38 * s, 0.072 * s)
    }
  }
  return { root, animate }
}
