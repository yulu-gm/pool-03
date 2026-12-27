import * as T from 'three'
import { footing } from './footing'
import { dermis, chitin, wet, cornea, horn, twill } from './organic'
import type { V } from './plan'
import { type Studio, pi, X, seeded } from './workshop'
import { limbs, segment, shell, tripod, vec, tau } from './puppet'
const { abs, sin, cos, sqrt, pow, max, min } = Math
const black = 0x151314,
  bark = 0x332621,
  sinew = 0x322e27,
  oil = 0x171413
const f = (s: number) => (s < 0 ? -1 : 1)
const point = (a: T.Vector3, b: T.Vector3, t: number, dx = 0, dy = 0, dz = 0) =>
  a
    .clone()
    .lerp(b, t)
    .add(vec(dx, dy, dz))

// A bundle under tension. The lanky trunk is loosely braided. The loaded
// strands stay taut while the free ends are phase delayed and sag.
export function tether(studio: Studio) {
  const root = new T.Group()
  const fiber = limbs(root, studio, 1600, 11)
  const gait = footing(
    root,
    [
      [-0.145, 0.061, 0.046],
      [0.123, 0.061, -0.068],
    ],
    0.701,
    0.159,
    undefined,
    0.115
  )
  const random = seeded(23145)
  const skull = segment(studio, root, [0, 0, 0], (k) => {
    // A canted, elongated occiput. Bundles emerge from the nape and
    // gather off-centre under the jaw. There are no eyes for the torch.
    shell(
      k,
      [
        [-0.191, 0.002, 0.001, 0.068],
        [-0.177, 0.039, 0.052, 0.068],
        [-0.142, 0.066, 0.071, 0.058],
        [-0.101, 0.072, 0.091, 0.036],
        [-0.07, 0.092, 0.092, 0.029],
        [-0.025, 0.108, 0.121, 0.012],
        [0.014, 0.113, 0.138],
        [0.046, 0.109, 0.154, -0.017],
        [0.089, 0.108, 0.14, -0.039],
        [0.126, 0.084, 0.128, -0.066],
        [0.14, 0.029, 0.079, -0.097],
        [0.143, 0.002, 0.002, -0.111],
      ],
      0x241f1b,
      dermis,
      0.049,
      32
    )
    for (let i = 0; i < 43; i++) {
      const phi = (i * tau) / 43,
        j = 0.082 + 0.044 * random()
      const x = sin(phi) * j,
        z = cos(phi) * (0.087 + random() * 0.067)
      const r = 0.002 + 0.012 * random(),
        q = random()
      const path: V[] = [
        [0.024, -0.243, -0.071],
        [x * 0.37 + 0.025, -0.161, z * 0.66 + 0.052],
        [x * 0.94, -0.011, z + 0.024],
        [x * 1.01 - 0.011, 0.094, z - 0.051],
        [x * 0.64, 0.132 + 0.03 * q, -0.098],
        [x * 0.8, 0.057, -0.18 - q * 0.047],
        [x * 0.53, -0.162, -0.128],
      ]
      k.pipe(path, r, i % 4 ? black : 0x3f372b, dermis, 24, 6)
    }
    for (let n = 0; n < 6; n++) {
      const u = n / 6,
        x = 0.094 - 0.201 * u
      k.pipe(
        [
          [x * 0.46, 0.07, -0.143],
          [x * 0.92, 0.175 - 0.024 * u, -0.134],
          [x * 1.43, 0.143 + 0.081 * u, -0.254],
          [x * 1.39, 0.012, -0.269],
          [x * 0.714, -0.019 - 0.116 * u, -0.177],
        ],
        0.0023 + (0.002 * n) / 6,
        bark,
        dermis,
        15,
        5
      )
    }
    for (let j = 0; j < 4; j++) {
      const offset = j * 0.014
      k.pipe(
        [
          [-0.11, 0.009 + offset, 0.029],
          [-0.034, -0.063 + offset, 0.153],
          [0.027, -0.082 + offset, 0.136],
          [0.096, -0.028 + offset, 0.073],
          [0.124, 0.012 + offset, -0.05],
        ],
        0.007,
        j === 3 ? 0x4a3c2a : oil,
        dermis,
        14,
        7
      )
    }
  })
  const strands = Array.from({ length: 24 }, () => ({
    r: 0.082 + 0.075 * random(),
    phi: random() * tau,
    slack: random(),
    thick: 0.006 + 0.015 * random(),
  }))
  const tendrils = Array.from({ length: 23 }, () => ({
    d: 0.13 + random() ** 1.64 * 1.114,
    seed: random() * tau,
    r: 0.0019 + random() * 0.0056,
  }))
  let gaze = 0,
    last = -100
  function animate(t: number, phase: number, move: number, bend: number, look: number) {
    const { start, chain, end } = fiber
    const landing = gait.tick(t)
    root.userData.step = landing
    const dt = t - last
    last = t
    const twitch = pow(max(0, sin(t * 2.713 + sin(0.91 * t) * 3.1)), 23) * sin(t * 15.23)
    const attention = look + 0.074 * sin(t * 0.763) + 0.027 * twitch
    gaze = T.MathUtils.lerp(gaze, attention, dt < 0 || dt > 0.3 ? 1 : 1 - Math.exp(-dt * 9.1))
    start()
    const left = gait.tracks[0].local,
      right = gait.tracks[1].local
    const shift = T.MathUtils.clamp((left.z - right.z) * 1.53, -1, 1)
    const weight = (left.y - right.y) * 4.13
    const sway = 0.054 * weight + sin(t * 1.114) * 0.014
    const breath = 0.013 * sin(t * 2.331 + 0.32 * sin(t * 1.416))
    const hips = vec(sway, 1.11 - 0.086 * move - 0.094 * bend + 0.019 * Math.abs(weight), -0.039)
    const chest = vec(
      -0.071 - sway * 0.95,
      1.821 - 0.167 * bend - 0.11 * move + breath,
      0.011 + 0.263 * bend + 0.088 * move
    )
    const base = chest.clone().add(vec(0.066, 0.171 - 0.023 * bend, 0.014 + 0.066 * bend))
    const tip = base
      .clone()
      .add(
        vec(
          -0.054 + 0.018 * sin(t * 1.437) + 0.064 * gaze,
          0.139 - 0.081 * bend - 0.013 * twitch,
          0.155 + 0.106 * move
        )
      )
    skull.position.copy(tip)
    skull.rotation.set(
      0.087 + bend * 0.541 + 0.053 * sin(t * 1.817) + 0.034 * twitch,
      gaze,
      -0.204 - 0.219 * bend + 0.052 * cos(t * 1.313) + 0.072 * twitch,
      'YXZ'
    )
    const stalk = point(hips, chest, 0.41, 0.037, 0.0, -0.089),
      sternum = point(hips, chest, 0.817, -0.027, 0, 0.04)
    chain(
      [hips, point(hips, stalk, 0.53), stalk, point(stalk, sternum, 0.34), sternum, chest, base, tip],
      [0.127, 0.103, 0.077, 0.103, 0.164, 0.169, 0.082, 0.071],
      oil,
      dermis
    )
    for (const { r, phi, slack, thick } of strands) {
      const knots = []
      for (let j = 0; j <= 9; j++) {
        const u = j / 9,
          ang = phi + u * 3.96 + sin(phi + t * 0.754) * 0.106
        const radius = r * (1 - 0.471 * sin(pi * u * 1.39))
        knots.push(
          point(
            hips,
            chest,
            u,
            radius * sin(ang) + 0.028 * sin(u * tau),
            (-0.192 * slack + 0.061) * cos(pi * u),
            radius * cos(ang) - 0.089 * sin(u * pi * 1.3)
          )
        )
      }
      knots.push(point(base, tip, 0.821, 0.068 * cos(phi), 0, 0.066 * sin(phi)))
      chain(knots, thick, phi < 1.5 ? sinew : black, dermis)
    }
    for (let j = 0; j < 9; j++) {
      const q = j / 9,
        center = point(chest, hips, q * 0.485)
      for (let s of [-1, 1]) {
        const spread = 0.196 - 0.061 * q + 0.014 * sin(j * 5.71 + s)
        const p = (x: number, y: number, z: number) => center.clone().add(vec(x * s, y + s * 0.016, z))
        chain(
          [
            p(0, 0, -0.141),
            p(0.172 - 0.066 * q, -0.023, -0.137),
            p(spread, -0.061, -0.044),
            p(spread, -0.096, 0.036),
            p(0.147, -0.122, 0.145 - 0.081 * q),
            p(0.087, -0.156, 0.157 - 0.091 * q),
            p(0.022 + 0.017 * sin(j), -0.182 + s * 0.013 * cos(j), 0.143 - 0.084 * q),
          ],
          [0.016, 0.02, 0.016, 0.019, 0.014, 0.017, 0.006],
          j % 3 ? 0x251d19 : 0x30251d,
          dermis
        )
      }
    }
    for (let s of [-1, 1]) {
      const foot = s === -1 ? left : right
      const leg = hips.clone().add(vec(s * 0.12, -0.011 * s, -0.063 * shift * s))
      const knee = tripod(leg, foot, 0.57, 0.625, vec(0.217 * s - 0.111, 0, 1), vec(0, 0, 0))
      const shoulder = chest
        .clone()
        .add(vec(s * 0.305, -0.036 + 0.069 * s + 0.023 * weight, s * (0.073 * shift + 0.036)))
      const folded = (s > 0 ? 0.71 : 0.189) * bend
      const wrist = vec(
        s * (0.331 + 0.047 * cos(phase * 1.29) + 0.104 * bend + 0.016 * s),
        0.57 + 0.154 * s + 0.072 * move + 0.039 * cos(1.47 * t) + 0.432 * folded,
        0.184 + 0.282 * shift * s + 0.32 * folded + 0.057 * sin(t * 1.11 + s)
      )
      const elbow = tripod(shoulder, wrist, 0.718, 0.763, vec(0.47 * s, 0.021, -1), vec(0, 0, 0))
      const tibia = point(knee, foot, 0.325, 0.018 * s, 0, -0.043)
      chain(
        [
          hips,
          leg,
          point(leg, knee, 0.234),
          point(leg, knee, 0.65, 0.017 * s),
          point(leg, knee, 0.916),
          knee,
          point(knee, tibia, 0.21),
          point(knee, tibia, 0.59),
          tibia,
          point(tibia, foot, 0.639),
          foot,
        ],
        [0.11, 0.109, 0.102, 0.077, 0.063, 0.069, 0.064, 0.052, 0.071, 0.041, 0.029],
        oil,
        dermis
      )
      chain(
        [
          base,
          point(base, shoulder, 0.619, 0, 0.007),
          shoulder,
          point(shoulder, elbow, 0.283),
          point(shoulder, elbow, 0.653),
          point(shoulder, elbow, 0.946),
          elbow,
          point(elbow, wrist, 0.05),
          point(elbow, wrist, 0.125),
          point(elbow, wrist, 0.33),
          point(elbow, wrist, 0.729),
          wrist,
        ],
        [0.094, 0.083, 0.086, 0.067, 0.051, 0.043, 0.046, 0.041, 0.057, 0.063, 0.029, 0.027],
        oil,
        dermis
      )
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6,
          c = cos(a),
          v = sin(a)
        for (const [A, B, C, sz] of [
          [leg, knee, foot, 0.073],
          [shoulder, elbow, wrist, 0.056],
        ] as const) {
          chain(
            [
              A,
              point(A, B, 0.276, sz * c, 0.03 * v, sz * v),
              point(A, B, 0.65, sz * v, 0, -sz * c),
              point(A, B, 0.982, -sz * c, 0, -sz * v),
              point(B, C, 0.41, -sz * v, 0, sz * c),
              point(B, C, 0.832, 0.041 * c, 0, 0.036 * v),
              C,
            ],
            i === 2 ? 0.016 : 0.009,
            i % 2 ? sinew : black,
            dermis
          )
        }
      }
      const palm = wrist.clone().add(vec(-s * 0.015, -0.095, 0.034))
      chain(
        [wrist, point(wrist, palm, 0.59, -0.016 * s, 0, 0.009), palm],
        [0.026, 0.041, 0.037],
        black,
        dermis,
        1.22
      )
      // Tendons curl unevenly as load shifts. The longest loose fingers
      // brush the carpet on the low side but cannot cross it.
      for (let j = -2; j <= 2; j++) {
        const hook = 0.037 + 0.017 * sin(t * 3.286 + 1.136 * j) + 0.044 * folded
        const h = min(0.184 + 0.049 * (2 - abs(j)), palm.y - 0.014) * (s < 0 ? 1 : 0.847)
        const side = 0.018 * j,
          spread = 0.009 * j
        const q = (x: number, y: number, z: number) =>
          palm.clone().add(vec((side + x) * s, -h * y, 0.013 * j + z))
        chain(
          [
            wrist,
            q(0, 0, 0),
            q(spread, 0.312, 0.048),
            q(spread, 0.516, 0.059),
            q(spread * 0.83, 0.761, 0.039),
            q(spread * 0.32, 1, -0.018),
            q(-0.027, 0.929, -hook),
          ],
          [0.01, 0.014, 0.012, 0.015, 0.009, 0.007, 0.0012],
          j % 2 ? black : bark,
          dermis
        )
      }
      const toeYaw = gait.tracks[s < 0 ? 0 : 1].yaw
      const toeBase = (x: number, y: number, z: number) =>
        foot.clone().add(vec(cos(toeYaw) * x + sin(toeYaw) * z, y, -sin(toeYaw) * x + cos(toeYaw) * z))
      chain(
        [toeBase(0, 0.092, 0), foot, toeBase(0, -0.024, 0.066), toeBase(0, -0.033, 0.102)],
        [0.034, 0.046, 0.037, 0.027],
        oil,
        dermis
      )
      for (let j = -2; j < 3; j++) {
        const up = max(0, foot.y - 0.061)
        const toe = (u: number, height: number) =>
          toeBase(
            s * 0.026 * u + j * (0.021 + 0.009 * u),
            height - 0.061 + up * 0.32 * u,
            u * (0.212 - 0.023 * abs(j))
          )
        chain(
          [foot, toe(0.37, 0.039), toe(0.631, 0.024), toe(0.85, 0.019), toe(1, 0.004)],
          [0.033, 0.026, 0.021, 0.014, 0.003],
          bark,
          dermis
        )
      }
      for (let i = 0; i < (s < 0 ? 4 : 3); i++) {
        const knot = point(chest, shoulder, 0.17 + i * 0.143)
        const x = s * (0.029 + 0.024 * i)
        const hang = point(knot, elbow, 0.613, x, -0.249 - 0.111 * i, 0.07 * cos(i + t * 0.813))
        const end = point(elbow, wrist, 0.432 + i * 0.069, s * 0.044, -0.036, 0.053)
        const droop = 0.061 + 0.037 * i
        chain(
          [
            knot,
            point(knot, hang, 0.347, x * 0.379, -0.026, 0.047 * cos(t + i)),
            point(knot, hang, 0.711, x * 0.332, -0.028, 0.019),
            hang,
            point(hang, end, 0.233, -0.032 * s, -droop, 0.026),
            point(hang, end, 0.481, -0.043 * s, -droop * 1.14, 0.03),
            point(hang, end, 0.736, -0.019 * s, -droop * 0.86, 0.028),
            end,
          ],
          0.003 + i * 0.00067,
          black,
          dermis
        )
      }
      if (s < 0) {
        // Part of a worn retaining wrap still binds one shoulder.
        for (let n = 0; n < 4; n++) {
          const u = 0.207 + 0.043 * n,
            r = 0.076 - 0.003 * n
          chain(
            [
              point(shoulder, elbow, u),
              point(shoulder, elbow, u + 0.012),
              point(shoulder, elbow, u + 0.036),
              point(shoulder, elbow, u + 0.044),
            ],
            [r - 0.008, r + 0.003, r, r - 0.006],
            n === 1 ? 0x68563c : 0x443c2a,
            twill
          )
        }
      }
    }
    for (const { d, seed, r } of tendrils) {
      const line = []
      for (let j = 0; j <= 7; j++) {
        const k = j / 7
        line.push(
          vec(
            chest.x + sin(seed) * 0.235 + k * 0.12 * sin(seed + t * 1.61 + k),
            chest.y - 0.052 - d * k,
            chest.z + 0.12 * cos(seed) + k * 0.138 * sin(t * 1.618 + seed - k * 2) - k * 0.26 * move
          )
        )
      }
      chain(line, r, oil, dermis)
    }
    end()
  }
  return { root, animate }
}

// Flesh folds over a true cavity under the maxilla. The eyes are deep set.
// The grin depends on reflected light and the angle of the operator's lamp.
export function crescent(studio: Studio) {
  const root = new T.Group(),
    film = limbs(root, studio, 420, 10)
  const crown = segment(studio, root, X, (k) => {
    shell(
      k,
      [
        [-0.207, 0.004, 0.019, -0.074],
        [-0.184, 0.111, 0.098, -0.069],
        [-0.122, 0.179, 0.133, -0.057],
        [-0.046, 0.235, 0.166, -0.044],
        [-0.007, 0.247, 0.201, -0.047],
        [0.041, 0.24, 0.186, -0.039],
        [0.075, 0.231, 0.19, -0.05],
        [0.128, 0.197, 0.151, -0.08],
        [0.166, 0.137, 0.109, -0.096],
        [0.196, 0.061, 0.07, -0.119],
        [0.203, 0.001, 0.001, -0.118],
      ],
      0x141516,
      dermis,
      0.018,
      36
    )
    const rand = seeded(487)
    // The palate is recessed. Pigmented gum and two rows of worn teeth.
    const line = (u: number, d = 0, dy = 0): V => [
      u * 0.213,
      -0.112 + 0.096 * u * u - 0.011 * sin(u * 3.77) + dy,
      0.194 - 0.079 * u * u + d,
    ]
    const arc = (d: number, h: number) =>
      Array.from({ length: 15 }, (_, i) => line((i - 7) / 7, d, h * (1 - ((i - 7) / 7) ** 2)))
    for (let j = 0; j < 7; j++)
      k.pipe(arc(-0.04 + 0.004 * j, (j - 3) * 0.012), 0.017, 0x090607, dermis, 24, 8)
    for (const s of [-1, 1]) {
      k.pipe(arc(-0.008, s * 0.029), 0.012, 0x49352f, wet, 25, 8)
      k.pipe(arc(0.003, s * 0.045), 0.018, 0x181413, wet, 25, 8)
      k.pipe(arc(-0.009, s * 0.062), 0.012, 0x302223, dermis, 25, 8)
      for (let j = 0; j < 7; j++) {
        const x = 0.167 + j * 0.008
        k.pipe(
          [
            [s * 0.019, 0.046 - j * 0.014, 0.152],
            [s * 0.079, 0.074 - j * 0.017, 0.127],
            [s * x, 0.076 - j * 0.014, 0.117],
            [s * (x + 0.033), 0.105 - j * 0.022, 0.053],
            [s * 0.157, 0.127 - j * 0.028, -0.09],
          ],
          0.017 - j * 0.0016,
          j % 2 ? 0x161517 : 0x23201e,
          dermis,
          15,
          7
        )
      }
      k.pipe(
        [
          [s * 0.198, -0.018, 0.112],
          [s * 0.207, -0.119, 0.06],
          [s * 0.137, -0.182, 0.082],
          [s * 0.041, -0.185, 0.126],
          [0, -0.166, 0.159],
        ],
        0.021,
        0x181514,
        dermis,
        16,
        7
      )
      k.ball(
        [s * 0.089, 0.042 + 0.003 * s, 0.134],
        [0.063, 0.032, 0.029],
        0x090909,
        dermis,
        [0, 0.28 * s, 0.112 * s],
        17
      )
      for (let j = 0; j < 15; j++) {
        const a = j * 0.017
        k.pipe(
          [
            [s * 0.17, 0.106, -0.069],
            [s * (0.221 + 0.007 * sin(j * 4)), 0.059 - a, -0.106],
            [s * (0.241 - 0.014 * cos(j * 4.61)), -0.04 - a, -0.173],
            [s * 0.199, -0.198 - a * 0.94, -0.247],
          ],
          0.0016 + 0.003 * rand(),
          0x292627,
          dermis,
          9,
          5
        )
      }
    }
    for (let j = -13; j <= 13; j++) {
      const u = (j + 0.183 * rand()) / 13.3,
        m = abs(u)
      const h = (0.022 + 0.022 * rand()) * (1 - 0.74 * m * m)
      const y = 0.022 * (1 - u * u)
      const color: V = [0.38 + 0.213 * rand(), 0.34 + 0.152 * rand(), 0.218 + 0.094 * rand()]
      const end = line(u * 0.993, 0.008, y - h)
      k.rod(line(u, 0, y + 0.017), line(u, 0.006, y), 0.005, color, horn, 0.008, 8)
      k.rod(line(u, 0.006, y), end, 0.008, color, horn, 0.002 + rand() * 0.003, 8)
      if (j !== -6 && j !== 7)
        k.rod(
          line(u + 0.027, -0.002, -y - 0.014),
          line(u + 0.024, 0.002, -y + h * 0.417),
          0.0068,
          0xbaa683,
          horn,
          0.003,
          7
        )
    }
  })
  const eyes = [-1, 1].map((s, j) =>
    segment(studio, crown, [s * 0.087, 0.041 + 0.003 * s, 0.154], (k) => {
      k.ball(X, [0.024, 0.017, 0.014], 0x9c8759, cornea, [0.034, 0.223 * s, 0.167 * s], 17)
      k.ball(
        [0.0009 * s, -0.001, 0.009],
        [0.009, 0.013, 0.006],
        0x0f0e0d,
        cornea,
        [0.041, 0.144 * s, 0.073 * s],
        14
      )
      k.ball([-0.006, 0.005, 0.014], [0.0029, 0.0024, 0.0017], 0xb0a37e, cornea)
      k.ball([s * 0.055, 0.007, 0.002], [0.008, 0.006, 0.004], j ? 0x53462b : 0x716145, cornea)
    })
  )
  const feet = [vec(-0.227, -1.207, -0.109), vec(0.253, -1.207, -0.023)]
  root.userData.prints = feet.map((point) => ({ point, radius: 0.094, height: -1.207 }))
  function animate(t: number, lean: number, blink: number, roll: number, look: number) {
    const open = min(1, abs(lean) * 1.27)
    const shiver = 0.027 * sin(2.071 * t + 0.281 * sin(t * 4.317))
    crown.position.set(lean, -0.182 * (1 - open) + shiver, 0.061 + 0.192 * open)
    crown.rotation.set(
      0.107 + 0.061 * sin(t * 1.783),
      -0.181 * lean + look,
      0.047 * sin(t * 1.169) + roll,
      'YXZ'
    )
    eyes.forEach((o, i) => {
      o.scale.y = max(0.01, blink * (1 - pow(max(0, sin(t * 1.21 + i * 0.081 + sin(t * 0.712))), 62)))
    })
    film.start()
    const neck = crown.position.clone().add(vec(-lean * 0.138, -0.094, -0.127))
    const hip = vec(lean * 0.08, -0.661, -0.154)
    const spine = point(hip, neck, 0.49, 0.012, 0.117, -0.133)
    const breast = point(spine, neck, 0.784, 0, 0.03, 0.024)
    film.chain(
      [hip, point(hip, spine, 0.37), spine, point(spine, neck, 0.35), breast, neck, crown.position],
      [0.113, 0.104, 0.136, 0.172, 0.16, 0.128, 0.094],
      oil,
      dermis
    )
    for (const [i, s] of [-1, 1].entries()) {
      const end = feet[i],
        leg = hip.clone().add(vec(s * 0.12, 0, 0))
      const knee = tripod(leg, end, 0.347, 0.401, vec(1 * s, 0.06, 0.788), vec(0, 0, 0))
      film.chain(
        [
          hip,
          leg,
          point(leg, knee, 0.28),
          point(leg, knee, 0.876),
          knee,
          point(knee, end, 0.105),
          point(knee, end, 0.346),
          point(knee, end, 0.863),
          end,
        ],
        [0.107, 0.089, 0.092, 0.058, 0.063, 0.049, 0.057, 0.029, 0.037],
        black,
        dermis
      )
      for (let j = -2; j <= 2; j++)
        film.chain(
          [
            end,
            end.clone().add(vec(j * 0.022, -0.021, 0.074)),
            end.clone().add(vec(j * 0.026, -0.039, 0.138 - 0.037 * abs(j))),
          ],
          [0.018, 0.021, 0.003],
          oil,
          dermis
        )
      const reach = s * lean > 0 ? open : 0
      const shoulder = breast.clone().add(vec(s * 0.217, -0.021, 0.027))
      // The nearest exposed corner of a 780 × 800 mm column expressed
      // in the creature's frame, allowing the fingers to hook round it.
      const yaw = root.rotation.y,
        n = sin(yaw),
        c = cos(yaw)
      const edge = s * (abs(c) * 0.396 + abs(n) * 0.406)
      const depth = 0.979 + s * (n * f(c) * 0.396 - c * f(n) * 0.406)
      const hook = min(1, reach * 1.171)
      const hand = vec(s * 0.318, -0.914 + 0.026 * sin(t * 1.52 + s), 0.171).lerp(
        vec(edge + s * 0.071, -0.397, min(0.994, depth - 0.053)),
        hook
      )
      const elbow = tripod(shoulder, hand, 0.515, 0.578, vec(s * 0.991, 0.0, -0.519), vec(0, 0, 0))
      film.chain(
        [
          neck,
          shoulder,
          point(shoulder, elbow, 0.312),
          point(shoulder, elbow, 0.924),
          elbow,
          point(elbow, hand, 0.078),
          point(elbow, hand, 0.296),
          point(elbow, hand, 0.92),
          hand,
        ],
        [0.11, 0.091, 0.069, 0.043, 0.052, 0.037, 0.053, 0.026, 0.034],
        oil,
        dermis
      )
      for (let j = -2; j <= 2; j++) {
        const x = j * 0.023,
          y = 0.023 * abs(j)
        const joint = (u: number, v: number, z: number, h: number, l: number, d: number) =>
          hand.clone().add(vec(u, v, z).lerp(vec(h * s, l, d), hook))
        film.chain(
          [
            hand,
            joint(x, -0.061, 0.037, -0.021, x - 0.013, 0.073),
            joint(1.37 * x, y - 0.162, 0.096, -0.044, x * 1.29 - 0.027, 0.137 - y),
            joint(1.26 * x, y - 0.218, 0.134, -0.079, x * 1.43 - 0.038, 0.168 - y),
            joint(0.86 * x, y - 0.207, 0.164, -0.122, x * 1.54 - 0.042, 0.143 - y),
          ],
          [0.016, 0.013, 0.011, 0.009, 0.004],
          0x211d19,
          wet
        )
      }
    }
    for (let i = 0; i < 21; i++) {
      const a = (i * tau) / 21,
        x = sin(a)
      const b = neck.clone().add(vec(x * 0.166, 0.144 * cos(a), -0.076))
      const d = point(hip, spine, 0.43, 0.228 * x, 0.144 * cos(a), -0.068)
      film.chain(
        [
          b,
          point(b, d, 0.37, x * 0.047, 0.004, -0.027),
          point(b, d, 0.67, x * 0.033, -0.083, 0.024 * sin(t + a)),
          d,
        ],
        [0.017, 0.012, 0.009, 0.003],
        i % 3 ? black : sinew,
        dermis
      )
    }
    film.end()
  }
  return { root, animate }
}

// Desiccated isopod, with thick overlapping tergites, pitted plates and
// flexible, short brown setae on the limbs. The two palps work separately.
export function stoker(studio: Studio) {
  const root = new T.Group(),
    fibers = limbs(root, studio, 1180, 9)
  const rust = 0x45281d,
    hard = 0x371f14,
    wax = 0x6e4227,
    edge = 0x7d5630
  const rand = seeded(55871)
  const carapace = segment(studio, root, X, (k) => {
    k.ball([0, 0.008, -0.196], [0.212, 0.139, 0.399], hard, dermis, [0.102, 0.008, 0.0], 23)
    for (let j = 0; j < 10; j++) {
      const u = j / 9,
        r = 0.188 + 0.045 * sin(0.51 + j * 0.44) - 0.069 * u
      const y = 0.031 + 0.039 * sin(j * 0.462),
        z = -0.041 - j * 0.056
      const tilt = 0.24 - 0.504 * u
      const scale = 0.983 - 0.311 * u
      k.ball(
        [0, y, z],
        [r, 0.158 * scale, 0.117],
        j % 3 ? rust : 0x3d241d,
        chitin,
        [tilt, 0.026 * sin(j), 0.013 * cos(j)],
        19
      )
      k.ball(
        [0, y - 0.007, z - 0.021],
        [r * 1.018, 0.16 * scale, 0.096],
        j % 3 ? 0x603520 : wax,
        chitin,
        [tilt, 0, 0.024 * cos(j)],
        21
      )
      for (const s of [-1, 1]) {
        k.pipe(
          [
            [0, y + 0.157 * scale, z - 0.033],
            [s * r * 0.434, y + 0.146 * scale, z - 0.048],
            [s * r * 0.838, y + 0.093 * scale, z - 0.057],
            [s * r, y + 0.024, z - 0.064],
            [s * r * 0.97, y - 0.05, z - 0.053],
          ],
          0.0046,
          edge,
          chitin,
          17,
          5
        )
        k.rod(
          [s * r * 0.859, y + 0.023, z - 0.047],
          [s * r * 1.074, y - 0.044, z - 0.136],
          0.029,
          wax,
          horn,
          0.001,
          8
        )
        for (let l = 0; l < 3; l++) {
          const f = 0.142 + l * 0.183
          k.ball(
            [s * r * f, y + 0.147 * scale * sqrt(1 - f * f), z - 0.021],
            [0.015, 0.014, 0.021],
            l % 2 ? wax : bark,
            chitin,
            [0.317, 0.127 * s, 0],
            8
          )
        }
      }
    }
    k.ball([0, 0.02, 0.078], [0.243, 0.167, 0.197], hard, chitin, X, 21)
    for (const s of [-1, 1]) {
      k.ball([0.139 * s, 0.057, 0.131], [0.123, 0.123, 0.186], 0x512f1f, chitin, [-0.337, -0.268 * s, 0], 22)
      k.pipe(
        [
          [s * 0.212, -0.043, -0.117],
          [s * 0.254, 0.038, 0.04],
          [s * 0.207, 0.097, 0.207],
          [s * 0.131, 0.102, 0.293],
        ],
        0.012,
        edge,
        chitin,
        16,
        8
      )
    }
    k.ball([0, 0.077, 0.186], [0.198, 0.135, 0.149], rust, chitin, [-0.311, 0, 0.016], 27)
    k.ball([0, 0.006, 0.286], [0.139, 0.122, 0.137], 0x271511, dermis, [0.19, 0, 0.02], 21)
    k.ball([0, -0.041, 0.363], [0.106, 0.063, 0.079], 0x19100c, wet, [0.31, 0, 0], 19)
    for (const s of [-1, 1]) {
      k.pipe(
        [
          [0, 0.187, 0.244],
          [s * 0.086, 0.171, 0.248],
          [s * 0.141, 0.102, 0.301],
          [s * 0.142, 0.071, 0.321],
          [s * 0.123, 0.008, 0.306],
        ],
        0.016,
        edge,
        chitin,
        17,
        7
      )
      k.ball(
        [s * 0.097, 0.086, 0.321],
        [0.064, 0.049, 0.053],
        0x221a15,
        chitin,
        [0, s * 0.292, -0.27 * s],
        16
      )
      for (let l = 0; l < 3; l++) {
        const rad = 0.025 - 0.006 * l
        k.ball(
          [s * (0.079 + l * 0.032), 0.087 + 0.013 * cos(l * 2.971), 0.36 - 0.012 * l],
          [rad, rad * 0.917, rad],
          0x1b130f,
          cornea,
          X,
          14
        )
      }
      for (let j = 0; j < 34; j++) {
        const a = j * 0.184
        const x = sin(a) * 0.132,
          z = 0.262 + 0.119 * cos(a)
        k.rod([x, 0.046, z], [x * 1.237, -0.002 - 0.031 * rand(), z + 0.031], 0.0026, wax, dermis, 0.0004, 4)
      }
    }
  })
  const anchors: V[] = [],
    groups: number[] = []
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      anchors.push([s * (0.478 + 0.194 * sin(0.187 + j * 0.983)), 0.006, (j - 1.536) * 0.373])
      groups.push((j + (s === 1 ? 1 : 0)) % 2)
    }
  const legs = footing(root, anchors, 0.394, 0.139, groups, 0.073)
  function animate(t: number, phase: number, pace: number, crouch: number, probe: number) {
    const h = 0.297 - 0.083 * crouch + (0.009 + 0.011 * pace) * cos(phase * 2) + 0.008 * sin(t * 6.323)
    carapace.position.set(0.013 * pace * sin(phase), h, 0)
    carapace.rotation.set(
      0.046 * sin(t * 3.371) - crouch * 0.056,
      0.067 * pace * cos(phase) + probe * 0.157,
      0.062 * pace * sin(phase)
    )
    legs.tick(t)
    const world = (x: number, y: number, z: number) =>
      vec(x, y, z).applyQuaternion(carapace.quaternion).add(carapace.position)
    fibers.start()
    const draw = fibers.chain
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1,
        j = i % 4,
        reach = (j - 1.536) * 0.373
      const hip = world(s * 0.151, 0.011, reach * 0.418)
      const tip = legs.tracks[i].local
      const elbow = tripod(hip, tip, 0.434, 0.553, vec(0.123 * s, 1, 0.116 * reach), vec(0, 0, 0))
      const heel = point(elbow, tip, 0.814, 0.051 * s, 0, 0.02 * reach)
      draw(
        [
          hip,
          point(hip, elbow, 0.197),
          point(hip, elbow, 0.246),
          point(hip, elbow, 0.329),
          point(hip, elbow, 0.617),
          point(hip, elbow, 0.864),
          point(hip, elbow, 0.969),
          elbow,
        ],
        [0.056, 0.068, 0.059, 0.046, 0.038, 0.029, 0.039, 0.036],
        j % 2 ? rust : hard,
        chitin
      )
      draw(
        [
          point(hip, elbow, 0.941),
          point(hip, elbow, 0.982),
          elbow,
          point(elbow, heel, 0.049),
          point(elbow, heel, 0.079),
        ],
        [0.041, 0.048, 0.045, 0.029, 0.035],
        bark,
        dermis
      )
      draw(
        [
          elbow,
          point(elbow, heel, 0.088),
          point(elbow, heel, 0.174, s * 0.009),
          point(elbow, heel, 0.32, s * 0.011),
          point(elbow, heel, 0.689, s * 0.014),
          point(elbow, heel, 0.967),
          heel,
        ],
        [0.034, 0.039, 0.044, 0.04, 0.027, 0.016, 0.019],
        rust,
        chitin
      )
      draw(
        [point(elbow, heel, 0.93), heel, point(heel, tip, 0.257), point(heel, tip, 0.745, 0, -0.004), tip],
        [0.012, 0.021, 0.015, 0.009, 0.0058],
        hard,
        horn
      )
      draw(
        [point(heel, tip, 0.837), tip, tip.clone().add(vec(-0.009 * s, -0.0049, 0.014))],
        [0.0061, 0.0056, 0.0007],
        hard,
        horn
      )
      draw(
        [
          point(hip, elbow, 0.34),
          point(hip, elbow, 0.483, 0.013 * s, 0, 0.036),
          point(hip, elbow, 0.881),
          point(elbow, heel, 0.27),
        ],
        [0.011, 0.008, 0.006, 0.003],
        wax,
        chitin
      )
      for (let l = 0; l < 8; l++) {
        const u = 0.124 + l * 0.094,
          spike = point(elbow, heel, u, s * 0.014)
        draw(
          [
            spike,
            spike.clone().add(vec(0.036 * s, 0.003, 0.012)),
            spike.clone().add(vec((0.048 + 0.033 * (1 - u)) * s, 0.038 - 0.011 * u, 0.012 * sin(l))),
          ],
          [0.009, 0.006, 0.00021],
          l % 3 ? hard : edge,
          horn
        )
      }
      for (const u of [0.121, 0.27, 0.733]) {
        const r = u < 0.35 ? 0.045 : 0.026
        draw(
          [
            point(elbow, heel, u, 0.011 * s),
            point(elbow, heel, u + 0.018, 0.011 * s),
            point(elbow, heel, u + 0.025, 0.011 * s),
          ],
          [r * 0.943, r, r * 0.9],
          wax,
          chitin
        )
      }
    }
    for (const s of [-1, 1]) {
      const c = sin(t * 5.31 + s) * 0.063 + 0.073 * cos(t * 3.846 + 0.419 * s)
      const c2 = 0.021 * sin(t * 6.57 + s) + 0.012 * sin(t * 13.33)
      const d = 0.081 + c2
      draw(
        [
          world(s * 0.077, -0.018, 0.362),
          world(s * 0.112, -0.043, 0.411),
          world(s * 0.126, -0.067, 0.456),
          world(s * d, -0.094, 0.497),
          world(s * (0.017 + c2), -0.116, 0.523),
        ],
        [0.033, 0.036, 0.029, 0.018, 0.001],
        wax,
        chitin
      )
      for (let j = 0; j < 4; j++) {
        const x = s * (0.027 + 0.019 * j)
        draw(
          [
            world(x, -0.021, 0.382),
            world(x * 1.18, -0.093, 0.422),
            world(x * 1.47, -0.111 + c2, 0.445),
            world(x * 0.69, -0.101 + 0.41 * c2, 0.481),
          ],
          [0.009, 0.008, 0.006, 0.001],
          j % 2 ? edge : hard,
          horn
        )
      }
      const sweep = s * (0.312 + 0.14 * cos(t * 1.884 + 0.94 * s)) + 0.198 * probe
      draw(
        [
          world(s * 0.069, 0.112, 0.289),
          world(s * 0.093, 0.163, 0.379),
          world(s * 0.149, 0.186 + c * 0.37, 0.466),
          world(s * 0.17, 0.213 + c * 0.49, 0.539),
          world(s * 0.203, 0.239 + c * 0.64, 0.636),
          world(s * 0.264, 0.243 + c * 0.92, 0.73),
          world(0.873 * sweep, 0.216 + c, 0.817),
          world(sweep, 0.16 + c, 0.874),
          world(sweep * 1.17, 0.087 + c, 0.939),
        ],
        [0.014, 0.012, 0.009, 0.007, 0.005, 0.004, 0.0035, 0.002, 0.0005],
        bark,
        dermis
      )
      draw(
        [
          world(s * 0.069, 0.003, -0.529),
          world(s * 0.103, 0.029, -0.626),
          world(s * 0.197, 0.057 + c * 0.526, -0.718),
          world(s * 0.233, 0.106 + c, -0.786),
        ],
        [0.026, 0.021, 0.012, 0.0017],
        hard,
        chitin
      )
    }
    fibers.end()
  }
  return { root, animate }
}
