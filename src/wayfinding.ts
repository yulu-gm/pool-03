import { type Arrow, directions, parkingSide, roomPlate } from './directory'
import { graphic, type Mark, fill, line, type, stain } from './print'
import { type Kit, X, pi, steel, dirZ, seeded, black } from './workshop'
import { screw } from './hardware'
import type { Plan } from './plan'

type Ink = CanvasRenderingContext2D
const enamel = '#204349',
  pale = '#ede7c7',
  clay = '#7c2e20',
  bronze = '#4a332a'
const metal = 0x777466,
  backing = 0x494941

function arrow(g: Ink, x: number, y: number, r: number, heading: Arrow, fg: string) {
  if (!heading) return
  g.save()
  g.translate(x, y)
  g.rotate(heading === 'U' ? -pi / 2 : heading === 'D' ? pi / 2 : heading === 'L' ? pi : 0)
  g.scale(r, r)
  g.beginPath()
  for (const [x, y] of [
    [-1, -0.153],
    [0.32, -0.153],
    [-0.16, -0.637],
    [0.071, -0.868],
    [0.973, 0],
    [0.071, 0.868],
    [-0.16, 0.637],
    [0.32, 0.153],
    [-1, 0.153],
  ])
    g.lineTo(x, y)
  g.closePath()
  g.fillStyle = fg
  g.fill()
  g.restore()
}

function letters(
  g: Ink,
  s: string,
  x: number,
  y: number,
  maxH: number,
  maxW: number,
  fg: string,
  face = 'bold Arial'
) {
  // Measure the whole line, including bearings. Scale both dimensions
  // together so short words, numerals and long legends share a typeface.
  g.font = face.replace(/([^ ]+)$/, '100px $1')
  const size = Math.min(maxH, (100 * maxW) / Math.max(1, g.measureText(s).width))
  type(g, s, x, y, size, fg, maxW + 1, face)
}

function trim(g: Ink, w: number, h: number, fg: string) {
  const r = h * 0.044
  g.lineWidth = Math.max(1.3, h * 0.018)
  g.strokeStyle = fg
  g.beginPath()
  const x = h * 0.067
  g.moveTo(x + r, x)
  g.arcTo(w - x, x, w - x, h - x, r)
  g.arcTo(w - x, h - x, x, h - x, r)
  g.arcTo(x, h - x, x, x, r)
  g.arcTo(x, x, w - x, x, r)
  g.closePath()
  g.stroke()
}
function wear(g: Ink, w: number, h: number, seed: number) {
  stain(g, w, h, 0.129)
  const rand = seeded(seed * 7 + 451)
  for (let j = 0; j < 34; j++) {
    const a = rand(),
      x = a < 0.28 ? rand() * 3 : a < 0.58 ? w - rand() * 3 : rand() * w
    const y = a > 0.58 ? (rand() > 0.5 ? h - rand() * 4 : rand() * 4) : rand() * h
    fill(g, '#bdab8b85', x - 1.5, y - 1, rand() * 5 + 1, rand() * 3 + 1)
    fill(g, '#593b2ae1', x, y, rand() * 3 + 0.7, rand() * 2 + 0.3)
  }
}
function face(
  title: string,
  legend: string,
  arrowTo: Arrow,
  bg: string,
  pixels: number,
  ratio: number,
  fg = pale
) {
  const key = ['route', title, legend, arrowTo, bg, pixels].join('|')
  return graphic(key, pixels, Math.round(pixels * ratio), (g, w, h) => {
    fill(g, bg, 0, 0, w, h)
    trim(g, w, h, fg)
    const span = arrowTo ? h * 0.946 : 0,
      left = arrowTo === 'L',
      x = (w + (left ? span : -span)) * 0.5
    const textW = w - span - 0.41 * h
    if (arrowTo) {
      const a = left ? 0.545 * h : w - 0.545 * h
      arrow(g, a, h * 0.5, h * 0.279, arrowTo, fg)
      const rule = left ? 0.963 * h : w - 0.963 * h
      line(g, fg, 1.3, rule, h * 0.199, rule, h * 0.801)
    }
    letters(g, title, x, h * 0.364, h * 0.469, textW, fg)
    letters(g, legend, x, h * 0.741, h * 0.2, textW, fg)
    wear(g, w, h, key.length * 173 + title.charCodeAt(0))
  })
}

// Folded metal, two depth steps, rolled edge and a fired white border.
// The mounting holes go through the face and stay inside the substrate.
function escutcheon(k: Kit, art: Mark, w: number, h: number, hung = false) {
  const { box, bevel, cyl, print, shade } = k
  const t = w > 0.9 ? 0.024 : 0.014,
    r = w > 0.9 ? 0.008 : 0.0047
  if (!hung) shade([0, -0.002, 0.00083], w + 0.029, h + 0.03, 0.026, 0.59)
  bevel([0, 0, t * 0.45], [w, h, t], backing, 7, 0.005)
  bevel([0, 0, t + 0.001], [w - 0.004, h - 0.004, 0.006], metal, 1, 0.0029)
  print(art, [0, 0, t + 0.0048], w - 0.011, h - 0.011, X, 0xfffdf7, 74)
  for (const d of [-1, 1]) {
    const x = d * (w * 0.5 - 0.017 - r)
    for (const side of [-1, 1]) {
      const y = (h * 0.5 - 0.015 - r) * side
      cyl([x, y, t + 0.0058], r * 1.54, 0.0024, 0x5b5140, 7, dirZ, r * 1.6, 10)
      screw(k, [x, y, t + 0.0074], r, steel, X, false, x * 11 + y * 35)
    }
    if (hung) {
      box([0, d * h * 0.321, -0.009], [w - 0.029, 0.029, 0.022], 0x757165, 7)
      for (const x of [-w * 0.358, w * 0.358]) box([x, d * h * 0.314, -0.021], [0.053, 0.04, 0.009], metal, 7)
    }
  }
}

export function mountedSigns(k: Kit, stage: number) {
  for (const sign of directions) {
    if (sign.stage !== stage) continue
    const { pos, heading, width: w, title, legend, arrow, red, hung } = sign
    const h = Math.min(0.466, w * (w < 0.5 ? 0.439 : 0.297))
    const pixels = w < 0.5 ? 192 : w > 1.7 ? 404 : w > 1.29 ? 344 : 300
    const art = face(title, legend, arrow, red ? clay : enamel, pixels, h / w)
    const mount = () => k.at(pos, heading, () => escutcheon(k, art, w, h, hung))
    if (sign.level === 2 && pos[2] > 29.7 && heading === pi) k.lining(pos[0], mount)
    else mount()
  }
}

type SetPiece = Plan['sets'][number]
export function hallPlate(k: Kit, item: SetPiece) {
  const { tag } = item
  const spec = roomPlate(item)
  const w = spec.width,
    h = w * (tag === '!' ? 0.559 : 0.571)
  const bg = tag === '!' ? clay : tag === '05' ? bronze : tag === 'FUN' ? '#893f30' : enamel
  const room = face(spec.title, spec.legend, '', bg, 214, h / w, tag === '05' ? '#d6bc7e' : pale)
  escutcheon(k, room, w, h)
}

export function blade(k: Kit, item: SetPiece) {
  const { box, at, cyl, rod, bevel, print } = k
  const top = 3.56 - item.p[1]
  bevel(X, [2.12, 0.418, 0.049], 0x4f544b, 1, 0.011)
  for (const d of [-1, 1]) {
    const x = d * 0.812
    box([x, 0.203, 0], [0.086, 0.074, 0.069], backing, 7)
    rod([x, 0.204, 0], [x, top, 0], 0.011, steel, 1)
    for (const y of [0.251, top - 0.054]) cyl([x, y, 0], 0.021, 0.033, metal, 7, X, 0.023, 6)
    bevel([x, top - 0.015, 0], [0.164, 0.033, 0.119], backing, 7, 0.004)
    for (const a of [-1, 1]) cyl([x + 0.057 * a, top - 0.036, 0], 0.012, 0.017, steel, 1, X, 0.012, 6)
    const [title, caption, , direction] = parkingSide(item.tag, d === 1)
    at(X, d === 1 ? 0 : pi, () => {
      const art = graphic('garage-' + title + direction, 432, 84, (g, w, h) => {
        fill(g, '#1b4644', 0, 0, w, h)
        trim(g, w, h, pale)
        const left = direction === 'L' || !direction
        const xc = left ? 60 : 372
        if (!direction) {
          fill(g, pale, 38, 15, 51, 54)
          letters(g, 'P', 63, 42, 54, 45, '#1e4745')
        } else arrow(g, xc, 42, 27, direction, pale)
        const dx = left ? 0 : -80
        letters(g, title, 155 + dx, 42, 62, 94, pale)
        line(g, pale, 1.6, 212 + dx, 21, 212 + dx, 63)
        letters(g, caption, 307 + dx, 42, 29, 166, pale)
        wear(g, w, h, 37 + title.charCodeAt(1))
      })
      print(art, [0, 0, 0.0257], 2.096, 0.395, X, 0xffffff, 74)
      for (const edge of [-1, 1]) {
        screw(k, [edge * 1.002, 0.135, 0.026], 0.008, metal)
        screw(k, [edge * 1.002, -0.135, 0.026], 0.008, metal)
      }
    })
  }
}

export function lightBox(k: Kit, wall: boolean, red = false) {
  const { at, box, bevel, rect, cyl, rod } = k
  bevel(X, [0.704, 0.317, 0.127], 0x504942, 7, 0.013)
  const bright = red ? [1.57, 0.166, 0.064] : [0.168, 1.21, 0.647]
  for (const d of wall ? [1] : [-1, 1]) {
    at(X, d > 0 ? 0 : pi, () => {
      bevel([0, 0, 0.063], [0.679, 0.297, 0.023], 0x686358, 26, 0.009)
      rect([0, 0, 0.075], 0.648, 0.262, red ? [0.183, 0.023, 0.016] : [0.013, 0.235, 0.083], 5)
      k.text('EXIT', [0, 0, 0.076], 0.473, 0.222, [1.65, 1.58, 1.147], 4, 'sans-serif')
      for (const a of [-1, 1]) screw(k, [0.318 * a, 0.103, 0.075], 0.005, metal)
    })
  }
  if (wall) {
    k.shade([0, 0, -0.0645], 0.773, 0.396, 0.041, 0.624)
    rod([0, 0.151, -0.052], [0, 0.566, -0.052], 0.011, steel, 1)
    cyl([0, 0.547, -0.052], 0.031, 0.038, backing, 7)
  } else
    for (const d of [-1, 1]) {
      rod([d * 0.245, 0.14, 0], [d * 0.245, 0.614, 0], 0.012, metal, 1)
      cyl([d * 0.245, 0.595, 0], 0.045, 0.036, metal, 7)
      cyl([d * 0.245, 0.165, 0], 0.026, 0.038, black, 7)
    }
  k.ball([0.323, -0.155, 0.034], [0.006, 0.008, 0.006], [bright[0], bright[1], bright[2]], 5, X, 8)
}
