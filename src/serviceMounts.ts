import { type Kit, X, dirZ, steel, black } from './workshop'
import type { V } from './plan'

const zinc = 0x807d70,
  iron = 0x494941

// The local +Z axis faces the room. A shallow packed collar hides the cut
// end of the pipe on each side of the masonry, including the back face.
export function sleeve(k: Kit, p: V, facing: number | V, r: number, flange = 0.036) {
  k.at(p, facing, () => {
    const w = r + flange,
      neck = r + flange * 0.38
    k.shade([0, 0, 0.001], 2 * w, 2 * w, 0.034, 0.68, X, 1)
    k.cyl([0, 0, 0.004], w + 0.004, 0.009, black, 6, dirZ, w + 0.004, 12)
    k.lathe(
      X,
      [
        [w, 0.007],
        [w - 0.001, 0.017],
        [neck, 0.019],
        [neck - 0.002, flange + 0.014],
        [r - 0.006, flange + 0.016],
      ],
      zinc,
      7,
      dirZ,
      12
    )
    for (const s of [-1, 1]) {
      const d = s * (w - flange * 0.32)
      k.cyl([d * 0.8, d * 0.6, 0.021], 0.0065, 0.009, iron, 1, dirZ, 0.007, 6)
    }
  })
}

// A threaded drop rod passes through the bearer and ends beyond the
// tension nut. 'head' is the underside of the slab or a cantilever.
export function dropRod(k: Kit, x: number, z: number, seat: number, head: number) {
  k.box([x, head - 0.009, z], [0.092, 0.02, 0.079], iron, 7)
  k.cyl([x, head - 0.03, z], 0.018, 0.029, zinc, 1, X, 0.019, 6)
  k.rod([x, seat - 0.059, z], [x, head - 0.027, z], 0.011, zinc, 1, 0.011, 6)
  k.cyl([x, seat - 0.033, z], 0.023, 0.022, steel, 1, X, 0.024, 6)
}

// Folded channel seen edge-on against the ceiling lights.
export function bearer(k: Kit, x: number, y: number, z: number, span: number, acrossZ = false) {
  k.at([x, y, z], acrossZ ? Math.PI / 2 : 0, () => {
    k.box(X, [span, 0.048, 0.055], iron, 1)
    for (const s of [-1, 1]) k.box([0, 0.018 * s, 0], [span + 0.001, 0.009, 0.074], zinc, 7)
  })
}
