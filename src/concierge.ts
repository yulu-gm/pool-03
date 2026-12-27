import * as T from 'three'
import { type Studio, type Kit, pi, black, ink, dirZ, X, seeded } from './workshop'
import { between, segment, shell, tripod, vec, tau } from './puppet'
import { footing } from './footing'
import { skin, twill, dermis, ivory } from './organic'
import type { V } from './plan'

const burgundy = 0x461e24,
  braid = 0x9e7942,
  deep = 0x25191b,
  trousers = 0x211e20,
  glove = 0xbbad93,
  gold = 0xb68844
const { sin, cos, abs, max, min, exp } = Math
// Sculpt the cranial vault, cheekbones, brow and chin but leave the
// expression beneath the cap unfinished. The band casts a shadow into
// the eye sockets even with the camcorder's small lamp switched on.
function wax(k: Kit) {
  const data = new T.SphereGeometry(1, 52, 44),
    p = data.getAttribute('position')
  const bell = (x: number, w: number) => exp(-(x * x) / (w * w))
  for (let j = 0; j < p.count; j++) {
    const y = 0.122 + 0.128 * p.getY(j)
    const jaw = 1 - 0.129 * bell(y - 0.052, 0.054)
    const x = p.getX(j) * 0.089 * jaw,
      z = p.getZ(j)
    const chin = 0.047 * bell(y, 0.064)
    const plane = 0.106 * z + chin + 0.007 + 0.00186 * sin(x * 82 + y * 28.4) * bell(y - 0.078, 0.06)
    const nasal = 0.022 * bell(x - 0.0014, 0.013) * bell(y - 0.083, 0.035)
    const brow = 0.007 * bell(abs(x) - 0.026, 0.023) * bell(y - 0.137, 0.01)
    const socket = 0.012 * bell(abs(x) - 0.032, 0.022) * bell(y - 0.112, 0.018)
    const cheek = 0.011 * bell(abs(x) - 0.044, 0.024) * bell(y - 0.083, 0.021)
    const mouth =
      (0.006 * bell(y - 0.052, 0.014) - 0.003 * bell(y - 0.047 - 0.077 * x, 0.0033)) * bell(x, 0.024)
    const face = plane + max(z, 0) * (nasal + brow - socket + cheek + mouth - 0.004 * bell(y - 0.028, 0.012))
    p.setXYZ(j, x, y, face)
  }
  data.computeVertexNormals()
  k.add(data, X, [1, 1, 1], 0xa88a72, ivory)
  data.dispose()
  const r = seeded(47395)
  for (const s of [-1, 1]) {
    k.pipe(
      [
        [s * 0.069, 0.162, 0.069],
        [s * 0.079, 0.128, 0.057],
        [s * 0.079, 0.098, 0.048],
        [s * 0.065, 0.066, 0.053],
        [s * 0.044, 0.031, 0.071],
        [s * 0.025, 0.011, 0.077],
      ],
      0.00154,
      0x846b58,
      skin,
      19,
      5
    )
    k.ball(
      [s * 0.088, 0.104, -0.002],
      [0.014, 0.032, 0.019],
      0xa57e60,
      skin,
      [0.197, 0.083 * s, 0.064 * s],
      17
    )
    k.ball([s * 0.097, 0.11, 0.003], [0.008, 0.019, 0.011], 0x805741, skin, [0.314, 0.08 * s, 0.023 * s], 13)
    k.pipe(
      [
        [s * 0.091, 0.081, 0.003],
        [s * 0.102, 0.092, 0.002],
        [s * 0.105, 0.118, -0.009],
        [s * 0.098, 0.134, -0.002],
        [s * 0.089, 0.115, 0.013],
      ],
      0.0047,
      0xb79570,
      skin,
      15,
      8
    )
    // The hairline gets thinner behind each ear. A few strands stick to
    // the nape below the otherwise neat double seam of the cap.
    for (let i = 0; i < 43; i++) {
      const a = 0.993 + i * 0.046
      const h = 0.077 + 0.044 * sin(1.35 * a) + 0.024 * r()
      const line = (u: number, t: number, w: number): V => [
        s * 0.092 * sin(u) * w,
        t,
        -0.009 + 0.108 * cos(u) * w,
      ]
      k.pipe(
        [
          line(a, 0.179, 0.928),
          line(a + 0.052, 0.147, 1.027),
          line(a + 0.073, 0.117, 1.021),
          line(a + 0.096, h, 0.94),
          line(a + 0.14, h - 0.018 * r(), 0.91),
        ],
        0.0026 + 0.002 * r(),
        i % 6 ? 0x32251e : 0x564737,
        dermis,
        10,
        5
      )
    }
  }
  // Slightly crushed pillbox cap, leather band, flat visor and piping.
  k.at([0, 0.164, 0], [0.089, 0.041, -0.051], () => {
    shell(
      k,
      [
        [-0.011, 0.096, 0.116],
        [0.003, 0.098, 0.119],
        [0.016, 0.098, 0.118],
        [0.047, 0.105, 0.122, -0.002],
        [0.069, 0.113, 0.125, -0.008],
        [0.079, 0.109, 0.124, -0.008],
        [0.083, 0.095, 0.112, -0.008],
        [0.087, 0.002, 0.002],
      ],
      burgundy,
      twill,
      0.009,
      42
    )
    shell(
      k,
      [
        [-0.009, 0.098, 0.119],
        [0.005, 0.1, 0.121],
        [0.019, 0.1, 0.12],
      ],
      deep,
      dermis,
      0.002,
      40
    )
    shell(
      k,
      [
        [0.018, 0.101, 0.12],
        [0.021, 0.101, 0.122],
      ],
      braid,
      14,
      0.0,
      40
    )
    shell(
      k,
      [
        [0.069, 0.113, 0.126, -0.008],
        [0.073, 0.114, 0.126, -0.008],
      ],
      braid,
      twill,
      0.002,
      40
    )
    k.ball([0, -0.011, 0.098], [0.096, 0.009, 0.069], 0x211716, dermis, [0.175, 0, 0], 32)
    k.ball([0, 0.048, 0.121], [0.016, 0.018, 0.003], gold, 14, X, 18)
    k.ring([0, 0.048, 0.123], 0.014, 0.0018, 0xd7b274, 14, X, 21, 6)
    k.text('G', [0, 0.048, 0.126], 0.017, 0.021, deep, 3, 'serif')
    k.pipe(
      [
        [-0.097, 0.011, 0.018],
        [-0.082, 0.007, 0.074],
        [0, 0.002, 0.125],
        [0.081, 0.008, 0.074],
        [0.097, 0.012, 0.019],
      ],
      0.0031,
      braid,
      14,
      18,
      6
    )
  })
}
function uniform(k: Kit) {
  shell(
    k,
    [
      [-0.146, 0.166, 0.117],
      [-0.142, 0.207, 0.146],
      [-0.109, 0.211, 0.144],
      [0.014, 0.189, 0.123],
      [0.092, 0.178, 0.124],
      [0.109, 0.181, 0.129],
      [0.117, 0.174, 0.123],
      [0.142, 0.178, 0.128],
      [0.209, 0.181, 0.123],
      [0.314, 0.207, 0.144],
      [0.357, 0.217, 0.149],
      [0.404, 0.224, 0.131],
      [0.438, 0.195, 0.117],
      [0.47, 0.138, 0.104],
      [0.483, 0.095, 0.088],
    ],
    burgundy,
    twill,
    0.021,
    40
  )
  shell(
    k,
    [
      [-0.139, 0.21, 0.149],
      [-0.133, 0.211, 0.148],
    ],
    deep,
    twill,
    0.021,
    40
  )
  shell(
    k,
    [
      [0.456, 0.116, 0.109],
      [0.471, 0.118, 0.106],
      [0.516, 0.101, 0.091],
      [0.522, 0.093, 0.089],
    ],
    deep,
    twill,
    0.011
  )
  shell(
    k,
    [
      [0.508, 0.107, 0.095],
      [0.514, 0.106, 0.094],
    ],
    braid,
    twill
  )
  k.cyl([0, 0.547, 0.005], 0.061, 0.148, 0x695342, skin, X, 0.068, 22)
  k.cyl([0, 0.521, 0], 0.094, 0.013, 0x938873, twill, X, 0.096, 26)
  k.pipe(
    [
      [-0.004, 0.464, 0.107],
      [-0.011, 0.385, 0.148],
      [-0.008, 0.308, 0.145],
      [-0.009, 0.177, 0.13],
      [-0.009, 0.023, 0.126],
      [-0.012, -0.121, 0.143],
    ],
    0.0046,
    deep,
    twill,
    18,
    7
  )
  for (const s of [-1, 1]) {
    k.at([s * 0.189, 0.442, -0.011], [0.03, 0, -s * 0.271], () => {
      k.bevel([0, 0.002, 0], [0.143, 0.019, 0.081], deep, twill, 0.007)
      k.bevel([0, 0.012, 0], [0.134, 0.009, 0.07], burgundy, twill, 0.004)
      for (const z of [-0.028, 0.028]) k.rod([-0.063, 0.014, z], [0.063, 0.014, z], 0.0026, braid, 14)
      k.cyl([-s * 0.048, 0.021, 0], 0.009, 0.004, gold, 14)
      for (let j = 0; j < 3; j++)
        k.box([s * (0.018 + j * 0.012), 0.016, 0], [0.004, 0.003, 0.054], braid, twill)
    })
    k.pipe(
      [
        [s * 0.092, 0.458, 0.08],
        [s * 0.072, 0.36, 0.146],
        [s * 0.059, 0.234, 0.127],
        [s * 0.048, 0.127, 0.129],
        [s * 0.062, -0.132, 0.136],
      ],
      0.0028,
      braid,
      twill,
      21,
      6
    )
    for (const [x, y, z] of [
      [0.086, 0.393, 0.129],
      [0.068, 0.304, 0.143],
      [0.052, 0.212, 0.128],
      [0.051, 0.12, 0.131],
      [0.055, 0.028, 0.124],
      [0.065, -0.068, 0.13],
    ]) {
      k.ball([s * x, y, z], [0.0114, 0.0114, 0.0063], gold, 14, [0, s * 0.272, 0.021 * s], 12)
      k.ring([s * x, y, z + 0.005], 0.009, 0.001, 0xd7a662, 14, X, 14, 5)
    }
    k.bevel([s * 0.131, 0.017, 0.098], [0.114, 0.026, 0.012], deep, twill, 0.004, [0, s * 0.631, s * -0.135])
    k.bevel([s * 0.13, 0.012, 0.107], [0.109, 0.025, 0.008], burgundy, twill, 0.004, [
      0,
      s * 0.631,
      s * -0.135,
    ])
    for (let i = 0; i < 3; i++) {
      const y = 0.143 - i * 0.016
      k.pipe(
        [
          [s * 0.143, y + 0.062, 0.083],
          [s * 0.159, y, 0.066],
          [s * 0.178, y - 0.026, 0.023],
          [s * 0.164, y - 0.04, -0.046],
        ],
        0.004 + i * 0.0008,
        0x3c191e,
        twill,
        13,
        6
      )
    }
  }
  k.at([-0.139, 0.344, 0.118], [0.012, -0.553, -0.052], () => {
    k.bevel(X, [0.096, 0.031, 0.006], gold, 14, 0.002)
    k.rect([0, 0, 0.004], 0.088, 0.023, 0x332020, 6)
    k.text('Nº  05', [0, 0, 0.005], 0.066, 0.017, 0xc7a366, 3, 'serif')
  })
}
function keychain(k: Kit) {
  k.ring(X, 0.026, 0.0027, gold, 14, X, 26, 8)
  k.ring([0, -0.028, 0], 0.009, 0.0022, gold, 14, [0, 1.54, 0], 16, 7)
  k.at([0.011, -0.038, -0.001], [0.042, 0.412, 0.214], () => {
    k.ring(X, 0.015, 0.0046, gold, 14)
    k.rod([0, -0.014, 0], [0, -0.104, 0], 0.0056, gold, 14, 0.005, 9)
    k.cyl([0, -0.024, 0], 0.01, 0.011, 0xb28241, 14)
    k.bevel([0.009, -0.091, 0], [0.023, 0.021, 0.006], gold, 14, 0.002)
    k.box([0.018, -0.098, 0], [0.012, 0.01, 0.007], gold, 14)
  })
  k.at([-0.011, -0.093, 0.013], [0, -0.13, -0.139], () => {
    k.bevel(X, [0.079, 0.116, 0.01], 0x805330, 14, 0.005)
    k.bevel([0, 0, 0.004], [0.072, 0.108, 0.009], 0x682118, 26, 0.0041)
    k.ring([0, 0.041, 0.009], 0.005, 0.002, 0xc79151, 14)
    k.text('00', [0, -0.004, 0.01], 0.064, 0.047, 0xf1d89b, 3, 'serif')
    k.text('GRAND', [0, -0.034, 0.0101], 0.053, 0.013, 0xe7c786, 3, 'serif')
  })
}
export function concierge(studio: Studio) {
  const root = new T.Group(),
    hips = new T.Group()
  root.add(hips)
  const coat = segment(studio, hips, X, uniform)
  const head = segment(studio, coat, [0, 0.534, 0.033], wax)
  const keys = segment(studio, root, X, keychain)
  const gait = footing(
    root,
    [
      [-0.113, 0.093, 0.014],
      [0.119, 0.093, -0.047],
    ],
    0.571,
    0.096
  )
  const limbs = [-1, 1].map((s) => {
    const thigh = segment(studio, root, X, (k) => {
      k.ball([0, -0.429, 0], [0.077, 0.091, 0.086], trousers, twill, X, 14)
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
        twill,
        0.027,
        19
      )
      k.rod([s * 0.091, -0.042, 0], [s * 0.078, -0.43, 0], 0.003, deep, twill)
    })
    const shin = segment(studio, root, X, (k) => {
      shell(
        k,
        [
          [-0.431, 0.074, 0.085],
          [-0.41, 0.076, 0.078],
          [-0.388, 0.071, 0.071],
          [-0.374, 0.067, 0.07],
          [-0.362, 0.059, 0.061],
          [-0.333, 0.067, 0.066],
          [-0.269, 0.064, 0.074],
          [-0.15, 0.081, 0.082],
          [-0.04, 0.074, 0.079],
          [0.043, 0.078, 0.086],
        ],
        trousers,
        twill,
        0.036,
        19
      )
      k.rod([s * 0.078, -0.015, 0], [s * 0.066, -0.412, 0], 0.003, deep, twill)
    })
    const shoe = segment(studio, root, X, (k) => {
      k.ball([0, 0.056, 0.054], [0.063, 0.05, 0.148], 0x261e1a, dermis, X, 18)
      k.ball([0, 0.103, -0.007], [0.064, 0.069, 0.086], 0x201a16, dermis)
      k.bevel([0, 0.016, 0.046], [0.124, 0.031, 0.278], ink, 6, 0.015)
      for (let j = 0; j < 4; j++)
        k.rod(
          [-0.041, 0.126 - j * 0.006, 0.041 + j * 0.014],
          [0.041, 0.126 - j * 0.006, 0.043 + j * 0.014],
          0.002,
          black
        )
    })
    const arm = segment(studio, root, X, (k) => {
      k.ball([0, -0.312, 0], [0.061, 0.061, 0.064], burgundy, twill, X, 16)
      shell(
        k,
        [
          [-0.335, 0.057, 0.066],
          [-0.314, 0.061, 0.074],
          [-0.296, 0.062, 0.066],
          [-0.272, 0.068, 0.073],
          [-0.251, 0.064, 0.069],
          [-0.231, 0.065, 0.076],
          [-0.171, 0.072, 0.085],
          [-0.063, 0.079, 0.09],
          [-0.017, 0.083, 0.098],
          [0.03, 0.077, 0.086],
          [0.056, 0.059, 0.059],
          [0.069, 0.042, 0.042],
          [0.073, 0.001, 0.001],
        ],
        burgundy,
        twill,
        0.029,
        25
      )
      k.pipe(
        [
          [s * 0.022, 0.063, 0.025],
          [s * 0.069, 0.013, 0.048],
          [s * 0.078, -0.095, 0.025],
          [s * 0.052, -0.28, 0.033],
        ],
        0.0019,
        deep,
        twill,
        13,
        6
      )
    })
    const forearm = segment(studio, root, X, (k) => {
      shell(
        k,
        [
          [-0.271, 0.054, 0.061],
          [-0.248, 0.059, 0.062],
          [-0.162, 0.053, 0.062],
          [-0.138, 0.058, 0.068],
          [-0.107, 0.066, 0.067],
          [-0.095, 0.059, 0.066],
          [-0.074, 0.066, 0.072],
          [-0.056, 0.068, 0.066],
          [-0.024, 0.063, 0.071],
          [0.013, 0.067, 0.062],
          [0.047, 0.027, 0.032],
        ],
        burgundy,
        twill,
        0.036,
        21
      )
      k.cyl([0, -0.27, 0], 0.051, 0.031, 0xb6ab91, twill)
      k.cyl([0, -0.232, 0], 0.061, 0.057, deep, twill)
      for (const y of [-0.207, -0.251]) k.cyl([0, y, 0], 0.062, 0.005, braid, twill)
      for (const y of [-0.222, -0.237]) k.ball([s * 0.061, y, 0], [0.003, 0.006, 0.006], gold, 14)
    })
    const hand = segment(studio, root, X, (k) => {
      k.ball([0, -0.041, 0], [0.027, 0.062, 0.045], glove, twill, [0.021, 0, 0.031], 17)
      for (let j = 0; j < 4; j++) {
        const z = (j - 1.5) * 0.021,
          y = -0.127 + 0.008 * abs(j - 2)
        k.pipe(
          [
            [0, -0.071, z],
            [-s * 0.004, y + 0.021, z * 1.066],
            [-s * 0.018, y, z],
            [-s * 0.039, y + 0.006, z * 0.94],
            [-s * 0.044, y + 0.029, z * 0.883],
          ],
          0.0104,
          glove,
          twill,
          11,
          7
        )
        k.ball([-s * 0.044, y + 0.029, z * 0.883], [0.01, 0.011, 0.009], glove, twill)
        k.rod([s * 0.021, -0.027, z * 0.77], [s * 0.017, -0.084, z], 0.003, 0x9e9079, twill)
      }
      k.pipe(
        [
          [-0.01 * s, -0.029, 0.021],
          [-s * 0.031, -0.053, 0.042],
          [-s * 0.046, -0.078, 0.04],
          [-s * 0.034, -0.094, 0.03],
        ],
        0.014,
        glove,
        twill,
        9,
        7
      )
      k.ball([-s * 0.035, -0.093, 0.03], [0.014, 0.015, 0.013], glove, twill)
    })
    return { s, thigh, shin, shoe, arm, forearm, hand }
  })
  const a = vec(0, 0, 0),
    b = vec(0, 0, 0),
    joint = vec(0, 0, 0),
    axis = vec(0, 0, 1)
  let last = -10,
    gaze = 0,
    pitch = 0,
    swing = 0,
    velocity = 0,
    previous = 0
  function animate(t: number, phase: number, pace: number, look: number, nod: number) {
    const dt = t - last
    last = t
    const reset = dt < 0 || dt > 0.29
    if (reset) {
      previous = nod
      velocity = swing = 0
    }
    if (dt > 0 && dt < 0.29) {
      velocity += 18 * (nod - previous)
      velocity -= dt * (swing * 64 + velocity * 5.1)
      swing += dt * velocity
    }
    previous = nod
    gaze = T.MathUtils.lerp(gaze, look, reset ? 1 : 1 - exp(-7.46 * dt))
    pitch = T.MathUtils.lerp(pitch, nod, reset ? 1 : 1 - exp(-6.4 * dt))
    root.userData.step = gait.tick(t)
    const breath = sin(2.12 * t + sin(t * 0.53) * 0.467) * 0.0052
    const sway = T.MathUtils.clamp((gait.tracks[1].local.z - gait.tracks[0].local.z) * 1.718, -1, 1)
    const h = 0.973 + breath - 0.024 * abs(sway)
    hips.position.set(0.024 * sway - 0.022 * nod, h, -0.031 * nod)
    coat.rotation.set(
      0.039 + 0.086 * nod,
      0.101 * sway - 0.058 * nod,
      0.014 * pace * sin(phase) + 0.041 * nod
    )
    head.rotation.set(
      0.082 + 0.167 * nod + 0.021 * sin(t * 1.119),
      gaze - 0.098 * sway + 0.069 * pitch + 0.035 * sin(t * 1.487 + 0.44 * cos(t * 2.13)),
      -0.031 - 0.121 * pitch + 0.017 * cos(t * 1.646),
      'YXZ'
    )
    keys.visible = nod > 0.002 || (root.position.x < 23 && abs(root.position.z - 35.32) < 2.37)
    for (const [i, { s, thigh, shin, shoe, arm, forearm, hand }] of limbs.entries()) {
      const track = gait.tracks[i],
        angle = phase + (s < 0 ? pi : 0)
      a.set(s * 0.103 + hips.position.x, h - 0.011, 0.057 * sway * s)
      b.copy(track.local)
      tripod(a, b, 0.454, 0.431, axis.set(0.077 * s, 0.21, 1), joint)
      between(thigh, a, joint, 0.443)
      between(shin, joint, b, 0.427)
      shoe.position.set(b.x, b.y - 0.093, b.z)
      shoe.rotation.set(0, track.yaw + s * 0.081, 0)
      a.set(s * 0.223, 0.372, 0.011)
        .applyQuaternion(coat.quaternion)
        .add(hips.position)
      b.set(s * 0.264 + hips.position.x, h - 0.196 + 0.062 * abs(sway), 0.061 - 0.222 * s * sway)
      if (s < 0) b.lerp(vec(-0.257, 1.531 + 0.006 * sin(3.127 * t), 0.484), nod)
      else b.lerp(vec(0.267, 1.122, 0.403), nod)
      tripod(a, b, 0.324, 0.282, axis.set(0.432 * s, -0.883, -0.863), joint)
      between(arm, a, joint, 0.316)
      between(forearm, joint, b, 0.28)
      hand.position.copy(b)
      hand.rotation.set(-0.096 + pace * 0.143 * sin(angle) - 0.329 * nod, -0.284 * s + 0.061 * nod, 0.074 * s)
      if (s < 0) {
        keys.position.set(0.018, -0.14, 0.024).applyQuaternion(hand.quaternion).add(b)
        keys.rotation.set(
          0.04 + min(0.419, max(-0.419, swing)) + 0.023 * sin(4.31 * t),
          0.091 + 0.116 * sin(1.063 * t) + 0.197 * gaze,
          0.073 * sin(t * 2.04) + 0.061 * swing
        )
        keys.getWorldPosition((root.userData.key ??= new T.Vector3()))
      }
    }
  }
  return { root, animate }
}
