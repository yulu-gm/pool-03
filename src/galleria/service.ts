import { Joinery, k, PI, type V } from './kit.ts'

const seal = 0x3d3935,
  satin = 0x8c836f,
  steel = 0x767773

// A narrow service opening on the return side of the escalator. The
// intake blades sit back inside the casing, between the existing seams.
export function intake(g: Joinery, side: number, half: number, run: number) {
  const full = side < 0
  const h = full ? 1.487 : 0.519
  g.place(side * half, 0.246 + h / 2, -run, (side * PI) / 2, () => {
    g.detail(9, () => {
      g.box(0, 0, 0.003, 0.871, h, 0.008, seal, k.rubber)
      g.front(0, 0, 0.009, 0.836, h - 0.036, 0x98988b, k.skirt)
      for (const x of [-0.39, 0.39]) {
        for (const y of [-h / 2 + 0.047, h / 2 - 0.047]) {
          g.rod([x, y, 0.009], [x, y, 0.013], 0.008, satin, k.steel, 6, 0.007, true)
          g.front(x, y, 0.014, 0.003, 0.009, seal, k.rubber)
        }
      }
      for (const y of full ? [-0.416, 0.413] : [0]) {
        g.front(0, y, 0.011, 0.656, 0.319, 0x2e2e29, k.rubber)
        for (let j = -6; j <= 6; j++) {
          const v = y + j * 0.024
          g.panel(
            [-0.323, v - 0.006, 0.017],
            [0.323, v - 0.006, 0.017],
            [0.323, v + 0.009, 0.012],
            [-0.323, v + 0.009, 0.012],
            steel,
            k.steel
          )
        }
      }
      if (full) {
        for (const y of [-0.501, 0, 0.501]) g.box(-0.418, y, 0.011, 0.016, 0.098, 0.012, satin, k.brass)
        g.front(0.357, 0.084, 0.012, 0.053, 0.128, seal, k.rubber)
        g.front(0.357, 0.084, 0.013, 0.046, 0.122, satin, k.steel)
        g.rod([0.357, 0.118, 0.013], [0.357, 0.118, 0.017], 0.018, steel, k.brass, 8, 0.016, true)
        g.front(0.357, 0.118, 0.018, 0.004, 0.017, seal, k.rubber)
        g.front(0.357, 0.063, 0.015, 0.032, 0.015, seal, k.rubber)
      }
    })
  })
}

// A folded stringer cap closes the sawtooth at the outside of the fixed
// staircase. The inside return meets the treads above the dark joint.
export function stringer(g: Joinery, side: number, half: number, a: number, b: number, c: number, e: number) {
  const outer = (half + 0.013) * side,
    inner = (half - 0.186) * side
  const rail = (x: number, height: number, far: boolean): V =>
    far ? [x, e + height, -c] : [x, b + height, -a]
  const top = 0.018
  g.panel(
    rail(side < 0 ? outer : inner, top, false),
    rail(side < 0 ? inner : outer, top, false),
    rail(side < 0 ? inner : outer, top, true),
    rail(side < 0 ? outer : inner, top, true),
    0xb9b3a6,
    k.stone
  )
  for (const x of [outer, inner]) {
    const ext = x === outer
    const depth = ext ? -0.043 : -0.213
    const first = ext ? side < 0 : side > 0
    g.panel(
      rail(x, depth, first),
      rail(x, depth, !first),
      rail(x, top, !first),
      rail(x, top, first),
      ext ? 0x847664 : 0xada395,
      ext ? k.brass : k.stone
    )
  }
}
