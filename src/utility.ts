import { type Kit, up, dirZ, ink, X } from './workshop'
import { graphic, fill, type, line, border, stain } from './print'
import { screw, hinge } from './hardware'

const green = 0x52837e,
  metal = 0xb4b6af
const ash = 0x484b47
const dark = 0x161918
function plaque(n: number) {
  return graphic('locker' + n, 164, 74, (g, w, h) => {
    fill(g, '#d8e0cd', 0, 0, w, h)
    border(g, '#3b514e', 3, 3, w - 6, h - 6, 2)
    type(g, 'MUNICIPAL   BATHS', 82, 11, 10, '#325855', 114)
    type(g, String(n), 82, 42, 54, '#17272b', 91, 'bold sans-serif')
    line(g, '#bcbf9c', 1, 12, 61, 26, 61, 61, 62)
    stain(g, w, h, 0.174)
  })
}
export function locker(k: Kit, x: number) {
  const { box, shade } = k
  const n = 11 + Math.round((x + 2.14) / 0.46)
  const cracked = n === 17
  // Side-by-side folded sheet steel carcasses share the kick recess.
  if (cracked) {
    box([0, 0.937, 0.026], [0.451, 1.873, 0.04], 0x213737, 26)
    for (const s of [-1, 1]) box([s * 0.219, 0.947, 0.214], [0.017, 1.841, 0.408], green, 26)
    for (const y of [0.081, 1.547, 1.854]) box([0, y, 0.22], [0.44, 0.017, 0.389], 0x3a605d, 26)
    k.rod([-0.2, 1.49, 0.211], [0.2, 1.49, 0.211], 0.012, metal, 1)
    for (let j = 0; j < 5; j++)
      k.bevel(
        [0.117 + j * 0.015, 1.211, 0.186 + Math.cos(j * 4.1) * 0.024],
        [0.032, 0.569, 0.135],
        j % 3 ? 0x74888a : 0x546c6f,
        8,
        0.013
      )
    k.bevel([0, 1.068, 0.251], [0.41, 0.014, 0.321], 0x627c77, 26, 0.004)
    k.bevel([0, 1.057, 0.409], [0.407, 0.026, 0.008], metal, 7, 0.003)
    k.box([-0.029, 1.136, 0.17], [0.176, 0.111, 0.021], 0x344c46, 7)
    k.shade([-0.034, 1.0757, 0.324], 0.241, 0.154, 0.061, 0.826, up)
    for (let j = 0; j < 3; j++) {
      const x = -0.126 + j * 0.118
      k.cyl([x, 0.163, 0.351], 0.041, 0.135, j ? 0x787163 : 0x83917e, 26, X, 0.046, 11)
      k.cyl([x, 0.232, 0.351], 0.041, 0.011, metal, 1)
    }
  } else {
    box([0, 0.939, 0.201], [0.456, 1.869, 0.399], green, 26)
    box([0, 0.968, 0.407], [0.443, 1.794, 0.022], 0x162b2a, 0)
  }
  box([0, 0.037, 0.199], [0.452, 0.074, 0.411], 0x394d4e, 7)
  box([0, 0.067, 0.415], [0.453, 0.021, 0.041], green, 26)
  box([0, 1.863, 0.215], [0.456, 0.023, 0.426], green, 26)
  for (const s of [-1, 1]) box([s * 0.223, 0.97, 0.411], [0.012, 1.807, 0.039], green, 26)
  for (const y of [0.298, 0.982, 1.69]) hinge(k, [-0.21, y, 0.442], 0.102, metal, 0.0067)
  shade([0, 0.001, 0.383], 0.458, 0.151, 0.181, 0.86, up, 0.07)
  if (!cracked) k.at([-0.21, 0, 0.44], 0, () => lockerLeaf(k, n))
}
export function lockerLeaf(k: Kit, n = 17) {
  const { at, rect, shell, lathe, cyl, box, receive, pipe } = k
  const paint = [0x77a19b, 0x78a998, 0x78a5a1, 0x7aaca6][n % 4]
  at([0.21, 0, -0.44], 0, () => {
    shell(
      [0, 0.963, 0],
      [
        [0.429, 1.774, 0.007, 0.411],
        [0.433, 1.775, 0.006, 0.433],
        [0.424, 1.766, 0.003, 0.439],
      ],
      paint,
      56,
      X,
      2
    )
    if (n !== 17) receive([0, 0.963, 0.43935], 0.423, 1.763, X, 225, 0.827, 0.181)
    else {
      k.bevel([0, 0.964, 0.404], [0.403, 1.752, 0.016], 0x436863, 26, 0.005)
      for (const y of [0.306, 1.786]) k.box([0, y, 0.391], [0.397, 0.014, 0.018], green, 7)
      for (const base of [0.165, 1.647])
        for (let j = 0; j < 5; j++) k.box([0, base + j * 0.029, 0.395], [0.231, 0.01, 0.012], ink, 6)
      k.bevel([0.138, 0.924, 0.374], [0.091, 0.193, 0.051], 0x555950, 7, 0.006)
      k.box([0.184, 0.972, 0.35], [0.068, 0.017, 0.006], metal, 1)
      k.print(
        graphic('tag17', 172, 92, (g, w, h) => {
          fill(g, '#e6d8ab', 0, 0, w, h)
          border(g, '#4c5d53', 4, 4, w - 8, h - 8, 2)
          type(g, 'NIGHT  SHIFT', 86, 24, 18, '#37372c', 146)
          type(g, '17', 86, 57, 43, '#7d2f1c', 87, 'bold monospace')
          stain(g, w, h, 0.231)
        }),
        [-0.045, 1.389, 0.395],
        0.144,
        0.077,
        [0, Math.PI, 0.052]
      )
    }
    // Vents punched in the door are blind at the top and open below.
    for (const base of [0.165, 1.647])
      for (let i = 0; i < 5; i++) {
        const y = base + 0.029 * i
        rect([0, y, 0.43972], 0.253, 0.012, 0x132527, 6)
        shell(
          [0, y + 0.008, 0.442],
          [
            [0.262, 0.012, 0.004, -0.003],
            [0.251, 0.008, 0.003, 0.004],
            [0.243, 0.003, 0.001, 0.012],
          ],
          paint,
          56,
          [0.42, 0, 0],
          2
        )
      }
    at([0, 1.469, 0.439], 0, () => {
      shell(
        X,
        [
          [0.151, 0.068, 0.005, 0],
          [0.148, 0.067, 0.004, 0.004],
          [0.142, 0.061, 0.004, 0.006],
        ],
        0x8d8d79,
        1,
        X,
        3
      )
      k.print(plaque(n), [0, 0, 0.0063], 0.135, 0.0574)
      for (const side of [-1, 1]) screw(k, [side * 0.055, 0, 0.0064], 0.0051, metal, X, false)
    })
    at([0.148, 0.931, 0.439], 0, () => {
      shell(
        X,
        [
          [0.077, 0.214, 0.019, 0],
          [0.074, 0.213, 0.016, 0.004],
          [0.069, 0.207, 0.016, 0.007],
        ],
        0xb1b0a6,
        52,
        X,
        3
      )
      for (const y of [-0.09, 0.089]) screw(k, [0, y, 0.007], 0.0046, ash, X, true)
      lathe(
        [0, 0.051, 0.007],
        [
          [0.025, 0],
          [0.024, 0.006],
          [0.02, 0.011],
          [0.017, 0.013],
          [0.014, 0.013],
          [0.013, 0.011],
        ],
        metal,
        1,
        dirZ,
        22
      )
      cyl([0, 0.051, 0.018], 0.014, 0.003, 0x625c4b, 7, dirZ)
      cyl([0, 0.051, 0.02], 0.0124, 0.003, 0xc1aa79, 14, dirZ)
      rect([0, 0.051, 0.022], 0.0034, 0.016, dark, 0)
      box([0.0013, 0.05, 0.0222], [0.0026, 0.005, 0.001], ink, 6)
      shell(
        [0, -0.025, 0.008],
        [
          [0.041, 0.096, 0.014, -0.001],
          [0.036, 0.089, 0.012, 0.004],
        ],
        0x30322c,
        6,
        X,
        3
      )
      pipe(
        [
          [0, -0.06, 0.008],
          [0, -0.062, 0.026],
          [0, -0.051, 0.045],
          [0, 0.003, 0.045],
          [0, 0.013, 0.032],
          [0, 0.013, 0.006],
        ],
        0.0087,
        0xb7bcb5,
        1,
        13,
        9
      )
      for (let j = 0; j < 5; j++) cyl([0, -0.014 - j * 0.007, 0.045], 0.009, 0.0019, 0x47453d, 6)
    })
    if (n === 12 || n === 18) {
      k.print(
        graphic('asset-check', 99, 42, (g, w, h) => {
          fill(g, '#d4d4b8', 0, 0, w, h)
          type(g, 'INSPECTED', w / 2, 13, 14, '#274c52', 85)
          type(g, '12 - 04 - 97', w / 2, 29, 11, '#483e27', 83, 'bold monospace')
          stain(g, w, h, 0.312)
        }),
        [-0.117, 0.658, 0.4396],
        0.089,
        0.037,
        [0, 0, 0.083]
      )
    }
  })
}

const ivoryPlug = graphic('receptacle', 131, 153, (g, w, h) => {
  fill(g, '#d2c8aa', 0, 0, w, h)
  for (const x of [44, 88]) {
    const y = x === 44 ? 36 : 42
    fill(g, '#a59a7d', x - 9, y - 3, 17, 74 - y + 7)
    fill(g, '#574d3a', x - 7, y, 13, 72 - y + 6)
    fill(g, '#181713', x - 5, y + 3, 9, 73 - y)
  }
  for (const [col, r] of [
    ['#958867', 15],
    ['#382e24', 12],
    ['#100f0e', 10],
  ] as const) {
    g.beginPath()
    g.arc(w / 2, 102, r, Math.PI, Math.PI * 2)
    g.lineTo(w / 2 + r, 103 + r)
    g.lineTo(w / 2 - r, 103 + r)
    g.closePath()
    g.fillStyle = col
    g.fill()
  }
  type(g, '15 A   125 V', w / 2, 133, 10, '#887e65', 73)
  stain(g, w, h, 0.112)
})
export function outlet(k: Kit) {
  k.shade([0, 0, -0.00438], 0.147, 0.092, 0.019, 0.691, X, 0.128)
  k.shell(
    X,
    [
      [0.146, 0.091, 0.005, -0.005],
      [0.147, 0.092, 0.005, 0.004],
      [0.14, 0.085, 0.004, 0.01],
      [0.133, 0.078, 0.004, 0.011],
    ],
    0xd7c9a8,
    57,
    X,
    2
  )
  for (const side of [-1, 1]) {
    const x = side * 0.032
    k.shell(
      [x, 0, 0],
      [
        [0.043, 0.051, 0.016, 0.011],
        [0.042, 0.05, 0.015, 0.0126],
      ],
      0x625a45,
      6,
      X,
      3
    )
    k.shell(
      [x, 0, 0],
      [
        [0.04, 0.048, 0.014, 0.0126],
        [0.04, 0.047, 0.014, 0.017],
        [0.037, 0.044, 0.013, 0.018],
      ],
      0xd3c7a7,
      57,
      X,
      3
    )
    k.print(ivoryPlug, [x, 0, 0.0184], 0.033, 0.037, X, 0xffffff, 58)
  }
  screw(k, [0, 0, 0.0114], 0.0049, 0xa39879, X, false, 1.426)
}

export function airGrille(k: Kit) {
  // A flanged edge and a dark plenum around a bank of angled blades.
  k.at(X, dirZ, () => {
    k.box(X, [1.144, 0.538, 0.012], 0x2b2721, 6)
    for (let j = -17; j <= 17; j++) {
      const step = j * 0.0308
      k.box([step, 0, 0.018], [0.008, 0.461, 0.032], 0xb7ae99, 26, [0, 0.485, 0])
    }
    for (const s of [-1, 1]) {
      k.box([s * 0.551, 0, 0.019], [0.049, 0.536, 0.033], 0xbcb29d, 26)
      k.box([0, s * 0.249, 0.019], [1.066, 0.042, 0.033], 0xc6bdad, 26)
      k.box([s * 0.221, 0, 0.032], [0.018, 0.465, 0.019], 0x968e7e, 26)
      for (const y of [-0.221, 0.221]) screw(k, [s * 0.551, y, 0.036], 0.009, ash, X, true)
    }
  })
}
