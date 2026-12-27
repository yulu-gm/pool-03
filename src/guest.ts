import * as T from 'three'
import { type Studio, type Kit, pi, dirZ, X, seeded } from './workshop'
import { segment, limbs, shell, vec, tau } from './puppet'
import { twill, rubber } from './organic'
import type { V } from './plan'

const wine = 0x6b2d26,
  hem = 0x63221c,
  linen = 0x958064,
  ivory = 0xc9b691,
  cord = 0x987145,
  dirt = 0x4a372b
const { sin, cos, abs } = Math
const dye = [0x872a21, 0xb48343, 0x6e1415, 0x97432e, 0x526356, 0x904137, 0x883029, 0xaa7933]
const grommet = (a: number): V => [0.189 * sin(a), 0.249 + 0.019 * cos(a * 2), 0.097 * cos(a)]
function dress(k: Kit) {
  const rand = seeded(17811)
  // A bell-shaped open hem, with a darker lining folded back into it.
  shell(
    k,
    [
      [-0.436, 0.316, 0.184],
      [-0.417, 0.318, 0.182],
      [-0.359, 0.286, 0.173],
      [-0.279, 0.257, 0.166],
      [-0.184, 0.217, 0.149],
      [-0.116, 0.178, 0.128],
      [-0.067, 0.157, 0.113],
      [-0.021, 0.175, 0.117],
      [-0.008, 0.158, 0.11],
      [0.028, 0.17, 0.119],
      [0.144, 0.175, 0.111],
      [0.215, 0.212, 0.112],
      [0.233, 0.217, 0.114],
      [0.269, 0.161, 0.087],
      [0.278, 0.107, 0.079],
    ],
    linen,
    twill,
    0.114,
    66
  )
  shell(
    k,
    [
      [-0.278, 0.249, 0.162],
      [-0.389, 0.302, 0.171],
      [-0.433, 0.309, 0.178],
    ],
    0x48251b,
    twill,
    0.113,
    58
  )
  shell(
    k,
    [
      [-0.439, 0.321, 0.188],
      [-0.425, 0.324, 0.188],
      [-0.402, 0.316, 0.186],
    ],
    hem,
    twill,
    0.114,
    66
  )
  shell(
    k,
    [
      [-0.389, 0.311, 0.184],
      [-0.379, 0.309, 0.182],
    ],
    cord,
    twill,
    0.115,
    66
  )
  shell(
    k,
    [
      [-0.062, 0.167, 0.119],
      [-0.042, 0.189, 0.129],
      [-0.017, 0.173, 0.116],
      [-0.006, 0.176, 0.124],
      [0.006, 0.169, 0.121],
      [0.016, 0.173, 0.125],
    ],
    wine,
    twill,
    0.054,
    38
  )
  shell(
    k,
    [
      [0.262, 0.107, 0.081],
      [0.322, 0.097, 0.072],
      [0.354, 0.096, 0.076],
      [0.361, 0.081, 0.065],
    ],
    hem,
    twill,
    0.056,
    42
  )
  shell(
    k,
    [
      [0.362, 0.084, 0.067],
      [0.341, 0.075, 0.061],
      [0.237, 0.074, 0.054],
      [0.079, 0.021, 0.016],
    ],
    0x261b14,
    twill,
    0.021,
    39
  )
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      h = 0.311 + 0.021 * sin(a * 3)
    k.at([0.129 * sin(a), h, 0.094 * cos(a)], [0.096 * cos(a), a, 0.083 * sin(a)], () => {
      k.ball([0, 0, 0.009], [0.021, 0.022, 0.058], i % 2 ? 0xbda882 : linen, twill, [0.231, 0, 0.76], 11)
      k.pipe(
        [
          [-0.014, 0.014, 0.012],
          [-0.009, 0.017, 0.05],
          [0.002, -0.007, 0.069],
          [0.013, -0.013, 0.046],
          [0.012, 0.018, 0.017],
        ],
        0.0037,
        i % 3 ? ivory : wine,
        twill,
        10,
        5
      )
    })
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + 0.17
    k.ring(grommet(a), 0.011, 0.0027, cord, 14, [0, a, 0], 11, 5)
  }
  for (let s of [-1, 1]) {
    k.pipe(
      [
        [s * 0.083, 0.269, 0.083],
        [s * 0.067, 0.214, 0.117],
        [s * 0.047, 0.092, 0.107],
        [s * 0.021, -0.038, 0.127],
      ],
      0.0053,
      hem,
      twill,
      17,
      6
    )
    k.ball([s * 0.202, 0.217, 0], [0.099, 0.081, 0.129], 0x85382b, twill, [0.21, 0.12, 0.23 * s], 15)
    for (let j = 0; j < 8; j++) {
      const a = (j / 7 - 0.5) * pi * 0.879
      k.ball(
        [s * (0.211 + 0.039 * cos(a)), 0.207, 0.089 * sin(a)],
        [0.076, 0.096, 0.024],
        j % 2 ? 0x99754c : wine,
        twill,
        [0.041, 0.34 * s, -0.59 * s],
        11
      )
    }
  }
  // Faded rosettes, including the thread from the missing bottom one.
  for (const y of [0.214, 0.127, 0.049]) {
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9
      k.ball(
        [0.016 * sin(a), y + 0.016 * cos(a), 0.126 + 0.008 * rand()],
        [0.009, 0.016, 0.012],
        wine,
        twill,
        [0.129, 0.029, -a],
        9
      )
    }
    k.ball([0, y, 0.134], [0.011, 0.012, 0.009], cord, 14)
  }
  k.pipe(
    [
      [0, -0.022, 0.126],
      [-0.02, -0.081, 0.137],
      [0.006, -0.141, 0.173],
      [0.021, -0.153, 0.176],
    ],
    0.0014,
    cord,
    twill,
    11,
    5
  )
  k.at([0.167, -0.112, 0.108], [-0.11, 0.295, -0.264], () => {
    k.bevel(X, [0.072, 0.102, 0.004], 0xc1a171, 29, 0.002)
    k.ring([0, 0.037, 0.003], 0.004, 0.002, 0x5a371f, 14)
    k.text('08', [0, 0.003, 0.003], 0.058, 0.041, 0x502419, 3, 'serif')
    k.text('GUEST', [0, -0.03, 0.003], 0.054, 0.016, 0x602a1c)
  })
}
export function guest(studio: Studio) {
  const root = new T.Group(),
    fibers = limbs(root, studio, 1150, 9)
  const coat = segment(studio, root, X, dress)
  const gas = dye.map((color, i) =>
    segment(studio, root, X, (k) => {
      const g = new T.SphereGeometry(1, 22, 18),
        p = g.getAttribute('position')
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j)
        const d = 0.164 * (0.976 + 0.042 * cos(i * 5.41)) * (1 + 0.219 * y - 0.126 * Math.max(0, -y) ** 3)
        p.setXYZ(j, x * d + 0.013 * y, 0.218 + y * 0.212, z * d * 0.951)
      }
      g.computeVertexNormals()
      k.add(g, X, [1, 1, 1], color, rubber)
      g.dispose()
      k.ball([0.001, 0.005, 0.001], [0.012, 0.016, 0.011], color, rubber, X, 9)
      k.cyl([0, -0.008, 0], 0.007, 0.021, color, rubber, X, 0.019, 10)
      k.ring([0, 0.003, 0], 0.011, 0.0026, ivory, twill, dirZ, 12, 6)
    })
  )
  const last = gas.map(() => vec(0, 0, 0)),
    anchors = last.map(() => vec(0, 0, 0))
  root.userData.ties = { gas, last, anchors }
  function animate(t: number, watch: number, deck: number, draft: number) {
    const unravel = 0.062 * sin(t * 1.613 + 0.88 * sin(t * 0.688))
    const h = 1.217 + 0.367 * deck + 0.071 * cos(t * 1.24) + 0.021 * sin(t * 3.193)
    coat.position.set(-0.054 * sin(t * 1.383), h, 0.069 * cos(t * 1.147))
    coat.rotation.set(
      0.107 * draft - 0.034 * sin(t * 1.524),
      0.144 * sin(t * 0.734),
      -0.089 + unravel * 1.613
    )
    const point = (x: number, y: number, z: number) =>
      vec(x, y, z).applyQuaternion(coat.quaternion).add(coat.position)
    fibers.start()
    gas.forEach((mesh, i) => {
      const a = (i * tau) / 8 + 0.17
      const theta = a + 0.147 * sin(t * 0.784) + 0.019 * sin(t * 1.417 + i)
      const r = 0.449 + 0.023 * cos(t * 0.741 + a)
      mesh.position.set(
        r * sin(theta) + 0.123 * sin(0.883 * t),
        h + 0.801 + 0.246 * (i % 2) + 0.043 * sin(0.838 * t + i),
        r * cos(theta) - 0.143 * draft + 0.061 * cos(0.619 * t)
      )
      mesh.rotation.set(
        0.123 * cos(a) + 0.053 * sin(1.381 * t + i),
        a,
        -0.159 * sin(a) + 0.058 * cos(1.419 * t + i)
      )
      const origin = point(...grommet(a))
      anchors[i].copy(origin)
      const thread = []
      for (let j = 0; j <= 6; j++) {
        const u = j / 6,
          bow = 0.032 * sin(pi * u)
        const v = origin.clone().lerp(mesh.position, u)
        thread.push(v.add(vec(bow * sin(t * 1.07 + i), -0.26 * bow, bow * cos(t * 0.86 + i))))
      }
      last[i].copy(thread[6])
      fibers.chain(thread, 0.0023, i % 3 ? 0x98795a : ivory, twill)
      const loose = mesh.position.clone()
      const coil = []
      for (let l = 0; l <= 9; l++) {
        const u = l / 9
        coil.push(
          loose
            .clone()
            .add(
              vec(
                0.013 * sin(u * 16) + 0.047 * u * sin(t * 1.51 + i),
                -u * (0.147 + 0.069 * (i % 3)),
                0.014 * (cos(u * 16) - 1) + 0.034 * u * cos(t * 1.173)
              )
            )
        )
      }
      fibers.chain(coil, 0.0023, cord, twill, 0.524)
    })
    for (const s of [-1, 1]) {
      const lift = s < 0 ? 0.31 * watch : 0
      const line = (q: number) =>
        point(
          s * (0.216 + 0.099 * sin(q * 2.613) + 0.08 * q + 0.084 * sin(t * 1.381 + q * 1.8) * q * q),
          0.216 - 0.633 * q + lift * q * q + 0.044 * q * sin(t * 1.267 + s),
          q * (0.045 + 0.119 * sin(t * 1.396 + s - q * 1.531) + lift * 0.96 - 0.182 * draft)
        )
      const sleeve = [
        0, 0.088, 0.164, 0.221, 0.31, 0.47, 0.492, 0.54, 0.611, 0.79, 0.841, 0.88, 0.918, 0.927, 0.961, 0.99,
        1.02,
      ]
      fibers.chain(
        sleeve.map(line),
        [
          0.083, 0.09, 0.084, 0.074, 0.068, 0.056, 0.061, 0.052, 0.054, 0.054, 0.061, 0.048, 0.052, 0.046,
          0.062, 0.067, 0.069,
        ],
        linen,
        twill,
        0.854
      )
      fibers.chain(
        [line(0.863), line(0.886), line(0.902), line(0.931)],
        [0.062, 0.059, 0.062, 0.057],
        hem,
        twill,
        0.909
      )
      fibers.chain([line(0.965), line(0.985), line(1.021)], [0.065, 0.067, 0.071], ivory, twill, 0.876)
      const hand = line(1.01)
      // The cuffs are hollow. Frayed lining sways a little later than
      // the sleeve that carries it.
      fibers.chain([line(0.954), line(1)], [0.042, 0.053], dirt, twill)
      for (let i = 0; i < 10; i++) {
        const p = (i - 4.5) * 0.0096,
          v = hand.clone().add(vec(p, -0.018, 0.012 * sin(i)))
        const a = t * 1.91 + i * 0.36
        fibers.chain(
          [
            v,
            v.clone().add(vec(0.03 * sin(a), -0.074, 0.012)),
            v
              .clone()
              .add(vec(0.048 * sin(a - 0.46), -0.164 - 0.052 * cos(i), -0.031 * draft + 0.044 * cos(a))),
          ],
          [0.004, 0.005, 0.002],
          i % 3 ? dirt : linen,
          twill,
          0.481
        )
      }
    }
    for (let j = 0; j < 23; j++) {
      const a = j * 2.391,
        d = 0.196 + 0.337 * abs(cos(a * 2.727))
      const p = point(0.214 * cos(a), -0.373, 0.129 * sin(a))
      const line = []
      for (let i = 0; i <= 9; i++) {
        const k = i / 9
        line.push(
          p
            .clone()
            .add(
              vec(
                0.076 * k * sin(t * 1.671 + a * 0.184 - k * 2),
                -d * k,
                0.078 * k * cos(t * 1.493 + a * 3 + k) - draft * 0.219 * k
              )
            )
        )
      }
      fibers.chain(line, j % 3 ? 0.013 : 0.005, j % 4 ? dirt : hem, twill, 0.183)
    }
    fibers.end()
  }
  return { root, animate }
}
