import type { V } from './plan'
import { type Kit, type Coating, X, dirZ, pi, ink, steel } from './workshop'
import { graphic, fill, ink as carbon, type, burgundy, line, border, cream, stain } from './print'

export function screw(
  k: Kit,
  p: V,
  r = 0.006,
  finish: Coating = steel,
  turn: V = X,
  cross = false,
  spin?: number
) {
  const a = spin ?? (p[0] * 29.79 + p[1] * 61.42 + p[2] * 75.91) % pi
  k.at(p, turn, () => {
    k.cyl([0, 0, 0.06 * r], r * 1.13, 0.19 * r, 0x403a30, 27, dirZ, r * 1.13, 9)
    k.cyl([0, 0, 0.217 * r], 0.754 * r, 0.402 * r, finish, 1, dirZ, r, 10)
    k.rect([0, 0, 0.428 * r], r * 1.28, r * 0.218, ink, 6, [0, 0, a])
    if (cross) k.rect([0, 0, 0.435 * r], r * 1.29, r * 0.236, ink, 6, [0, 0, a + pi / 2])
  })
}
export function bolt(k: Kit, p: V, r = 0.013, finish: Coating = steel, turn: V = X, capped = false) {
  k.at(p, turn, () => {
    k.cyl([0, 0, 0.091 * r], r * 1.375, r * 0.188, 0x6c6352, 7, dirZ, r * 1.375, 12)
    k.cyl([0, 0, 0.496 * r], r, r * 0.68, finish, 1, [pi / 2, 0, p[1] * 5 + p[0]], r * 1.07, 6)
    if (!capped) k.cyl([0, 0, 0.9 * r], 0.597 * r, r * 0.336, 0x564d3b, 7, dirZ, 0.665 * r, 10)
  })
}
export function hazardSign() {
  return graphic('hazard', 144, 128, (g, w, h) => {
    g.beginPath()
    g.moveTo(72, 0)
    g.lineTo(144, 128)
    g.lineTo(0, 128)
    g.closePath()
    g.fillStyle = '#edb431'
    g.fill()
    g.clip()
    line(g, carbon, 7, 9, 122, 72, 11, 135, 122, 6, 122)
    g.beginPath()
    for (const [x, y] of [
      [73, 34],
      [89, 34],
      [68, 72],
      [93, 59],
      [69, 102],
      [78, 95],
      [66, 112],
      [61, 94],
      [66, 102],
      [78, 73],
      [55, 84],
    ])
      g.lineTo(x, y)
    g.fillStyle = carbon
    g.fill()
    stain(g, w, h, 0.194)
  })
}
export function electrical() {
  return graphic('voltage', 224, 128, (g, w, h) => {
    fill(g, cream, 0, 0, w, h)
    border(g, carbon, 4, 4, w - 8, h - 8, 2)
    fill(g, burgundy, 7, 7, w - 14, 43)
    type(g, 'DANGER', 112, 28, 39, cream, 182)
    type(g, 'HIGH VOLTAGE', 112, 71, 26, carbon, 191)
    type(g, 'ISOLATE SUPPLY BEFORE', 112, 95, 14, carbon, 191, 'bold monospace')
    type(g, 'OPENING COVER', 112, 112, 14, carbon, 191, 'bold monospace')
    stain(g, w, h, 0.16)
  })
}
export function grip(k: Kit, length: number, r: number, skin: Coating, core: Coating) {
  k.cyl([0, 0, 0], r * 0.959, length, skin, 27, X, r * 0.959, 30)
  const n = Math.floor(length / (r * 0.597))
  for (let j = 0; j <= n; j++) {
    const y = (j / n - 0.5) * (length - 0.008)
    k.cyl([0, y, 0], r, r * 0.231, skin, 27, X, r, 24)
  }
  for (const a of [-1, 1]) {
    k.cyl([0, a * (length * 0.5 - 0.007), 0], r * 1.082, 0.016, skin, 27, X, r * 1.082, 24)
    k.cyl([0, a * (length * 0.5 - 0.002), 0], r * 1.036, 0.014, core, 6, X, r * 1.036, 24)
  }
}
export function hinge(k: Kit, p: V, length = 0.134, metal: Coating = steel, thick = 0.011) {
  k.at(p, 0, () => {
    const h = length / 3
    k.cyl(X, thick * 0.861, length + 0.015, 0x353430, 1)
    for (const s of [-1, 0, 1]) {
      k.cyl([0, h * s, 0], thick, h - 0.002, metal, 7)
      const a = s === 0 ? -1 : 1
      k.box([a * thick * 1.112, h * s, -0.5 * thick], [2.487 * thick, h - 0.006, thick * 0.471], metal, 7)
    }
  })
}
