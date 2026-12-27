import { bearer, dropRod, sleeve } from './serviceMounts'
import { ductHangers, well } from './levels'
import { type Kit, ink, pi, X, up, black, dirZ, steel } from './workshop'
import { bolt, screw, hazardSign } from './hardware'
import { plate, cream, ink as dark } from './print'

const yellow = 0xf1b431,
  tar = 0x252722,
  orange = 0xdb4d18
export function chock(k: Kit) {
  k.receive([0, 0.0004, 0], 2.054, 0.664, up, 112, 0.817, 0.271, 0.128)
  k.shade([0, 0.0004, 0], 1.603, 0.219, 0.061, 0.614, up)
  k.shell(
    X,
    [
      [1.636, 0.222, 0.029, 0.003],
      [1.666, 0.246, 0.026, 0.017],
      [1.654, 0.235, 0.028, 0.043],
      [1.57, 0.155, 0.021, 0.12],
      [1.557, 0.142, 0.02, 0.125],
    ],
    black,
    6,
    up,
    4
  )
  for (const x of [-0.59, 0, 0.59]) {
    k.box([x, 0.126, 0], [0.213, 0.003, 0.139], yellow, 45)
    for (const s of [-1, 1]) {
      k.box([x, 0.0815, 0.0994 * s], [0.214, 0.0025, 0.087], yellow, 45, [s * 1.092, 0, 0])
      k.box([x, 0.03, 0.123 * s], [0.209, 0.023, 0.003], 0xb27c24, 26)
      k.box([x, 0.081, 0.102 * s], [0.186, 0.004, 0.003], 0xffda57, 45)
    }
  }
  for (const a of [-1, 1]) {
    const x = a * 0.324
    k.cyl([x, 0.126, 0], 0.033, 0.003, ink, 6, X, 0.033, 16)
    bolt(k, [x, 0.127, 0], 0.016, 0x807968, up, true)
    for (let i = 0; i < 3; i++) k.rect([a * (0.171 + i * 0.034), 0.1269, 0], 0.013, 0.097, 0x484840, 6, up)
  }
}
export function cone(k: Kit) {
  k.receive([0, 0.00043, 0], 0.949, 0.949, up, 119, 0.821, 0.336, 0.167)
  k.shell(
    X,
    [
      [0.394, 0.394, 0.033, 0],
      [0.408, 0.408, 0.036, 0.012],
      [0.408, 0.408, 0.036, 0.041],
      [0.393, 0.393, 0.034, 0.054],
    ],
    0x383630,
    6,
    up,
    4
  )
  k.lathe(
    X,
    [
      [0.18, 0.049],
      [0.179, 0.058],
      [0.161, 0.065],
      [0.15, 0.082],
      [0.14, 0.103],
      [0.033, 0.466],
      [0.03, 0.482],
      [0.032, 0.488],
      [0.032, 0.498],
      [0.023, 0.501],
      [0.02, 0.489],
      [0.029, 0.451],
    ],
    orange,
    27,
    X,
    34
  )
  k.cyl([0, 0.448, 0], 0.029, 0.004, ink, 6)
  for (const [y, w] of [
    [0.308, 0.104],
    [0.203, 0.029],
  ]) {
    const r = 0.14 - (y - 0.103) * 0.295
    k.cyl([0, y, 0], r - 0.1475 * w + 0.0017, w, 0xd5d3ba, 45, X, r + 0.1475 * w + 0.0017, 34)
    k.ring([0, y - 0.5 * w, 0], r + 0.1475 * w, 0.0011, 0x978360, 0, dirZ, 32, 4)
  }
  k.ring([0, 0.074, 0], 0.156, 0.005, 0xbb4119, 27, dirZ, 27, 5)
  for (const a of [-1, 1])
    for (const s of [-1, 1]) {
      k.cyl([a * 0.161, 0.054, s * 0.161], 0.013, 0.007, ink, 6, X, 0.014, 10)
      k.cyl([a * 0.161, 0.056, s * 0.161], 0.007, 0.006, tar, 6, X, 0.008, 8)
    }
  for (const t of [0, pi])
    k.at(X, t, () => {
      k.box([0, 0.054, 0.185], [0.13, 0.003, 0.019], 0x4d4d43, 6)
      k.print(plate('cone', 'B1  •  03', '', dark, cream, 96, 28), [0, 0.054, 0.206], 0.101, 0.019)
    })
}
export function pier(k: Kit, tag: string) {
  k.receive([0, 0.0007, 0], 1.234, 1.232, up, 56, 0.447, 0.28, 0.131)
  for (let j = 0; j < 4; j++)
    k.at(X, (j * pi) / 2, () => {
      const z = j % 2 ? 0.389 : 0.406
      // At a return wall the stencil would be cut in half by concrete.
      const returns = [
        ['B 2', 'D 1'],
        ['A 1', 'C 4'],
        ['B 3', 'D 2'],
        ['B 1', 'D 4'],
      ]
      if (!returns[j].includes(tag)) {
        k.text(tag, [0, 1.91, z], 0.644, 0.433, 0x153438, 24)
        k.text('B1', [0, 2.263, z], 0.316, 0.199, 0x203233, 24)
      }
      for (const s of [-1, 1]) {
        const x = (j % 2 ? 0.358 : 0.338) * s
        k.box([x, 0.384, z + 0.009], [0.092, 0.756, 0.034], tar, 6)
        for (let i = 0; i < 3; i++)
          k.box([x, 0.164 + i * 0.229, z + 0.027], [0.074, 0.101, 0.004], yellow, 45)
        for (let i = 0; i < 4; i++) k.rect([x, 0.051 + 0.228 * i, z + 0.0276], 0.026, 0.018, 0x7d7d72, 1)
        for (const y of [0.047, 0.735]) screw(k, [x, y, z + 0.03], 0.0075, 0x858276)
      }
    })
}
export function roller(k: Kit) {
  const { box, rod, cyl, print } = k
  k.receive([0, 0.00049, 0.244], 4.896, 0.482, up, 64, 0.334, 0.353, 0.057)
  // Stop the backing behind the bottom seal, above the daylight gap.
  // The former 15 mm slit strobed as the camera crossed a DV scanline.
  box([0, 1.4155, 0.074], [4.91, 2.583, 0.076], ink)
  box([0, 0.16, 0.151], [4.822, 0.074, 0.034], tar, 6)
  box([0, 0.135, 0.169], [4.807, 0.021, 0.017], 0x282925, 6)
  box([0, 1.468, 0.132], [4.85, 2.56, 0.09], 0x4d5653, 7)
  for (let j = 0; j < 29; j++) {
    const y = 0.271 + j * 0.083
    const painted = Math.abs(y - 1.451) < 0.411
    box(
      [0, y, 0.182],
      [4.851, 0.074, 0.008],
      j % 3 === 0 ? 0x696f69 : 0x717773,
      painted ? 83 : 26,
      [-0.064, 0, 0],
      painted ? 'B1' : undefined
    )
    rod([-2.427, y - 0.036, 0.184], [2.427, y - 0.036, 0.184], 0.005, 0x353938, 7, 0.005, 7)
  }
  box([0, 0.216, 0.178], [4.91, 0.066, 0.067], tar, 6)
  box([0, 0.24, 0.209], [4.91, 0.034, 0.022], 0x666d66, 7)
  k.bevel([0, 2.826, 0.156], [5.224, 0.468, 0.363], 0x524a3c, 7, 0.039)
  for (let i = -6; i <= 6; i++) {
    bolt(k, [i * 0.38, 0.239, 0.221], 0.008, steel, X, true)
    bolt(k, [i * 0.38, 2.643, 0.338], 0.009, steel, X, true)
  }
  for (const a of [-1, 1]) {
    box([a * 2.47, 1.402, 0.136], [0.127, 2.78, 0.166], 0x656363, 7)
    box([a * 2.411, 1.351, 0.224], [0.032, 2.619, 0.021], 0x343836, 6)
    for (let j = 0; j < 5; j++) bolt(k, [a * 2.491, 0.237 + j * 0.559, 0.22], 0.014, steel, X, true)
    box([a * 2.629, 2.829, 0.134], [0.166, 0.293, 0.281], 0x68675e, 7)
    print(hazardSign(), [a * 2.631, 2.841, 0.276], 0.121, 0.098)
    cyl([a * 2.623, 1.417, 0.069], 0.018, 2.634, steel, 7)
  }
}
export function ductwork(k: Kit, length: number, axis = 34.76) {
  const { box, cyl } = k
  const end = length / 2,
    channels = [0.653, 0.836],
    seat = -0.1635
  // Folded underside, lock seams along both edges, split slip joints.
  const skin = 'air' + axis
  k.project(skin, () => box(X, [0.884, 0.252, length - 0.024], 0x92958f, 79))
  for (const s of [-1, 1]) {
    k.project(
      skin,
      () => {
        box([s * 0.221, -0.126, 0], [0.442, 0.007, length - 0.024], 0x7f847e, 79, [0, 0, 0.009 * s])
        box([s * 0.439, -0.123, 0], [0.014, 0.018, length - 0.02], 0x595c52, 1)
      },
      5
    )
    // Pittsburgh fold at the upper lip of each duct, turned inwards.
    k.project(skin, () => {
      box([s * 0.44, 0.122, 0], [0.012, 0.041, length - 0.061], 0x83877e, 80)
      box([s * 0.431, 0.139, 0], [0.021, 0.008, length - 0.06], 0x989b8e, 80)
    })
    const z = s * end
    // Continuous angle frame over the firestop, backed by the wall.
    box([0, 0, z - s * 0.008], [1.015, 0.386, 0.017], tar, 6)
    box([0, 0, z - s * 0.023], [0.996, 0.368, 0.018], 0x696b62, 7)
    box([0, 0, z - s * 0.052], [0.918, 0.292, 0.046], 0x494b42, 1)
    for (const y of [-0.154, 0.154])
      for (const x of [-0.469, 0, 0.469]) cyl([x, y, z - s * 0.037], 0.012, 0.014, steel, 1, dirZ, 0.012, 6)
    for (const x of channels) sleeve(k, [x, 0.03, z], s < 0 ? 0 : pi, 0.055, 0.031)
  }
  for (const x of channels)
    k.project(
      'water' + axis + '|' + x,
      () => cyl([x, 0.03, 0], 0.055, length - 0.024, x > 0.75 ? 0x8a4435 : 0x51524d, 72, dirZ, 0.055, 16),
      -2
    )
  // Four hangers per 7.08 m bay, staggered between beams and battens.
  for (const world of ductHangers) {
    if (world >= end - 12.75) continue
    const z = world + 12.5
    k.project(skin, () => {
      box([0, 0, z + 0.11], [0.914, 0.29, 0.039], 0x474943, 80)
      for (const s of [-1, 1]) {
        box([0, 0, z + 0.11 + s * 0.017], [0.929, 0.306, 0.013], 0x8f8f82, 80)
        box([s * 0.449, 0.118, z + 0.11], [0.038, 0.071, 0.052], 0x80776a, 80)
      }
    })
    // Corner-cleat screws can be seen from the ramp and the opposite rim.
    if (axis > 58 && world > well[2] && world < well[3]) {
      for (const side of [-1, 1]) {
        k.project(
          skin,
          () => {
            cyl([side * 0.418, 0.156, z + 0.11], 0.011, 0.009, steel, 1, X, 0.012, 6)
          },
          4
        )
        k.project(
          skin,
          () => cyl([-0.469, side * 0.094, z + 0.11], 0.013, 0.012, steel, 7, [0, 0, pi / 2], 0.013, 6),
          2
        )
      }
    }
    box([0, -0.134, z], [0.889, 0.012, 0.061], tar, 6)
    bearer(k, 0.219, seat, z, 1.552)
    for (const x of [-0.504, 0.942]) {
      // The west hanger of the east run is under the open loading well.
      // Two fixings anchor its outrigger to the solid part of the slab.
      const open = axis + x > well[0] && axis + x < well[1] && world > well[2] && world < well[3]
      if (open) {
        box([-0.106, 0.73, z], [0.905, 0.057, 0.086], 0x616057, 7)
        for (const side of [-1, 1]) box([-0.108, 0.707, z + side * 0.043], [0.883, 0.011, 0.019], 0x827768, 7)
        box([-0.559, 0.73, z], [0.002, 0.038, 0.064], 0x262622, 6)
        for (const a of [-0.137, 0.263]) cyl([a, 0.694, z], 0.024, 0.019, steel, 1, X, 0.024, 6)
      }
      dropRod(k, x, z, seat, open ? 0.702 : 0.758)
    }
    for (const x of channels) {
      box([x, -0.085, z], [0.032, 0.112, 0.041], 0x554d41, 7)
      box([x, -0.13, z], [0.079, 0.021, 0.061], 0x766551, 7)
      cyl([x, 0.03, z], 0.066, 0.05, 0x705d49, 7, dirZ, 0.066, 10)
    }
  }
}
