import { PI, k, random, type Joinery } from '../../../galleria/kit.ts'
import { bookstore } from './shopfitting.ts'
import { art, label, counter, sides, steel, bronze, walnut, oak, buff, black, type Fit } from './millwork.ts'

const bindings = [0x743928, 0xa77346, 0x546b65, 0xc7b797, 0x625b55, 0x893b29, 0x7c774e, 0x375775]

// The spines are individually inset by the depth of each volume. Keep a visible
// fore-edge and cover at the top of even the shelves above the player's eye.
function fill(g: Joinery, row: number, seed: number) {
  const rand = random(392 + row * 147 + seed * 37)
  const ledge = 0.2215 + 0.438 * row
  let p = -1.268
  while (p < 1.207) {
    const run = 2 + Math.floor(3 * rand())
    const family = Math.floor(rand() * 18)
    const height = 0.207 + rand() * 0.118
    for (let t = 0; t < run; t++) {
      const w = 0.03 + rand() * 0.039
      if (p + w > 1.257) break
      const x = p + w * 0.5,
        h = height + 0.007 * (rand() - 0.5)
      const id = t === 0 ? Math.floor(rand() * 18) : family
      const d = 0.142 + rand() * 0.088,
        z = 0.312 + rand() * 0.06
      const col = bindings[id % bindings.length]
      g.box(x, ledge + h / 2, z - d / 2, w, h, d, col, k.cloth, 14)
      g.flat(p + 0.003, p + w - 0.003, z - d + 0.005, z - 0.005, ledge + h - 0.003, 0xcabb9c, k.cloth)
      g.flat(p, p + 0.003, z - d, z, ledge + h, col, k.cloth)
      g.flat(p + w - 0.003, p + w, z - d, z, ledge + h, col, k.cloth)
      g.flat(p + 0.003, p + w - 0.003, z - 0.005, z, ledge + h, col, k.cloth)
      art(g, 'spine' + id, x, ledge + h / 2, z, w, h, 32, 176)
      p += w + 0.0012
    }
    p += rand() < 0.18 ? 0.161 : 0.004
  }
}

export function bookcase(f: Fit, index: number) {
  const { g } = f,
    x = [-5.433, -2.05, 5.61][index]
  if (index === 0) bookstore(f)
  const r = random(862 + index)
  for (const s of sides) {
    const z = s * 2.146
    f.solid('books', x, z, 0.888, 2.726, 1.996)
    g.place(x, 0, z, PI / 2, () => {
      g.box(0, 0.085, 0, 2.605, 0.17, 0.759, black, k.rubber, 15)
      g.box(0, 1.071, 0, 2.641, 1.811, 0.113, 0x54453c, k.wood)
      for (const t of sides) {
        g.box(1.327 * t, 1.081, 0, 0.057, 1.829, 0.837, oak, k.wood)
        g.box(1.358 * t, 0.995, 0, 0.017, 0.779, 0.682, walnut, k.wood)
        g.place(1.368 * t, 1.159, 0, (t * PI) / 2, () => {
          art(g, 'section' + (index * 2 + Number(s > 0)), 0, 0, 0, 0.571, 0.154, 192, 52)
        })
      }
      for (let j = 0; j < 5; j++) {
        const y = 0.195 + 0.438 * j
        g.box(0, y, 0, 2.726, 0.053, 0.888, buff, k.laminate)
        for (const q of sides) g.box(0, y, 0.442 * q, 2.719, 0.047, 0.014, bronze, k.brass, 15)
      }
      for (const t of sides)
        g.place(0, 0, 0, t === 1 ? 0 : PI, () => {
          for (let j = 0; j < 4; j++) fill(g, j, index * 4 + Number(s > 0) * 2 + Number(t > 0))
        })
    })
  }
  if (index === 0) return
  const z = index === 1 ? -3.499 : 3.499
  counter(f, 2.227, z, 2.81, 0.985, 0.768, walnut, steel, 0xb99e73)
  for (let i = 0; i < 6; i++) {
    const u = 1.063 + i * 0.465,
      count = 2 + Math.floor(4 * r())
    const cover = (i + 2 * index) % 8
    const h = 0.039 + r() * 0.023
    for (let j = 0; j < count; j++) {
      g.place(u + (r() - 0.5) * 0.032, 0.768 + j * h, z + (r() - 0.5) * 0.23, (r() - 0.5) * 0.22, () => {
        const col = bindings[cover]
        g.box(0, 0.002, 0, 0.294, 0.004, 0.401, col, k.cloth, 31)
        g.box(-0.001, h * 0.5, 0, 0.283, h - 0.008, 0.387, 0xe0d3af, k.cloth, 15)
        g.box(-0.145, h * 0.5, 0, 0.005, h, 0.401, col, k.cloth, 31)
        g.box(0, h - 0.002, 0, 0.294, 0.004, 0.401, col, k.cloth, 15)
        label(g, 'cover' + cover, 0, h, 0, 0.294, 0.401, 144, 196)
      })
    }
    f.solid('stack', u, z, 0.362, 0.712, 0.768 + count * h, 0.768)
  }
}
