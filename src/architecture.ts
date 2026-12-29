import type { Draught } from './annex.ts'
import { M, type AABB, type V, type Surface } from './plan.ts'
import {
  slabs,
  flight,
  rampPours,
  stairCount,
  well,
  ramp,
  rooflight,
  rails,
  perimeters,
  partitions,
  furniture,
  frames,
  rackRows,
  ductRuns,
  bridgeDoors,
  serviceLining,
  servicePassages,
  passageHeight,
  bridgeRails,
  bounds,
  type Edge,
} from './levels.ts'
import { STOREY } from './towers.ts'

// Upper galleries are part of the same radiosity scene as the parking deck,
// stair and well below. Small mechanical details are dressed separately.
export function upperWorks(
  { flat, roof, side, block }: Pick<Draught, 'flat' | 'roof' | 'side' | 'block'>,
  faces: Surface[],
  add: (p: V, u: V, v: V, n: V, m: number) => void
) {
  const h = STOREY,
    top = h * 2,
    soffit = top - 0.42,
    ridge = top + 3.19
  const edge = (e: Edge, a: number, b: number, m: number) =>
    side(e.horizontal ? 'x' : 'z', e.at, e.lo, e.hi, a, b, e.sign, m)
  const solid = ([a, b, c, d]: AABB, y: number, t: number, m: number, caps = true) =>
    block('x', (c + d) / 2, a, b, y, t, d - c, m, false, true, caps)
  function cast(draw: () => void) {
    const start = faces.length
    draw()
    for (let i = start; i < faces.length; i++) faces[i].bakeOnly = true
  }
  for (const r of slabs[1]) {
    flat(...r, h, r[2] < -4.27 ? M.ramp : M.linoleum)
    if (r[2] === 16.2 && r[0] === 35.52) continue
    roof(...r, soffit, r[2] < -4 ? M.cement : M.ceiling)
  }
  // No lid over the new loading slit. Only its deep reveals and trimmers.
  roof(...well, soffit, M.cement)
  for (const e of rails[1]) edge({ ...e, sign: -e.sign }, 3.56, h, M.cement)
  for (const e of perimeters[0]) edge(e, h, soffit, e.at === 29.94 ? M.service : M.distemper)
  for (const p of partitions[1]) solid(p, h, soffit, M.distemper, false)
  for (const [a, b, c, d] of [
    [49.4, 51.62, 2.02, 2.24],
    [40.32, 40.49, 17.18, 19.05],
    [43.06, 45.31, 16.1, 16.3],
    [36.38, 38.73, 16.1, 16.32],
  ] as AABB[])
    solid([a, b, c, d], h + 2.5, soffit, M.distemper)
  side('x', 29.94, 36.59, 38.346, h + 2.46, soffit, -1, M.distemper)
  const [A, B, C, D] = ramp
  const run = D - C,
    length = Math.hypot(h, run)
  add([A, 0, C], [B - A, 0, 0], [0, h, run], [0, run / length, -h / length], M.ramp)
  // Each retaining wall has a sloped coping. A single vertical quad would
  // continue above the low end, so split the skirt into shallow pours.
  for (const s of [-1, 1]) {
    const x = s < 0 ? A : B
    for (let i = 0; i < rampPours; i++) {
      const z = C + (run * i) / rampPours,
        next = z + run / rampPours
      const top = ((i + 1) * h) / rampPours + 0.064
      side('z', x + 0.13 * s, z, next, 0, top, s, M.cement)
      side('z', x, z, next, (i * h) / rampPours, top, -s, M.cement)
      flat(Math.min(x, x + s * 0.13), Math.max(x, x + s * 0.13), z, next, top, M.cement)
      side(
        'x',
        z,
        Math.min(x, x + s * 0.13),
        Math.max(x, x + s * 0.13),
        (i * h) / rampPours,
        top,
        -1,
        M.cement
      )
    }
  }
  side('x', D, A - 0.13, B + 0.13, 0, 3.56, 1, M.cement)
  for (const x of [A - 0.13, B + 0.13]) solid([x - 0.084, x + 0.084, -12.85, -12.25], 0, 3.57, M.pier)
  // The first riser is visible from the switch room. The side returns
  // descend to a concrete plinth, with a continuous handrail above it.
  const [x, X, z, Z] = flight
  for (let j = 0; j < stairCount; j++) {
    const a = z + j * 0.42,
      y = h + (j + 1) * 0.17
    flat(x, X, a, a + 0.42, y, M.linoleum)
    side('x', a, x, X, y - 0.17, y, -1, M.riser)
    side('z', X, a, a + 0.42, h, y, 1, M.distemper)
  }
  side('x', Z, x, X, h, top, 1, M.distemper)
  for (const r of slabs[2]) {
    flat(...r, top, r[2] >= 29.94 ? M.bridge : M.linoleum)
    if (r[2] < 29.94) roof(...r, ridge, M.ceiling)
    else roof(...r, top - 0.178, M.bridge)
  }
  // The raised walk and the stair share one double height space. Avoid
  // invisible back faces at the sides of the void.
  roof(38.15, 40.42, 16.2, 26.28, soffit, M.ceiling)
  for (const e of perimeters[1]) {
    const over = e.horizontal ? e.at === 26.28 && e.hi >= 32.84 : e.at === 32.84 || e.at === 40.42
    edge(e, over ? soffit : top, ridge, M.distemper)
  }
  side('x', 16.2, 32.84, 38.15, soffit, top, 1, M.cement)
  side('z', 38.15, 16.2, 26.28, soffit, top, -1, M.cement)
  side('x', 26.28, 35.52, 38.15, soffit, top, -1, M.cement)
  // The south wall of the light well is set back behind the last riser.
  side('x', 26.28, 32.84, 35.52, soffit, top, -1, M.cement)
  for (const p of partitions[2]) solid(p, top, ridge, M.distemper, false)
  for (const p of servicePassages) solid(p, top + passageHeight, ridge, M.distemper)
  side('x', serviceLining, 36.59, 38.346, top + 2.46, ridge, -1, M.distemper)
  for (const x of bridgeDoors)
    side('x', serviceLining, x - 0.83, x + 0.83, top + 2.27, ridge, -1, M.distemper)
  for (const e of bridgeRails) edge({ ...e, sign: -e.sign }, top - 0.178, top, M.bridge)
  // Opal roof, dark mullions and suspended tie beams.
  flat(...rooflight, ridge, M.skylit, -1, [1.84, 2.615, 3.22])
  for (let i = 1; i < 7; i++) {
    const z = 16.2 + 1.44 * i
    solid([32.84, 38.15, z - 0.062, z + 0.062], ridge - (i % 2 ? 0.108 : 0.311), ridge, M.conduit, false)
    roof(32.84, 38.15, z - 0.062, z + 0.062, ridge - (i % 2 ? 0.108 : 0.311), M.conduit)
  }
  for (let i = 1; i < 4; i++) {
    const x = 32.84 + 1.3275 * i
    solid([x - 0.037, x + 0.037, 16.2, 26.28], ridge - 0.119, ridge, M.conduit)
  }
  for (const x of [13.47, 17.43]) {
    block('z', x, 34.2, 36.82, top - 0.482, top - 0.178, 0.162, M.bridge, false)
  }
  // Formwork under the bridge, ledges and equipment cast soft shadows in
  // the indirect pass. These simplified occluders aren't visible geometry.
  cast(() => {
    // Keep a full irradiance chart for each face of built-in equipment.
    // Air probes in these opaque cases have zero radiance. The visible
    // doors, louvers, pipe skins and labels use the chart on their side.
    const casing = (key: string, p: AABB, y: number, t: number, m: number) => {
      const start = faces.length
      solid(p, y, t, m)
      for (let i = start; i < faces.length; i++) faces[i].receiver = key
    }
    for (const [i, p] of frames.entries()) {
      casing('frame' + i, p, h, h + 2.29, M.riser)
      const x = (p[0] + p[1]) / 2,
        z = (p[2] + p[3]) / 2 - 0.235
      casing('feeder' + i, [x - 0.217, x + 0.217, z - 0.044, z + 0.044], h + 2.297, h + 2.814, M.iron)
    }
    for (const x of rackRows) {
      const a = x > 48 ? 7.55 : 7.445,
        b = x < 36 ? 16.006 : x > 48 ? 16.17 : 16.069
      casing('trunk' + x, [x - 0.23, x + 0.23, a, b], h + 2.897, h + 3.033, M.iron)
      for (const s of [-1, 1]) {
        const c = x + s * 0.36
        casing('rail' + x + '|' + s, [c - 0.021, c + 0.021, a, b], h + 2.8925, h + 3.0535, M.conduit)
      }
    }
    // The bulk of the air trunk shades the ceiling. The small gap above
    // the transverse beams admits light from the neighbouring parking bay.
    for (const x of ductRuns) {
      casing('air' + x, [x - 0.442, x + 0.442, -29.986, 4.986], 2.676, 2.928, M.conduit)
      for (const dx of [0.653, 0.836]) {
        const c = x + dx
        casing('water' + x + '|' + dx, [c - 0.047, c + 0.047, -29.986, 4.986], 2.785, 2.879, M.iron)
      }
    }
    for (const [i, p] of furniture[1].slice(frames.length).entries()) {
      if (i === 2) {
        solid([43.842, 44.29, 20.53, 20.99], h + 0.449, h + 0.556, M.shelves)
        solid([43.84, 44.29, 20.48, 20.56], h + 0.56, h + 0.913, M.shelves)
        solid([44.01, 44.1, 20.71, 20.8], h, h + 0.49, M.iron)
      } else if (i === 1) {
        solid(p, h + 0.761, h + 0.874, M.shelves)
        solid([41.424, 46.71, 21.981, 22.136], h, h + 0.768, M.shelves)
        for (const x of [41.823, 43.061, 45.037, 46.26])
          solid([x - 0.323, x + 0.323, 21.22, 22.052], h, h + 0.793, M.iron)
        solid([44.721, 46.562, 21.422, 22.051], h + 0.873, h + 1.607, M.iron)
        solid([42.248, 43.06, 21.339, 21.92], h + 0.872, h + 1.151, M.riser)
      } else if (i === 4) solid([59.524, 60.475, -5.634, -5.136], h + 0.202, h + 0.766, M.shelves)
      else solid(p, h, h + [1.372, 0, 0, 1.92][i], M.shelves)
    }
    for (const [i, p] of furniture[2].entries()) {
      if (i === 1) {
        solid(p, top + 0.378, top + 0.451, M.shelves)
        for (let x of [33.742, 34.928])
          for (let z of [14.114, 14.746])
            solid([x - 0.023, x + 0.023, z - 0.023, z + 0.023], top, top + 0.408, M.iron)
      } else if (i === 4) {
        solid(p, top + 0.299, top + 0.439, M.riser)
        solid([p[0], p[1], 15.862, 15.961], top + 0.442, top + 0.838, M.shelves)
      } else solid(p, top + (i === 0 ? 0 : 0.18), top + (i === 0 ? 0.872 : 0.751), M.riser)
    }
    for (const f of [1, 2])
      for (const e of rails[f]) {
        solid(bounds(e, 0.031), f * h + 0.998, f * h + 1.073, M.iron)
        solid(bounds(e, 0.023), f * h + 0.065, f * h + 0.178, M.iron)
      }
  })
  // Colour shifts are physically mixed across portals. The cool row at
  // the base of the ramp is the original B1 lighting.
  for (const { x, z, y, turn, color } of upperLights()) {
    const a = turn ? 0.094 : 0.747,
      b = turn ? 0.747 : 0.094
    flat(x - a, x + a, z - b, z + b, y, M.opal, -1, color)
  }
  // The desk lamp is an area source, behind a metal shade.
  flat(43.064, 43.254, 21.374, 21.55, 5.576, M.indirect, -1, [36.14, 23.87, 10.92])
  // Visible spill beneath the loading sign at the head of the ramp.
  flat(55.594, 56.406, -23.912, -23.836, 2.901, M.indirect, -1, [10.19, 13.2, 13.24])
  // A vertical fire baffle shelters the return of the scissor stair.
  // It also hides the distant landings from this narrow turn.
  block('x', 37.769, 42.47, 43.75, -7.926, 16.28, 0.744, M.service, false)
  // A missing glass block in the staff room casts a cold rectangular pool.
  side('x', 12.142, 36.83, 39.36, top + 1.18, top + 2.85, 1, M.skylit, 0, [1.17, 1.83, 2.44])
}
export const switchLights: [number, V][] = [
  [34.546, [13.56, 10.72, 6.23]],
  [37.847, [13.53, 19.03, 22.89]],
  [39.45, [17.86, 13.37, 7.22]],
  [43.47, [13.56, 10.72, 6.23]],
  [47.47, [11.73, 17.29, 16.38]],
  [51.43, [13.56, 10.72, 6.23]],
]
export const switchAisle = 12.387
export function upperLights() {
  const mercury: V = [11.73, 17.29, 16.38],
    old: V = [13.56, 10.72, 6.23],
    sodium: V = [26.46, 10.1, 2.73],
    cold: V = [13.53, 19.03, 22.89]
  const lamps: { x: number; z: number; y: number; turn: boolean; color: V }[] = []
  const add = (x: number, z: number, c: V, o = false, y = 7.261) => lamps.push({ x, z, y, turn: o, color: c })
  add(50.94, -13.75, mercury, true)
  add(55.22, -19.71, old)
  add(60.06, -11.55, sodium, true)
  add(54.89, -5.927, mercury)
  add(50.99, -2.85, mercury, true)
  add(50.63, 5.56, sodium, true)
  for (const [x, c] of switchLights) add(x, switchAisle, c, true)
  add(44.44, 19.08, [6.53, 10.183, 9.47])
  add(37.92, 27.89, old)
  for (const [x, c] of [
    [16.61, cold],
    [21.81, mercury],
    [26.8, old],
    [33.21, sodium],
    [38.73, mercury],
  ] as [number, V][])
    add(x, 28.1, c, false, 11.016)
  return lamps
}
