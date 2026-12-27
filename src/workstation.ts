import * as T from 'three'
import { type Kit, X, up, pi, dirZ, ink, black, steel } from './workshop'
import { screw } from './hardware'
import { graphic, fill, type, ink as carbon, cream, serviceLabel, plate } from './print'
import type { V } from './plan'

const abs = 0xc4bba3,
  shadow = 0x5c574a,
  key = 0xe0d6bb,
  dark = 0xa7a28f,
  phosphor: V = [0.084, 0.519, 0.317]
const pitch = 0.0188
const letters = [
  ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '–', '+', 'Bk:2'],
  ['Tab:1.5', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\:1.5'],
  ['Caps:1.75', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Enter:2.25'],
  ['Shift:2.25', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'Shift:2.75'],
  ['Ctrl:1.5', 'Alt:1.5', ' :8.5', 'Alt:1.5', 'Ctrl:2'],
]
const arrows = [['Pr', 'Sc', 'Br'], ['Ins', 'Hm', 'Pg'], ['Del', 'Ed', 'Dn'], [], ['↑'], ['←', '↓', '→']]
const numbers = [
  [],
  ['NL', '/', '*', '–'],
  ['7', '8', '9', '+'],
  ['4', '5', '6', '='],
  ['1', '2', '3', 'En'],
  ['0:2', '.', '↵'],
]
function keycaps(k: Kit) {
  const { box, shell, print } = k
  type Legend = { c: string; x: number; z: number; w: number }
  const keys: Legend[] = []
  for (let row = 0; row < 6; row++) {
    const z = row === 0 ? -0.056 : -0.026 + (row - 1) * 0.019
    function fillRow(rowData: string[], start: number, func = false) {
      let x = start
      for (const [j, s] of rowData.entries()) {
        if (func) x += j === 1 ? 0.019 : j === 5 || j === 9 ? 0.0094 : 0
        const [c, f] = s.split(':'),
          w = Number(f || 1) * pitch
        keys.push({ c, x: x + w * 0.5, z, w })
        x += w
      }
    }
    fillRow(letters[row], -0.214, row === 0)
    fillRow(arrows[row], 0.077 + (row === 4 ? 0.0188 : 0))
    fillRow(numbers[row], 0.142)
  }
  for (const { x, z, c, w } of keys) {
    const col = c.trim().length >= 2 || z < -0.041 ? dark : key
    shell(
      [x, 0.015, z],
      [
        [w - 0.001, 0.0175, 0.0012, 0],
        [w - 0.004, 0.014, 0.0017, 0.008],
        [w - 0.006, 0.012, 0.0018, 0.009],
      ],
      col,
      27,
      up,
      1
    )
  }
  const legends = graphic('keycaps', 720, 230, (g, w, h) => {
    for (const t of keys) {
      type(
        g,
        t.c,
        w * (0.5 + t.x / 0.44),
        h * (0.5 + t.z / 0.14),
        t.c.length > 1 ? 11 : 15,
        carbon,
        ((t.w - 0.005) * w) / 0.44
      )
    }
  })
  print(legends, [0, 0.02445, 0], 0.44, 0.14, up)
  for (let i = 0; i < 3; i++) {
    box([0.154 + 0.024 * i, 0.018, -0.056], [0.012, 0.004, 0.004], 0x474840, 27)
    box(
      [0.154 + 0.024 * i, 0.0202, -0.056],
      [0.008, 0.001, 0.002],
      i === 0 ? phosphor : 0x292e1e,
      i === 0 ? 5 : 6
    )
  }
}
const glass = new T.PlaneGeometry(1, 1, 15, 13)
const pos = glass.getAttribute('position')
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i) * 2,
    y = pos.getY(i) * 2
  pos.setZ(i, 0.024 - 0.008 * (x * x + y * y))
}
glass.computeVertexNormals()
const crt = graphic('terminal-glass', 328, 247, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, w * 0.238, h)
  grad.addColorStop(0, '#33423a')
  grad.addColorStop(0.574, '#152421')
  grad.addColorStop(1, '#0c1713')
  fill(g, '#181914', 0, 0, w, h)
  g.fillStyle = grad
  g.beginPath()
  g.roundRect(3, 3, w - 6, h - 6, 23)
  g.fill()
  for (let j = 13; j < h; j += 3) fill(g, '#0d17123f', 3, j, w - 6, 0.94)
})
const prompt = graphic('console-text', 328, 140, (g) => {
  type(g, 'A:\\> INDEX   03', 4, 14, 18, '#a6edb7', 310, 'bold monospace', 'left')
  type(g, 'READ ERROR  /  UNIT 2', 4, 48, 18, '#a6edb7', 311, 'bold monospace', 'left')
  type(g, 'A:\\>', 4, 104, 18, '#a6edb7', 310, 'bold monospace', 'left')
  fill(g, '#d4ebc3', 59, 111, 11, 3)
})
export function terminal(k: Kit, lit: boolean) {
  const { box, bevel, shell, at, rect, print, cyl, pipe, shade, wrap } = k
  // Low desktop CPU, drive door, floppy eject and a separate swivel base.
  const caseColour = lit ? 0xb2ac95 : 0xafa993
  shade([0, 0.0004, -0.08], 0.44, 0.413, 0.054, 0.68, up)
  bevel([0, 0.052, -0.088], [0.451, 0.091, 0.423], caseColour, 27, 0.006)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) box([0.179 * sx, 0.006, -0.084 + 0.164 * sz], [0.054, 0.012, 0.043], black, 6)
  bevel([0, 0.055, 0.123], [0.448, 0.081, 0.012], abs, 27, 0.004)
  bevel([0.119, 0.056, 0.132], [0.172, 0.056, 0.009], 0x7b786e, 27, 0.002)
  box([0.119, 0.055, 0.137], [0.164, 0.05, 0.003], key, 27)
  rect([0.119, 0.06, 0.139], 0.116, 0.007, 0x22231d, 6)
  box([0.171, 0.042, 0.141], [0.028, 0.009, 0.008], dark, 27)
  rect([0.068, 0.041, 0.14], 0.009, 0.003, 0x377838, 27)
  print(plate('486', 'SYS  /  486', '', carbon, cream, 128, 46), [-0.024, 0.055, 0.13], 0.063, 0.023)
  for (let i = 0; i < 12; i++) rect([-0.188 + i * 0.009, 0.055, 0.13], 0.004, 0.034, shadow, 27)
  cyl([0, 0.105, -0.053], 0.139, 0.021, 0x6c6a5f, 27, X, 0.143, 27)
  cyl([0, 0.121, -0.053], 0.122, 0.021, dark, 27, X, 0.137, 27)
  cyl([0, 0.136, -0.053], 0.094, 0.029, 0x32352f, 6, X, 0.087, 21)
  shade([0, 0.132, -0.053], 0.197, 0.184, 0.036, 0.701, up, 0.895)
  // A curved tube inside a two-piece, ecru injection-moulded cabinet.
  at([0, 0.306, -0.045], [-0.061, 0, 0], () => {
    shell(
      X,
      [
        [0.26, 0.255, 0.041, -0.267],
        [0.293, 0.274, 0.037, -0.255],
        [0.407, 0.331, 0.025, -0.071],
        [0.421, 0.349, 0.021, 0.122],
      ],
      caseColour,
      27,
      X,
      5
    )
    shell(
      X,
      [
        [0.42, 0.348, 0.021, 0.122],
        [0.422, 0.35, 0.021, 0.126],
      ],
      shadow,
      27
    )
    shell(
      X,
      [
        [0.426, 0.354, 0.021, 0.126],
        [0.428, 0.356, 0.019, 0.135],
        [0.428, 0.356, 0.021, 0.191],
        [0.414, 0.343, 0.019, 0.2],
      ],
      abs,
      27,
      X,
      6
    )
    at([0, 0.014, 0.2], 0, () => {
      shell(
        X,
        [
          [0.383, 0.291, 0.025, 0],
          [0.373, 0.284, 0.025, 0.006],
          [0.351, 0.272, 0.024, 0.005],
          [0.338, 0.257, 0.022, 0.003],
        ],
        0x514f41,
        27,
        X,
        6,
        false
      )
      shell(
        X,
        [
          [0.34, 0.257, 0.023, 0.003],
          [0.329, 0.246, 0.021, 0.001],
        ],
        0x262921,
        6,
        X,
        6,
        false
      )
      wrap(crt, glass, [0, 0, -0.003], [0.339, 0.256, 1], 0xffffff, X, 42)
      if (lit) wrap(prompt, glass, [0, 0, -0.0024], [0.339, 0.256, 1], [0.123, 0.98, 0.463], X, 32)
    })
    print(plate('VDU', 'VDT – 14', '', carbon, cream, 112, 40), [-0.148, -0.147, 0.201], 0.062, 0.018)
    for (let i = 0; i < 3; i++)
      cyl([0.081 + 0.023 * i, -0.148, 0.205], 0.008, 0.015, 0x5d5e53, 27, dirZ, 0.008, 12)
    cyl([0.152, -0.147, 0.203], 0.004, 0.009, lit ? [0.327, 1.97, 0.482] : 0x30291f, lit ? 5 : 6, dirZ)
    bevel([0.177, -0.147, 0.203], [0.023, 0.019, 0.014], dark, 27, 0.003)
    for (const s of [-1, 1])
      at([s * 0.208, 0.007, 0.045], (s * pi) / 2, () => {
        for (let i = -5; i <= 5; i++)
          box([-0.001, 0.014 * i + 0.017, 0.001], [0.104, 0.006, 0.006], 0x413e38, 6)
        screw(k, [0, -0.121, 0.004], 0.005, steel, X, true)
      })
    for (let i = -9; i <= 9; i++) box([i * 0.017, 0.173, 0.06], [0.008, 0.004, 0.099], 0x574f3e, 6)
    print(serviceLabel('STD–2371', 'DISPLAY', '1992'), [0, 0, -0.268], 0.171, 0.075, [0, pi, 0])
  })
  // Each row is profiled, with wider modifiers, space bar and numeric pad.
  at([-0.012, 0.014, 0.331], [0.083, 0, 0], () => {
    bevel(X, [0.466, 0.028, 0.177], abs, 27, 0.005)
    box([0, 0.014, 0], [0.442, 0.003, 0.135], 0x514d44, 6)
    keycaps(k)
  })
  shade([-0.012, 0.00032, 0.331], 0.472, 0.175, 0.023, 0.49, up, 0.08)
  pipe(
    [
      [-0.167, 0.026, 0.253],
      [-0.259, 0.009, 0.201],
      [-0.286, 0.006, 0.133],
      [-0.258, 0.005, 0.054],
      [-0.248, 0.008, -0.28],
      [-0.167, 0.032, -0.34],
      [-0.165, 0.057, -0.292],
    ],
    0.004,
    0x99917a,
    27,
    23,
    6
  )
  // Two-button ball mouse and a worn fabric mat.
  at([0.344, 0, 0.287], 0.128, () => {
    bevel([0, 0.002, 0], [0.177, 0.004, 0.226], 0x424c4b, 16, 0.002)
    bevel([0, 0.013, -0.003], [0.069, 0.02, 0.117], dark, 27, 0.009)
    shell(
      [0, 0.018, -0.003],
      [
        [0.069, 0.114, 0.024, 0],
        [0.063, 0.104, 0.028, 0.014],
        [0.045, 0.063, 0.022, 0.024],
      ],
      abs,
      27,
      up
    )
    for (const s of [-1, 1])
      bevel([s * 0.0157, 0.035, -0.041], [0.028, 0.011, 0.041], key, 27, 0.004, [0.22, 0, 0])
    k.shade([0, 0.00431, -0.003], 0.063, 0.094, 0.024, 0.583, up, 0.87)
  })
  pipe(
    [
      [0.339, 0.022, 0.233],
      [0.33, 0.009, 0.172],
      [0.415, 0.006, 0.073],
      [0.449, 0.006, -0.076],
      [0.308, 0.006, -0.321],
      [0.189, 0.031, -0.331],
      [0.177, 0.046, -0.287],
    ],
    0.0034,
    abs,
    27,
    23,
    6
  )
  pipe(
    [
      [-0.046, 0.319, -0.308],
      [-0.068, 0.299, -0.371],
      [-0.009, 0.1, -0.404],
      [0.04, 0.056, -0.302],
    ],
    0.006,
    ink,
    6,
    15,
    7
  )
  cyl([0.104, 0.001, -0.404], 0.039, 0.005, ink, 6, X, 0.039, 22)
  pipe(
    [
      [0.128, 0.042, -0.299],
      [0.153, 0.047, -0.353],
      [0.119, 0.029, -0.391],
      [0.109, -0.021, -0.412],
    ],
    0.0051,
    black,
    6,
    16,
    7
  )
}
