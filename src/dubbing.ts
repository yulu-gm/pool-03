import { type Kit, up, pi, black, ink, steel, dirX, dirZ, X } from './workshop'
import { terminal } from './workstation'
import { drawerPull } from './tenancy'
import { cassette } from './records'
import { roster } from './staff'
import { graphic, fill, line, type, stain } from './print'

const casework = 0x756c58,
  edge = 0x67452b,
  brass = 0xa4885a,
  trim = 0x474740,
  vinyl = 0x374c4b

// A worn typist's chair. The thin black piping between the two upholstery
// shells follows their rounded perimeter even when seen from behind.
export function swivel(k: Kit, colour: number, part: 'all' | 'spider' | 'seat' = 'all') {
  const { at, rod, cyl, box, shell, bevel } = k
  if(part!=='seat'){
  k.shade([0, 0.0016, 0], 0.561, 0.501, 0.126, 0.622, up, 0.782)
  for (let i = 0; i < 5; i++)
    at(X, (i * 2 * pi) / 5, () => {
      box([0, 0.101, 0.157], [0.041, 0.034, 0.268], trim, 26, [0.155, 0, 0])
      box([0, 0.118, 0.157], [0.028, 0.006, 0.259], 0x827f73, 1, [0.155, 0, 0])
      cyl([0, 0.071, 0.279], 0.018, 0.047, black, 6, X, 0.021, 9)
      if(part==='spider') k.shade([0,.0015,.284],.086,.111,.034,.79,up,.62)
      at([0, 0.028, 0.279], i * 0.781, () => {
        for (const s of [-1, 1]) cyl([0.012 * s, 0, 0.012], 0.028, 0.019, black, 6, dirX, 0.028, 10)
        box([0, 0.01, 0.006], [0.014, 0.034, 0.045], trim, 7)
      })
    })
  cyl([0, 0.14, 0], 0.049, 0.099, black, 6, X, 0.052, 14)
  cyl([0, 0.267, 0], 0.026, 0.166, steel, 1)
  for (const y of [0.183, 0.228, 0.272]) cyl([0, y, 0], 0.042, 0.049, trim, 6, X, 0.039, 12)
  if(part==='spider')return
  }
  bevel([0, 0.343, 0], [0.283, 0.051, 0.207], 0x252926, 7, 0.013)
  rod([0.073, 0.351, 0], [0.27, 0.307, -0.087], 0.008, steel, 1)
  rod([0.248, 0.31, -0.081], [0.303, 0.299, -0.099], 0.015, black, 6)
  shell(
    [0, 0.366, 0],
    [
      [0.431, 0.399, 0.067, 0],
      [0.473, 0.451, 0.081, 0.03],
      [0.474, 0.451, 0.08, 0.044],
    ],
    trim,
    6,
    up,
    4
  )
  shell(
    [0, 0.409, 0],
    [
      [0.474, 0.452, 0.082, 0],
      [0.476, 0.457, 0.082, 0.012],
      [0.464, 0.451, 0.084, 0.047],
      [0.409, 0.389, 0.079, 0.067],
    ],
    colour,
    15,
    up,
    4
  )
  box([0, 0.358, 0.161], [0.069, 0.037, 0.277], 0x292e2c, 7)
  bevel([0, 0.513, 0.283], [0.069, 0.345, 0.052], trim, 6, 0.009, [-0.038, 0, 0])
  cyl([0, 0.53, 0.318], 0.032, 0.031, black, 6, dirZ, 0.029, 11)
  at([0, 0.726, 0.251], [0.123, 0, 0], () => {
    shell(
      X,
      [
        [0.432, 0.283, 0.065, -0.054],
        [0.465, 0.323, 0.069, -0.029],
        [0.467, 0.321, 0.066, 0.011],
      ],
      colour,
      15,
      X,
      4
    )
    shell(
      X,
      [
        [0.466, 0.321, 0.066, 0.011],
        [0.466, 0.321, 0.066, 0.019],
        [0.432, 0.288, 0.053, 0.042],
      ],
      trim,
      6,
      X,
      4
    )
    for (const sx of [-1, 1]) cyl([sx * 0.141, -0.087, 0.042], 0.006, 0.004, steel, 1, dirZ, 0.006, 7)
  })
}
const register = graphic('dubRegister', 202, 254, (g, w, h) => {
  fill(g, '#d4cbb2', 0, 0, w, h)
  type(g, 'A / V     CIRCULATION', w / 2, 17, 15, '#493b30', 176, 'bold monospace')
  for (let i = 0; i < 12; i++) {
    const y = 34 + i * 18
    line(g, '#71534c', 1.3, 11, y, w - 11, y)
    if (i < 7) {
      type(g, 'T–' + (37 + i), 36, y + 9, 12, '#524b40', 44, 'bold monospace')
      type(g, '7 / ' + (9 + i), 91, y + 9, 12, '#484340', 49, 'pen:gate')
      line(g, '#45403b', 1.5, 135, y + 11, 142 + i * 4, y + 3, 149, y + 13, 176, y + 5 + i)
    }
  }
  for (const x of [11, 62, 121, 191]) line(g, '#71534c', 1, x, 34, x, 232)
  stain(g, w, h, 0.12)
})
function trays(k: Kit) {
  const { box, at, print } = k
  for (let i = 0; i < 2; i++)
    at([0, i * 0.079, 0], 0, () => {
      box([0, 0.008, 0], [0.268, 0.013, 0.335], trim, 26)
      for (const s of [-1, 1]) box([0.13 * s, 0.049, 0], [0.008, 0.079, 0.335], casework, 26)
      box([0, 0.046, -0.162], [0.258, 0.078, 0.011], trim, 26)
      const n = i ? 6 : 10
      for (let j = 0; j < n; j++) {
        at(
          [0.005 * Math.sin(j), 0.017 + 0.004 * j, 0.009 + 0.007 * Math.cos(j)],
          Math.sin(j * 17) * 0.021,
          () => {
            box(X, [0.22, 0.004, 0.284], j % 3 === 1 ? 0x9d8461 : 0xcbbf99, 29)
            if (j === n - 1) print(i ? register : roster, [0, 0.00253, 0], 0.218, 0.278, up)
          }
        )
      }
    })
}
export function editSuite(k: Kit, x: number, z: number) {
  const { box, at, bevel, cyl, pipe, receive, shade, print, rect } = k
  const single = x < 45,
    south = z > -40
  const laminate = single ? 0x996332 : south ? 0x805639 : 0x966c42
  receive([0, 0.75363, 0], 2.936, 1.106, up, 151, 0.883, 0.397)
  receive([0, 0.00058, 0.461], 3.512, 2.544, up, 68, 0.794, 0.514, 0.18)
  shade([0, 0.0014, 0.024], 2.845, 0.852, 0.315, 0.347, up)
  bevel([0, 0.73, 0], [2.953, 0.046, 1.12], laminate, 2, 0.006)
  box([0, 0.722, 0.558], [2.945, 0.027, 0.007], edge, 2)
  box([0, 0.512, -0.442], [2.07, 0.414, 0.057], edge, 2)
  box([0, 0.669, 0.374], [2.074, 0.089, 0.074], trim, 26)
  for (const s of [-1, 1]) {
    at([s * 1.238, 0, 0], 0, () => {
      box([0, 0.03, 0], [0.373, 0.06, 0.796], trim, 6)
      bevel([0, 0.382, 0], [0.425, 0.656, 0.891], casework, 26, 0.006)
      box([0, 0.392, 0.446], [0.399, 0.613, 0.012], ink, 6)
      for (const [i, y, h] of [
        [0, 0.226, 0.275],
        [1, 0.448, 0.16],
        [2, 0.613, 0.157],
      ]) {
        bevel([0, y, 0.462], [0.393, h, 0.022], casework, 26, 0.004)
        drawerPull(k, 0, y - 0.028, 0.47345, (i + (s === 1 ? 0 : 2)) % 6, 0.718)
      }
      cyl([0.181, 0.685, 0.45], 0.012, 0.012, steel, 1, dirZ, 0.011, 9)
      rect([0.181, 0.685, 0.457], 0.002, 0.011, ink)
    })
    const dx = s < 0 ? (single ? -0.63 : -0.666) : south ? 0.567 : 0.609
    at([dx, 0.753, 0], s < 0 ? 0.057 : south ? -0.111 : -0.051, () => {
      if ((s === 1 && single) || (s === -1 && south)) {
        // The monitor went first. An unplugged lead is still through the grommet.
        rect([0, 0.00047, -0.093], 0.455, 0.415, 0xac7d4b, 2, up)
        for (const a of [-1, 1])
          for (const b of [-1, 1]) rect([0.179 * a, 0.00086, -0.084 + 0.164 * b], 0.054, 0.043, edge, 2, up)
        cyl([0.108, 0.001, -0.433], 0.042, 0.005, black, 6, X, 0.041, 18)
        pipe(
          [
            [0.11, -0.049, -0.433],
            [0.11, 0.031, -0.423],
            [0.236, 0.036, -0.391],
            [0.314, 0.006, -0.257],
            [0.32, 0.006, -0.07],
            [0.21, 0.007, -0.008],
            [0.08, 0.009, -0.057],
          ],
          0.0055,
          ink,
          6,
          24,
          6
        )
        bevel([0.067, 0.013, -0.062], [0.046, 0.023, 0.034], black, 6, 0.005, [0, -0.39, 0])
        at([-0.12, 0.0008, 0.245], 0.123, () => {
          box([0, 0.005, 0], [0.242, 0.008, 0.313], 0xa89366, 29)
          print(register, [0, 0.00966, 0], 0.214, 0.278, up)
        })
        for (let j = 0; j < (single ? 3 : 1); j++)
          at([0.266 + j * 0.009, 0.01245 + 0.0246 * j, 0.221], j * 0.074 - 0.211, () =>
            cassette(k, j + 3, true)
          )
      } else terminal(k, s === 1 && !south)
    })
  }
  at([single ? 1.19 : -1.189, 0.753, -0.169], single ? -0.076 : 0.015, () => trays(k))
  at([single ? -0.621 : 0.573, 0, single ? 1.04 : 0.92], single ? 0.58 : south ? -0.33 : 0.122, () =>
    swivel(k, south ? 0x594034 : vinyl)
  )
}
export function chute(k: Kit) {
  const { at, bevel, box, cyl } = k
  // Collection is possible from the staff side. The cable plugs in
  // beneath the overhang, away from the public slot.
  at([-1.297, 0.447, -0.619], pi, () => {
    box([0, 0, 0.009], [0.673, 0.713, 0.02], edge, 2)
    box([0, 0, 0.021], [0.611, 0.669, 0.009], ink, 6)
    bevel([0, 0, 0.033], [0.594, 0.649, 0.018], 0x815132, 33, 0.005)
    for (const y of [-0.205, 0.205]) {
      box([-0.294, y, 0.048], [0.085, 0.076, 0.012], brass, 14)
      cyl([-0.302, y, 0.062], 0.012, 0.088, brass, 14)
      box([-0.272, y, 0.055], [0.01, 0.012, 0.006], steel, 1)
    }
    cyl([0.213, 0.067, 0.046], 0.021, 0.016, brass, 14, dirZ, 0.023, 17)
    box([0.213, 0.067, 0.056], [0.004, 0.027, 0.003], ink, 6)
    k.rod([0.213, -0.053, 0.044], [0.213, -0.053, 0.084], 0.009, brass, 14)
    k.rod([0.213, -0.173, 0.044], [0.213, -0.173, 0.084], 0.009, brass, 14)
    k.rod([0.213, -0.055, 0.084], [0.213, -0.17, 0.084], 0.011, brass, 14)
  })
  at([0.865, 0.443, -0.62], pi, () => {
    box([0, 0, 0.009], [1.66, 0.677, 0.024], edge, 2)
    box([0, 0, 0.022], [1.626, 0.651, 0.015], 0x774529, 2)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) cyl([a * 0.776, b * 0.284, 0.031], 0.006, 0.005, steel, 1, dirZ, 0.006, 6)
    for (let i = 0; i < 13; i++) box([0.528, 0.07 + i * 0.015, 0.031], [0.326, 0.007, 0.006], ink, 6)
    box([-0.558, 0.138, 0.046], [0.147, 0.117, 0.038], casework, 26)
    for (let x of [-0.583, -0.525])
      for (let a of [-1, 1]) box([x + a * 0.009, 0.146, 0.066], [0.006, 0.02, 0.003], ink, 6)
  })
  at([-1.297, 0.659, 0.674], 0, () => {
    bevel(X, [0.472, 0.174, 0.034], brass, 14, 0.008)
    box([0, 0, 0.018], [0.406, 0.121, 0.006], 0x201912, 6)
    bevel([0, 0.004, 0.021], [0.382, 0.094, 0.007], 0x695334, 14, 0.003, [0.115, 0, 0])
    cyl([0, 0.046, 0.03], 0.009, 0.389, brass, 14, dirX, 0.009, 9)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) cyl([s * 0.219, t * 0.064, 0.017], 0.005, 0.004, steel, 1, dirZ, 0.005, 7)
    box([0, -0.059, 0.043], [0.397, 0.011, 0.056], brass, 14, [0.14, 0, 0])
  })
}
