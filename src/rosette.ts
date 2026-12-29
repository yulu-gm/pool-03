import { type Kit, X, dirZ, pi, seeded } from './workshop'
import { graphic, type, fill, border, line, circle, stain } from './print'
import { screw } from './hardware'
import type { V } from './plan'

const brass = 0x947447,
  bronze = 0x655036
// Pressed opaline bowl in a cast-bronze frame, section through the axis.
// The outer diffuser and the three hand nuts can be seen from below.
export function rosette(k: Kit, s: number) {
  const { cyl, ring, lathe, at, rod, ball } = k
  const body = 0xa39171
  const shade: V = [2.945 * s, 2.094 * s, 1.264 * s]
  lathe(
    X,
    [
      [0.111, -0.061],
      [0.173, -0.054],
      [0.213, -0.035],
      [0.253, -0.031],
      [0.302, -0.032],
      [0.346, -0.027],
      [0.359, -0.021],
      [0.364, -0.016],
      [0.384, -0.013],
      [0.397, -0.009],
      [0.406, -0.002],
      [0.403, 0],
    ],
    body,
    26,
    X,
    40
  )
  for (const [r, y] of [
    [0.368, -0.015],
    [0.315, -0.028],
    [0.223, -0.035],
  ])
    ring([0, y, 0], r, 0.0056, 0xbba88c, 26, dirZ, 42, 5)
  lathe(
    X,
    [
      [0.124, -0.116],
      [0.131, -0.101],
      [0.119, -0.097],
      [0.126, -0.084],
      [0.141, -0.081],
      [0.14, -0.068],
      [0.162, -0.067],
      [0.171, -0.06],
      [0.193, -0.052],
      [0.201, -0.043],
      [0.198, -0.034],
    ],
    bronze,
    14,
    X,
    36
  )
  lathe(
    X,
    [
      [0.252, -0.166],
      [0.282, -0.171],
      [0.298, -0.164],
      [0.305, -0.157],
      [0.307, -0.147],
      [0.318, -0.144],
      [0.322, -0.136],
      [0.319, -0.128],
      [0.306, -0.127],
      [0.306, -0.113],
      [0.294, -0.111],
      [0.093, -0.108],
    ],
    brass,
    14,
    X,
    48
  )
  lathe(
    X,
    [
      [0.0, -0.276],
      [0.044, -0.276],
      [0.092, -0.268],
      [0.142, -0.257],
      [0.179, -0.244],
      [0.208, -0.232],
      [0.232, -0.224],
      [0.254, -0.212],
      [0.265, -0.204],
      [0.273, -0.187],
      [0.275, -0.156],
    ],
    shade,
    86,
    X,
    56
  )
  for (const [r, y, t] of [
    [0.281, -0.17, 0.009],
    [0.242, -0.219, 0.004],
    [0.167, -0.247, 0.0031],
    [0.079, -0.273, 0.0045],
  ])
    ring([0, y, 0], r, t, bronze, 14, dirZ, 40, 6)
  lathe(
    X,
    [
      [0, -0.349],
      [0.011, -0.348],
      [0.014, -0.339],
      [0.023, -0.33],
      [0.024, -0.316],
      [0.018, -0.305],
      [0.027, -0.299],
      [0.054, -0.298],
      [0.064, -0.29],
      [0.069, -0.285],
      [0.069, -0.278],
      [0.056, -0.275],
    ],
    brass,
    14,
    X,
    24
  )
  for (let i = 0; i < 6; i++)
    at(X, (i * pi) / 3 + 0.26, () => {
      rod([0, -0.282, 0.065], [0, -0.252, 0.172], 0.0043, brass, 14, 0.0043, 5)
      rod([0, -0.252, 0.172], [0, -0.223, 0.247], 0.0043, brass, 14, 0.0053, 5)
      rod([0, -0.223, 0.247], [0, -0.166, 0.289], 0.0053, brass, 14, 0.0053, 5)
      if (i % 2 === 0) {
        cyl([0, -0.168, 0.297], 0.012, 0.035, 0x684b2d, 14, X, 0.011, 8)
        ball([0, -0.189, 0.297], [0.013, 0.012, 0.013], brass, 14, X, 8)
      }
    })
}

// Engraved, oxidised hotel wayfinding. Leave the lettering unlit.
const plaque = graphic('guest-court', 456, 114, (g, w, h) => {
  fill(g, '#1f2a28', 0, 0, w, h)
  border(g, '#b1996d', 6, 6, w - 12, h - 12, 2)
  border(g, '#b1996d', 10, 10, w - 20, h - 20, 1)
  for (let i = 0; i < 2; i++) {
    const col = i ? '#e3ca96' : '#090f0b'
    type(g, '188', 228, 45 + i, 68, col, 180, 'bold serif')
    type(g, 'C O U R T', 227, 87 + i, 18, col, 165, 'bold serif')
  }
  for (const d of [-1, 1]) {
    line(g, '#b59e6f', 1.6, 228 + d * 171, 57, 228 + d * 96, 57)
    for (let j = 0; j < 3; j++) {
      const a = 228 + d * (86 + j * 9)
      g.fillStyle = '#dcc496'
      g.beginPath()
      g.moveTo(a, 52 + j)
      g.lineTo(a + 4, 57)
      g.lineTo(a, 62 - j)
      g.lineTo(a - 4, 57)
      g.fill()
    }
  }
  stain(g, w, h, 0.27)
})
export function transomPlate(k: Kit) {
  k.box([0, 2.719, 0.022], [1.129, 0.29, 0.057], 0x453729, 2)
  k.shell(
    [0, 2.719, 0.049],
    [
      [1.104, 0.282, 0.013, 0],
      [1.094, 0.274, 0.011, 0.012],
      [1.086, 0.269, 0.01, 0.015],
    ],
    brass,
    14,
    X,
    2
  )
  k.print(plaque, [0, 2.719, 0.065], 1.064, 0.26, X, 0xffffff, 87)
  for (const s of [-1, 1]) screw(k, [s * 0.486, 2.719, 0.066], 0.008, brass)
}

// A small series of two-colour etched winter landscapes in identical
// frames. Stippling, tree branches, numbered impression and plate mark
// are drawn at print resolution and shared between the corridors.
function engraving(index: number) {
  return graphic('lakes-' + index, 372, 280, (g, w, h) => {
    const rnd = seeded(8208 + index * 2931)
    fill(g, '#d7c9aa', 0, 0, w, h)
    g.save()
    g.beginPath()
    g.rect(14, 13, w - 28, 226)
    g.clip()
    const horizon = 165 + index * 7
    const lake = g.createLinearGradient(0, 0, 0, h)
    lake.addColorStop(0, '#6c8286')
    lake.addColorStop(0.46, '#d6c6a0')
    lake.addColorStop(0.62, '#e8d7b4')
    lake.addColorStop(1, '#56716e')
    g.fillStyle = lake
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1750; i++) {
      const x = rnd() * w,
        y = 6 + rnd() * 238
      g.globalAlpha = 0.04 + 0.26 * rnd()
      line(g, i % 2 ? '#fff3dc' : '#424c4b', 0.69, x, y, x + rnd() * 48, y)
    }
    g.globalAlpha = 0.68
    circle(g, '#fbe6ba', 87 + index * 99, 94, 23)
    for (let j = 0; j < 5; j++) {
      let v = 0
      const tint = ['#8c8980', '#696f6a', '#4a5f5b', '#46534a', '#313a34'][j]
      for (let x = 0; x < w; x++) {
        v = v * 0.954 + 4 * (rnd() - 0.5)
        const a = x + index * 89,
          b =
            Math.sin(a * 0.026 + 0.8 * j) + 0.46 * Math.sin(a * 0.052 + 0.7 * j) + 0.33 * Math.cos(a * 0.134)
        const y = horizon - (4 - j) * 17 - 4 - Math.abs(b) * (26 - j * 3) - Math.abs(v)
        g.globalAlpha = 0.71
        line(g, tint, 1.62, x, y, x, horizon)
        g.globalAlpha = rnd() * 0.33
        line(g, tint, 1, x, horizon, x, 2 * horizon - y)
      }
    }
    for (let i = 0; i < 830; i++) {
      const x = rnd() * w,
        y = horizon + rnd() * 85
      g.globalAlpha = rnd() * 0.71
      line(g, i % 2 ? '#ece0c4' : '#334547', 0.79, x, y, x + rnd() * 23, y)
    }
    const pine = (x: number, y: number, h: number, c: string) => {
      line(g, c, h * 0.022, x, y, x - h * 0.037, y - h)
      for (let j = 0; j < 79; j++) {
        const a = 0.019 + 0.83 * rnd(),
          s = j % 2 ? 1 : -1
        const u = x - (1 - a) * h * 0.037,
          v = y - h * (1 - a)
        const w = a * h * s * (0.07 + 0.18 * rnd())
        line(
          g,
          c,
          h * 0.014,
          u,
          v,
          u + w,
          v + h * 0.032 + Math.abs(w) * rnd() * 0.76,
          u + w * 1.08,
          v + 0.074 * h
        )
      }
    }
    g.globalAlpha = 0.92
    for (let i = 0; i < 19; i++) {
      const x = rnd(),
        a = x < 0.48 ? x * 152 : 318 + (x - 0.55) * 192
      pine(a, 246, 32 + 155 * rnd(), i % 2 ? '#34382d' : '#253b35')
    }
    for (let j = 0; j < 2258; j++) {
      g.globalAlpha = 0.06 + 0.16 * rnd()
      fill(g, j % 2 ? '#221a15' : '#ffe6c1', rnd() * w, rnd() * h, 1.45, 0.9)
    }
    g.restore()
    border(g, '#836345', 12, 11, w - 24, 230, 1.3)
    type(
      g,
      ['I.    Lake Superior', 'II.    Lake Michigan', 'III.    Lake Huron'][index],
      w * 0.5,
      257,
      12,
      '#4f453a',
      185,
      'italic serif'
    )
    stain(g, w, h, 0.102)
  })
}
const plates = [0, 1, 2].map(engraving)
export function landscape(k: Kit, index: number) {
  const { shell, box } = k
  box([0, 0, 0.021], [0.981, 0.78, 0.035], 0x362b21, 2)
  shell(
    [0, 0, 0.033],
    [
      [0.985, 0.784, 0.003, 0.0],
      [0.976, 0.775, 0.003, 0.021],
      [0.955, 0.754, 0.003, 0.022],
      [0.937, 0.736, 0.003, 0.014],
      [0.898, 0.697, 0.003, 0.033],
      [0.883, 0.682, 0.003, 0.034],
      [0.866, 0.665, 0.003, 0.019],
      [0.861, 0.66, 0.003, 0.011],
    ],
    0x69442d,
    2,
    X,
    1,
    false
  )
  shell(
    [0, 0, 0.061],
    [
      [0.92, 0.719, 0.004, 0],
      [0.914, 0.713, 0.003, 0.007],
      [0.907, 0.706, 0.003, 0],
    ],
    brass,
    14,
    X,
    1,
    false
  )
  box([0, 0, 0.04], [0.867, 0.667, 0.007], 0xbaa88d, 29)
  k.print(plates[index], [0, 0, 0.0443], 0.785, 0.58, X, 0xffffff, 88)
}
