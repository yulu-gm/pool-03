import * as T from 'three'
import { type Kit, X, up, pi, dirZ, ink, steel, black, ivory, gold } from './workshop'
import { screw } from './hardware'
import { graphic, border, type, fill, line, circle } from './print'
import type { V } from './plan'

export function loudspeaker(k: Kit, side: number) {
  const { at, box, cyl, shell, ring, shade, rect, lathe } = k
  const grey = 0x484844
  at([side * 4.57, 0.453, 1.77], 0, () => {
    shade([0, 0.0007, 0], 0.648, 0.622, 0.096, 0.913, up, 0.11)
    for (const x of [-0.27, 0.27])
      for (const z of [-0.269, 0.269]) {
        cyl([x, 0.016, z], 0.046, 0.032, black, 6)
        box([x * 1.136, 0.053, z * 1.093], [0.061, 0.062, 0.062], grey, 7)
        box([x * 1.136, 0.938, z * 1.093], [0.061, 0.061, 0.062], grey, 7)
      }
    shell(
      [0, 0.493, 0],
      [
        [0.651, 0.89, 0.026, -0.32],
        [0.677, 0.929, 0.028, -0.307],
        [0.677, 0.929, 0.027, 0.305],
        [0.652, 0.917, 0.022, 0.323],
      ],
      0x242323,
      16,
      X,
      4,
      false
    )
    box([0, 0.493, 0], [0.651, 0.911, 0.638], 0x272624, 16)
    for (const x of [-0.322, 0.322]) box([x, 0.492, 0.32], [0.024, 0.883, 0.026], ink, 6)
    for (const y of [0.054, 0.937]) box([0, y, 0.32], [0.644, 0.024, 0.026], ink, 6)
    rect([0, 0.49, 0.3196], 0.615, 0.853, 0x1e1f20, 27)
    for (const [y, r] of [
      [0.374, 0.241],
      [0.766, 0.114],
    ]) {
      at([0, y, 0.32], 0, () => {
        cyl(X, r, 0.022, grey, 1, dirZ, r, 32)
        cyl([0, 0, 0.013], r * 0.818, 0.006, ink, 6, dirZ, r * 0.843, 36)
        lathe(
          X,
          [
            [r * 0.11, 0.015],
            [r * 0.29, 0.016],
            [r * 0.553, 0.029],
            [r * 0.77, 0.041],
            [r * 0.814, 0.033],
            [r * 0.849, 0.013],
            [r * 0.937, 0.025],
            [r, 0.014],
          ],
          0x3c3b39,
          29,
          dirZ,
          38
        )
        ring([0, 0, 0.044], r * 0.789, r * 0.072, 0x181718, 6, X, 36, 6)
        ring([0, 0, 0.024], r * 0.968, 0.0047, 0x9e907f, 1, X, 34, 5)
        k.ball([0, 0, 0.017], [r * 0.326, r * 0.326, r * 0.21], ink, 27, X, 22)
        for (let i = 0; i < 8; i++)
          screw(
            k,
            [r * 0.909 * Math.sin((pi * i) / 4), r * 0.909 * Math.cos((pi * i) / 4), 0.0243],
            0.0061,
            steel,
            X,
            true
          )
      })
    }
    for (const x of [-0.21, 0.21]) {
      cyl([x, 0.773, 0.328], 0.059, 0.02, grey, 6, dirZ, 0.061, 20)
      cyl([x, 0.773, 0.339], 0.048, 0.002, 0x080805, 6, dirZ, 0.048, 20)
    }
    box([0, 0.114, 0.329], [0.178, 0.057, 0.017], ink, 27)
    k.print(
      graphic(' PA', 192, 60, (g, w, h) => {
        fill(g, '#c0a278', 0, 0, w, h)
        border(g, '#372922', 5, 5, w - 10, h - 10, 2)
        type(g, 'ATLAS   •  15', 96, 23, 21, '#402a20', 152, 'bold italic sans-serif')
        type(g, 'HIGH  FIDELITY', 96, 42, 12, '#322621', 135)
      }),
      [0, 0.114, 0.338],
      0.169,
      0.052
    )
    at([0, 0.517, 0], (-side * pi) / 2, () => {
      box([0, 0, 0.335], [0.263, 0.162, 0.012], ink, 6)
      rect([0, 0, 0.342], 0.202, 0.113, 0x090908)
      k.rod([-0.116, 0, 0.348], [0.116, 0, 0.348], 0.019, grey, 27)
      for (const x of [-0.118, 0.118]) for (const y of [-0.07, 0.07]) screw(k, [x, y, 0.342], 0.006)
    })
    k.pipe(
      [
        [0, 0.21, -0.29],
        [0, 0.206, -0.436],
        [0.07, 0.013, -0.559],
        [side * 0.212, 0.009, -0.613],
        [side * 0.215, 0.01, -1.428],
      ],
      0.0084,
      black,
      6,
      18,
      6
    )
  })
}

export function marquee(k: Kit) {
  const { box, at, shell, cyl, ball } = k
  // Route the string of low voltage bulbs outside the two lines of type.
  box([0, 3.287, 0.011], [4.691, 0.733, 0.018], 0x215665, 0)
  shell(
    [0, 1.98, 0.019],
    [
      [4.69, 2.61, 0.102, -0.018],
      [4.67, 2.604, 0.084, 0.012],
      [4.583, 2.52, 0.076, 0.026],
    ],
    0x215665,
    0,
    X,
    5
  )
  for (let sign of [-1, 1]) {
    box([sign * 2.129, 1.943, 0.055], [0.091, 2.176, 0.029], 0x143c4a, 0)
    box([0, 1.943 + sign * 1.109, 0.055], [4.356, 0.091, 0.029], 0x123342, 0)
    for (const x of [-2.17, 2.17]) screw(k, [x, 1.943 + sign * 1.11, 0.071], 0.011)
    for (let i = 0; i < 14; i++) lamp(-1.981 + (3.962 * i) / 13, 1.943 + sign * 1.11, i + sign)
    for (let i = 0; i < 7; i++) lamp(sign * 2.129, 1.037 + i * 0.301, i + sign * 2)
  }
  function lamp(x: number, y: number, seq: number) {
    at([x, y, 0.071], 0, () => {
      cyl(X, 0.047, 0.026, black, 6, dirZ, 0.051, 10)
      cyl([0, 0, 0.019], 0.039, 0.024, gold, 14, dirZ, 0.046, 10)
      ball(
        [0, 0, 0.043],
        [0.037, 0.037, 0.051],
        seq === 11 && x < 0 ? 0x987757 : [1.814, 0.873, 0.287],
        seq === 11 && x < 0 ? 28 : 5,
        X,
        8
      )
    })
  }
}

const tag = graphic('GIFT', 155, 89, (g, w, h) => {
  fill(g, '#f3e2c3', 0, 0, w, h)
  border(g, '#95402d', 5, 4, w - 10, h - 8, 2)
  circle(g, '#402d26', 14, 43, 4)
  type(g, 'For you', 87, 36, 32, '#9c3d30', 113, 'bold italic serif')
  line(g, '#ce8a6a', 2, 39, 58, 130, 58)
  type(g, '18 . 07 . 98', 86, 69, 12, '#53352d', 87, 'bold monospace')
})
function loop(k: Kit, path: V[], w: number, c: number, tilt: number) {
  const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
  const g = new T.PlaneGeometry(1, 1, 22, 1),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = (i % 23) / 22,
      q = curve.getPointAt(t)
    const a = (i < 23 ? 1 : -1) * w * (0.37 + 0.15 * Math.sin(pi * t))
    p.setXYZ(i, q.x, q.y + a * 0.69 * Math.sin(tilt + t * 4.67), q.z + a)
  }
  g.computeVertexNormals()
  k.add(g, X, [1, 1, 1], c, 55)
  const ix = g.index!.array
  ix.reverse()
  g.computeVertexNormals()
  k.add(g, X, [1, 1, 1], c, 55)
  g.dispose()
}
export function gifts(k: Kit, pick: () => number, rand: () => number) {
  const { box, at, shell, shade } = k
  for (const side of [-1, 1]) {
    const w = 0.454 - rand() * 0.052,
      d = 0.501 - rand() * 0.062
    const h = 0.296 + rand() * 0.104
    const x = side * 0.251
    const yaw = rand() * 0.093 - 0.04
    at([x, 0, 0], yaw, () => {
      parcel(w, d, h, true)
      at([0.001, h + 0.0019, -0.013], rand() * 0.133 - 0.038, () => {
        const height = 0.269 + rand() * 0.138
        parcel(w - 0.038, d - 0.038, height, false)
      })
    })
  }
  function parcel(w: number, d: number, h: number, low: boolean) {
    const base = pick()
    let band = pick()
    if (band === base) band = ivory
    shade([0, 0.0007, 0], w - 0.005, d - 0.005, low ? 0.094 : 0.055, 0.863, up, 0.076)
    box([0, 0.5 * (h - 0.024), 0], [w, h - 0.023, d], base, 54)
    box([0, h - 0.063, 0], [w + 0.005, 0.006, d + 0.005], 0x642816, 29)
    shell(
      X,
      [
        [w + 0.007, d + 0.007, 0.005, h - 0.063],
        [w + 0.016, d + 0.016, 0.006, h - 0.06],
        [w + 0.016, d + 0.016, 0.006, h - 0.004],
        [w + 0.009, d + 0.009, 0.005, h],
      ],
      base,
      54,
      up,
      2
    )
    for (let j = 0; j < 2; j++)
      at(X, (j * pi) / 2, () => {
        const u = (j ? w : d) * 0.5
        box([0, h + 0.00066 + j * 0.00066, 0], [0.046, 0.0013, u * 2 + 0.016], band, 55)
        for (const s of [-1, 1]) {
          box([0, (h - 0.061) / 2, s * (u + 0.001)], [0.046, h - 0.06, 0.0022], band, 55)
          box([0, h - 0.03145, s * (u + 0.009)], [0.046, 0.065, 0.0026], band, 55)
          box([0, h - 0.0629, s * (u + 0.005)], [0.046, 0.002, 0.011], band, 55)
        }
      })
    if (low) return
    at([0, h + 0.019, 0], 0.214 + rand() * 0.522, () => {
      for (const dir of [-1, 1]) {
        loop(
          k,
          [
            [0, 0, 0],
            [dir * 0.071, 0.072, 0.025],
            [dir * 0.119, 0.081, 0.031],
            [dir * 0.137, 0.047, 0.027],
            [dir * 0.083, 0.004, 0.015],
            [0, 0.001, 0.002],
          ],
          0.057,
          band,
          dir
        )
        loop(
          k,
          [
            [0, 0.008, 0],
            [dir * 0.04, 0.032, -0.028],
            [dir * 0.076, 0.017, -0.079],
            [dir * 0.128, 0.014, -0.119],
          ],
          0.046,
          band,
          4.262
        )
      }
      shell(
        [0, 0.004, 0.012],
        [
          [0.036, 0.036, 0.011, -0.038],
          [0.042, 0.047, 0.013, -0.027],
          [0.045, 0.049, 0.011, 0.022],
          [0.035, 0.035, 0.013, 0.032],
        ],
        band,
        55
      )
    })
    at([0.074 * rand(), h - 0.105, d * 0.5 + 0.014], [0, 0, -0.227 - rand() * 0.36], () => {
      box([0.063, 0, 0], [0.142, 0.078, 0.002], 0xe7e1cd, 29)
      k.print(tag, [0.063, 0, 0.0017], 0.141, 0.077)
      k.pipe(
        [
          [0.004, 0.001, 0.002],
          [0.009, 0.023, 0.011],
          [0.003, 0.059, -0.002],
          [0.002, 0.081, -0.012],
        ],
        0.0021,
        ivory,
        8,
        8,
        4
      )
    })
  }
}
