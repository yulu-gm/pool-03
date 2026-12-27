import { leafFinish } from './enamel'
import { type Kit, dirZ, dirX, pi, X, ink, steel, black, red, ivory } from './workshop'
import { bolt, grip, hazardSign, hinge, screw, electrical } from './hardware'
import {
  graphic,
  border,
  line,
  ink as printBlack,
  type,
  cream,
  plate,
  fill,
  burgundy,
  stain,
  serviceLabel,
} from './print'

const body = 0x646b62,
  lid = 0x899085,
  lip = 0x989989
const fascia = graphic('switch', 384, 120, (g, w, h) => {
  fill(g, '#151c1b', 0, 0, w, h)
  border(g, cream, 5, 5, w - 10, h - 10, 2)
  type(g, 'LIGHTS', 192, 46, 77, cream, 284)
  line(g, cream, 2, 36, 85, 348, 85)
  type(g, 'L–06    •    MAIN   DISCONNECT', 192, 100, 20, cream, 319, 'bold monospace')
  stain(g, w, h)
})
const scale = graphic('scale', 76, 320, (g, w, h) => {
  fill(g, '#1a1d1c', 0, 0, w, h)
  border(g, cream, 3, 3, w - 6, h - 6, 2)
  type(g, 'ON', w / 2, 37, 31, cream, w - 8)
  type(g, 'I', w / 2, 74, 26, cream)
  line(g, cream, 4, 25, 110, 38, 97, 51, 110)
  type(g, 'O', w / 2, 250, 26, cream)
  type(g, 'OFF', w / 2, 284, 30, cream, w - 10)
  line(g, cream, 4, 25, 207, 38, 221, 51, 207)
  for (let i = 0; i < 6; i++) fill(g, cream, 34, 123 + 12 * i, 8, 5)
  stain(g, w, h, 0.147)
})
const spec = graphic('lights-rating', 188, 108, (g, w, h) => {
  fill(g, cream, 0, 0, w, h)
  border(g, printBlack, 3, 3, w - 6, h - 6, 2)
  type(g, 'TYPE  32    /    3 P', 94, 19, 23, printBlack, 164)
  fill(g, printBlack, 11, 31, 166, 3)
  type(g, '60 A     240 V     AC', 94, 49, 18, burgundy, 166, 'bold monospace')
  type(g, '50/60 Hz  •  N  3457', 94, 70, 15, printBlack, 164, 'bold monospace')
  type(g, 'P L A N T     N º   0 6', 95, 91, 12, printBlack, 164)
  stain(g, w, h, 0.182)
})

export function disconnect(k: Kit) {
  const { at, box, bevel, cyl, rod, rect, pipe, print, shell, shade } = k
  k.receive([0, 0.202, -0.06057], 1.43, 1.894, X, 163, 0.842, 0.493, 0.167)
  k.receive([0, 0, 0.23839], 0.566, 0.678, X, 446, 0.858, 0.184)
  // The wall plane is 61 mm behind the fixture datum. Stand the enclosure
  // off it on two folded rails, rather than burying the conduits in plaster.
  shade([0, -0.035, -0.0604], 0.596, 0.694, 0.192, 0.72)
  for (const s of [-1, 1]) {
    box([s * 0.21, 0, -0.033], [0.059, 0.799, 0.058], 0x404438, 7)
    bolt(k, [s * 0.21, -0.378, -0.004], 0.011)
    bolt(k, [s * 0.21, 0.378, -0.004], 0.011)
  }
  shell(
    X,
    [
      [0.574, 0.684, 0.014, -0.011],
      [0.596, 0.71, 0.018, -0.003],
      [0.596, 0.71, 0.018, 0.193],
      [0.588, 0.702, 0.018, 0.199],
    ],
    body,
    26
  )
  box([0, 0, 0.202], [0.584, 0.695, 0.019], 0x252823, 6)
  shell(
    [0, 0, 0.211],
    [
      [0.599, 0.716, 0.019, -0.002],
      [0.599, 0.716, 0.019, 0.015],
      [0.584, 0.698, 0.016, 0.026],
      [0.575, 0.687, 0.017, 0.027],
    ],
    lid,
    leafFinish.cutout
  )
  for (const s of [-1, 1]) {
    hinge(k, [-0.298, s * 0.21, 0.199], 0.104, lip, 0.013)
    // Captive over-centre catches along the other folded edge.
    at([0.299, s * 0.213, 0.19], [0, pi / 2, 0], () => {
      bevel(X, [0.122, 0.05, 0.016], 0x4c5049, 1, 0.004)
      bevel([0.013, 0, 0.014], [0.071, 0.037, 0.015], steel, 1, 0.006)
      rod([0.04, -0.022, 0.023], [0.04, 0.022, 0.023], 0.006, 0x736753, 7)
      pipe(
        [
          [0.018, -0.017, 0.014],
          [-0.04, -0.017, 0.014],
          [-0.052, 0, 0.02],
          [-0.04, 0.017, 0.014],
          [0.018, 0.017, 0.014],
        ],
        0.003,
        steel,
        1,
        9,
        6
      )
    })
    for (const j of [-1, 1]) screw(k, [s * 0.262, j * 0.317, 0.238], 0.009, 0xb8b7a3)
    bevel([0, 0.332 * s, 0.238], [0.451, 0.004, 0.004], lip, 26, 0.001)
  }
  for (const [x, r] of [
    [-0.156, 0.026],
    [0.142, 0.025],
    [0.218, 0.015],
  ]) {
    const base = x > 0.18
    if (base)
      pipe(
        [
          [x, 0.371, 0.059],
          [x, 0.525, 0.057],
          [0.241, 0.751, 0.029],
          [0.214, 0.957, 0.04],
          [0.199, 1.227, 0.031],
          [0.206, 1.617, 0.04],
        ],
        r,
        ink,
        6,
        24,
        10
      )
    else cyl([x, 0.952, 0.055], r, 1.331, 0x777771, 7, X, r, 18)
    for (const [y, f, h, seg] of [
      [0.361, 1.55, 0.012, 18],
      [0.379, 1.41, 0.024, 6],
      [0.408, 1.24, 0.036, 18],
      [0.43, 1.28, 0.007, 18],
    ]) {
      cyl([x, y, 0.055], r * f, h, 0x878572, 7, X, r * f, seg)
    }
    if (base) continue
    for (const y of [0.726, 1.252]) {
      box([x, y, -0.029], [0.036, 0.037, 0.069], 0x655e50, 7)
      cyl([x, y, 0.055], r + 0.005, 0.032, steel, 1, X, r + 0.005, 20)
      box([x, y, 0.014], [0.13, 0.032, 0.016], lip, 7)
      for (const d of [-1, 1]) bolt(k, [x + d * 0.047, y, 0.023], 0.007)
    }
  }
  // Leave the sealant and the flats of each locknut visible from below.
  box([0.012, 1.602, 0.055], [0.534, 0.019, 0.157], 0x646359, 7)
  for (const [x, r, z] of [
    [-0.156, 0.043, 0.055],
    [0.142, 0.04, 0.055],
    [0.206, 0.02, 0.04],
  ]) {
    cyl([x, 1.584, z], r, 0.018, 0x34332d, 6, X, r, 16)
    cyl([x, 1.567, z], r * 0.927, 0.019, 0x6a705e, 1, X, r * 0.91, 6)
  }
  for (const x of [-0.228, 0.249])
    for (const z of [0.003, 0.11]) bolt(k, [x, 1.592, z], 0.008, steel, dirZ, true)
  // A backlit engraved escutcheon, two jewelled pilot lamps and a plate.
  shade([-0.086, 0.235, 0.2383], 0.292, 0.104, 0.024, 0.52)
  bevel([-0.086, 0.239, 0.248], [0.304, 0.112, 0.02], black, 27, 0.006)
  print(fascia, [-0.086, 0.239, 0.2586], 0.294, 0.104, X, 0xf5ecd3, 32)
  for (const s of [-1, 1]) screw(k, [-0.086 + 0.137 * s, 0.239, 0.259], 0.005, steel)
  for (const [x, id] of [
    [0.121, 30],
    [0.208, 31],
  ]) {
    const green = id === 30
    shade([x, 0.242, 0.2385], 0.058, 0.058, 0.034, 0.58, X, 1)
    cyl([x, 0.246, 0.244], 0.032, 0.012, black, 6, dirZ, 0.032, 36)
    cyl([x, 0.246, 0.253], 0.026, 0.014, 0xb3a67c, 1, dirZ, 0.03, 28)
    cyl([x, 0.246, 0.262], 0.023, 0.007, ink, 6, dirZ, 0.023, 25)
    k.ball(
      [x, 0.246, 0.265],
      [0.0195, 0.0195, 0.012],
      green ? [0.127, 2.735, 0.871] : [2.576, 0.281, 0.039],
      id,
      X,
      24
    )
    print(
      plate('lamp' + id, green ? 'LINE' : 'OFF', '', printBlack, cream, 88, 36),
      [x, 0.192, 0.2388],
      0.057,
      0.022
    )
  }
  // The two steel bearing towers are independent from the moving yoke.
  shade([0, -0.107, 0.2387], 0.366, 0.333, 0.041, 0.64)
  shell(
    [0, -0.093, 0.241],
    [
      [0.361, 0.35, 0.012, 0],
      [0.361, 0.35, 0.012, 0.011],
      [0.344, 0.333, 0.009, 0.018],
    ],
    0x42453e,
    26
  )
  bevel([0, -0.094, 0.26], [0.324, 0.307, 0.009], 0x20231e, 27, 0.004)
  for (const s of [-1, 1]) {
    const x = 0.119 * s
    shade([x, -0.104, 0.265], 0.071, 0.258, 0.033, 0.71)
    bevel([x, -0.094, 0.281], [0.069, 0.294, 0.038], 0x565446, 26, 0.011)
    bevel([x, -0.094, 0.315], [0.064, 0.148, 0.066], 0x363839, 27, 0.017)
    for (const j of [-1, 1]) {
      bolt(k, [x, -0.094 + j * 0.114, 0.301], 0.011, steel, X, true)
      cyl([x, -0.094 + j * 0.073, 0.311], 0.015, 0.084, 0x757670, 7, dirX, 0.015, 14)
    }
    cyl([x, -0.094, 0.348], 0.046, 0.08, 0x242526, 27, dirX, 0.046, 24)
    for (const j of [-1, 1]) cyl([x + j * 0.039, -0.094, 0.348], 0.035, 0.007, 0x916535, 14, dirX, 0.038, 20)
  }
  cyl([0, -0.094, 0.348], 0.019, 0.405, 0x53554f, 1, dirX, 0.019, 24)
  for (const s of [-1, 1]) bolt(k, [s * 0.205, -0.094, 0.348], 0.021, 0xc4b386, [0, (pi / 2) * s, 0])
  print(scale, [-0.219, -0.092, 0.2388], 0.058, 0.292)
  print(hazardSign(), [0.221, -0.003, 0.2388], 0.083, 0.077, [0, 0, -0.037])
  print(spec, [0.222, -0.099, 0.239], 0.096, 0.064)
  print(electrical(), [0, -0.095, 0.266], 0.134, 0.082)
  print(serviceLabel('L06-46287', 'INSPECTED', '1997'), [0.218, -0.208, 0.239], 0.086, 0.052, [0, 0, 0.062])
  for (let i = 0; i < 6; i++) rect([-0.114 + i * 0.045, -0.3, 0.239], 0.027, 0.003, 0x474a44)
}

export function leverHandle(k: Kit) {
  const y = -0.161,
    z = 0.041
  for (const a of [-1, 1]) {
    const x = a * 0.179
    k.cyl([x, 0, 0], 0.033, 0.029, 0x626761, 1, dirX, 0.033, 24)
    k.at([x, 0, 0], [Math.atan2(-z, -y), 0, 0], () => {
      k.bevel([0, -0.083, 0], [0.021, 0.168, 0.046], 0x55584e, 1, 0.005)
      k.box([0, -0.087, 0.023], [0.013, 0.107, 0.004], 0x21231f, 6)
      k.box([0, -0.087, 0.025], [0.008, 0.091, 0.003], 0x928977, 1)
    })
    k.cyl([x, y, z], 0.026, 0.031, 0x757770, 1, dirX, 0.026, 24)
    bolt(k, [a * 0.194, y, z], 0.014, 0x9c9580, [0, a * pi * 0.5, 0], true)
  }
  k.cyl([0, y, z], 0.019, 0.366, black, 6, dirX)
  k.at([0, y, z], dirX, () => grip(k, 0.328, 0.031, 0xbd311b, 0x581a11))
}

// Rolled steel slats are separate from the fixed motor housing and guides.
export function slats(k: Kit) {
  k.box([0, 1.269, 0], [2.906, 2.51, 0.057], 0x302f2b, 7)
  for (const side of [-1, 1])
    k.at(X, side > 0 ? 0 : pi, () => {
      // Integrate the curled edges over a pixel in the material. At the
      // far end of the aisle a single hinge is less than half a scanline.
      k.rect([0, 1.3175, 0.041], 2.904, 2.43, 0x82857f, 77)
      k.text('06', [0, 1.327, 0.042], 0.886, 0.647, 0xe2ce9d, 78, 'sans-serif')
      k.box([0, 0.069, 0.044], [2.911, 0.072, 0.043], 0x67665c, 7)
      for (let i = -5; i <= 5; i++) bolt(k, [i * 0.264, 0.069, 0.066], 0.009, 0x9a8e71, X, true)
    })
  k.box([0, 0.022, 0], [2.912, 0.044, 0.127], 0x262925, 6)
}
const open = graphic('up', 88, 88, (g) => {
  line(g, cream, 7, 17, 37, 44, 12, 71, 37)
  line(g, cream, 7, 44, 15, 44, 49)
  type(g, 'OPEN', 44, 66, 22, cream, 76)
})
export function pressKey(k: Kit) {
  for (const side of [-1, 1])
    k.at([side * 1.728, 1.227, 0.173], 0, () => {
      k.cyl([0, 0, 0.01], 0.043, 0.05, 0x712213, 27, dirZ, 0.04, 32)
      k.cyl([0, 0, 0.034], 0.053, 0.021, 0xb82c18, 27, dirZ, 0.056, 32)
      k.cyl([0, 0, 0.046], 0.046, 0.008, red, 27, dirZ, 0.053, 32)
      k.print(open, [0, 0, 0.0503], 0.064, 0.064)
    })
}

export function spool(k: Kit) {
  const { box, at, bevel, rect, cyl, rod, pipe, text, shade, print } = k
  for (const sign of [-1, 1]) {
    const x = sign * 1.482
    box([x, 1.29, -0.081], [0.101, 2.568, 0.306], 0x534d40, 7)
    box([x, 1.29, -0.163], [0.132, 2.55, 0.043], 0x343634, 1)
    box([x, 1.29, -0.222], [0.127, 2.57, 0.036], black, 6)
    box([x, 1.202, 0.087], [0.145, 2.401, 0.07], 0x25251f, 6)
    box([x, 1.204, 0.132], [0.139, 2.39, 0.021], 0x34332b, 26)
    for (let i = 0; i < 8; i++) {
      rect([x, 0.128 + 0.3 * i, 0.143], 0.131, 0.129, 0xdca334, 26, [0, 0, -0.24])
      for (const j of [-1, 1]) screw(k, [x + j * 0.048, 0.264 + i * 0.3, 0.143], 0.008)
    }
    at([1.728 * sign, 1.237, 0], 0, () => {
      shade([0, -0.031, -0.0234], 0.17, 0.373, 0.091, 0.67)
      box([0, 0, -0.007], [0.164, 0.323, 0.034], 0x555249, 7)
      bevel([0, 0, 0.054], [0.174, 0.369, 0.099], 0x615d4e, 7, 0.016)
      bevel([0, 0, 0.104], [0.177, 0.365, 0.014], 0x24241f, 6, 0.006)
      bevel([0, 0, 0.126], [0.177, 0.37, 0.027], 0x868579, 26, 0.008)
      for (const a of [-1, 1]) for (const j of [-1, 1]) screw(k, [a * 0.066, j * 0.16, 0.1398], 0.007)
      cyl([0, -0.01, 0.148], 0.068, 0.018, black, 6, dirZ, 0.072, 32)
      cyl([0, -0.01, 0.162], 0.061, 0.017, 0xd9ad4d, 26, dirZ, 0.066, 32)
      cyl([0, -0.01, 0.175], 0.045, 0.014, steel, 1, dirZ, 0.049, 30)
      cyl([0, 0.111, 0.149], 0.026, 0.019, 0x27251e, 27, dirZ, 0.028, 24)
      cyl([0, 0.111, 0.163], 0.019, 0.012, [0.129, 2.419, 0.816], 5, dirZ, 0.021, 24)
      print(
        plate('shutter', 'L–06', 'ROLLER  DOOR', printBlack, cream, 127, 54),
        [0, -0.122, 0.141],
        0.117,
        0.047
      )
      cyl([0, 0.204, 0.045], 0.026, 0.046, steel, 1, X, 0.026, 8)
      rod([0, 0.195, 0.046], [0, 1.529, 0.046], 0.017, 0x706c60, 7)
      for (const y of [0.292, 0.801, 1.19]) {
        box([0, y, 0.002], [0.088, 0.029, 0.049], 0x8c8a7e, 7)
        cyl([0, y, 0.047], 0.024, 0.029, steel, 1)
        for (const a of [-1, 1]) bolt(k, [a * 0.032, y, 0.027], 0.006)
      }
    })
  }
  bevel([0, 2.779, 0.092], [3.345, 0.536, 0.356], 0x47473f, 7, 0.034)
  box([0, 2.548, 0.253], [3.4, 0.027, 0.071], 0x55534a, 1)
  for (const x of [-1.578, -1.171, -0.787, -0.43, 0, 0.43, 0.787, 1.171, 1.578])
    bolt(k, [x, 2.582, 0.272], 0.009)
  bevel([0, 2.78, 0.285], [1.82, 0.328, 0.035], 0x25302b, 26, 0.014)
  text('BAY 06   /   TAPE', [0, 2.781, 0.308], 1.476, 0.224, ivory, 4)
  for (const s of [-1, 1]) {
    bevel([s * 1.744, 2.755, 0.09], [0.216, 0.313, 0.25], 0x57564b, 7, 0.023)
    print(hazardSign(), [s * 1.743, 2.755, 0.216], 0.12, 0.106)
    pipe(
      [
        [s * 1.728, 2.537, 0.046],
        [s * 1.716, 2.63, 0.014],
        [s * 1.61, 2.65, 0.038],
      ],
      0.017,
      0x767362,
      7,
      7,
      8
    )
  }
}
