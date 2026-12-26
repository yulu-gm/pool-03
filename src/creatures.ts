import * as T from 'three'
import type { V } from './plan'
import { type Studio, pi, dirX, X, seeded } from './workshop'
import { limbs, segment, shell, tripod, vec, tau } from './puppet'
const { abs, sin, cos, sqrt, pow, max, min } = Math
const black = 0x151314,
  bark = 0x332621,
  sinew = 0x322e27,
  oil = 0x171413,
  bone = 0xccc096,
  scab = 0x522f22
const f = (s: number) => (s < 0 ? -1 : 1)
const walk = (t: number) => (Math.asin(Math.sin(t)) * 2) / pi
const point = (a: T.Vector3, b: T.Vector3, t: number, dx = 0, dy = 0, dz = 0) =>
  a
    .clone()
    .lerp(b, t)
    .add(vec(dx, dy, dz))

// A bundle under tension. The lanky trunk is loosely braided. The loaded
// strands stay taut while the free ends are phase delayed and sag.
export function tether(studio: Studio) {
  const root = new T.Group()
  const fiber = limbs(root, studio, 1420, 7)
  const random = seeded(23145)
  const skull = segment(studio, root, [0, 0, 0], (k) => {
    shell(
      k,
      [
        [-0.178, 0.021, 0.049, 0.01],
        [-0.083, 0.087, 0.091, 0.013],
        [0.06, 0.117, 0.128],
        [0.129, 0.138, 0.105, -0.013],
        [0.188, 0.037, 0.05],
      ],
      black,
      15,
      0.19,
      22
    )
    for (let i = 0; i < 34; i++) {
      const phi = (i * tau) / 34
      const x = sin(phi) * (0.069 + random() * 0.089),
        z = cos(phi) * (0.07 + random() * 0.068)
      const r = 0.003 + 0.016 * random(),
        q = random()
      k.pipe(
        [
          [0, -0.23, -0.07],
          [x * 0.47, -0.11, 0.048 + z],
          [x * 0.96, 0.002, z + 0.059],
          [x * 1.08, 0.167, z],
          [x * 0.66, 0.241 * q, -0.067],
          [x * 0.53, -0.186, -0.073],
        ],
        r,
        i % 4 ? black : sinew,
        15,
        14,
        6
      )
    }
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.046,
        y = 0.178 + 0.128 * random()
      k.pipe(
        [
          [a * 0.43, 0.106, 0],
          [a * 0.693, y, -0.037],
          [a * 1.29, y + 0.046, -0.083],
          [a * 1.473, y - 0.025, -0.121],
        ],
        0.006,
        black,
        15,
        9,
        5
      )
    }
  })
  const strands = Array.from({ length: 23 }, () => ({
    r: 0.073 + 0.069 * random(),
    phi: random() * tau,
    slack: random(),
    thick: 0.007 + 0.018 * random(),
  }))
  const tendrils = Array.from({ length: 19 }, () => ({
    d: 0.24 + random() * 0.975,
    seed: random() * tau,
    r: 0.001 + random() * 0.006,
  }))
  function animate(t: number, phase: number, move: number, bend: number, look: number) {
    const { start, chain, end } = fiber
    start()
    const sway = 0.046 * sin(phase) * move + sin(t * 1.114) * 0.019
    const jitter = 0.057 * pow(max(0.0, sin(5.23 * t)), 9)
    const hips = vec(sway, 1.134 - 0.109 * move - 0.109 * bend + 0.026 * cos(phase * 2) * move, 0.0)
    const chest = vec(
      -0.073 - sway * 1.12,
      1.913 - 0.143 * bend - 0.17 * move + 0.023 * sin(t * 2.74),
      0.052 + 0.264 * bend
    )
    const base = chest.clone().add(vec(0.082, 0.164, 0.03))
    const tip = base
      .clone()
      .add(vec(-0.032 + 0.026 * sin(t * 1.437), 0.155 - 0.076 * bend, 0.136 + 0.114 * move))
    skull.position.copy(tip)
    skull.rotation.set(
      0.181 + bend * 0.58 + 0.041 * sin(t * 2.937),
      look + jitter * 1.32 + 0.16 * sin(t * 0.746),
      -0.183 + 0.081 * cos(t * 2.04) + jitter
    )
    chain(
      [hips, point(hips, chest, 0.38, 0.02, 0, -0.037), chest, base, tip],
      [0.118, 0.079, 0.142, 0.071, 0.061],
      oil
    )
    for (const { r, phi, slack, thick } of strands) {
      const knots = []
      for (let j = 0; j <= 7; j++) {
        const u = j / 7,
          ang = phi + u * 4.58 + sin(phi + t) * 0.23
        const radius = r * (1 - 0.46 * sin(pi * u * 1.366))
        knots.push(
          point(
            hips,
            chest,
            u,
            radius * sin(ang),
            (-0.216 * slack + 0.061) * cos(pi * u),
            radius * cos(ang) - 0.053 * sin(u * pi)
          )
        )
      }
      knots.push(point(base, tip, 0.763, 0.068 * cos(phi), 0, 0.075 * sin(phi)))
      chain(knots, thick, phi < 1.5 ? sinew : black)
    }
    for (let j = 0; j < 8; j++) {
      const q = j / 8,
        center = point(chest, hips, q * 0.481)
      for (let s of [-1, 1]) {
        chain(
          [
            center.clone().add(vec(0, 0, -0.123)),
            center.clone().add(vec(s * (0.221 - q * 0.074), -0.057, -0.016)),
            center.clone().add(vec(0.171 * s, -0.101, 0.146)),
            center.clone().add(vec(0.069 * s, -0.129, 0.147)),
          ],
          [0.019, 0.016, 0.013, 0.006],
          j % 3 ? black : bark
        )
      }
    }
    for (let s of [-1, 1]) {
      const cycle = phase + (s > 0 ? 0 : pi)
      const leg = hips.clone().add(vec(s * 0.128, 0, 0))
      const up = move * Math.pow(max(0, cos(cycle)), 1.31)
      const foot = vec(s * (0.189 + 0.053 * move), 0.077 + 0.184 * up, 0.085 * s + walk(cycle) * 0.48 * move)
      const knee = tripod(leg, foot, 0.579, 0.624, vec(0.46 * s, 0, 1), vec(0, 0, 0))
      const shoulder = chest.clone().add(vec(s * 0.341, -0.028 + 0.042 * s, 0.032 * s))
      const wrist = vec(
        s * (0.45 + 0.104 * cos(phase) + 0.2 * bend),
        0.608 + 0.093 * s + 0.083 * move + 0.061 * cos(1.47 * t),
        0.26 - 0.481 * sin(cycle) * move + 0.714 * bend
      )
      const elbow = tripod(shoulder, wrist, 0.766, 0.804, vec(0.83 * s, 0.027, -1), vec(0, 0, 0))
      chain(
        [leg, point(leg, knee, 0.321), knee, point(knee, foot, 0.35), foot],
        [0.106, 0.085, 0.062, 0.066, 0.038],
        oil
      )
      chain(
        [base, shoulder, point(shoulder, elbow, 0.526), elbow, point(elbow, wrist, 0.23), wrist],
        [0.102, 0.087, 0.064, 0.047, 0.057, 0.025],
        oil
      )
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6,
          c = cos(a),
          v = sin(a)
        for (const [A, B, C, sz] of [
          [leg, knee, foot, 0.074],
          [shoulder, elbow, wrist, 0.065],
        ] as const) {
          chain(
            [
              A,
              point(A, B, 0.276, sz * c, 0.03 * v, sz * v),
              point(A, B, 0.65, sz * v, 0, -sz * c),
              point(A, B, 0.982, -sz * c, 0, -sz * v),
              point(B, C, 0.427, -sz * v, 0, sz * c),
              point(B, C, 0.882, 0.041 * c, 0, 0.036 * v),
              C,
            ],
            i === 2 ? 0.018 : 0.011,
            i % 2 ? sinew : black
          )
        }
      }
      for (let j = -2; j < 3; j++) {
        const hook = 0.075 + 0.034 * sin(t * 4.61 + 1.479 * j)
        const h = 0.232 + 0.064 * (2 - abs(j))
        const a = wrist.clone().add(vec(j * 0.026, -0.108, 0.02 * j))
        chain(
          [
            wrist,
            a,
            a.clone().add(vec(j * 0.038, -h * 0.44, 0.087)),
            a.clone().add(vec(j * 0.047, -h, 0.04)),
            a.clone().add(vec(j * 0.033, -h + 0.014, -hook)),
          ],
          [0.016, 0.024, 0.018, 0.011, 0.001],
          black
        )
        const b = foot.clone().add(vec(0.028 * j, -0.03, 0.083))
        chain(
          [foot, b, b.clone().add(vec(j * 0.019, -0.019, 0.16 - 0.025 * abs(j)))],
          [0.037, 0.026, 0.004],
          bark
        )
      }
      for (let i = 0; i < 6; i++) {
        const u = 0.141 + i * 0.114
        const knot = point(chest, shoulder, u)
        const x = s * (0.086 + 0.034 * i)
        const hang = point(knot, elbow, 0.716, x, -0.186 - 0.087 * i, 0.13 * cos(i + t))
        chain(
          [
            knot,
            point(knot, hang, 0.4, x * 0.493, 0, 0.14 * cos(t + i)),
            hang,
            point(elbow, wrist, 0.51, s * 0.053, -0.036, 0.042),
          ],
          0.006 + i * 0.001,
          black
        )
      }
    }
    for (const { d, seed, r } of tendrils) {
      const line = []
      for (let j = 0; j <= 8; j++) {
        let k = j / 8
        line.push(
          vec(
            chest.x + sin(seed) * 0.25 + k * 0.136 * sin(seed + t * 1.61 + k),
            chest.y - 0.052 - d * k,
            chest.z + 0.129 * cos(seed) + k * 0.17 * sin(t * 1.96 + seed - k * 2) - k * 0.26 * move
          )
        )
      }
      chain(line, r, oil)
    }
    end()
  }
  return { root, animate }
}

// The dark-adapted animal keeps a small pair of upper and two lateral eyes
// out of alignment. Its stationary grin is a raised edge of translucent teeth.
export function crescent(studio: Studio) {
  const root = new T.Group(),
    film = limbs(root, studio, 280, 8)
  const crown = segment(studio, root, X, (k) => {
    shell(
      k,
      [
        [-0.294, 0.027, 0.064, -0.035],
        [-0.237, 0.177, 0.154, -0.005],
        [-0.183, 0.246, 0.197, -0.027],
        [-0.074, 0.304, 0.233, -0.038],
        [0.013, 0.315, 0.197, -0.024],
        [0.096, 0.269, 0.188, -0.034],
        [0.142, 0.247, 0.18, -0.047],
        [0.234, 0.196, 0.143, -0.052],
        [0.29, 0.106, 0.108, -0.068],
        [0.306, 0.028, 0.051, -0.067],
      ],
      0x0a0a0c,
      15,
      0.057,
      27
    )
    k.ball([0, -0.063, 0.064], [0.277, 0.126, 0.127], 0x040305, 6, [0.12, 0, 0.024])
    for (let s of [-1, 1]) {
      for (let i = 0; i < 5; i++)
        k.pipe(
          [
            [s * 0.279, 0.016, -0.058],
            [s * (0.207 + i * 0.018), 0.081 + 0.023 * i, 0.116],
            [s * 0.127, 0.165 + i * 0.021, 0.113],
            [s * 0.037, 0.127 + 0.034 * i, 0.131],
          ],
          0.013,
          0x12100f,
          6,
          14,
          6
        )
      k.pipe(
        [
          [s * 0.261, -0.043, 0.112],
          [s * 0.218, -0.186, 0.101],
          [s * 0.147, -0.227, 0.102],
          [s * 0.021, -0.25, 0.133],
        ],
        0.023,
        black,
        6
      )
    }
    const rand = seeded(487)
    for (let j = -15; j <= 15; j++) {
      const u = j / 15,
        x = u * 0.281
      const y = -0.162 + 0.152 * u * u - 0.011 * sin(u * 4),
        z = 0.199 - 0.082 * u * u
      const h = (0.53 + 0.853 * rand()) * (0.049 - 0.023 * abs(u))
      const c: V = [0.228 + 0.102 * rand(), 0.291 + 0.158 * rand(), 0.251 + 0.073 * rand()]
      k.cyl([x, y, z], 0.011, h, c, 18, [0.027, -u * 0.81, u * 0.804], 0.001, 7)
      k.cyl(
        [x + 0.008, y - 0.045 + 0.025 * u * u, z - 0.011],
        0.001,
        h * 0.73,
        [0.154, 0.201, 0.134],
        18,
        [0.031, -u * 0.81, u * 0.813],
        0.009,
        6
      )
    }
  })
  const eyes = [-1, 1].flatMap((s) =>
    [0, 1, 2].map((j) =>
      segment(
        studio,
        crown,
        [s * (0.097 + 0.055 * j), 0.049 + 0.019 * s - 0.02 * j, 0.169 - 0.014 * j],
        (k) => {
          const r = [0.026, 0.012, 0.009][j]
          k.ball(X, [r * 0.93, r * 0.76, r * 0.551], [0.79, 0.92, 0.814], 18)
          k.ball([0.003 * s, 0, r * 0.471], [r * 0.124, r * 0.83, r * 0.134], 0x050506)
        }
      )
    )
  )
  function animate(t: number, lean: number, blink: number, roll: number) {
    crown.position.set(lean, 0.034 * sin(t * 2.46), 0.108 + 0.173 * lean)
    crown.rotation.set(-0.014 + 0.034 * sin(t), lean * 0.14, 0.14 * sin(t * 1.39) + roll)
    eyes.forEach((o, i) => {
      o.scale.y = max(0.017, blink * (1 - pow(max(0, sin(t * 1.21 + i * 0.211)), 36)))
    })
    film.start()
    const neck = vec(lean, 0.016, -0.112)
    const spine = vec(0.084, -0.43, -0.241)
    film.chain(
      [neck, point(neck, spine, 0.56), spine, vec(0.08, -0.697, -0.213)],
      [0.14, 0.193, 0.117, 0.029],
      oil
    )
    for (let s of [-1, 1]) {
      const end = vec(0.102 + s * 0.257, -1.25, -0.037)
      film.chain(
        [spine, vec(0.07 + s * 0.264, -0.811, 0.028), vec(s * 0.246, -1.14, -0.083), end],
        [0.063, 0.069, 0.025, 0.014],
        black
      )
      const elbow = vec(lean + s * (0.484 + 0.047 * sin(t + s)), -0.36, -0.042)
      const hand = vec(0.118 + s * 0.39, -0.862, 0.053)
      film.chain(
        [neck, vec(lean + s * 0.251, -0.238, -0.132), elbow, hand],
        [0.083, 0.096, 0.062, 0.024],
        oil
      )
      for (let j = -2; j <= 2; j++)
        film.chain(
          [
            hand,
            hand.clone().add(vec(j * 0.038, -0.143, 0.092)),
            hand.clone().add(vec(j * 0.017, -0.221, 0.184)),
          ],
          [0.021, 0.012, 0.002],
          oil
        )
    }
    for (let i = 0; i < 23; i++) {
      const a = (i * tau) / 23,
        x = sin(a)
      const b = vec(lean + x * 0.243, -0.082 + 0.109 * cos(a), -0.071)
      const d = vec(0.064 + 0.31 * x, -0.664 + 0.151 * cos(a), -0.216)
      film.chain(
        [
          b,
          point(b, d, 0.36, x * 0.046, 0.021, 0.103 * sin(t + a)),
          point(b, d, 0.67, x * 0.022, -0.083, 0.036),
          d,
        ],
        [0.016, 0.011, 0.008, 0.002],
        black
      )
    }
    film.end()
  }
  return { root, animate }
}

// A thermal scavenger. Eight independently planted legs alternate in diagonal
// groups. The prothorax and abdomen pivot in opposite directions as it turns.
export function stoker(studio: Studio) {
  const root = new T.Group(),
    fibers = limbs(root, studio, 480, 8)
  const shell = segment(studio, root, X, (k) => {
    k.ball([0, 0.031, -0.327], [0.218, 0.205, 0.318], bark, 15, [0.11, 0, 0])
    for (let j = 0; j < 9; j++) {
      const r = 0.197 - 0.006 * j
      k.ball(
        [0, 0.026 + 0.128 * sin(j * 0.349), -0.045 - j * 0.065],
        [r, 0.096, 0.083],
        j % 2 ? 0x48302a : 0x302925,
        15,
        [j * 0.03, 0, 0],
        11
      )
    }
    k.ball([0, 0.033, 0.114], [0.167, 0.169, 0.234], 0x211918, 15)
    for (const s of [-1, 1]) {
      k.ball([s * 0.068, 0.084, 0.285], [0.036, 0.027, 0.029], [0.432, 0.146, 0.054], 18)
      k.ball([s * 0.131, 0.068, 0.242], [0.019, 0.016, 0.018], [0.432, 0.146, 0.054], 18)
      for (let j = 0; j < 5; j++) {
        const x = (0.043 + j * 0.017) * s
        k.pipe(
          [
            [x, 0.012, 0.281],
            [x * 1.34, -0.064, 0.348],
            [x * 0.91, -0.131, 0.376],
            [x * 0.37, -0.119, 0.34],
          ],
          0.009,
          bone,
          15,
          9,
          6
        )
      }
    }
  })
  function animate(t: number, phase: number, pace: number, crouch: number) {
    const h = 0.347 - 0.137 * crouch + (0.013 + 0.022 * pace) * cos(phase * 2)
    shell.position.set(0.024 * pace * sin(phase), h, 0)
    shell.rotation.set(
      0.114 * sin(t * 2.31) - crouch * 0.145,
      0.112 * pace * cos(phase),
      0.084 * pace * sin(phase)
    )
    fibers.start()
    for (let s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const r = phase + (s === 1 ? pi : 0) + j * 2.846,
          reach = (j - 1.56) * 0.43
        const lift = pow(max(0, cos(r)), 1.6) * 0.237 * pace
        const hip = vec(s * 0.131, h + 0.012, reach * 0.33)
        const tip = vec(
          s * (0.538 + 0.236 * sin(j * 1.172) + 0.063 * crouch),
          0.016 + lift,
          reach * 1.09 + 0.251 * pace * walk(r) + 0.038 * sin(t * 2.87 + j)
        )
        const elbow = tripod(hip, tip, 0.509, 0.612, vec(0.334 * s, 1, 0.112 * reach), vec(0, 0, 0))
        const heel = point(elbow, tip, 0.829, 0.067 * s, 0, 0.05)
        fibers.chain(
          [
            hip,
            point(hip, elbow, 0.338),
            point(hip, elbow, 0.87),
            elbow,
            point(elbow, heel, 0.088),
            point(elbow, heel, 0.629),
            heel,
            tip,
          ],
          [0.068, 0.052, 0.034, 0.051, 0.046, 0.026, 0.018, 0.005],
          j % 2 ? sinew : bark
        )
        fibers.chain(
          [
            point(hip, elbow, 0.34),
            point(hip, elbow, 0.48, 0.012 * s, 0, 0.039),
            point(hip, elbow, 0.88),
            point(elbow, heel, 0.27),
          ],
          [0.019, 0.011, 0.012, 0.004],
          scab
        )
        for (let i = 0; i < 5; i++) {
          const p = point(elbow, heel, i * 0.141)
          fibers.chain([p, p.clone().add(vec(0.057 * s, 0.047, 0.023))], [0.009, 0.001], black)
        }
      }
      const c = sin(t * 7.31 + s) * 0.136
      fibers.chain(
        [
          vec(s * 0.06, h + 0.146, 0.227),
          vec(s * 0.16, h + 0.283, 0.407),
          vec(s * 0.26, h + 0.391 + c, 0.515),
          vec(s * 0.33, h + 0.32 + c, 0.688),
        ],
        [0.012, 0.008, 0.005, 0.001],
        oil
      )
    }
    fibers.end()
  }
  return { root, animate }
}

export function swimmer(studio: Studio) {
  const root = new T.Group(),
    cords = limbs(root, studio, 770, 8)
  const ivory = 0xa7b7a1
  const head = segment(studio, root, X, (k) => {
    k.ball([0, 0, 0.077], [0.178, 0.103, 0.246], 0x6d827e, 17, [0.073, 0, 0], 21)
    k.ball([0, 0.032, 0.221], [0.161, 0.066, 0.21], 0x849b91, 15, [0.129, 0, 0])
    k.ball([0, -0.046, 0.237], [0.141, 0.051, 0.186], 0x304339, 15)
    for (let j = 0; j < 33; j++) {
      const a = (j / 32 - 0.5) * pi,
        x = 0.143 * sin(a),
        z = 0.239 + 0.177 * cos(a)
      const h = 0.039 + 0.013 * sin(j * 2.861)
      k.cyl([x, -0.033, z], 0.006, h, bone, 15, [0.161, 0.01, -0.226 * x], 0.001, 5)
      k.cyl([x, -0.054, z - 0.006], 0.001, h * 0.78, ivory, 15, [0.024, 0.021, 0], 0.006, 5)
    }
    for (const s of [-1, 1]) {
      k.ball([s * 0.123, 0.061, 0.199], [0.03, 0.024, 0.057], 0x18211e, 6)
      k.ball([s * 0.139, 0.068, 0.224], [0.009, 0.007, 0.015], [0.219, 0.291, 0.227], 18)
      for (let j = 0; j < 4; j++) {
        k.pipe(
          [
            [s * 0.155, 0.046, 0.119 - j * 0.039],
            [s * 0.18, 0.086, 0.088 - j * 0.039],
            [s * 0.193, 0.138, 0.062 - j * 0.043],
            [s * 0.186, 0.163, -0.027 - j * 0.05],
          ],
          0.011,
          0x739080,
          17,
          11,
          6
        )
      }
    }
  })
  function animate(t: number, phase: number, lift: number) {
    const { start, chain, end } = cords
    const w = t * 3.733 + phase
    head.position.set(0.08 * sin(w), 0.037 * cos(w) + lift * 0.29, 0.16)
    head.rotation.set(-lift * 0.628 + 0.037 * sin(w), 0.137 * cos(w), 0.043 * sin(t * 3.4))
    const path = [],
      radii = []
    start()
    for (let i = 0; i < 22; i++) {
      const u = i / 21
      const d = 1 - u
      path.push(
        vec(
          (0.083 + 0.261 * u) * sin(w - 7.64 * u),
          0.052 * cos(w - 8.761 * u) + lift * 0.267 * d * d * d - 0.109 * u,
          0.19 - u * 2.236
        )
      )
      radii.push(0.008 + d * (0.151 + 0.169 * sin(pi * u * 1.243)))
    }
    chain(path, radii, 0x486e67, 15, 1.23)
    for (let i = 1; i < 15; i++) {
      const p = path[i].clone()
      p.y += radii[i] * 0.73
      chain(
        [p, p.clone().add(vec(0, 0.17 * sin(i * 0.197), -0.13)), p.clone().add(vec(0, 0.046, -0.235))],
        [0.044, 0.012, 0.006],
        0x739889,
        15
      )
    }
    for (let s of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const u = i / 8
        const p = path[i + 2]
        const k = vec(s * (0.667 - u * 0.417) + p.x, p.y - 0.056 + sin(w - 2.46 * u) * 0.155, p.z - 0.289)
        chain([p, point(p, k, 0.593, 0, 0.083, 0), k], [0.104, 0.056, 0.004], i % 2 ? ivory : 0x6f9993, 17)
      }
      for (let i = 0; i < 9; i++) {
        const knots = []
        for (let j = 0; j < 11; j++) {
          const u = j / 10
          knots.push(
            head.position
              .clone()
              .add(
                vec(
                  s * (0.063 + 0.256 * u + 0.092 * i * u + 0.149 * sin(1.826 * u)),
                  0.043 + sin(u * 8 - w + i) * u * 0.094 - u * 0.086,
                  0.184 - 0.77 * u + i * 0.047 * u
                )
              )
          )
        }
        chain(knots, 0.0067, 0x9ab9ac, 17)
      }
    }
    end()
  }
  return { root, animate }
}

// An extra guest with no weight. Different strings support different points
// on a folded coat, stretching as the cluster turns in moving air.
export function guest(studio: Studio) {
  const root = new T.Group()
  const fibers = limbs(root, studio, 720, 6)
  const coat = segment(studio, root, X, (k) => {
    shell(
      k,
      [
        [-0.486, 0.32, 0.206],
        [-0.44, 0.311, 0.19],
        [-0.219, 0.226, 0.146],
        [-0.07, 0.141, 0.088],
        [0.074, 0.153, 0.108],
        [0.263, 0.23, 0.112],
        [0.323, 0.04, 0.054],
      ],
      0xc4b492,
      8,
      0.109,
      35
    )
    shell(
      k,
      [
        [0.261, 0.297, 0.171],
        [0.308, 0.157, 0.092],
        [0.356, 0.073, 0.061],
      ],
      0xc63223,
      8,
      0.143,
      29
    )
    for (let i = 0; i < 3; i++) k.ball([0, 0.21 - i * 0.14, 0.111], [0.033, 0.042, 0.023], 0xa0241c, 8, X, 10)
    k.ball([0, 0.369, 0], [0.108, 0.153, 0.097], 0x322c21, 15)
    for (let i = 0; i < 8; i++)
      k.pipe(
        [
          [0.016 * (i - 4), 0.474, 0.01],
          [0.018 * (i - 4), 0.463, 0.092],
          [0.016 * (i - 4), 0.327, 0.096],
        ],
        0.019,
        0xdbc499,
        8,
        6,
        6
      )
  })
  const gas = Array.from({ length: 10 }, (_, i) =>
    segment(studio, root, X, (k) => {
      k.ball([0, 0.211, 0], [0.171, 0.224, 0.172], i === 3 ? 0xdaa646 : 0xbd231c, 9, [0.13, 0.038, 0.118])
      k.cyl(X, 0.005, 0.062, 0xc03322, 9, X, 0.024, 8)
    })
  )
  function animate(t: number, watch: number) {
    coat.position.set(0.039 * sin(t), 1.142 + 0.09 * cos(1.31 * t), 0)
    coat.rotation.z = 0.124 * sin(t * 1.48)
    fibers.start()
    gas.forEach((mesh, i) => {
      const a = i * 2.398 + t * 0.07
      mesh.position.set(
        0.398 * sin(a) + 0.06 * cos(t + i),
        2.027 + i * 0.094 + 0.058 * sin(i + t),
        0.364 * cos(a)
      )
      let p = coat.position.clone().add(vec(0.176 * sin(a), 0.219, 0.078 * cos(a)))
      fibers.chain(
        [p, point(p, mesh.position, 0.524, 0.053 * sin(t), 0, 0), mesh.position],
        0.0042,
        0xbc9462,
        8
      )
    })
    for (let s of [-1, 1]) {
      const a = coat.position.clone().add(vec(0.21 * s, 0.228, 0))
      const elbow = a.clone().add(vec(0.147 * s, -0.346, 0.033))
      const hand = elbow
        .clone()
        .add(vec(s * (0.076 + 0.117 * sin(1.27 * t)), -0.394 + 0.213 * watch, 0.294 * watch))
      fibers.chain(
        [a, point(a, elbow, 0.287), elbow, point(elbow, hand, 0.843), hand],
        [0.083, 0.086, 0.041, 0.021, 0.038],
        0xa89674,
        8
      )
      for (let i = 0; i < 5; i++) {
        let tip = hand.clone().add(vec((i - 2) * 0.039, -0.204 + 0.026 * sin(t * 7.31 + i), 0.039))
        fibers.chain([hand, point(hand, tip, 0.54, 0, 0, 0.033), tip], [0.015, 0.009, 0.001], bark)
      }
    }
    for (let j = 0; j < 29; j++) {
      const a = j * 2.391
      const d = 0.287 + 0.381 * abs(cos(a * 3.727))
      const p = coat.position.clone().add(vec(0.236 * cos(a), -0.36, 0.147 * sin(a)))
      const line = []
      for (let i = 0; i <= 7; i++) {
        const k = i / 7
        line.push(
          p.clone().add(vec(0.151 * k * sin(t * 1.75 + a + k), -d * k, 0.075 * k * cos(t * 2.1 + a * 4 + k)))
        )
      }
      fibers.chain(line, j % 4 ? 0.012 : 0.006, j % 3 ? 0x6d5444 : black, 8)
    }
    fibers.end()
  }
  return { root, animate }
}
