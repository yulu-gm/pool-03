import { type Kit, pi, steel, dirX, ink, ivory, X } from './workshop'
import { screw } from './hardware'
import { graphic, border, fill, type, line, stain } from './print'

const red = 0xa72018,
  steelDark = 0x67746f,
  rail = 0x214744
const label = graphic('emergency-pull', 174, 222, (g, w, h) => {
  fill(g, '#98241e', 0, 0, w, h)
  border(g, '#ddc8a4', 4, 4, w - 8, h - 8, 2)
  type(g, 'F I R E', 87, 28, 36, '#f8edd6', 141)
  type(g, 'A L A R M', 87, 55, 17, '#f2e6cf', 109)
  for (let j = 0; j < 2; j++) {
    let y = 160 + j * 12
    line(g, '#e1d0ba', 4, 70, y, 87, y + 10, 104, y)
  }
  type(g, 'TYPE   •   202', 87, 201, 13, '#eadac6', 97)
  stain(g, w, h)
})
const handle = graphic('fire-lever', 132, 48, (g, w, h) => {
  fill(g, '#d4c4ab', 0, 0, w, h)
  type(g, 'PULL DOWN', 66, 25, 19, '#751912', 119)
  stain(g, w, h, 0.18)
})

export function firePull(k: Kit) {
  const { box, shell, cyl, rect } = k
  k.receive([0, 0.104, 0.0006], 0.541, 0.737, X, 185, 0.941, 0.324, 0.084)
  box([0, 0, 0.029], [0.196, 0.277, 0.059], 0x41342a, 1)
  shell(
    X,
    [
      [0.206, 0.281, 0.016, 0.024],
      [0.213, 0.29, 0.019, 0.032],
      [0.201, 0.278, 0.014, 0.074],
      [0.19, 0.261, 0.011, 0.092],
    ],
    red,
    26,
    X,
    3
  )
  k.print(label, [0, 0, 0.0924], 0.181, 0.241)
  rect([0, -0.004, 0.093], 0.133, 0.082, ink, 6)
  shell(
    [0, 0.004, 0.093],
    [
      [0.118, 0.052, 0.006, 0],
      [0.122, 0.056, 0.006, 0.011],
      [0.111, 0.05, 0.006, 0.03],
    ],
    0xd5cdb3,
    26,
    [0.162, 0, 0],
    2
  )
  k.print(handle, [0, -0.001, 0.1236], 0.105, 0.039, [0.162, 0, 0])
  for (const side of [-1, 1]) {
    for (const y of [-0.092, 0.092]) screw(k, [side * 0.074, y, 0.093], 0.0063, steel, X, true)
    box([side * 0.06, -0.02, 0.098], [0.012, 0.045, 0.012], red, 26)
  }
  cyl([0, 0.148, 0.038], 0.027, 0.036, steelDark, 1, X, 0.029, 6)
  cyl([0, 0.171, 0.038], 0.021, 0.011, 0x343e38, 7)
}

export function landingLight(k: Kit) {
  const { box, cyl, at } = k
  box([0, 2.899, 0.047], [1.732, 0.321, 0.119], 0xb0b3a8, 26)
  for (const s of [-1, 1]) {
    box([0.812 * s, 2.902, 0.092], [0.094, 0.326, 0.19], 0x475453, 26)
    box([0.77 * s, 2.902, 0.152], [0.021, 0.265, 0.072], ivory, 26)
    box([0, 2.902 + s * 0.128, 0.12], [1.576, 0.029, 0.087], steelDark, 1)
    for (let y of [2.795, 3.01]) screw(k, [s * 0.811, y, 0.1872], 0.01, steel, X, true)
    box([0, 2.902 + s * 0.089, 0.156], [1.563, 0.011, 0.01], steelDark, 1)
  }
  box([0, 2.902, 0.156], [1.573, 0.011, 0.011], steelDark, 1)
  for (const x of [-0.547, -0.169, 0.169, 0.547]) box([x, 2.902, 0.159], [0.008, 0.282, 0.016], steelDark, 1)
  for (const x of [1.2, 1.246]) {
    const base = x < 1.21 ? 1.451 : -0.013
    const len = 4.08 - base
    cyl([x, base + len / 2, 0.038], 0.0126, len, steelDark, 1, X, 0.0126, 9)
    for (let y = 2.05; y < 4.08; y += 1.377) {
      cyl([x, y, 0.038], 0.0176, 0.053, 0x373e3e, 7, X, 0.0176, 9)
    }
  }
  for (const y of [2.05, 3.427]) {
    box([1.224, y, 0.017], [0.139, 0.021, 0.034], steelDark, 1)
    for (const x of [1.167, 1.28]) screw(k, [x, y, 0.0342], 0.005)
  }
  at([1.199, 1.292, 0], 0, () => firePull(k))
}

export function railHardware(k: Kit) {
  const { box, rod, cyl, at } = k
  for (let i = 0; i < 12; i++) {
    const z = 0.44 * i,
      y = 0.17 * (i + 1)
    box([-0.049, y + 0.009, z + 0.063], [0.09, 0.018, 0.101], rail, 26)
    for (const a of [-1, 1])
      cyl([-0.075, y + 0.021, z + 0.063 + a * 0.033], 0.008, 0.008, steel, 1, X, 0.008, 6)
    box([-1.595, y - 0.009, z - 0.001], [3.126, 0.018, 0.006], 0x776c58, 7)
    box([-1.595, y + 0.0008, z + 0.067], [3.105, 0.002, 0.005], 0x494433, 6)
  }
  for (let i of [1, 4, 7, 10]) {
    const y = i * 0.17 + 1.028
    at([-3.194, y, i * 0.44], 0, () => {
      cyl([0, -0.097, 0], 0.069, 0.053, 0x324d49, 26, dirX, 0.069, 16)
      rod([0, -0.097, 0], [0.116, -0.097, 0], 0.018, rail, 26)
      rod([0.116, -0.097, 0], [0.132, 0.062, 0], 0.015, rail, 26)
      for (const z of [-0.048, 0.048]) cyl([0.027, -0.097, z], 0.009, 0.013, steel, 1, dirX, 0.009, 6)
    })
  }
  for (const x of [-3.063, -0.037]) {
    k.ball([x, 1.066, -0.156], [0.042, 0.042, 0.042], rail, 26, X, 8)
    k.ball([x, 3.216, 5.468], [0.042, 0.042, 0.042], rail, 26, X, 8)
    for (const u of [0.17, 0.584, 0.889]) {
      const z = -0.156 + u * 5.624,
        y = 1.066 + u * 2.15
      cyl([x, y, z], 0.045, 0.034, 0x203d40, 26, [pi * 0.5 - 0.365, 0, 0], 0.045, 12)
    }
  }
}
