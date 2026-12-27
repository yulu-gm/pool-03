import * as T from 'three'
import { feeds } from './fixtures'
import type { V } from './plan'
import { type Kit, pi, up, X, dirZ, ink, black, steel, ivory, seeded } from './workshop'
import {
  graphic,
  barcode,
  type,
  line,
  fill,
  border,
  ink as carbon,
  cream,
  burgundy,
  stain,
  serviceLabel,
} from './print'
import { screw, bolt } from './hardware'
import { cassetteSticker } from './analogue'

const main = graphic('reel', 186, 116, (g, w, h) => {
  fill(g, cream, 0, 0, w, h)
  fill(g, carbon, 3, 3, w - 6, 29)
  type(g, 'VHS   •   HIGH GRADE', 93, 18, 17, cream, w - 17)
  for (let i = 0; i < 3; i++) fill(g, ['#a02715', '#b96b2c', '#cc983b'][i], 0, 35 + i * 5, w, 5)
  type(g, 'JUL 18 1998', 93, 66, 18, carbon, 163, 'italic monospace')
  type(g, 'ARCHIVE  03', 93, 90, 19, carbon, 163, 'bold monospace')
  stain(g, w, h, 0.14)
})
export function cassette(k: Kit, id: number, full: boolean) {
  const { box, cyl, bevel, rect, print } = k

  box([0, -0.0061, 0], [0.188, 0.0126, 0.102], 0x222422, 27)
  box([0, 0.0061, 0], [0.187, 0.0115, 0.102], 0x2c2e2b, 37)
  box([0, 0.0001, -0.044], [0.189, 0.023, 0.017], black, 27)
  box([0, 0.0002, 0.051], [0.184, 0.021, 0.001], 0x131513, 6)
  print(cassetteSticker(id), [0, 0.0007, 0.0518], 0.15, 0.016)
  rect([0.083, 0.004, 0.052], 0.006, 0.005, 0x727372, 1)
  if (!full) return
  print(main, [0, 0.01206, 0.006], 0.066, 0.054, up)
  for (const s of [-1, 1]) {
    const x = 0.055 * s
    bevel([x, 0.012, 0.004], [0.04, 0.001, 0.053], 0x52554b, 27, 0.0006)
    rect([x, 0.01264, 0.004], 0.038, 0.051, 0x161815, 28, up)
    cyl([x, 0.0129, 0.004], s === -1 ? 0.018 : 0.015, 0.0005, 0x3c2c27, 37, X, s === -1 ? 0.018 : 0.015, 30)
    cyl([x, 0.0132, 0.004], 0.0118, 0.0005, 0xd1cfb9, 27, X, 0.0118, 26)
    cyl([x, 0.0135, 0.004], 0.0076, 0.0004, 0x6c685d, 6, X, 0.0076, 18)
    for (let j = 0; j < 6; j++) {
      const a = (pi * j) / 3
      box([x + 0.006 * Math.sin(a), 0.0138, 0.004 + 0.006 * Math.cos(a)], [0.002, 0.0004, 0.004], ivory, 27, [
        0,
        a,
        0,
      ])
    }
    for (let j = 0; j < 17; j++)
      rect([s * 0.084, 0.01196, -0.031 + j * 0.0044], 0.01, 0.001, 0x56574e, 27, up)
    for (const a of [-1, 1]) screw(k, [s * 0.087, 0.012, a * 0.043], 0.0017, steel, up, true)
  }
}
const card = (id: number) =>
  graphic('carton' + id, 184, 120, (g, w, h) => {
    fill(g, cream, 0, 0, w, h)
    border(g, carbon, 3, 3, w - 6, h - 6, 2)
    fill(g, carbon, 7, 7, w - 14, 26)
    type(g, 'ARCHIVE  •  ' + ['A', 'D', 'C'][id], 92, 19, 18, cream, 151)
    type(g, ['CAMERA 07', 'MASTERS', 'POOL  03'][id], 92, 53, 21, carbon, 155, 'bold monospace')
    type(g, 'JUL  ' + (1995 + id) + '   /   ' + (34 - id), 92, 77, 15, burgundy, 158, 'italic monospace')
    barcode(g, 16, 90, 98, 16, 459 + id)
    type(g, '0' + (id + 1), 148, 99, 18, carbon)
    stain(g, w, h, 0.15)
  })
const fragile = graphic('keepDry', 206, 87, (g) => {
  border(g, carbon, 4, 4, 198, 79, 4)
  for (const x of [28, 56]) {
    line(g, carbon, 6, x, 61, x, 21)
    line(g, carbon, 6, x - 11, 35, x, 21, x + 11, 35)
  }
  line(g, carbon, 5, 17, 68, 71, 68)
  type(g, 'KEEP', 138, 31, 29, carbon, 101)
  type(g, 'DRY', 138, 60, 30, carbon, 101)
})
export function cartons(k: Kit, seed: number) {
  const { at, bevel, shell, print, box, rect, shade, receive } = k
  const roll = seeded(seed * 37)
  receive([0, 0.00048, 0], 1.45, 1.32, up, 87, 0.76, 0.48, 0.212)
  for (let i = 0; i < 3; i++)
    at([0.017 * i, 0.146 + 0.308 * i, 0], i * (roll() - 0.48) * 0.42, () => {
      const id = (Math.round(seed) + i) % 3
      const thin = id === 0
      const stock = thin ? 0xb49467 : id === 1 ? 0x9e754a : 0xba9361
      bevel([0, -0.004, 0], [0.596, 0.284, 0.461], stock, 29, 0.007)
      bevel([0, 0.128, 0], [0.615, 0.068, 0.484], thin ? 0xc1a37c : 0xb68b58, 29, 0.006)
      box([0, 0.094, 0], [0.612, 0.006, 0.481], 0x795134, 29)
      if (i < 2) receive([0, 0.1624, 0], 0.61, 0.478, up, 103, 0.89, 0.274)
      if (i === 2) {
        print(card(id), [-0.144, 0.16238, 0.091], 0.167, 0.11, [-pi / 2, 0, 0.049])
        print(fragile, [0.17, 0.16241, -0.096], 0.149, 0.064, up)
      }
      rect([0.018, 0.16248, 0], 0.062, 0.481, 0xc69a61, 37, up)
      for (const s of [-1, 1]) {
        at(X, s === -1 ? pi : 0, () => {
          shade([0, 0.086, 0.23081], 0.589, 0.024, 0.042, 0.389)
          box([0, 0.149, 0.243], [0.577, 0.004, 0.002], 0x805c3e, 29)
          rect([0.018 * s, 0.129, 0.2426], 0.062, 0.066, 0xc69960, 37)
          // Die-cut hand holes have a sloped paper return and a dark interior.
          shell(
            [0, 0.029, 0.231],
            [
              [0.137, 0.043, 0.019, 0],
              [0.13, 0.038, 0.015, 0.002],
            ],
            0x7c593e,
            29
          )
          shell(
            [0, 0.029, 0.233],
            [
              [0.131, 0.036, 0.015, 0],
              [0.124, 0.031, 0.014, 0.001],
            ],
            0x281c12,
            29
          )
          box([0, 0.015, 0.234], [0.084, 0.002, 0.002], 0xcaac77, 29)
          print(card(id), [-0.143, -0.046, 0.2314], 0.147, 0.093, [0, 0, 0.012 * (i - 2)])
          print(fragile, [0.171, -0.057, 0.2315], 0.112, 0.047)
          for (const t of [-1, 1]) {
            rect([t * 0.286, -0.019, 0.23098], 0.0028, 0.221, 0x865c3e, 29)
            rect([t * 0.274, 0.128, 0.24265], 0.005, 0.064, 0x9a7346, 29)
          }
        })
        at([s * 0.298, 0, 0], s * pi * 0.5, () => {
          rect([0, -0.019, 0.0007], 0.006, 0.224, 0x724c2e, 29)
          print(fragile, [0.097, 0.026, 0.0014], 0.114, 0.048)
          print(card(id), [-0.111, -0.023, 0.0017], 0.157, 0.103)
        })
      }
    })
}
export function securityCamera(k: Kit, yaw: number, id: string) {
  const { at, box, bevel, cyl, rod, ring, pipe, print, rect } = k
  at(X, -yaw, () => {
    bevel([0, 0, 0.019], [0.197, 0.218, 0.042], 0x838271, 26, 0.009)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) bolt(k, [s * 0.072, t * 0.081, 0.041], 0.009, steel, X, true)
    cyl([0, 0, 0.051], 0.055, 0.022, 0x474b43, 7, dirZ, 0.067, 18)
    pipe(
      [
        [0, 0, 0.059],
        [0.08, -0.214, 0.119],
        [-0.037, -0.281, 0.14],
        [0.008, -0.042, 0.112],
      ],
      0.007,
      ink,
      6
    )
  })
  rod([0, 0, 0.016], [0, 0, 0.314], 0.026, 0x6d706e, 1)
  rod([0, 0, 0.314], [0, 0.064, 0.408], 0.026, 0x727467, 1)
  cyl([0, 0.072, 0.391], 0.039, 0.149, 0x484641, 1, [0, 0, pi / 2])
  for (const s of [-1, 1]) bolt(k, [s * 0.076, 0.072, 0.391], 0.017, steel, [0, s * pi * 0.5, 0])
  at([0, 0.177, 0.389], [0.36, 0, 0], () => {
    bevel(X, [0.209, 0.174, 0.386], 0xafa995, 26, 0.019)
    bevel([0, 0, 0.186], [0.198, 0.167, 0.033], 0x444541, 27, 0.013)
    bevel([0, 0.096, 0.043], [0.241, 0.019, 0.491], 0xc0bda8, 26, 0.005)
    for (const s of [-1, 1]) {
      box([s * 0.113, 0.062, 0.043], [0.009, 0.067, 0.477], 0x747267, 26)
      at([s * 0.105, -0.025, 0.0], s * pi * 0.5, () => {
        for (let i = 0; i < 9; i++) rect([0.033 + i * 0.013, 0, 0.001], 0.006, 0.063, black, 6)
        print(
          serviceLabel('CC' + id + (id === '07' ? '-150' : '-156'), 'CCD  •  ' + id, '1994'),
          [-0.074, 0, 0.001],
          0.119,
          0.06
        )
        for (const a of [-1, 1]) screw(k, [0.158 * a, 0, 0.001], 0.005, steel, X, true)
      })
    }
    for (const [r, h, z, col, m] of [
      [0.072, 0.023, 0.207, steel, 1],
      [0.066, 0.055, 0.239, black, 27],
      [0.06, 0.037, 0.273, 0x151815, 6],
      [0.051, 0.012, 0.294, 0x253e45, 28],
    ]) {
      cyl([0, 0, z], r, h, col, m, dirZ, r, 32)
    }
    for (let j = 0; j < 4; j++) ring([0, 0, 0.23 + 0.011 * j], 0.065, 0.0028, 0x706e61, 1, X, 26, 5)
    ring([0, 0, 0.299], 0.048, 0.004, 0x231d17, 6, X, 28)
    k.ball([0, 0, 0.3], [0.042, 0.042, 0.01], 0x161d20, 28, X, 18)
    ring([0, 0, 0.309], 0.02, 0.002, 0x384745, 1)
    k.ball([0.012, 0.011, 0.311], [0.006, 0.003, 0.001], 0xe3e9da, 5)
    cyl([0.075, -0.057, 0.205], 0.011, 0.011, ink, 6, dirZ)
    k.ball([0.075, -0.057, 0.211], [0.007, 0.007, 0.004], [2.02, 0.073, 0.024], 5)
    cyl([0, -0.029, -0.211], 0.015, 0.046, steel, 1, dirZ)
    pipe(
      [
        [0, -0.029, -0.232],
        [0.027, -0.078, -0.323],
        [0.086, -0.327, -0.296],
        [0.086, -0.346, -0.24],
        [0, -0.211, -0.193],
      ],
      0.006,
      black,
      6,
      24,
      7
    )
  })
}
// Slab-serif dimensional letters cut from enamelled sheet.
export function endTitle(k: Kit) {
  const block = (x: number, y: number, w: number, h: number) =>
    k.box([x, y, 0.042], [w, h, 0.073], 0x5c261a, 26)
  k.receive([0, 2.704, 0.001], 5.218, 1.209, X, 131, 0.85, 0.209, 0.091)
  const stem = (x: number) => {
    block(x, 0, 0.111, 0.622)
    for (const a of [-1, 1]) block(x, a * 0.332, 0.252, 0.054)
  }
  const bar = (x: number, y: number, w: number) => block(x, y, w, 0.062)
  for (const [i, letter] of [...'THE END'].entries()) {
    if (letter === ' ') continue
    k.at([(i - 3) * 0.672 + (i < 3 ? -0.031 : 0.031), 2.74, 0], 0, () => {
      if (letter === 'T') {
        stem(0)
        bar(0, 0.328, 0.559)
        for (const s of [-1, 1]) block(0.251 * s, 0.273, 0.053, 0.123)
      } else if (letter === 'D') {
        stem(-0.187)
        const shape = new T.Shape()
        shape.moveTo(-0.19, 0.36)
        shape.lineTo(-0.026, 0.36)
        shape.bezierCurveTo(0.411, 0.36, 0.411, -0.36, -0.026, -0.36)
        shape.lineTo(-0.19, -0.36)
        shape.lineTo(-0.19, -0.297)
        shape.lineTo(-0.046, -0.297)
        shape.bezierCurveTo(0.259, -0.297, 0.259, 0.297, -0.046, 0.297)
        shape.lineTo(-0.19, 0.297)
        shape.closePath()
        const mesh = new T.ExtrudeGeometry(shape, { depth: 0.073, bevelEnabled: false, curveSegments: 22 })
        k.add(mesh, [0, 0, 0.005], [1, 1, 1], 0x5c261a, 26)
        mesh.dispose()
      } else if (letter === 'E') {
        stem(-0.168)
        for (const s of [-1, 1]) {
          bar(0.017, 0.328 * s, 0.473)
          block(0.226, 0.268 * s, 0.058, 0.144)
        }
        bar(-0.018, 0, 0.311)
        block(0.134, 0, 0.046, 0.17)
      } else {
        stem(-0.191)
        stem(0.191)
        if (letter === 'H') bar(0, 0, 0.36)
        else k.box([0, 0, 0.043], [0.122, 0.723, 0.073], 0x5c261a, 26, [0, 0, 0.51])
      }
    })
  }
}

// A short 1990s monochrome box camera. The reference point is just
// ahead of the glass, so nothing on the body enters its own field.
export function fixedCamera(k: Kit, key: string) {
  const { at, box, cyl, bevel, rect, rod, ring, pipe } = k
  const feed = key === 'bank' ? feeds.bank : key === 'bay' ? feeds.bay : feeds.desk
  const frame =
    'target' in feed
      ? new T.Matrix4()
          .lookAt(new T.Vector3(...feed.lens), new T.Vector3(...feed.target), new T.Vector3(0, 1, 0))
          .multiply(new T.Matrix4().makeRotationZ(feed.roll))
      : new T.Matrix4().makeRotationFromEuler(new T.Euler(feed.pitch, feed.yaw, feed.roll, 'YXZ'))
  const a = new T.Euler().setFromRotationMatrix(frame),
    tone = key === 'bay' ? 0x918f7f : 0xb3afa0
  const pt = (x: number, y: number, z: number): V => new T.Vector3(x, y, z).applyMatrix4(frame).toArray()
  const axis = pt(0, 0.067, 0.151),
    lead = pt(-0.033, 0.016, 0.234)
  at(X, [a.x, a.y, a.z], () => {
    bevel([0, 0, 0.154], [0.121, 0.096, 0.131], tone, 26, 0.008)
    bevel([0, 0, 0.093], [0.117, 0.093, 0.018], 0x343638, 27, 0.006)
    box([0, 0, 0.218], [0.112, 0.09, 0.008], 0x454644, 27)
    cyl([0, 0, 0.077], 0.041, 0.022, 0x51514c, 1, dirZ, 0.046, 20)
    cyl([0, 0, 0.052], 0.039, 0.042, 0x282b29, 27, dirZ, 0.037, 26)
    for (let i = 0; i < 4; i++) ring([0, 0, 0.037 + i * 0.007], 0.039, 0.0017, black, 6, X, 18, 4)
    cyl([0, 0, 0.025], 0.034, 0.021, 0x151512, 6, dirZ, 0.038, 20)
    cyl([0, 0, 0.014], 0.027, 0.002, 0x233131, 28, dirZ, 0.027, 24)
    k.ball([0.004, 0.005, 0.013], [0.023, 0.023, 0.005], 0x1f313f, 28, X, 14)
    k.ball([0.014, 0.014, 0.008], [0.004, 0.0016, 0.0017], [0.58, 0.71, 0.68], 5, X, 8)
    for (const x of [-0.033, 0.033]) cyl([x, 0.016, 0.228], 0.008, 0.019, steel, 1, dirZ, 0.008, 8)
    for (const d of [-1, 1]) {
      at([d * 0.0606, 0, 0.158], (d * pi) / 2, () => {
        for (let i = 0; i < 7; i++) rect([-0.045 + i * 0.015, 0.027, 0.0002], 0.009, 0.006, 0x302e29, 6)
        rect([0.001, -0.006, 0.0003], 0.072, 0.026, 0x45433a, 6)
        k.text('CH ' + feed.id, [0.001, -0.006, 0.0009], 0.059, 0.019, ivory, 3, 'monospace')
        for (const x of [-0.046, 0.046]) screw(k, [x, -0.027, 0.0004], 0.0038, steel)
      })
    }
    cyl([0, 0.052, 0.151], 0.024, 0.018, black, 7)
    k.ball([0, 0.067, 0.151], [0.024, 0.023, 0.024], 0x676553, 1, X, 10)
  })
  const [x, y, z] = axis
  const mount = key === 'bank' ? feed.mount - feed.lens[2] : feed.mount - feed.lens[1]
  let junction: V
  if (key === 'bank') {
    junction = [x, y + 0.097, mount - 0.027]
    bevel(junction, [0.124, 0.161, 0.057], tone, 26, 0.007)
    for (const d of [-1, 1]) screw(k, [x + d * 0.046, y + 0.056, mount - 0.056], 0.006, steel)
    rod(axis, [x, y + 0.097, z], 0.013, steel, 1)
    rod([x, y + 0.097, z], junction, 0.014, steel, 1)
    rod([x, y + 0.155, mount - 0.021], [x, 4.18 - feed.lens[1], mount - 0.021], 0.009, 0x7a766d, 1)
    for (const t of [0.472, 1.23, 1.546]) box([x, t, mount - 0.017], [0.057, 0.017, 0.034], 0x626053, 7)
  } else {
    const rise = mount - y
    junction = [x, y + 0.218, z]
    cyl([x, mount - 0.014, z], 0.114, 0.034, 0x484741, 7, X, 0.102, 16)
    cyl([x, mount - 0.059, z], 0.073, 0.062, tone, 1, X, 0.052, 18)
    cyl([x, y + rise * 0.5, z], 0.023, rise, tone, 26)
    bevel(junction, [0.116, 0.115, 0.105], 0x706f66, 26, 0.005)
    for (const t of [0.104, 0.306, rise - 0.154]) cyl([x, y + t, z], 0.032, 0.049, 0x484942, 7)
    if (key === 'desk') {
      const tube = rise * 0.493
      cyl([x, y + tube * 0.5, z], 0.029, tube, tone, 26)
      cyl([x, y + tube, z], 0.034, 0.076, 0x655d4b, 14)
      for (const d of [-1, 1]) {
        rod([x, y + rise * 0.75, z], [x + 0.546 * d, mount, z + 0.318], 0.012, steel, 1)
        cyl([x + 0.546 * d, mount - 0.009, z + 0.318], 0.047, 0.027, 0x7e7d6f, 1)
      }
    }
  }
  for (const d of [-1, 1]) {
    const start = d === -1 ? lead : pt(0.033, 0.016, 0.234)
    pipe(
      [
        start,
        pt(d * 0.037, 0.021, 0.248),
        [x + d * 0.076, y + 0.042, z + 0.075],
        [junction[0] + d * 0.086, junction[1] - 0.023, junction[2]],
        [junction[0] + d * 0.035, junction[1], junction[2]],
      ],
      d < 0 ? 0.0057 : 0.0041,
      d < 0 ? ink : 0x494735,
      6,
      15,
      6
    )
  }
}
