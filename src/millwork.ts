import type { Plan } from './plan'
import { M } from './plan'
import { type Kit, X, up, dirZ, pi } from './workshop'
import { courtReturn } from './casting'
import { airGrille } from './utility'

// Trim is cut from the wall runs after the masonry openings have been
// removed. Door leaves are surface mounted so they need a second cut.
export function passageFinish(plan: Plan) {
  const out: Plan['sets'] = []
  const doors = plan.sets.filter((s) => s.kind === 'guestDoor')
  for (const { p, u, n, m } of plan.faces) {
    if (m !== M.brocade || p[1] !== 0 || !n[2] || u[0] < 1 || p[2] < 26.3 || p[2] > 44.34) continue
    const [x, , z] = p
    const stop = x + u[0]
    const place = (a: number, b: number, tag: string) => {
      if (b - a < 0.043) return
      out.push({ kind: 'moulding', p: [(a + b) / 2, 0, z], r: n[2] < 0 ? pi : 0, size: b - a, tag })
    }
    let start = x
    for (const {
      p: [centre, , wall],
    } of doors) {
      if (Math.abs(wall - z) > 0.03 || centre < x || centre > stop) continue
      place(start, centre - 0.656, 'chair')
      start = centre + 0.656
    }
    place(start, stop, 'chair')
    place(x, stop, 'cornice')
  }
  // Continue the chair rail around the end walls, stopping at each of
  // the four passage openings. Leave the thickness of the intersecting
  // ogee clear so its horizontal faces never occupy the same plane.
  for (const { p, n, u, m } of plan.faces) {
    if (m !== M.brocade || !n[0] || p[1] !== 0 || u[2] < 0.39 || (p[0] > 9.8 && p[0] < 50.09)) continue
    for (const [start, stop] of [
      [26.32, 29.62],
      [41.02, 44.32],
    ]) {
      for (const [tag, end] of [
        ['chair', 0.052],
        ['cornice', 0.107],
      ] as const) {
        const a = Math.max(start + end, p[2]),
          b = Math.min(stop - end, p[2] + u[2])
        if (b - a > 0.206)
          out.push({ kind: 'moulding', p: [p[0], 0, (a + b) * 0.5], r: (n[0] * pi) / 2, size: b - a, tag })
      }
    }
  }
  // Pressed fire-rated steel at the opening into the pipe chase.
  out.push({ kind: 'steelReturn', p: [42.62, 0, 26.32], r: 0, size: 2.15, tag: '' })
  // The lintel reaches over the open doors too.
  for (const [x, z, r, w] of [
    [15.38, 29.62, pi, 1.772],
    [37.46, 29.62, pi, 1.772],
    [19.06, 41.02, 0, 1.766],
    [27.1, 26.32, 0, 2.06],
    [42.62, 26.32, 0, 2.15],
  ])
    out.push({ kind: 'moulding', p: [x, 0, z], r, size: w, tag: 'cornice' })
  out.push({ kind: 'corner', p: [9.89, 0, 26.32], r: 0, size: 0.22, tag: '' })
  for (const [x, z] of [
    [14.07, 27.42],
    [28.31, 28.65],
    [36.764, 27.19],
    [17.56, 42.125],
    [31.16, 43.312],
    [46.116, 41.986],
  ])
    out.push({ kind: 'ceilingReturn', p: [x, 3.159, z], r: 0, size: 1, tag: '' })
  for (const [x, z] of [
    [12.95, 28.21],
    [18.4, 27.94],
    [34.87, 28.181],
    [41.54, 28.107],
    [15.1, 42.28],
    [36.16, 42.56],
  ])
    out.push({ kind: 'detector', p: [x, 3.16, z], r: 0, size: 1, tag: '' })
  // No two neighbouring reproductions share a plate.
  for (const [x, z, id, tilt] of [
    [13.938, 26.32, 0, -0.008],
    [16.968, 29.62, 1, 0.006],
    [24.571, 26.32, 2, -0.014],
    [35.987, 26.32, 1, 0],
    [47.083, 29.62, 0, 0.012],
    [16.93, 44.32, 2, 0],
    [25.12, 44.32, 1, 0],
    [38.95, 44.32, 0, 0.014],
    [46.16, 41.02, 2, 0],
  ])
    out.push({
      kind: 'lake-print',
      p: [x, 1.761, z],
      r: z === 29.62 || z === 44.32 ? pi : 0,
      size: id,
      tag: String(tilt),
    })
  return out
}
export function millwork(k: Kit, o: Plan['sets'][number]) {
  const { box, cyl } = k
  const length = o.size
  if (o.kind === 'corner') {
    // The partition beyond the party room ends 220 mm short of the
    // guest wing. Cover the return, including the stripe on its back.
    box([0, 1.579, -0.038], [0.224, 3.162, 0.088], 0x503326, 33)
    box([0.124, 1.579, 0.014], [0.062, 3.162, 0.054], 0x6f4231, 33)
    box([0, 0.27, 0.007], [0.218, 0.54, 0.022], 0x483122, 2)
  } else if (o.kind === 'moulding') {
    if (o.tag === 'chair') {
      // Profile the base and cap as abutting courses. Shared end planes
      // become visible at each reveal, especially at oblique angles.
      // Mitered ogee mouldings. Split each clear wall run between two
      // casings into full panels. The open centre is the wall veneer.
      const count = Math.max(1, Math.round(length / 0.804))
      const span = length / count
      if (span > 0.335) {
        for (let i = 0; i < count; i++) {
          const x = -length / 2 + (i + 0.5) * span
          const w = span - 0.092
          k.shell(
            [x, 0.539, 0.0008],
            [
              [w, 0.616, 0.004, 0],
              [w - 0.006, 0.61, 0.004, 0.008],
              [w - 0.018, 0.598, 0.004, 0.012],
              [w - 0.025, 0.591, 0.004, 0.012],
              [w - 0.037, 0.579, 0.004, 0.008],
              [w - 0.052, 0.564, 0.004, 0.017],
              [w - 0.064, 0.552, 0.004, 0.018],
              [w - 0.083, 0.533, 0.004, 0.003],
              [w - 0.086, 0.53, 0.004, 0],
            ],
            0x76523b,
            2,
            X,
            1,
            false
          )
          if (i) box([x - span * 0.5, 0.539, 0.004], [0.047, 0.702, 0.012], 0x553828, 33)
        }
      }
      box([0, 0.08225, 0.0105], [length, 0.1575, 0.033], 0x41291e, 2)
      box([0, 0.173, 0.018], [length, 0.024, 0.029], 0x6a4634, 2)
      box([0, 0.93125, 0.014], [length, 0.0765, 0.047], 0x563224, 2)
      box([0, 0.941, 0.04225], [length, 0.011, 0.0095], 0xb0925b, 14)
      box([0, 0.978, 0.024], [length, 0.017, 0.056], 0x7b5138, 2)
    } else {
      box([0, 3.091, 0.018], [length, 0.11, 0.048], 0x573a28, 2)
      box([0, 3.118, 0.052], [length, 0.049, 0.069], 0x734833, 2, [0.44, 0, 0])
      box([0, 3.143, 0.084], [length, 0.031, 0.046], 0x443226, 2)
    }
  } else if (o.kind === 'steelReturn') {
    box([0, 2.393, 0.026], [2.304, 0.099, 0.093], 0x56594d, 26)
    box([0, 2.352, -0.14], [2.143, 0.041, 0.311], 0x626151, 26)
    for (const a of [-1, 1]) {
      box([1.108 * a, 1.171, 0.027], [0.083, 2.342, 0.084], 0x575a50, 26)
      box([1.067 * a, 1.17, -0.161], [0.028, 2.332, 0.322], 0x646357, 26)
      box([1.045 * a, 1.172, -0.069], [0.023, 2.344, 0.039], 0x44473b, 1)
      box([1.109 * a, 0.226, 0.069], [0.079, 0.451, 0.009], 0x867659, 7)
    }
    box([0, 0.006, 0.026], [2.12, 0.013, 0.057], 0x978363, 1)
  } else if (o.kind === 'ceilingReturn') {
    k.shade([0, 0.0001, 0], 1.169, 0.553, 0.145, 0.46, dirZ, 0.022)
    airGrille(k)
  } else if (o.kind === 'detector') {
    cyl([0, -0.014, 0], 0.093, 0.025, 0xadab92, 26, X, 0.091, 16)
    cyl([0, -0.036, 0], 0.074, 0.026, 0x393a32, 6, X, 0.074, 16)
    cyl([0, -0.055, 0], 0.071, 0.022, 0xb4b3a1, 26, X, 0.059, 16)
    for (let j = 0; j < 10; j++)
      k.at(X, pi * 0.2 * j, () => box([0, -0.036, 0.072], [0.009, 0.023, 0.009], 0xbab4a2, 26))
    cyl([0.048, -0.068, 0], 0.004, 0.007, [0.141, 0.006, 0.002], 5, X, 0.004, 6)
  }
}

export function threshold(k: Kit) {
  courtReturn(k)
  const { box, cyl } = k
  // The jamb liners butt against the head. Set the return flush with
  // the trim so nothing protrudes into the opening along the full run.
  box([0, 2.417, -0.159], [1.748, 0.034, 0.35], 0x62513e, 2)
  box([0, 2.388, -0.043], [1.736, 0.024, 0.037], 0x986e48, 14)
  box([0, 2.471, -0.351], [1.957, 0.132, 0.078], 0x47443b, 26)
  box([0, 2.3995, -0.379], [1.731, 0.011, 0.043], 0x947955, 14)
  box([0, 2.56, 0.062], [2.138, 0.026, 0.126], 0x8c583c, 2)
  for (const a of [-1, 1]) {
    box([a * 0.925, 1.203, -0.351], [0.119, 2.404, 0.078], 0x50514a, 26)
    box([a * 0.855, 1.198, -0.043], [0.026, 2.356, 0.037], 0x83603f, 14)
    box([a * 0.931, 0.188, 0.078], [0.114, 0.37, 0.018], 0x795f41, 14)
  }
  box([0, 0.006, -0.164], [1.728, 0.014, 0.344], 0x635746, 7)
  for (const z of [-0.324, -0.024]) {
    box([0, 0.014, z], [1.716, 0.009, 0.057], 0xad9669, 14)
    for (const a of [-1, 1]) box([0, 0.019, z + a * 0.013], [1.705, 0.002, 0.003], 0x4b4131, 1)
    for (let i = -3; i <= 3; i++) cyl([i * 0.256, 0.019, z], 0.005, 0.003, 0x684e30, 7, X, 0.006, 7)
  }
  k.shade([0, 0.0007, 0.031], 1.871, 0.062, 0.081, 0.46, up)
}
