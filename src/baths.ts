import * as T from 'three'
import { type Kit, pi, up, dirX, dirZ, X, ink, steel } from './workshop'
import { type V, type Plan } from './plan'
import { graphic, stain, fill, type as setType, border, line } from './print'
import { screw } from './hardware'

const aged = 0x69543b,
  verdigris = 0x53645e,
  trim = 0xb8a382,
  iron = 0x282f2d,
  slate = 0x424646,
  limestone = 0x948d7e,
  crown = 0xafa99a,
  basalt = 0x585c58
const depth = graphic('baths-depth', 288, 102, (g, w, h) => {
  fill(g, '#d8d1b8', 0, 0, w, h)
  border(g, '#363b30', 4, 4, w - 8, h - 8, 3)
  setType(g, '2 FT 4 IN', 144, 36, 49, '#343932', 219)
  setType(g, '0.7 m    •    SHALLOW', 144, 77, 22, '#514f43', 232)
  stain(g, w, h, 0.29)
})
const numerals = graphic('baths-zero', 420, 342, (g, w, h) => {
  fill(g, '#1d3637', 0, 0, w, h)
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++) {
      fill(
        g,
        'rgba(122,151,125,' + (0.017 + 0.1 * Math.sin(34.15 * i + 17.76 * j) ** 2) + ')',
        (i * w) / 9,
        (j * h) / 7,
        w / 9,
        h / 7
      )
    }
  setType(g, '00', 210, 148, 234, '#dbccac', 306, 'bold serif')
  setType(g, 'N A T A T O R I U M', 210, 271, 24, '#d7c093', 327, 'bold serif')
  for (let i = 1; i < 9; i++) line(g, '#555552', 1.49, (i * w) / 9, 0, (i * w) / 9, h)
  for (let j = 1; j < 7; j++) line(g, '#555552', 1.49, 0, (j * h) / 7, w, (j * h) / 7)
  border(g, '#ab9661', 11, 11, w - 22, h - 22, 6)
  border(g, '#ab9661', 19, 19, w - 38, h - 38, 1.7)
  for (let s of [-1, 1]) line(g, '#c3a665', 2, 210 + 28 * s, 299, 210 + 96 * s, 299)
  setType(g, '•', 210, 300, 21, '#bdac90')
  stain(g, w, h, 0.244)
})
function wallClock(k: Kit) {
  const dial = graphic('bad-clock', 242, 242, (g, w, h) => {
    fill(g, '#e5dfca', 0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      const a = (pi * i) / 30,
        x = Math.sin(a),
        y = -Math.cos(a)
      const l = i % 5 === 0 ? 95 : 104
      line(g, '#32332a', i % 5 === 0 ? 3.6 : 1.65, 121 + x * l, 121 + y * l, 121 + x * 111, 121 + y * 111)
      if (i % 5 === 0) setType(g, String(i / 5 || 12), 121 + 79 * x, 121 + 79 * y, 22, '#303127')
    }
    setType(g, 'M E R I D I A N', 121, 86, 9, '#474638')
    setType(g, 'QUARTZ', 121, 161, 9, '#695b43')
    stain(g, w, h, 0.274)
  })
  k.shade([0, -0.051, 0.002], 0.513, 0.513, 0.071, 0.827, X, 0.5)
  k.cyl([0, 0, 0.043], 0.237, 0.082, iron, 26, dirZ, 0.231, 48)
  // The painted dial is circular, including from a side view of the case.
  const face = new T.CircleGeometry(0.214, 56)
  k.wrap(dial, face, [0, 0, 0.088], [1, 1, 1])
  face.dispose()
  k.ring([0, 0, 0.087], 0.221, 0.019, aged, 14, X, 56, 8)
  k.ring([0, 0, 0.107], 0.208, 0.004, trim, 14, X, 56, 6)
  for (const [a, length, width, m, z] of [
    [23.17 / 12, 0.113, 0.013, ink, 0.092],
    [10 / 60, 0.172, 0.008, ink, 0.097],
    [32 / 60, 0.184, 0.003, 0x892c20, 0.101],
  ]) {
    k.at([0, 0, z], [0, 0, -a * pi * 2], () => k.box([0, length * 0.38, 0], [width, length * 1.24, 0.003], m))
  }
  k.cyl([0, 0, 0.107], 0.009, 0.013, aged, 14, dirZ)
}
function ironwork(k: Kit) {
  const { cyl, box, bevel, ring, rod } = k
  // The old seawall has a projecting limestone coping on the outside
  // and a pair of narrow weep holes facing into the bath.
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.771
    bevel([x, 0.041, -0.015], [0.767, 0.083, 0.39], i === -1 ? limestone : crown, 62, 0.011)
    box([x, 0.008, 0.18], [0.769, 0.02, 0.021], slate, 62)
  }
  for (const j of [-1, 1]) box([j * 1.27, 0.029, 0.181], [0.104, 0.028, 0.007], ink, 6)
  for (const j of [-1, 0, 1]) {
    const x = j * 1.813
    cyl([x, 0.108, 0], 0.079, 0.047, verdigris, 7, X, 0.087, 14)
    cyl([x, 0.139, 0], 0.053, 0.042, iron, 7, X, 0.068, 15)
    cyl([x, 0.538, 0], 0.029, 0.82, iron, 7, X, 0.034, 14)
    for (const y of [0.159, 0.328, 0.621, 0.914]) {
      cyl([x, y, 0], 0.041, 0.041, aged, 7)
      ring([x, y + 0.019, 0], 0.038, 0.0042, trim, 14, dirZ, 11, 5)
    }
    for (let v = 0; v < 3; v++) {
      let a = (pi * v * 2) / 3 + 0.464
      cyl([x + 0.066 * Math.sin(a), 0.134, 0.066 * Math.cos(a)], 0.0082, 0.013, aged, 7, X, 0.0088, 6)
    }
    k.shade([x, 0.084, 0], 0.239, 0.223, 0.054, 0.88, up, 0.44)
    k.ball([x, 0.94, 0], [0.055, 0.057, 0.052], verdigris, 14, X, 11)
  }
  for (const [y, r] of [
    [0.328, 0.012],
    [0.621, 0.012],
    [0.941, 0.028],
  ]) {
    rod([-1.939, y, 0], [1.939, y, 0], r, y < 0.9 ? iron : aged, 7, undefined, 12)
    for (const s of [-1, 1]) {
      cyl([1.929 * s, y, 0], r + 0.034, 0.029, iron, 7, dirX)
      cyl([1.896 * s, y, 0], r + 0.014, 0.051, aged, 7, dirX)
    }
  }
}
function portal(k: Kit) {
  const { box } = k
  // Radiating stone joints follow the intrados, with a deeper keystone.
  const steps = 23
  for (let j = 0; j < steps; j++) {
    const angle = ((j + 0.5) * pi) / steps
    const middle = j === 11
    const r = 1.935,
      R = middle ? 2.333 : 2.224
    const h = middle ? 0.145 : 0.069
    const bump = middle ? 0.04 : 0
    k.at([0, 4.493, 0], [0, 0, angle], () => {
      const profile = new T.Shape()
      const a = Math.tan(pi / (2 * steps))
      profile.moveTo(r, -a * r + 0.005)
      profile.lineTo(R, -a * R + 0.005)
      profile.lineTo(R, a * R - 0.005)
      profile.lineTo(r, a * r - 0.005)
      profile.lineTo(r, -a * r + 0.005)
      const g = new T.ExtrudeGeometry(profile, {
        depth: h,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.004,
        bevelSegments: 1,
        steps: 1,
      })
      k.add(g, [0, 0, 0.003 + bump], [1, 1, 1], middle ? crown : j % 3 ? limestone : 0x857f76, 62)
      g.dispose()
    })
  }
  for (const s of [-1, 1]) {
    box([2.094 * s, 4.416, 0.027], [0.443, 0.15, 0.144], limestone, 62)
    box([2.094 * s, 4.495, 0.046], [0.473, 0.031, 0.223], basalt, 62)
    box([2.094 * s, 4.344, 0.016], [0.409, 0.061, 0.119], slate, 62)
    for (let i = 0; i < 9; i++) {
      box([2.076 * s, 0.009 + i * 0.507, 0.022], [0.287, 0.498, 0.06], i % 3 ? 0x747168 : 0x868373, 62)
    }
  }
}
function stepRails(k: Kit) {
  const { cyl, pipe, ring, box } = k
  for (const s of [-1, 1]) {
    const x = s * 1.487
    pipe(
      [
        [x, 0, 0.274],
        [x, 0.753, 0.274],
        [x, 0.869, 0.253],
        [x, 0.924, 0.175],
        [x, 0.934, 0.063],
        [x, 0.857, -0.25],
        [x, 0.477, -1.381],
        [x, 0.343, -1.747],
        [x, 0.211, -1.85],
        [x, -0.829, -1.85],
      ],
      0.025,
      0xa1a298,
      1,
      30,
      10
    )
    cyl([x, 0.211, -0.583], 0.024, 1.087, 0x8b918c, 1)
    for (const [y, z] of [
      [0.003, 0.274],
      [-0.329, -0.583],
      [-0.827, -1.85],
    ]) {
      cyl([x, y + 0.014, z], 0.074, 0.024, verdigris, 1, X, 0.086, 18)
      ring([x, y + 0.028, z], 0.05, 0.009, steel, 1, dirZ, 16, 6)
      k.shade([x, y, z], 0.211, 0.21, 0.064, 0.633, up, 0.42)
    }
    box([s * 1.695, 0.001, 0.182], [0.412, 0.008, 0.18], basalt, 62)
    k.print(depth, [s * 1.695, 0.0056, 0.182], 0.392, 0.139, up)
  }
  for (let j = 0; j <= 4; j++) {
    box([0, 0.002 - j * 0.166, 0.009 - 0.415 * j], [3.274, 0.007, 0.021], 0x685334, 7)
  }
}
function jet(k: Kit) {
  // Recessed pool lamps, with the screw heads just proud of the lip.
  const { cyl, box, bevel } = k
  bevel([0, 0, 0.003], [0.771, 0.257, 0.053], iron, 1, 0.024)
  bevel([0, 0, 0.032], [0.749, 0.239, 0.022], 0x848b82, 1, 0.014)
  bevel([0, 0, 0.047], [0.661, 0.174, 0.019], 0x243734, 7, 0.009)
  for (const s of [-1, 1]) for (const j of [-1, 1]) screw(k, [0.349 * s, 0.092 * j, 0.043], 0.008, verdigris)
  box([0, 0, 0.058], [0.621, 0.118, 0.014], [0.38, 3.84, 4.91], 5)
  for (let i = -9; i <= 9; i++) cyl([i * 0.033, 0, 0.067], 0.004, 0.148, verdigris, 1, X, 0.004, 6)
  for (const y of [-0.066, 0.066]) box([0, y, 0.067], [0.649, 0.012, 0.011], iron, 1)
}
function marker(k: Kit) {
  const { box, bevel } = k
  bevel([0, 0.06, 0.021], [1.621, 1.363, 0.071], basalt, 62, 0.031)
  box([0, 0.06, 0.06], [1.552, 1.286, 0.017], aged, 7)
  k.print(numerals, [0, 0.06, 0.07], 1.509, 1.25)
  // The museum-style picture lamp also illuminates the stone on the
  // shaded side of the basin, where the moon never reaches.
  for (const s of [-1, 1])
    k.pipe(
      [
        [s * 0.306, 0.948, 0.014],
        [s * 0.306, 0.945, 0.134],
        [s * 0.306, 0.931, 0.221],
        [s * 0.306, 0.872, 0.277],
      ],
      0.011,
      aged,
      14,
      11,
      7
    )
  k.bevel([0, 0.862, 0.264], [0.914, 0.081, 0.122], aged, 7, 0.013)
  k.bevel([0, 0.827, 0.241], [0.841, 0.033, 0.066], [1.2, 0.858, 0.497], 5, 0.011, [0.417, 0, 0])
  k.shade([0, 0.026, 0.001], 1.796, 1.49, 0.163, 0.546)
  for (const s of [-1, 1]) {
    box([0, 0.06 + s * 0.667, 0.076], [1.681, 0.054, 0.141], limestone, 62)
    box([0.791 * s, 0.06, 0.068], [0.045, 1.289, 0.106], limestone, 62)
  }
}
function board(k: Kit, tag: string) {
  const office = tag === 'b1' || tag === 'park',
    change = tag === 'change'
  const right = change || tag === 'park'
  const label = office ? 'PARKING' : change ? 'LOCKER' : 'LOCKERS'
  const number = office ? 'B1' : change ? '04' : '11–18'
  const legend = office ? 'LOWER LEVEL' : change ? 'CHANGING ROOM' : 'KEYS AT DESK 05'
  const scale = office ? 0.842 : 1,
    w = 0.922 * scale,
    h = 0.256 * scale
  const face = graphic('wing-' + tag, 468, 130, (g, a, b) => {
    const enamel = office ? '#273632' : '#155456',
      paper = '#e9e9d1'
    const fg = office ? paper : enamel,
      bg = office ? enamel : paper
    fill(g, bg, 0, 0, a, b)
    border(g, fg, 7, 7, a - 14, b - 14, 3)
    const off = right ? 0 : 99,
      mid = 233 + off
    const field = tag === 'bank' ? 133 : 109
    fill(g, fg, 19 + off, 18, field, 94)
    setType(
      g,
      number,
      19 + off + field * 0.5,
      64,
      number.length === 2 ? 65 : 39,
      bg,
      field - 8,
      'bold sans-serif'
    )
    setType(g, label, mid, 47, 38, fg, 154, 'bold sans-serif')
    setType(g, legend, mid, 91, 17, fg, 157, 'bold sans-serif')
    g.save()
    g.translate(right ? 391 : 71, 65)
    g.scale(right ? 1 : -1, 1)
    line(g, fg, 13, -38, 0, 30, 0)
    line(g, fg, 12, 4, -31, 36, 0, 4, 31)
    g.restore()
    for (let i = 0; i < 42; i++) {
      const x = (i * 379.15) % a,
        y = (i * 27.29) % b
      fill(
        g,
        i % 2 ? '#bcbba959' : '#775b394d',
        x,
        i % 3 === 0 ? b - 3 - (i % 7) : y,
        (i % 7) + 1,
        (i % 4) + 0.3
      )
    }
    stain(g, a, b, 0.176)
  })
  k.shade([0.001, -0.012, -0.002], w + 0.065, h + 0.048, 0.06, 0.732)
  k.bevel([0, 0, 0.006], [w, h, 0.021], office ? 0x232724 : 0x586459, 7, 0.008)
  k.bevel([0, 0, 0.016], [w - 0.008, h - 0.008, 0.008], 0x959681, 26, 0.003)
  k.print(face, [0, 0, 0.0206], w - 0.013, h - 0.012)
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      k.ball(
        [x * (w * 0.5 - 0.025), y * (h * 0.5 - 0.023), 0.021],
        [0.012, 0.012, 0.0021],
        0x6e5034,
        7,
        X,
        10
      )
      screw(k, [x * (w * 0.5 - 0.025), y * (h * 0.5 - 0.023), 0.023], 0.008, steel)
    }
}
export function shore(k: Kit, item: Plan['sets'][number]) {
  const { box, shell } = k
  switch (item.kind) {
    case 'wayplate':
      board(k, item.tag)
      break
    case 'cornice': {
      // Feet are stepped courses of stone, just above and below the water.
      shell(
        X,
        [
          [1.383, 1.422, 0.023, -0.692],
          [1.395, 1.434, 0.024, -0.008],
          [1.382, 1.389, 0.022, 0.032],
          [1.272, 1.299, 0.022, 0.106],
          [1.245, 1.279, 0.017, 0.236],
          [1.217, 1.248, 0.024, 0.268],
        ],
        basalt,
        62,
        up,
        2
      )
      shell(
        X,
        [
          [1.266, 1.31, 0.012, 0.238],
          [1.293, 1.332, 0.011, 0.25],
          [1.293, 1.332, 0.011, 0.296],
          [1.231, 1.27, 0.014, 0.321],
        ],
        limestone,
        62,
        up,
        2
      )
      box([0, 0.334, 0], [1.208, 0.033, 1.243], verdigris, 7)
      for (const [y, r] of [
        [6.443, 0.061],
        [6.506, 0.081],
        [6.589, 0.112],
        [6.974, 0.221],
        [7.178, 0.047],
        [7.439, 0.261],
      ]) {
        box([0, y, 0], [1.327 + r, r, 1.347 + r], y === 6.506 || y === 7.178 ? slate : limestone, 62)
      }
      box([0, 6.996, 0], [1.376, 0.721, 1.421], basalt, 62)
      break
    }
    case 'seaRail':
      ironwork(k)
      break
    case 'portal':
      portal(k)
      break
    case 'moonSeal':
      marker(k)
      break
    case 'stepRail':
      stepRails(k)
      break
    case 'basinJet':
      jet(k)
      break
    case 'badClock':
      wallClock(k)
      break
  }
}
