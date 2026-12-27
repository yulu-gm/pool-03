import * as T from 'three'

import { type Kit, pi, up, seeded, X, gold, ink } from './workshop'
import {
  graphic,
  barcode,
  circle,
  type,
  line,
  border,
  cream,
  stain,
  fill,
  burgundy,
  ink as carbon,
  gold as gilt,
} from './print'
import { screw } from './hardware'

const topics = [
  'OPERATIONS',
  'BUILDINGS',
  'CIRCULATION',
  'ROOM SERVICE',
  'WATER & LIGHT',
  'PUBLIC WORKS',
  'SAFETY',
  'NIGHT AUDIT',
  'FACILITIES',
  'TRANSPORT',
  'SWIMMING',
  'SECURITY',
  'ELECTRICAL',
  'STAFF',
]
const titles = [
  'CIVIL WORKS',
  'ANNUAL REPORT',
  'FLOOR PLANS',
  'RETURNS',
  'LIGHTING',
  'INDEX',
  'HYDRAULICS',
  'STRUCTURES',
  'THE NATATORIUM',
  'FIRST AID',
  'ARCHITECTURE',
  'SERVICE MANUAL',
  'REFLECTIONS',
  'NIGHT SHIFT',
  'DRAINAGE',
  'REGISTER',
  'SPECIFICATIONS',
  'TELEPHONES',
  'MAINTENANCE',
  'STANDARDS',
  'CITY MAPS',
  'STOCK LIST',
  'VISITORS',
  'PERSONNEL',
]
const paper = [0xe3d4ab, 0xc9ba98, 0xdccdba, 0xf0dfb7, 0xb7aa8a]
const cloth = [
  '#433428',
  '#612e24',
  '#2a394c',
  '#32322a',
  '#315047',
  '#6b4524',
  '#352728',
  '#55503e',
  '#b7a588',
  '#8d5e30',
  '#7b302a',
  '#2b3736',
  '#343439',
  '#34465c',
  '#c4b59c',
  '#6a7563',
]
const bands = ['#82402d', '#b38939', '#42626b', '#747754', '#685570', '#b35a32']
const pad = (id: number) => String(id).padStart(2, '0')
const label = (u: number) =>
  graphic('stack' + u, 224, 116, (g, w, h) => {
    fill(g, '#1b1e19', 0, 0, w, h)
    border(g, gilt, 4, 4, w - 8, h - 8, 2)
    border(g, '#948567', 8, 8, w - 16, h - 16, 1)
    type(g, pad(u), 112, 43, 75, cream, 111, 'bold serif')
    line(g, gilt, 1.5, 37, 79, 187, 79)
    type(g, topics[u - 1], 112, 95, 17, cream, 164, 'bold serif')
    stain(g, w, h)
  })
const bracket = graphic('bracket', 32, 240, (g, w, h) => {
  fill(g, '#78664b', 0, 0, w, h)
  for (let i = 0; i < 8; i++) {
    fill(g, '#2b2723', 10, i * 30 + 4, 12, 21)
    fill(g, '#ad9167', 10, i * 30 + 23, 12, 2)
  }
  stain(g, w, h)
})
const slip = (row: number) =>
  graphic('guide' + row, 122, 42, (g, w, h) => {
    fill(g, cream, 0, 0, w, h)
    type(
      g,
      'A' + (row + 3) + '   /   ' + (81 + row * 3) + ' – ' + (83 + row * 3),
      w / 2,
      h / 2,
      22,
      carbon,
      w - 8,
      'bold monospace'
    )
    stain(g, w, h, 0.158)
  })
const spine = (idx: number, tape: boolean) =>
  graphic((tape ? 't' : 'v') + idx, 48, 240, (g, w, h) => {
    const seed = seeded(69 + idx * 101 + (tape ? 211 : 0))
    const year = 1971 + ((idx * 7) % 27)
    const body = cloth[idx % cloth.length],
      band = bands[idx % bands.length]
    if (tape) {
      const white = idx % 7 === 1
      fill(g, white ? '#c4bea6' : '#1a1d1d', 0, 0, w, h)
      fill(g, '#726f60', 4, 4, 40, 1.6)
      fill(g, white ? carbon : cream, 5, 10, 38, 19)
      type(g, 'VHS', 24, 20, 14, white ? cream : carbon, 34, 'italic bold sans-serif')
      fill(g, cream, 5, 37, 38, 134)
      fill(g, band, 5, 37, 38, 13)
      g.save()
      g.translate(25, 109)
      g.rotate(pi * 0.5)
      type(
        g,
        ['CAM  07', 'POOL  03', 'NIGHT', 'B1  EAST', 'LOBBY', 'LIFT', 'TEST  02', 'HALL'][idx % 8],
        0,
        -7,
        14,
        carbon,
        103,
        'bold monospace'
      )
      type(
        g,
        'SP   ' + pad(1 + (idx % 12)) + '.07.' + (92 + (idx % 7)),
        0,
        9,
        11,
        '#213960',
        99,
        'italic monospace'
      )
      g.restore()
      fill(g, band, 6, 177, 36, 28)
      type(g, 'T' + pad(1 + idx), 24, 191, 17, cream, 34, 'bold monospace')
      type(g, '120', 24, 218, 13, white ? carbon : cream)
      fill(g, '#605c51', 5, 231, 38, 1.5)
    } else {
      fill(g, body, 0, 0, w, h)
      const light = idx % 16 === 8 || idx % 16 === 14
      const color = light ? '#392921' : idx % 2 ? cream : gilt
      for (const y of [8, 14, 183, 226, 230]) fill(g, color, 2, y, w - 4, 1.8)
      if (idx % 4 === 0) {
        fill(g, burgundy, 2, 45, 44, 111)
        border(g, color, 5, 48, 38, 105, 1)
      }
      if (idx % 3 === 1) {
        circle(g, color, 24, 31, 8)
        circle(g, body, 24, 31, 5)
      } else type(g, pad((idx % 8) + 1), 24, 31, 15, color, 34, 'bold serif')
      g.save()
      g.translate(24, 104)
      g.rotate(pi / 2)
      type(
        g,
        titles[idx % titles.length],
        0,
        -1,
        17,
        idx % 4 === 0 ? cream : color,
        idx % 4 === 0 ? 91 : 122,
        idx % 3 === 0 ? 'bold sans-serif' : 'bold serif'
      )
      g.restore()
      type(g, String(year), 24, 174, 12, color, 39, 'bold serif')
      if (idx % 5 !== 2) {
        g.save()
        g.translate(23, 205)
        g.rotate((seed() - 0.5) * 0.116)
        fill(g, '#efe1bc', -19, -16, 38, 32)
        type(g, String(171 + idx * 12), 0, -7, 12, carbon, 34, 'bold monospace')
        type(g, 'A' + pad(19 + idx), 0, 7, 12, carbon, 34, 'bold monospace')
        g.restore()
      } else {
        line(g, color, 2, 19, 195, 30, 195, 30, 216, 19, 216, 19, 195)
        circle(g, color, 24, 205, 3)
      }
    }
    const grad = g.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, '#081009ab')
    grad.addColorStop(0.085, '#08100915')
    grad.addColorStop(0.16, '#ffffeb35')
    grad.addColorStop(0.39, '#ffffeb00')
    grad.addColorStop(0.89, '#12120d00')
    grad.addColorStop(1, '#0a0b0970')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    stain(g, w, h, 0.175)
  })

// A curved spine with a sewn joint at either side and a separate page
// block. Keep this indexed profile shared by all bound volumes.
function spineCurve(flex: number) {
  const geo = new T.PlaneGeometry(1, 1, 6, 1)
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    pos.setZ(i, flex * (1 - 4 * x * x))
  }
  geo.computeVertexNormals()
  return geo
}
const curved = spineCurve(0.139),
  flat = spineCurve(0.042)
function volume(k: Kit, i: number, tape: boolean, w: number, h: number, d: number) {
  const c = tape ? (i % 7 === 1 ? 0xc5bda6 : 0x212322) : Number('0x' + cloth[i % cloth.length].slice(1))
  const edge = 0.0029
  if (tape) {
    k.box([0, 0, -d * 0.5], [w, h, d], c, 37)
    k.box([0, 0.0006, -d * 0.978], [w * 0.9, h * 0.99, 0.007], ink, 6)
    k.rect([0, h * 0.5 + 0.0005, -d * 0.53], w * 0.76, 0.094, 0x191b19, 6, up)
    k.rect([0, h * 0.5 + 0.0007, -d * 0.52], w * 0.62, 0.082, c, 27, up)
  } else {
    k.box([0, 0, -d * 0.491], [w - edge * 1.6, h - 0.006, d - 0.008], paper[i % 5], 38)
    for (const a of [-1, 1]) k.box([a * (w - edge) * 0.5, 0, -d * 0.5], [edge, h, d], c, 8)
  }
  k.wrap(spine(i, tape), tape ? flat : curved, [0, 0, 0.0005], [w, h, w])
}
const indexCard = graphic('indexCard', 164, 94, (g, w, h) => {
  fill(g, cream, 0, 0, w, h)
  type(g, 'PLEASE REWIND', 82, 21, 20, burgundy, 149)
  line(g, carbon, 2, 8, 38, 156, 38)
  barcode(g, 13, 49, 96, 31, 129)
  type(g, '03', 134, 64, 30, carbon, 40)
  stain(g, w, h)
})
function stock(
  k: Kit,
  id: number,
  rnd: () => number,
  lo: number,
  hi: number,
  y: number,
  primary: boolean,
  filed: boolean
) {
  const tape = filed ? id !== 5 : rnd() < 0.41 && !primary
  const series = Math.floor(rnd() * 23)
  const count = filed ? 33 : primary ? (y > 1.3 ? 16 : 19) : 6 + Math.floor(rnd() * 14)
  const length = hi - lo,
    fit = Math.min(count, Math.floor((length - (filed ? 0.073 : 0.217)) / (filed ? 0.039 : 0.048)))
  let x = filed
    ? lo + 0.02
    : primary
      ? lo + (y > 1.3 ? 0.197 : 0.087)
      : lo + 0.058 + rnd() * Math.max(0.0, length - fit * 0.044 - 0.375)
  const first = x
  const grouped = filed || (rnd() < 0.226 && !primary)
  const lineY = tape ? 0.202 : 0.201 + rnd() * 0.053
  const colour = Math.floor(rnd() * 17)
  const stride = [1, 5, 7, 11][Math.floor(4 * rnd())]
  const lean = rnd() < 0.46 ? 0.109 + 0.208 * rnd() : 0
  for (let j = 0; j < fit; j++) {
    const cassette = primary && !filed ? (y > 1.3 ? j < 7 : j >= 14) : tape
    const style = (series + j * stride + colour) % (cassette ? 16 : 24)
    const w = cassette ? 0.034 + rnd() * 0.006 : 0.021 + 0.031 * rnd()
    const h = cassette ? 0.197 + rnd() * 0.008 : grouped ? lineY : 0.186 + rnd() * 0.084
    const d = cassette ? 0.12 : 0.126 + rnd() * 0.019
    const z = 0.306 + d + rnd() * 0.017
    const a = j === fit - 1 ? lean : 0
    if (x + w + Math.sin(a) * h > hi - 0.042) break
    const t = x + (Math.cos(a) * w + Math.sin(a) * h) * 0.5
    k.at([t, y + 0.5 * (Math.cos(a) * h + w * Math.sin(a)), z], [0, 0, a], () =>
      volume(k, style, cassette, w, h, d)
    )
    x += w + (filed ? 0.00046 : 0.0012) + rnd() * 0.00191 + Math.sin(a) * h
  }
  k.shade([(x + first) / 2, y + 0.00041, 0.367], x - first, 0.124, 0.048, 0.64, up)
  k.shade([(x + first) / 2, y + 0.109, 0.299], x - first, 0.203, 0.11, 0.71)
  if (rnd() > 0.39) {
    const xx = first - 0.008
    k.box([xx, y + 0.074, 0.36], [0.004, 0.148, 0.093], 0x665c45, 7)
    k.box([xx + 0.036, y + 0.001, 0.36], [0.075, 0.002, 0.093], 0x574f43, 7)
    k.box([xx, y + 0.151, 0.36], [0.005, 0.007, 0.095], 0x423c30, 1)
  }
  if (x + 0.379 < hi && rnd() > 0.42) horizontal(k, x + 0.176, y, rnd, id)
}
function horizontal(k: Kit, x: number, y: number, rnd: () => number, id: number) {
  const count = 2 + Math.floor(rnd() * 3)
  k.shade([x, y + 0.00051, 0.372], 0.231, 0.125, 0.043, 0.62, up, 0.1)
  for (let j = 0; j < count; j++) {
    const h = 0.22 - j * 0.012
    k.at([x + j * 0.005, y + 0.019 + j * 0.038, 0.448 - j * 0.004], -rnd() * 0.061, () =>
      k.at(X, [0, 0, pi / 2], () => volume(k, (id * 3 + j) % 25, false, 0.038, h, 0.13))
    )
  }
}
export function shelving(k: Kit, s: number, tag: string) {
  const { box, rect, at, shade, print } = k
  const id = Number(tag),
    a = s / 2
  const rnd = seeded(12319 + id * 231)
  const oak = 0x915c36,
    edge = 0xb1814d,
    root = 0x5c3825
  shade([0, 0.0007, 0], 0.832, s + 0.121, 0.183, 0.663, up, 0.06)
  box([0, 2.158, 0], [0.921, 0.073, s + 0.172], oak, 2)
  box([0, 2.197, 0], [0.946, 0.025, s + 0.202], edge, 2)
  box([0, 0.065, 0], [0.812, 0.129, s + 0.097], root, 2)
  box([0, 0.133, 0], [0.913, 0.038, s + 0.169], oak, 2)
  for (const end of [-1, 1])
    at([0, 0, end * a], end === 1 ? 0 : pi, () => {
      k.receive([0, 1.093, 0.0619], 0.877, 2.084, X, 71, 0.72, 0.197)
      box([0, 1.093, 0.021], [0.885, 2.089, 0.081], oak, 33)
      box([0, 0.091, 0.062], [0.858, 0.17, 0.056], root, 2)
      box([0, 2.117, 0.062], [0.892, 0.047, 0.079], edge, 2)
      for (const side of [-1, 1]) {
        box([side * 0.391, 1.107, 0.068], [0.064, 1.995, 0.039], edge, 33)
        box([side * 0.359, 1.11, 0.062], [0.009, 1.99, 0.013], root, 33)
        shade([side * 0.377, 1.071, 0.0622], 0.046, 1.949, 0.074, 0.46)
        box([0, 1.129 + side * 0.913, 0.065], [0.704, 0.041, 0.027], 0x855631, 2)
        for (const yy of [0.189, 2.042]) screw(k, [side * 0.391, yy, 0.0875], 0.008, gold)
      }
      shade([0, 1.69, 0.0618], 0.445, 0.242, 0.046, 0.53)
      box([0, 1.711, 0.069], [0.47, 0.254, 0.014], 0x473e2d, 14)
      print(label(id), [0, 1.711, 0.077], 0.459, 0.241)
      for (const sign of [-1, 1]) screw(k, [sign * 0.19, 1.713, 0.078], 0.009, gold)
    })
  for (const side of [-1, 1])
    at(X, (side * pi) / 2, () => {
      k.receive([0, 1.13, 0.2971], s - 0.007, 1.943, X, 61, 0.735, 0.364)
      // Uprights, slotted standards and the rebate of the thin back panel.
      for (let j = 0; j <= 3; j++) {
        const t = (j / 3 - 0.5) * s
        box([t, 1.12, 0.37], [0.037, 1.971, 0.158], oak, 33)
        box([t, 1.12, 0.447], [0.039, 1.971, 0.011], edge, 33)
        shade([t, 1.125, 0.2975], 0.036, 1.917, 0.119, 0.71)
        for (let i = 0; i < 6; i++) {
          const y = 0.164 + i * 0.322
          if (j !== 0 && j !== 3) print(bracket, [t, y + 0.161, 0.4532], 0.015, 0.269)
          if (i === 1 || i === 4) rect([t, y - 0.003, 0.4538], 0.007, 0.012, 0x846447, 14)
        }
      }
      for (let i = 0; i <= 6; i++) {
        const y = 0.164 + 0.322 * i
        box([0, y, 0.362], [s, 0.038, 0.152], 0x92633c, 2)
        box([0, y - 0.003, 0.436], [s, 0.045, 0.024], edge, 2)
        box([0, y + 0.016, 0.448], [s, 0.004, 0.003], 0xc79a64, 2)
        rect([0, y - 0.017, 0.4484], s, 0.004, 0x673b22, 2)
        k.receive([0, y + 0.01932, 0.369], s - 0.012, 0.131, up, 87, 0.777, 0.194)
        shade([0, y + 0.0196, 0.313], s - 0.029, 0.029, 0.079, 0.507, up)
        if (i === 6) continue
        for (let bay = 0; bay < 3; bay++) {
          const lo = -a + (bay * s) / 3 + 0.028,
            hi = lo + s / 3 - 0.056
          const primary = bay === 1 && (id === 5 || id === 6 || id === 2 || id === 9) && (i === 3 || i === 4)
          // Some bays have already been emptied. VHS runs staying together have
          // a much more uniform outline than the remaining reference books.
          const filed =
            ((id === 7 && side < 0) || (id === 5 && side > 0) || (id === 12 && side > 0)) && i >= 2 && i <= 4
          const odds = id % 5 === 1 ? 0.136 : id % 4 === 0 ? 0.342 : 0.224
          if (primary || filed || rnd() < odds) stock(k, id, rnd, lo, hi, y + 0.019, primary, filed)
          else if (rnd() < 0.093) horizontal(k, lo + 0.216 + rnd() * (hi - lo - 0.431), y + 0.019, rnd, id)
          else if (rnd() < 0.05)
            print(indexCard, [lo + 0.151, y + 0.0196, 0.375], 0.145, 0.083, [-pi * 0.5, 0, 0.103])
          if ((bay + i + id) % 3 === 0) {
            const t = lo + 0.155
            box([t, y - 0.002, 0.45], [0.119, 0.038, 0.006], 0x9a7645, 14)
            print(slip(i), [t, y - 0.002, 0.454], 0.103, 0.028)
          }
        }
      }
    })
}
