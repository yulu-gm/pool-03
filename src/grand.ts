import { type Kit, pi, up, X, dirZ, ink, black, ivory, gold, seeded } from './workshop'
import { screw, hinge } from './hardware'
import {
  type,
  graphic,
  border,
  fill,
  line,
  barcode,
  ink as carbon,
  burgundy,
  cream,
  stain,
  plate,
} from './print'

const brass = 0xbe9249,
  bronze = 0x815329,
  ebony = 0x37241c
const silence = graphic('quiet', 104, 172, (g, w, h) => {
  fill(g, '#7a1818', 0, 0, w, h)
  border(g, cream, 5, 4, w - 10, h - 9, 2)
  type(g, 'GRAND', 52, 27, 18, cream, 79, 'bold serif')
  line(g, cream, 1, 14, 45, 90, 45)
  type(g, 'DO', 52, 68, 24, cream, 77, 'serif')
  type(g, 'NOT', 52, 94, 24, cream, 77, 'serif')
  type(g, 'DISTURB', 52, 119, 20, cream, 83, 'bold serif')
  type(g, '★ ★ ★ ★ ★', 52, 146, 12, cream, 78)
  stain(g, w, h)
})
export function roomLock(k: Kit, tag: string, repaired = false) {
  const { cyl, ring, bevel, lathe, rect, shell, shade, print } = k
  const lock = 0.466
  const fit = seeded(Number(tag) * 173)
  const rubbed = repaired ? 0xcba364 : Number(tag) % 5 === 2 ? 0xb39a6c : 0xa07a47
  k.receive([0, 1.14, 0.12548], 1.073, 2.224, X, 58, 0.634, 0.172)
  for (const y of [0.23, 1.151, 2.139]) hinge(k, [-0.548, y, 0.126], 0.119, bronze, 0.009)
  for (const y of [0.052, 0.181]) for (const x of [-0.48, 0, 0.48]) screw(k, [x, y, 0.129], 0.0048, brass)
  k.at([lock, 1.014, 0.125], 0, () => {
    shade([0, -0.006, 0.0006], 0.089, 0.253, 0.043, 0.58)
    // The lacquer survives under the rose. The exposed brass on the
    // knob is paler where it has been handled over the years.
    shade([0.003, 0.013, 0.021], 0.065, 0.069, 0.038, 0.63, X, 1)
    // Each tier seats flush against the face below it. Omit the three
    // hidden rear caps so a reflected ray only sees one face per joint.
    shell(
      X,
      [
        [0.086, 0.262, 0.021, 0],
        [0.086, 0.262, 0.021, 0.013],
        [0.078, 0.253, 0.02, 0.016],
      ],
      brass,
      14,
      X,
      4,
      'front'
    )
    shell(
      [0, 0, 0.016],
      [
        [0.069, 0.241, 0.016, 0],
        [0.064, 0.236, 0.015, 0.002],
      ],
      bronze,
      14,
      X,
      3,
      'front'
    )
    shell(
      [0, 0, 0.018],
      [
        [0.06, 0.23, 0.014, 0],
        [0.057, 0.225, 0.013, 0.002],
      ],
      repaired ? 0xb98a4e : 0x97784b,
      14,
      X,
      3,
      'front'
    )
    for (const s of [-1, 1]) screw(k, [0, s * 0.105, 0.02], 0.0046, bronze)
    lathe(
      [0, 0.035, 0.019],
      [
        [0.035, 0],
        [0.039, 0.004],
        [0.038, 0.011],
        [0.029, 0.015],
        [0.022, 0.022],
        [0.019, 0.034],
        [0.024, 0.04],
        [0.015, 0.045],
      ],
      brass,
      14,
      dirZ,
      21
    )
    lathe(
      [0, 0.035, 0.058],
      [
        [0.014, 0],
        [0.03, 0.004],
        [0.039, 0.013],
        [0.043, 0.021],
        [0.043, 0.035],
        [0.039, 0.043],
        [0.025, 0.052],
        [0.013, 0.055],
        [0, 0.056],
      ],
      rubbed,
      46,
      dirZ,
      22
    )
    ring([0, 0.035, 0.092], 0.043, 0.0017, 0x4a3121, 14, X, 24, 5)
    cyl([0, -0.046, 0.023], 0.022, 0.009, 0x774e23, 14, dirZ, 0.024, 20)
    cyl([0, -0.046, 0.029], 0.017, 0.005, 0xb9a467, 1, dirZ, 0.018, 18)
    cyl([0, -0.043, 0.032], 0.005, 0.003, 0x20160e, 6, dirZ, 0.005, 10)
    rect([0, -0.053, 0.0329], 0.005, 0.012, ink, 6)
    if (+tag % 7 === 3) {
      k.at([0, 0.032, 0.048], [0, 0.042, 0.34 * (fit() - 0.5)], () => {
        ring([0, -0.012, 0], 0.032, 0.006, 0x862527, 29, X, 22, 6)
        bevel([0, -0.112, 0], [0.094, 0.159, 0.004], 0x80201d, 29, 0.003)
        print(silence, [0, -0.112, 0.0026], 0.092, 0.157, X, repaired ? 0xffffff : 0xe9dbbb)
      })
    }
  })
  // The viewer glass sits in a concentric, polished escutcheon.
  shade([0, 1.5, 0.1266], 0.052, 0.052, 0.022, 0.58, X, 1)
  cyl([0, 1.504, 0.132], 0.026, 0.014, bronze, 14, dirZ, 0.029, 23)
  cyl([0, 1.504, 0.143], 0.019, 0.011, brass, 14, dirZ, 0.024, 23)
  cyl([0, 1.504, 0.15], 0.013, 0.006, ink, 6, dirZ, 0.012, 18)
  k.ball([0, 1.504, 0.153], [0.011, 0.011, 0.003], 0x120f0e, 28, X, 12)
  // Keep the enamel, escutcheon, lettering and fixings in the same
  // slightly hand-levelled frame. The new runs use green enamel.
  k.at([0, 1.861, 0], [0, 0, (fit() - 0.5) * (repaired ? 0.006 : 0.022)], () => {
    shade([0.002, -0.007, 0.12665], 0.38, 0.187, 0.037, 0.68, X, 0.42)
    shell(
      [0, 0, 0.1264],
      [
        [0.391, 0.192, 0.035, 0],
        [0.391, 0.192, 0.035, 0.011],
        [0.379, 0.18, 0.032, 0.018],
      ],
      0xae8851,
      14
    )
    shell(
      [0, 0, 0.144],
      [
        [0.364, 0.163, 0.031, 0],
        [0.36, 0.157, 0.029, 0.005],
      ],
      repaired ? 0x204038 : 0x221e19,
      27
    )
    k.text(tag, [0, 0, 0.15], 0.247, 0.118, repaired ? 0xffebc2 : 0xecd3a2, 3, 'serif')
    for (const s of [-1, 1]) screw(k, [0.156 * s, 0, 0.149], 0.007, rubbed, X, false, (+tag * s) % pi)
  })
}
const tag = graphic('luggage', 122, 174, (g, w, h) => {
  fill(g, '#ded2ab', 0, 0, w, h)
  border(g, burgundy, 5, 6, w - 10, h - 12, 2)
  fill(g, burgundy, 9, 9, w - 18, 38)
  type(g, 'GRAND', 61, 27, 22, cream, 99, 'bold serif')
  type(g, 'CHECK  IN', 61, 65, 15, carbon, 92)
  type(g, '518', 61, 97, 42, burgundy, 89, 'bold monospace')
  barcode(g, 14, 127, 93, 25, 518)
  stain(g, w, h, 0.181)
})
const rail = graphic('rail', 161, 85, (g, w, h) => {
  fill(g, '#29433c', 0, 0, w, h)
  border(g, cream, 4, 4, w - 8, h - 8)
  type(g, 'RAIL EXPRESS', 80, 25, 22, cream, 138, 'bold serif')
  type(g, 'BAGGAGE', 80, 49, 19, cream, 118, 'italic serif')
  type(g, 'Nº  6135', 80, 69, 13, cream, 111)
  stain(g, w, h, 0.23)
})
export function suitcase(k: Kit, version: number) {
  const { at, box, bevel, cyl, rod, pipe, ring, print, shell, shade } = k
  const w = [0.623, 0.527, 0.711][version],
    h = [0.429, 0.376, 0.468][version],
    d = [0.241, 0.219, 0.28][version]
  const hide = [0x86462b, 0x4e5141, 0x592d21][version]
  const rim = [0x65351e, 0x322e22, 0x331d12][version]
  const a = w * 0.5,
    b = h * 0.5,
    z = d * 0.5,
    base = 0.019
  k.receive([0, 0.0006, 0], w + 0.47, d + 0.48, up, 119, 0.91, 0.317, 0.149)
  at([0, base + b, 0], 0, () => {
    shade([0, -b - 0.018, 0], w - 0.064, d - 0.048, 0.076, 0.48, up, 0.19)
    // Recessed welt between two independent shells, piped edges and scuffed corners.
    shell(
      X,
      [
        [w - 0.033, h - 0.034, 0.043, -z],
        [w - 0.009, h - 0.008, 0.05, -z + 0.009],
        [w, h, 0.052, -z + 0.024],
        [w, h, 0.049, 0.014],
        [w - 0.006, h - 0.006, 0.049, 0.018],
      ],
      hide,
      15,
      X,
      6
    )
    shell(
      X,
      [
        [w - 0.006, h - 0.006, 0.046, 0.018],
        [w, h, 0.05, 0.024],
        [w, h, 0.05, z - 0.021],
        [w - 0.008, h - 0.008, 0.047, z - 0.009],
        [w - 0.029, h - 0.029, 0.04, z],
      ],
      hide,
      15,
      X,
      6
    )
    for (const t of [-z + 0.029, 0.016, z - 0.029]) {
      shell(
        X,
        [
          [w, h, 0.051, t - 0.006],
          [w + 0.006, h + 0.006, 0.051, t - 0.002],
          [w + 0.006, h + 0.006, 0.051, t + 0.003],
          [w, h, 0.051, t + 0.006],
        ],
        t === 0.016 ? ebony : rim,
        27,
        X,
        4,
        false
      )
    }
    for (const side of [-1, 1])
      at(X, side > 0 ? 0 : pi, () => {
        for (const s of [-1, 1]) {
          cyl([s * (a - 0.073), -b - 0.009, z - 0.055], 0.018, 0.02, 0x272018, 6, X, 0.015, 14)
          for (const t of [-1, 1]) {
            const x = s * (a - 0.049),
              y = t * (b - 0.048)
            bevel([x, y, z - 0.007], [0.074, 0.069, 0.026], rim, 15, 0.013)
            box([x, y, z + 0.007], [0.061, 0.052, 0.002], 0x766142, 7)
            for (const n of [-0.018, 0.018]) screw(k, [x + n, y, 0.008], 0.004, brass)
          }
          const x = a * 0.615 * s
          // Thick stitched straps wrap both halves. Keepers sit proud of the buckle.
          box([x, 0, z + 0.005], [0.044, h + 0.011, 0.012], 0x3d271b, 48)
          box([x, b + 0.004, 0.011], [0.044, 0.01, d - 0.009], 0x382318, 48)
          box([x, -b - 0.004, 0.011], [0.044, 0.01, d - 0.009], 0x382318, 48)
          if (side === 1) {
            for (const t of [-1, 1]) {
              box([x + 0.024 * t, b - 0.081, z + 0.015], [0.005, 0.061, 0.008], brass, 14)
              box([x, b - 0.081 + 0.028 * t, z + 0.015], [0.049, 0.005, 0.008], brass, 14)
            }
            box([x, b - 0.091, z + 0.019], [0.005, 0.038, 0.007], gold, 14)
            box([x, b - 0.145, z + 0.014], [0.047, 0.012, 0.009], rim, 15)
            for (let j = 0; j < 4; j++)
              cyl([x, b - 0.176 - j * 0.017, z + 0.011], 0.0029, 0.001, ink, 6, dirZ, 0.003, 7)
          }
        }
      })
    for (const s of [-1, 1]) {
      const x = 0.082 * s
      bevel([x, b + 0.008, -0.007], [0.048, 0.016, 0.06], brass, 14, 0.004)
      rod([x - 0.018, b + 0.021, -0.009], [x + 0.018, b + 0.021, -0.009], 0.005, bronze, 14)
      ring([x, b + 0.025, -0.009], 0.013, 0.003, brass, 14, X, 14, 5)
      bevel([s * (a - 0.073), b + 0.009, 0.017], [0.067, 0.017, 0.079], brass, 14, 0.005)
      box([s * (a - 0.073), b + 0.019, 0.023], [0.049, 0.006, 0.032], bronze, 14)
      cyl([s * (a - 0.073), b + 0.025, 0.013], 0.008, 0.006, 0x746242, 1, X, 0.008, 10)
      k.rect([s * (a - 0.073), b + 0.029, 0.013], 0.002, 0.009, black, 6, up)
    }
    pipe(
      [
        [-0.083, b + 0.03, -0.009],
        [-0.066, b + 0.069, -0.011],
        [0, b + 0.074, -0.008],
        [0.066, b + 0.069, -0.006],
        [0.083, b + 0.03, -0.009],
      ],
      0.012,
      ebony,
      15,
      22,
      11
    )
    if (version !== 1) {
      pipe(
        [
          [0.082, b + 0.021, -0.008],
          [0.106, b + 0.013, 0.063],
          [0.107, b + 0.01, z + 0.017],
          [0.089, b - 0.033, z + 0.027],
        ],
        0.0024,
        rim,
        6,
        16,
        6
      )
      at([0.094, b - 0.104, z + 0.028], [0, 0.081, 0.082], () => {
        bevel(X, [0.091, 0.146, 0.009], rim, 15, 0.004)
        print(tag, [0, 0, 0.005], 0.077, 0.122)
        screw(k, [0, 0.064, 0.005], 0.0033, brass)
      })
    } else print(rail, [0.041, 0.054, z + 0.00049], 0.131, 0.064, [0, 0, -0.169])
  })
}

export function pigeonholes(k: Kit) {
  const { box, rod, cyl, ring, print } = k
  const rand = seeded(98251)
  box([0, 1.788, -1.621], [6.429, 2.619, 0.096], 0x200f09, 2)
  k.receive([0, 1.389, -1.5725], 6.332, 1.813, X, 76, 0.81, 0.387)
  for (let i = 0; i <= 20; i++) box([-3.178 + 0.318 * i, 1.325, -1.493], [0.024, 1.626, 0.264], 0x60351e, 33)
  // The reachable key and mail bays end at the top of the fifth course.
  // Shallow lockable doors conceal stationery stock above the moulding.
  for (let j = 0; j < 10; j++) {
    const x = -2.86 + 0.636 * j
    k.bevel([x, 2.611, -1.466], [0.629, 0.871, 0.215], j % 3 === 0 ? 0x68351e : 0x61331e, 33, 0.006)
    box([x, 2.613, -1.357], [0.483, 0.702, 0.009], 0x502715, 2)
    for (const a of [-1, 1]) {
      box([x + a * 0.25, 2.611, -1.354], [0.019, 0.734, 0.022], 0x865332, 33)
      box([x, 2.611 + a * 0.362, -1.354], [0.508, 0.019, 0.021], 0x865332, 2)
      box([x + (j % 2 ? 0.295 : -0.295), 2.6 + a * 0.283, -1.352], [0.049, 0.072, 0.013], brass, 14)
    }
    cyl([x + (j % 2 ? -0.279 : 0.279), 2.264, -1.344], 0.022, 0.044, brass, 14, dirZ, 0.016, 9)
  }
  box([0, 2.145, -1.458], [6.463, 0.057, 0.352], 0x713d24, 2)
  box([0, 3.095, -1.469], [6.475, 0.081, 0.366], 0x925133, 2)
  for (let j = 0; j <= 5; j++) {
    const y = 0.518 + j * 0.321
    box([0, y, -1.493], [6.424, 0.027, 0.271], 0x925133, 2)
    if (j === 5) break
    for (let i = 0; i < 20; i++) {
      const x = -3.019 + 0.318 * i,
        room = 501 + i + [60, 0, 20, 40, 80][j]
      const label = plate('tag' + room, String(room), '', '#392718', '#edd9aa', 48, 23)
      box([x, y, -1.349], [0.078, 0.031, 0.017], brass, 14)
      print(label, [x, y, -1.339], 0.057, 0.024)
      const mail = j === 0 || j === 4
      if (rand() < (mail ? 0.738 : 0.364)) continue
      if (mail || rand() < 0.218) {
        const count = 1 + Math.floor(5 * rand())
        for (let t = 0; t < count; t++)
          k.at([x, y + 0.021 + t * 0.014, -1.466 + rand() * 0.018], rand() * 0.134 - 0.064, () => {
            box(X, [0.21, 0.013, 0.177], rand() > 0.64 ? 0xad7954 : ivory, 29)
            k.rect([0, 0, 0.0891], 0.204, 0.002, 0xa78662, 29)
          })
      } else {
        const z = -1.414
        rod([x, y + 0.279, z - 0.165], [x, y + 0.279, z], 0.005, brass, 14, 0.005, 6)
        rod([x, y + 0.279, z], [x, y + 0.302, z + 0.013], 0.005, brass, 14, 0.005, 6)
        ring([x, y + 0.252, z], 0.028, 0.003, 0xf2c372, 14, X, 12, 4)
        const c = rand() < 0.2 ? 0x784137 : bronze
        k.at([x, y + 0.221, z], [0, 0, (rand() - 0.5) * 0.412], () => {
          box([0, -0.057, 0], [0.06, 0.113, 0.011], c, 14)
          cyl([0, 0, 0], 0.021, 0.012, c, 14, dirZ, 0.021, 11)
          print(label, [0, -0.056, 0.0064], 0.056, 0.03)
          rod([0.037, 0.013, 0.004], [0.037, -0.082, 0.004], 0.006, gold, 14, 0.006, 7)
          ring([0.03, 0.015, 0.003], 0.011, 0.003, gold, 14, X, 10, 4)
          box([0.042, -0.073, 0.005], [0.02, 0.011, 0.008], gold, 14)
        })
      }
    }
  }
}
