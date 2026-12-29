import * as T from 'three'
import { type Studio, X, dirZ, pi } from './workshop'
import { twill, rubber } from './organic'
import { segment, shell } from './puppet'

// One free hand, the DV remains in the right. All poses share the glove,
// flexed around the handle, closed around the cord, or flat on the folder.
export function workingHand(studio: Studio, articulated = false) {
  const knit = 0x77776b,
    dirt = 0x47493e,
    weave = 0x5f6054,
    seam = 0x939084
  const root = new T.Group()
  segment(studio, root, X, (k) => {
    k.at(X, dirZ, () => {
      shell(
        k,
        [
          [-0.023, 0.027, 0.013, -0.037],
          [-0.016, 0.041, 0.016, -0.041],
          [0.003, 0.044, 0.021, -0.043],
          [0.026, 0.046, 0.022, -0.045],
          [0.042, 0.045, 0.023, -0.045],
          [0.067, 0.039, 0.025, -0.046],
          [0.088, 0.034, 0.023, -0.047],
          [0.106, 0.034, 0.024, -0.049],
          [0.115, 0.037, 0.026, -0.05],
        ],
        knit,
        twill,
        0.014,
        32
      )
      shell(
        k,
        [
          [0.083, 0.035, 0.026, -0.046],
          [0.092, 0.037, 0.03, -0.047],
          [0.096, 0.035, 0.028, -0.048],
          [0.102, 0.036, 0.029, -0.049],
          [0.108, 0.035, 0.029, -0.049],
          [0.117, 0.037, 0.029, -0.05],
          [0.136, 0.035, 0.03, -0.051],
        ],
        weave,
        twill,
        0.021,
        30
      )
      shell(
        k,
        [
          [0.118, 0.053, 0.045, -0.05],
          [0.121, 0.054, 0.046, -0.05],
          [0.137, 0.055, 0.045, -0.052],
          [0.158, 0.053, 0.046, -0.057],
          [0.162, 0.054, 0.048, -0.061],
          [0.169, 0.063, 0.054, -0.064],
          ...((articulated
            ? []
            : [
                [0.192, 0.06, 0.048, -0.069],
                [0.209, 0.064, 0.055, -0.076],
                [0.217, 0.06, 0.054, -0.079],
                [0.247, 0.066, 0.059, -0.084],
                [0.262, 0.07, 0.064, -0.087],
                [0.277, 0.065, 0.055, -0.093],
                [0.351, 0.069, 0.059, -0.119],
                [0.541, 0.09, 0.081, -0.15],
              ]) as [number, number, number, number][]),
        ],
        0x343c40,
        twill,
        0.047,
        32
      )
      k.cyl([0, 0.117, -0.05], 0.038, 0.005, 0x50574b, twill)
      k.cyl([0, 0.121, -0.05], 0.044, 0.004, 0x1b2429, rubber)
    })
    k.pipe(
      [
        [-0.046, 0.067, 0.122],
        [-0.044, 0.076, 0.133],
        [-0.044, 0.083, 0.148],
        [-0.046, 0.087, 0.162],
      ],
      0.0015,
      0x242a29,
      twill
    )
    k.cyl([-0.017, 0.098, 0.141], 0.009, 0.003, 0x242522, rubber, X, 0.009, 20)
    k.ring([-0.017, 0.1, 0.141], 0.0064, 0.0008, 0x434343, 1, [-pi / 2, 0, 0], 15, 5)
    for (let i = -1; i < 2; i++) {
      const x = i * 0.023,
        y = 0.067 - Math.abs(i) * 0.0038
      k.pipe(
        [
          [x, y - 0.008, 0.002],
          [x * 0.87, y - 0.001, 0.023],
          [x * 0.83, y - 0.001, 0.04],
          [x * 0.701, y, 0.058],
          [x * 0.67, y - 0.002, 0.073],
        ],
        0.00127,
        weave,
        twill,
        15,
        5
      )
      for (let j = 0; j < 9; j++) {
        const w = 0.008 + 0.0071 * j
        k.rod(
          [x * (1 - w * 4.3), y, w],
          [x * (1 - w * 4.3) - 0.0005, y + 0.0003, w + 0.0032],
          0.00046,
          seam,
          twill
        )
      }
    }
    k.ball([0.029, 0.033, 0.035], [0.021, 0.023, 0.033], weave, twill, [-0.21, 0.27, 0.1], 16)
    k.pipe(
      [
        [-0.034, 0.038, -0.008],
        [-0.044, 0.044, 0.018],
        [-0.042, 0.046, 0.046],
        [-0.037, 0.045, 0.066],
        [-0.033, 0.047, 0.084],
      ],
      0.00128,
      dirt,
      twill,
      23,
      6
    )
  })
  const fingers = Array.from({ length: 4 }, (_, j) => {
    const x = (j - 1.5) * 0.0214,
      h = Math.abs(j - 1.75)
    const a = new T.Group()
    a.position.set(x, 0.043 - h * 0.0032, -0.008 + 0.004 * h)
    root.add(a)
    const r = 0.01145 - 0.00069 * h
    const part = (parent: T.Object3D, span: number, end = false) => {
      const p = segment(studio, parent, X, (k) => {
        k.ball(X, [r, r * 1.029, r], knit, twill, X, 12)
        k.rod(X, [0, 0, -span], r, knit, twill, end ? r * 0.894 : r, 14)
        k.ball([0, 0, -span], [r * 0.95, r * 0.973, r * 0.916], end ? weave : knit, twill, X, 12)
        k.rod([0, -0.92 * r, -0.003], [0, -0.88 * r, -span + 0.003], 0.00113, dirt, twill)
        for (const s of [-1, 1]) {
          k.rod(
            [s * r * 0.914, r * 0.31, -0.003],
            [s * r * 0.89, r * 0.31, -span + 0.003],
            0.0008,
            weave,
            twill
          )
        }
        k.pipe(
          [
            [-r * 0.77, r * 0.63, -0.003],
            [0, r * 0.989, -0.005],
            [r * 0.77, r * 0.63, -0.004],
          ],
          0.0011,
          weave,
          twill,
          8,
          4
        )
      })
      return p
    }
    const l = 0.037 - 0.004 * h,
      l2 = 0.026 - 0.003 * h
    const b = part(a, l),
      c = part(b, l2),
      d = part(c, 0.021 - h * 0.003, true)
    c.position.z = -l
    d.position.z = -l2
    return { a, b, c, d }
  })
  const thumb = segment(studio, root, [0.038, 0.04, 0.05], (k) => {
    k.pipe(
      [
        [0, 0, 0],
        [0.011, -0.013, -0.014],
        [0.017, -0.033, -0.025],
        [0.014, -0.044, -0.042],
        [0.004, -0.05, -0.064],
      ],
      0.0132,
      knit,
      twill,
      20,
      14
    )
    k.ball([0.004, -0.05, -0.064], [0.013, 0.013, 0.014], weave, twill, X, 14)
    k.pipe(
      [
        [0.012, -0.003, 0.002],
        [0.024, -0.019, -0.015],
        [0.029, -0.035, -0.024],
        [0.026, -0.047, -0.046],
        [0.012, -0.054, -0.072],
      ],
      0.0012,
      weave,
      twill,
      15,
      5
    )
  })
  function grip(curl: number, spread = 0) {
    fingers.forEach(({ a, b, c, d }, j) => {
      a.rotation.y = (1.5 - j) * (0.046 + 0.137 * spread) + 0.028
      b.rotation.x = -0.16 - (0.56 + 0.047 * Math.sin(j * 4.4)) * curl
      c.rotation.x = -0.094 - 1.295 * curl
      d.rotation.x = -0.133 - 0.887 * curl
    })
    thumb.rotation.set(0.352 - 0.514 * curl, -0.604 + 0.938 * curl, 0.116 - 0.84 * curl)
  }
  // A separate curl at the last two knuckles leaves the index finger
  // free to press a switch. The target is the centre of the padded tip.
  const pad = new T.Object3D()
  pad.position.z = -(0.021 - 1.25 * 0.003)
  fingers[3].d.add(pad)
  function point(extension: number, push: number, tap = false) {
    grip(0.43 + extension * 0.362, 0.23)
    const { a, b, c, d } = fingers[3]
    a.rotation.y = -0.031 - 0.063 * (1 - extension)
    b.rotation.x = -0.335 + 0.298 * extension
    c.rotation.x = -0.658 + 0.547 * extension - 0.069 * push
    d.rotation.x = -0.625 + 0.491 * extension - 0.081 * push
    thumb.rotation.y -= 0.29 * extension
    thumb.rotation.z += 0.17 * extension
    if (tap) {
      for (let i = 0; i < 3; i++) {
        const p = fingers[i]
        const reach = extension * (0.73 + 0.122 * i)
        p.b.rotation.x += 0.542 * reach
        p.c.rotation.x += 0.933 * reach
        p.d.rotation.x += 0.733 * reach
        p.a.rotation.y += (1.5 - i) * 0.063 * extension
      }
    }
  }
  return { root, grip, point, pad }
}
