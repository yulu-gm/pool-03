import { Joinery, k } from './kit.ts'
import { downlight, gold } from './structure.ts'

const metal = 0xa29b90
const mahogany = 0x77513c
const bakelite = 0x443c37

// Two-by-four-foot fluorescent fittings share the grid in the old anchor
// store. The acrylic yellows independently of the tubes, which were
// replaced in pairs. Several of the old ballasts are out of commission.
function troffer(g: Joinery, i: number, j: number) {
  const x = (19.5 + 3 * i) * 1.213
  const z = (7 * j + 0.5) * 0.608
  const working = [
    [1, 0, 2, 2, 0],
    [2, 2, 0, 1, 0],
    [0, 0, 1, 2, 2],
    [0, 2, 0, 1, 0],
  ][i][j + 2]
  const cool = (j < 0 && i < 2) || (i === 2 && j === 2)
  const tint = cool ? 0xc9eaf1 : i === 3 ? 0xffe4b9 : 0xffefd7
  g.place(x, 4.18, z, 0, () => {
    g.box(0, -0.009, 0, 1.195, 0.017, 0.591, metal, k.enamel, 47)
    for (const s of [-1, 1]) {
      g.box(0, -0.025, s * 0.276, 1.19, 0.021, 0.036, metal, k.enamel, 47)
      g.box(s * 0.576, -0.025, 0, 0.04, 0.021, 0.516, metal, k.enamel, 47)
      const y = s * 0.128
      const live = working === 2 || (s < 0 && working === 1)
      const plastic = live ? tint : s > 0 ? 0x9e9989 : 0x878575
      g.flat(
        -0.558,
        0.558,
        y - 0.127,
        y + 0.127,
        -0.024,
        plastic,
        live ? k.bulb : k.enamel,
        true,
        live ? 3.146 : 1
      )
    }
    g.box(0, -0.025, 0, 1.157, 0.016, 0.013, metal, k.steel, 47)
    if (working) g.lamp(0, -0.059, working === 2 ? 0 : -0.119, tint, working * 1.629, 0.532, -3)
  })
}

export function apparel(g: Joinery) {
  g.detail(5, () => {
    for (let i = 0; i < 4; i++) for (let j = -2; j <= 2; j++) troffer(g, i, j)
    // Recessed wash lights break up an otherwise continuous run of
    // empty wall standards. The remaining fixtures have a warm filter.
    for (const s of [-1, 1]) {
      const z = 11.692 * s
      g.box(30, 3.983, z, 15.984, 0.391, 0.476, mahogany, k.wood)
      g.box(30, 3.841, z - 0.246 * s, 15.984, 0.036, 0.016, gold, k.brass)
      g.box(30, 3.768, z, 15.984, 0.039, 0.489, bakelite, k.steel)
      for (let j = 0; j < 6; j++) {
        const x = 23.64 + j * 2.522
        const lit = s > 0 ? j === 1 || j === 4 : j === 2 || j === 3
        downlight(g, x, 3.749, z, lit, 0.097, 3.147, s > 0 ? 0xffd291 : 0xffdea6, true)
      }
    }
    // Walnut sign surround and a setback bulkhead above the cashwrap.
    g.box(37.963, 2.657, 0, 0.068, 1.104, 10.337, mahogany, k.wood)
    for (const s of [-1, 1]) {
      g.box(37.926, 2.657 + s * 0.51, 0, 0.053, 0.034, 10.19, gold, k.brass)
      g.box(37.926, 2.657, s * 5.116, 0.053, 1.045, 0.042, gold, k.brass)
    }
    g.box(36.982, 3.983, 0, 2.028, 0.385, 14.257, 0xb8ae98, k.render)
    g.box(35.992, 3.853, 0, 0.199, 0.314, 14.289, mahogany, k.wood)
    g.box(35.889, 3.797, 0, 0.017, 0.033, 14.275, gold, k.brass)
    for (const s of [-1, 1]) {
      g.box(37.01875, 3.853, s * 7.126, 1.8545, 0.314, 0.1, mahogany, k.wood)
      g.box(37.01875, 3.797, s * 7.185, 1.8545, 0.033, 0.018, gold, k.brass)
    }
    for (let j = -3; j <= 3; j++)
      downlight(g, 36.559, 3.79, 2.053 * j, j !== -2 && j !== 1, 0.121, 2.331, 0xffd38d)
  })
}
