// Shell fittings left behind after the administrative staff moved out.
// All lengths in metres. The low cabinets recur on either side of the flood.
import * as T from 'three'
import { chips, peel } from './remnants'
import { type Kit, X, up, pi, ink, black, dirZ, steel, dirX, seeded } from './workshop'
import { graphic, fill, line, type, border } from './print'
import type { Plan } from './plan'

const graphite = 0x373932,
  putty = 0xb4aa86,
  aluminium = 0x9a998a,
  copper = 0x816941
const labels = Array.from({ length: 6 }, (_, i) =>
  graphic('card-drawer-' + i, 122, 35, (g, w, h) => {
    fill(g, ['#baa27c', '#d2c799', '#beb7a6'][i % 3], 0, 0, w, h)
    if (i === 5) return
    line(g, '#835449', 1.4, 4, 29, w - 4, 29)
    type(
      g,
      ['A   –   L', 'M   –   Z', '1991   /   92', '1993   /   94', 'B   18   /   22'][i],
      w * 0.5,
      17,
      20,
      '#352b24',
      w - 9,
      i % 2 ? 'pen:gate' : 'bold monospace'
    )
  })
)
const form = graphic('purchasing', 167, 216, (g, w, h) => {
  fill(g, '#c7c4a0', 0, 0, w, h)
  type(g, 'PORT ALDER', w / 2, 17, 12, '#514f48', 129, 'bold serif')
  border(g, '#6d7562', 11, 29, 145, 161, 1.3)
  for (let x of [26, 112, 133]) line(g, '#777968', 1, x, 29, x, 190)
  const rand = seeded(118)
  for (let y = 40; y < 190; y += 13) {
    line(g, '#686f6a', 1, 11, y, 155, y)
    if (y < 145)
      for (let j of [33, 116, 136]) {
        for (let x = j; x < j + (j === 33 ? 64 : 14); x += 6) {
          if (rand() < 0.18) continue
          fill(g, '#514c465e', x, y - 8, 4, 1 + rand() * 5)
        }
      }
  }
  line(g, '#5b5344', 1, 43, 201, 144, 201)
})
// The soaked lower edge curls back, crossing the water in several
// places. A flat card ending at surface height reads as a decal.
function hangingSheet() {
  // Heights from the cabinet foot. Bury the top between the folders, roll
  // over two file tabs, then bear against the rim and the arched handle.
  const path = new T.CatmullRomCurve3(
    [
      [0.646, 0.41],
      [0.686, 0.41],
      [0.719, 0.422],
      [0.72, 0.44],
      [0.698, 0.452],
      [0.6928, 0.469],
      [0.672, 0.491],
      [0.626, 0.507],
      [0.577, 0.52],
      [0.545, 0.52],
      [0.462, 0.51],
      [0.403, 0.517],
      [0.372, 0.54],
    ].map(([y, z]) => new T.Vector3(0, y, z))
  )
  const g = new T.PlaneGeometry(0.204, 0.384, 12, 39)
  const p = g.getAttribute('position'),
    uv = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      u = 1 - uv.getY(i),
      r = u * u
    const pt = path.getPointAt(u)
    const wet = T.MathUtils.smoothstep(u, 0.55, 0.986)
    p.setXYZ(
      i,
      x + 0.018 * r,
      pt.y + wet * (0.009 * Math.sin(39 * x) + 0.004 * Math.sin(107 * x)),
      pt.z + 0.002 + 0.014 * Math.sin(62 * x + 4.06 * u) * wet + 0.0028 * r * Math.sin(x * 34)
    )
  }
  g.computeVertexNormals()
  return g
}
const curl = hangingSheet()
const back = curl.clone()
for (let i = 0; i < back.index!.count; i += 3) {
  const ix = back.index!,
    a = ix.getX(i)
  ix.setX(i, ix.getX(i + 1))
  ix.setX(i + 1, a)
}
back.computeVertexNormals()

const carbonCopy = graphic('ledger-water', 141, 187, (g, w, h) => {
  fill(g, '#b7ae86', 0, 0, w, h)
  type(g, 'PA   /   STORES', 70, 21, 15, '#73634d', 103, 'bold serif')
  const r = seeded(1473)
  for (let j = 0; j < 9; j++) {
    const y = 36 + j * 14
    line(g, '#8b7559', 1.2, 11, y, w - 11, y)
    for (const x of [24, 67, 104]) {
      if (j > 6 || r() > 0.69) continue
      for (let c = 0; c < 4; c++) fill(g, '#69352a69', x + 5 * c, y + 5, 4, 2 + r() * 4)
      for (let t = 0; t < 19; t++)
        fill(g, '#6a382a15', x + 18 * r() + t * 0.31, y + 5 + r() * 4 + t * 0.442, r() * 8 + 1, r() * 5 + 2)
    }
  }
  for (const x of [11, 54, 88, 128]) line(g, '#8d795e', 1, x, 36, x, 148)
})
function soaked(k: Kit) {
  const { at, shade, add, wrap } = k
  // Closely overlapping sheets use distinct offsets for the physical
  // layers. Shallow folds cast a thin shadow on the submerged vinyl.
  const items = [
    [-0.429, 0.744, -0.476],
    [-0.097, 1.058, 0.113],
    [0.349, 0.782, 2.61],
    [-0.117, 0.946, -0.482],
    [0.011, 0.803, 0.784],
  ]
  items.forEach(([x, z, angle], j) => {
    const curl = j === 0 || j === 4
    const g = new T.PlaneGeometry(0.205, 0.269, 9, 13)
    const pos = g.getAttribute('position'),
      uv = g.getAttribute('uv')
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      const rim = Math.max(0.0, 0.53 - u - v)
      const wet = Math.pow(2 * Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)), 3)
      pos.setXYZ(
        i,
        pos.getX(i) + wet * 0.0026 * Math.sin(9 * v + j),
        pos.getY(i) + wet * 0.0022 * Math.sin(u * 13 + j),
        (curl ? 0.145 : 0.003) * rim * rim + wet * 0.0016 * (1 + Math.sin(v * 8 + j + u * 4))
      )
    }
    g.computeVertexNormals()
    at([x, 0.00361 + j * 0.00236, z], angle, () => {
      shade([0, -0.002, 0], 0.204, 0.26, 0.019, 0.469, up, 0.094)
      if (j === 1) add(g, X, [1, 1, 1], 0xb6a87e, 29, up)
      else wrap(j % 2 || j === 2 ? carbonCopy : form, g, X, [1, 1, 1], j === 3 ? 0xe2c298 : 0xe3d1c4, up)
      // A corner rolling over exposes the plain fibre on the back.
      if (curl) {
        const ix = g.index!
        for (let t = 0; t < ix.count; t += 3) {
          const a = ix.getX(t)
          ix.setX(t, ix.getX(t + 1))
          ix.setX(t + 1, a)
        }
        g.computeVertexNormals()
        add(g, X, [1, 1, 1], 0xbab091, 29, up)
      }
    })
    g.dispose()
  })
}
// Steel bail has a real recess, screw plates and an arched grip.
export function drawerPull(k: Kit, x: number, y: number, z: number, i: number, scale = 1) {
  const { rect, box, rod, print, cyl } = k
  const dx = 0.087 * scale
  box([x, y + 0.073, z], [0.162, 0.054, 0.006], graphite, 1)
  print(labels[i % 6], [x, y + 0.074, z + 0.0037], 0.144, 0.038)
  for (const s of [-1, 1]) {
    const d = dx * s
    box([x + d, y, z + 0.002], [0.024, 0.039, 0.008], aluminium, 1)
    cyl([x + d, y + 0.013, z + 0.007], 0.0034, 0.004, graphite, 1, dirZ, 0.003, 6)
    rod([x + d, y, z + 0.003], [x + d * 0.94, y - 0.009, z + 0.034], 0.0071, steel, 1, 0.008, 7)
    box([x + 0.078 * s, y + 0.074, z + 0.0047], [0.006, 0.047, 0.005], steel, 1)
  }
  box([x, y + 0.05, z + 0.006], [0.162, 0.006, 0.007], aluminium, 1)
  rod(
    [x - dx * 0.976, y - 0.009, z + 0.034],
    [x + dx * 0.976, y - 0.009, z + 0.034],
    0.0086,
    aluminium,
    1,
    0.0086,
    9
  )
  rect([x, y - 0.017, z + 0.0004], dx * 1.54, 0.021, graphite, 1)
  k.shade([x, y - 0.023, z + 0.00085], dx * 2.46, 0.063, 0.024, 0.53)
}
function pedestal(k: Kit, wet: boolean, loose: boolean) {
  const { at, bevel, box, cyl, rect, shade, print, receive } = k
  const col = wet ? 0x6d766b : loose ? 0x8b8770 : 0x959380
  const t = wet ? 0.153 : loose ? 0.046 : 0.0
  receive([0, 0.00062, 0.052], 0.964, 1.206, up, 105, 0.779, 0.419, 0.16)
  // The baked receiver already carries the wide penumbra. Keep just
  // the narrow seam under the recessed metal foot.
  shade([0, 0.0017, 0.003], 0.486, 0.601, 0.026, 0.234, up)
  box([0, 0.026, 0], [0.453, 0.052, 0.561], graphite, 1)
  bevel([0, 0.392, -0.009], [0.489, 0.692, 0.579], col, 26, 0.013)
  bevel([0, 0.741, 0], [0.497, 0.023, 0.624], col, 26, 0.006)
  box([0, 0.379, 0.281], [0.451, 0.645, 0.024], ink, 6)
  receive([0, 0.7531, 0], 0.467, 0.587, up, 148, 0.763, 0.288)
  for (const s of [-1, 1]) {
    box([0.234 * s, 0.392, 0.286], [0.02, 0.658, 0.044], col, 26)
    box([0, 0.39 + s * 0.32, 0.289], [0.453, 0.014, 0.034], col, 26)
  }
  cyl([0.191, 0.714, 0.304], 0.013, 0.009, steel, 1, dirZ, 0.012, 13)
  rect([0.191, 0.714, 0.31], 0.0028, 0.012, ink)
  for (const i of [0, 1]) {
    const y = 0.224 + i * 0.317,
      z = 0.309 + i * t
    if (i && t > 0) {
      box([0, 0.39, 0.283 + t * 0.5], [0.399, 0.016, t + 0.025], graphite, 1)
      for (const a of [-1, 1]) {
        box([a * 0.198, 0.512, 0.277 + t * 0.5], [0.008, 0.245, t + 0.014], col, 26)
        box([a * 0.202, 0.466, 0.287 + t * 0.5], [0.009, 0.018, t + 0.025], steel, 1)
      }
      const rnd = seeded(8158)
      for (let j = 0; j < (wet ? 12 : 3); j++) {
        const level = 0.671 + 0.043 * rnd()
        const z0 = 0.294 + j * 0.0113
        box(
          [0, (level + 0.431) * 0.5, z0],
          [0.373, level - 0.431, 0.008],
          [0x827653, 0xa69768, 0xa99673, 0x69786e][j % 4],
          29,
          [0.04 * rnd(), 0, (rnd() - 0.5) * 0.058]
        )
        box([0.122 * ((j % 3) - 1), level, z0], [0.104, 0.021, 0.006], 0xb3a478, 29)
      }
    }
    bevel([0, y, z], [0.433, 0.301, 0.024], col, 26, 0.005)
    receive([0, y, z + 0.01264], 0.419, 0.291, X, 131, 0.78, 0.083)
    drawerPull(k, 0, y + 0.018, z + 0.01246, (wet ? 4 : loose ? 2 : 0) + 1 - i)
    if (wet && i) {
      // A manila tab caught between the upper drawer and its return.
      k.wrap(form, curl, [-0.088, 0, 0], [1, 1, 1], 0xc0ab88, X)
      k.add(back, [-0.088, 0, 0], [1, 1, 1], 0xa99b76, 29, X)
    }
  }
  if (wet) {
    soaked(k)
  } else if (loose) {
    at([-0.024, 0.754, 0.046], 0.16, () => {
      box([0, 0.008, 0], [0.281, 0.016, 0.31], 0x896648, 29)
      box([0, 0.019, 0], [0.223, 0.011, 0.286], 0xc6b894, 38)
      print(form, [0, 0.025, 0], 0.219, 0.282, up)
      k.rod([-0.117, 0.029, 0.086], [0.024, 0.032, 0.14], 0.0046, 0x823824, 26)
    })
  }
}
function reveal(k: Kit, width: number, height: number, hotel: boolean) {
  const { box, rod, cyl, at, rect } = k
  const c = hotel ? 0x6d4a34 : 0x53615b,
    m = hotel ? 33 : 26
  for (const s of [-1, 1]) {
    const x = (s * width) / 2
    box([x, height * 0.5, 0.003], [0.068, height, 0.343], c, m)
    box([x - s * 0.038, height * 0.5, -0.049], [0.021, height, 0.054], graphite, 6)
    for (const j of [-1, 1]) {
      box([x + s * 0.018, height * 0.5, 0.181 * j], [0.107, height, 0.025], c, m)
      box([x + s * 0.062, height * 0.5, 0.195 * j], [0.01, height, 0.013], hotel ? copper : aluminium, 1)
      box(
        [x, height * 0.139, 0.196 * j],
        [0.074, height * 0.277, 0.012],
        hotel ? copper : graphite,
        hotel ? 14 : 1
      )
    }
    for (const y of [0.259, 1.183, height - 0.228]) {
      box([x - s * 0.037, y, 0.104], [0.009, 0.146, 0.067], steel, 1)
      cyl([x - s * 0.043, y, 0.142], 0.011, 0.141, graphite, 1, X, 0.011, 9)
      for (const j of [-1, 1])
        cyl([x - s * 0.042, y + 0.05 * j, 0.092], 0.005, 0.006, black, 1, dirX, 0.005, 6)
    }
  }
  box([0, height + 0.001, 0.01], [width + 0.147, 0.094, 0.379], c, m)
  box([0, height - 0.054, -0.05], [width - 0.065, 0.023, 0.051], ink, 6)
  const w = width - 0.071
  box([0, 0.005, 0.008], [w, 0.011, 0.292], graphite, 6)
  box([0, 0.012, 0.009], [w - 0.019, 0.007, 0.254], hotel ? copper : aluminium, hotel ? 14 : 1)
  for (let i = -3; i <= 3; i++) box([0, 0.0166, 0.028 * i], [w - 0.023, 0.0029, 0.004], 0x574f44, 1)
  for (let i = -3; i <= 3; i++)
    for (const s of [-1, 1]) cyl([i * w * 0.147, 0.016, 0.111 * s], 0.0058, 0.003, black, 1, X, 0.006, 7)
  k.shade([0, 0.00088, 0.0], width + 0.151, 0.38, 0.107, 0.47, up)
}
function hatch(k: Kit) {
  const { box, rod, rect, cyl, shade } = k
  // The old service hatch was sealed from the unoccupied side. The
  // backing board covers the same bay and screws into the old jambs.
  k.at([0, 1.65, -0.321], pi, () => {
    shade([0, 0, 0], 3.01, 1.237, 0.064, 0.417)
    for (const a of [-1, 1]) {
      box([a * 0.753, 0, 0.013], [1.499, 1.222, 0.025], a > 0 ? 0x9c8854 : 0xb09961, 2)
      box([0, a * 0.603, 0.027], [3.051, 0.037, 0.018], 0x776847, 2)
      box([a * 1.508, 0, 0.028], [0.032, 1.217, 0.02], 0x766143, 33)
    }
    box([0, 0, 0.026], [0.039, 1.191, 0.017], 0x9e8350, 33)
    for (const x of [-1.509, -0.004, 1.507])
      for (let i = -2; i <= 2; i++) cyl([x, i * 0.267, 0.038], 0.006, 0.006, graphite, 7, dirZ, 0.005, 7)
  })
  k.receive([0, 1.536, 0.002], 3.792, 2.04, X, 75, 0.785, 0.33, 0.132)
  for (let x of [-1.494, -0.492, 0.494, 1.494]) {
    box([x, 1.653, 0.052], [0.059, 1.227, 0.093], graphite, 26)
    box([x, 1.66, 0.099], [0.011, 1.206, 0.007], steel, 1)
  }
  for (let y of [1.063, 2.239]) {
    box([0, y, 0.054], [3.051, 0.066, 0.108], 0x534f42, 26)
    box([0, y + 0.02, 0.114], [3.039, 0.009, 0.008], aluminium, 1)
  }
  for (const i of [-1, 0, 1]) {
    const x = 0.992 * i,
      count = i === 0 ? 19 : 22
    const tilt = i === -1 ? -0.024 : i === 0 ? 0.014 : 0.006
    // The glass shader filters the slats over each pixel, leaving only
    // the actual weighted rail and lift tapes as separate geometry.
    const bottom = 2.143 - (count - 1) * 0.048
    box([x, bottom, 0.063], [0.936, 0.027, 0.062], graphite, 26, [0, 0, tilt])
    for (let s of [-1, 1])
      rod(
        [x + 0.317 * s, 2.186, 0.086],
        [x + 0.317 * s, bottom + tilt * 0.321 * s, 0.085],
        0.0036,
        0xd8c99e,
        8,
        0.0032,
        6
      )
  }
  k.pipe(
    [
      [0.426, 2.217, 0.114],
      [0.448, 1.78, 0.132],
      [0.449, 1.361, 0.127],
      [0.473, 1.245, 0.124],
      [0.491, 1.428, 0.129],
      [0.456, 2.206, 0.124],
    ],
    0.0022,
    putty,
    8,
    22,
    5
  )
  cyl([0.46, 1.252, 0.128], 0.008, 0.041, 0x80613a, 2, X, 0.007, 9)
  box([0, 1.008, 0.093], [3.124, 0.056, 0.21], 0x80654a, 2)
  box([0, 1.023, 0.202], [3.114, 0.023, 0.014], 0x8b7a54, 1)
  for (let x of [-1.314, -0.38, 0.398, 1.327]) {
    box([x, 0.896, 0.018], [0.029, 0.185, 0.036], graphite, 1)
    rod([x, 0.825, 0.027], [x, 0.987, 0.161], 0.013, steel, 1)
  }
  // Cable trunking and the missing handset socket. No interaction or glowing marker.
  box([-0.18, 0.358, 0.024], [3.367, 0.099, 0.053], putty, 26)
  box([-0.18, 0.347, 0.051], [3.348, 0.009, 0.007], 0x6b6453, 6)
  for (let x of [-1.581, -0.11, 0.003, 1.189]) {
    box([x, 0.358, 0.053], [0.095, 0.104, 0.014], 0xb8b5a5, 26)
    box([x, 0.361, 0.061], [0.042, 0.036, 0.005], 0x453a28, 6)
    for (let i of [-1, 1]) cyl([x, 0.358 + i * 0.038, 0.06], 0.0031, 0.004, steel, 1, dirZ, 0.0032, 6)
  }
  k.pipe(
    [
      [-1.562, 0.361, 0.07],
      [-1.444, 0.292, 0.064],
      [-1.311, 0.085, 0.014],
      [-1.261, 0.039, 0.022],
      [-1.197, 0.019, 0.092],
      [-1.09, 0.011, 0.082],
      [-0.928, 0.007, 0.133],
    ],
    0.0047,
    0x645d4b,
    6,
    21,
    7
  )
  shade([-0.116, 0.001, 0.169], 3.396, 0.384, 0.158, 0.411, up)
}
function scars(k: Kit, width: number, seed: number) {
  const r = seeded(Math.round(seed * 52.7))
  const { box, rect, cyl, shade } = k
  const h = width * 0.292
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      const x = s * (width / 2 - 0.044),
        y = 1.515 + j * h
      shade([x, y, 0.00064], 0.127, 0.097, 0.055, 0.432)
      cyl([x, y, 0.001], 0.0076, 0.003, 0x453e29, 6, dirZ, 0.006, 9)
      if (r() > 0.42) cyl([x, y, 0.009], 0.0047, 0.018, 0x856847, 7, dirZ, 0.006, 7)
      else
        for (let i = 0; i < 4; i++)
          rect(
            [x + r() * 0.019, y + 0.009 - 0.007 * i, 0.002 + i * 0.0002],
            0.016 + r() * 0.021,
            0.011 + r() * 0.01,
            0xb7a680,
            29,
            [0, 0, r() * 0.6]
          )
      if (r() > 0.61)
        box([s * (width / 2 - 0.086), y + 0.017, 0.002], [0.029, 0.099, 0.002], 0xbba167, 29, [
          0,
          0,
          s * 0.118,
        ])
    }
  if (width > 1.61) {
    for (const x of [-0.554, 0.551]) box([x, 0.751, 0.014], [0.058, 0.179, 0.027], 0x8f845e, 1)
    box([0.108, 0.794, 0.016], [2.08, 0.034, 0.021], putty, 26)
    box([0.108, 0.785, 0.029], [2.063, 0.004, 0.011], graphite, 1)
    for (let i = 0; i < 5; i++) cyl([-0.749 + 0.403 * i, 0.799, 0.03], 0.0045, 0.006, ink, 1, dirZ, 0.004, 6)
  }
}
export function tenancy(k: Kit, o: Plan['sets'][number]) {
  switch (o.kind) {
    case 'cove': {
      if (Math.abs(o.p[0] - 25.055) < 0.012 && Math.abs(o.p[2] - 6.39) < 0.012) {
        chips(k, [0.485, 0, 0.038], 0.267, 0.232, 12, 4726, 'wall', 1.3)
      }
      if (Math.abs(o.p[0] - 29.255) < 0.012 && Math.abs(o.p[2] - 2.07) < 0.012) {
        peel(k, [-0.678, 0.575, 0.0003], true, 0.132, 0.031, 733)
        chips(k, [-0.602, 0, 0.039], 0.134, 0.171, 9, 1456, 'wall')
      }
      const w = o.size - 0.002
      k.box([0, 0.053, 0.0046], [w, 0.104, 0.0097], 0x695139, 6)
      k.box([0, 0.102, 0.006], [w, 0.016, 0.012], 0x765e4b, 26)
      k.box([0, 0.013, 0.012], [w, 0.023, 0.019], 0x433629, 6, [0.38, 0, 0])
      k.shade([0, 0.00073, 0.029], w, 0.088, 0.044, 0.282, up, 0.02)
      break
    }
    case 'nightHatch':
      hatch(k)
      break
    case 'scar':
      scars(k, o.size, o.p[0])
      break
    case 'reveal':
      reveal(k, o.size, Number(o.tag), o.r <= 0)
      break
    case 'ledgerChest':
      pedestal(k, o.tag === 'wet', !!o.tag)
      break
  }
}
