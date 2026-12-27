import * as T from 'three'
import { graphic, fill, type, line, stain } from './print'
import { type Kit, X, pi, up, steel } from './workshop'

// A hand towel is folded over the rail. The rod sets the bend, then
// the free ends draw together again. Each end is clear of the tape shelf.
function towel(k: Kit) {
  const strip = new T.PlaneGeometry(1, 1, 28, 38)
  const p = strip.getAttribute('position'),
    uv = strip.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    const t = (v - 0.5) * 2,
      a = Math.min(1, Math.abs(t) * 6.33)
    const drop = Math.max(0, Math.abs(t) * 1.187 - 0.187)
    const side = Math.sign(t) || 1,
      dist = Math.pow(drop, 1.37)
    const fold = Math.cos(17.2 * u + dist * 0.97) + 0.38 * Math.sin(36.3 * u - dist)
    const x = 0.142 + (u - 0.5) * (0.105 + 0.012 * drop) + 0.006 * dist * Math.sin(11 * u)
    const h = (t > 0 ? 0.351 : 0.313) + 0.008 * Math.cos(9 * u) + 0.008 * fold
    const y = 1.49 + 0.0155 * Math.cos(a * pi * 0.5) - drop * h
    const z =
      0.211 +
      side * 0.0165 * Math.sin(a * pi * 0.5) +
      fold * (0.001 + 0.013 * dist) +
      0.004 * Math.sin(7.5 * drop + u * 2) * dist
    p.setXYZ(i, x, y, z)
  }
  strip.computeVertexNormals()
  k.add(strip, X, [1, 1, 1], 0x8b9d98, 73)
  // Duplicate the back face with opposite winding, avoiding a coplanar
  // second front face. A turned hem is visible even with the door ajar.
  const ix = strip.index!
  for (let i = 0; i < ix.count; i += 3) {
    const v = ix.getX(i)
    ix.setX(i, ix.getX(i + 1))
    ix.setX(i + 1, v)
  }
  strip.computeVertexNormals()
  k.add(strip, X, [1, 1, 1], 0x909f95, 73)
  strip.dispose()
  for (const row of [0, 38])
    for (let i = 0; i < 28; i++) {
      const n = row * 29 + i
      k.rod(
        [p.getX(n), p.getY(n), p.getZ(n)],
        [p.getX(n + 1), p.getY(n + 1), p.getZ(n + 1)],
        0.0018,
        0x848676,
        8,
        0.0018,
        5
      )
    }
}

const soap = [0, 1].map((i) =>
  graphic('wash-kit-' + i, 66, 88, (g, w, h) => {
    fill(g, i ? '#abac9d' : '#d4c69d', 0, 0, w, h)
    const c = i ? '#493521' : '#32545d'
    type(g, i ? 'BATH' : 'Coast', w / 2, 21, 22, c, 58, i ? 'bold serif' : 'italic serif')
    line(g, c, 1.4, 6, 37, w - 7, 37)
    type(g, i ? 'GEL' : 'SHAMPOO', w / 2, 48, 10, c, 54)
    for (let j = 0; j < 3; j++) fill(g, c, 14 + j, 60 + 3 * j, 36 - j * 2, 0.8)
    type(g, i ? '4 FL OZ' : '8 FL OZ', w / 2, 78, 7, c, 41)
    stain(g, w, h, 0.31)
  })
)

export function washKit(k: Kit) {
  const { at, box, bevel, cyl, shade } = k
  towel(k)
  for (const d of [-1, 1]) {
    k.rod([0.203 * d, 1.49, 0.211], [0.219 * d, 1.49, 0.211], 0.025, steel, 7, 0.025, 14)
  }
  for (let j = 0; j < 2; j++) {
    at([j ? -0.025 : -0.137, 0.0896, j ? 0.226 : 0.314], j ? 0.97 : -0.223, () => {
      const r = j ? 0.029 : 0.034,
        h = j ? 0.117 : 0.144
      shade([0, 0.0004, 0], r * 2.3, r * 2.4, 0.024, 0.691, up, 1)
      k.lathe(
        X,
        [
          [0, 0],
          [r - 0.004, 0],
          [r, 0.005],
          [r, h - 0.037],
          [r * 0.948, h - 0.027],
          [0.016, h - 0.006],
          [0.015, h],
          [0, h],
        ],
        j ? 0x906138 : 0x5e8886,
        27,
        X,
        20
      )
      const label = new T.CylinderGeometry(
        r + 0.00065,
        r + 0.00065,
        j ? 0.061 : 0.081,
        8,
        1,
        true,
        -pi * 0.4,
        pi * 0.8
      )
      k.wrap(soap[j], label, [0, (h - 0.035) / 2, 0], [1, 1, 1])
      label.dispose()
      cyl([0, h + 0.009, 0], 0.017, 0.022, j ? 0x3e342b : 0xbcb797, 27, X, 0.018, 18)
      cyl([0, h + 0.022, 0], 0.0177, 0.004, 0x756947, 27)
      box([0, h + 0.025, 0.007], [0.012, 0.004, 0.017], 0xb2a68b, 27)
    })
  }
  at([0.091, 0.0897, 0.33], 0.219, () => {
    shade([0, 0.0002, 0], 0.134, 0.087, 0.029, 0.644, up, 0.31)
    bevel([0, 0.011, 0], [0.127, 0.022, 0.086], 0x808676, 27, 0.009)
    bevel([0, 0.023, 0], [0.123, 0.006, 0.084], 0x50564a, 27, 0.003)
    bevel([0, 0.036, 0.001], [0.129, 0.023, 0.089], 0xbdb491, 27, 0.009)
    for (const z of [-0.023, -0.012, 0, 0.012, 0.023])
      box([0, 0.0474, z], [0.065, 0.002, 0.003], 0xa9a387, 27)
    box([0, 0.026, 0.045], [0.031, 0.008, 0.005], 0xafa582, 27)
  })
}
