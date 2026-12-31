import { mallRoom } from './galleria/sound.ts'
import { inMall } from './galleria/plan.ts'
import { M, type Plan } from './plan.ts'
import { atriumFloor, stairFloor } from './towers.ts'
import { fade } from './transfer.ts'

export type Ear = { x: number; z: number; y?: number; deck?: number; yaw: number }
export type EmitterPosition = { x: number; y: number; z: number; deck: number }
export type Footing = 'carpet' | 'runner' | 'stone' | 'tile' | 'vinyl' | 'slab' | 'metal' | 'wood' | 'water'

const { min, max, sqrt, hypot, cos, sin } = Math

type Plane = {
  x: number
  X: number
  z: number
  Z: number
  y: number
  Y: number
  material: number
  up: number
  axis: boolean
}
// Mid-band absorption. These are deliberately broad design estimates for the
// virtual materials, not measurements of a building or a particular product.
function loss(m: number) {
  switch (m) {
    case M.carpet:
    case M.weave:
    case M.velvet:
    case M.party:
      return 0.61
    case M.ceiling:
    case M.vault:
      return 0.51
    case M.lift:
    case M.shelves:
    case M.brocade:
    case M.panelling:
      return 0.26
    case M.paper:
    case M.candy:
    case M.parchment:
      return 0.22
    case M.oak:
    case M.passage:
      return 0.16
    case M.deck:
    case M.vinyl:
    case M.compositionTile:
    case M.linoleum:
      return 0.11
    case M.glass:
    case M.facade:
    case M.sky:
    case M.skylit:
      return 0.131
    case M.riser:
    case M.steel:
    case M.iron:
    case M.bridge:
      return 0.068
    case M.ceramic:
    case M.tile:
    case M.terrazzo:
    case M.coping:
      return 0.031
    default:
      return 0.081
  }
}
function classify(m: number): Footing {
  switch (m) {
    case M.carpet:
    case M.weave:
    case M.party:
      return 'carpet'
    case M.velvet:
      return 'runner'
    case M.coping:
    case M.terrazzo:
    case M.granite:
      return 'stone'
    case M.grate:
    case M.lift:
    case M.bridge:
    case M.steel:
    case M.iron:
      return 'metal'
    case M.oak:
      return 'wood'
    case M.passage:
    case M.linoleum:
    case M.vinyl:
    case M.compositionTile:
      return 'vinyl'
    case M.riser:
    case M.ramp:
    case M.service:
    case M.cement:
    case M.tarmac:
    case M.concrete:
      return 'slab'
    default:
      return 'tile'
  }
}
const normal = Array.from({ length: 16 }, (_, i) => [cos((i * Math.PI) / 8), sin((i * Math.PI) / 8)])
export type Return = { seconds: number; level: number; pan: number; cutoff: number }
export function measureRooms(plan: Plan) {
  const vertical: Plane[] = [],
    flats: Plane[] = []
  for (const f of plan.faces) {
    if (f.bend || f.bakeOnly) continue
    const [x, y, z] = f.p
    const [X, Y, Z] = f.p.map((k, i) => k + f.u[i] + f.v[i])
    const plane = { x, X, z, Z, y, Y, material: f.m, up: f.n[1], axis: Math.abs(f.n[0]) > 0.5 }
    if (Math.abs(f.n[1]) > 0.99) flats.push(plane)
    else if (Y - y > 0.54 && Math.max(X - x, Z - z) > 0.17) vertical.push(plane)
  }
  // Probe outward at ear height, through doorways and between columns.
  // Paired rays give free spans instead of distance to the nearest wall.
  function sample(ear: Ear, water = 0) {
    if (inMall(ear.x)) return mallRoom(ear)
    const { x, z, yaw } = ear,
      y = ear.y || 0,
      h = y + 1.44
    let floor: number = M.cement,
      ceiling: number = M.plaster,
      headroom = 28,
      below = 2
    for (const b of flats) {
      if (x < b.x || x > b.X || z < b.z || z > b.Z) continue
      if (b.up > 0 && Math.abs(b.y - y) < below) {
        floor = b.material
        below = Math.abs(b.y - y)
      } else if (b.up < 0 && b.y - h > 0.23 && b.y - y < headroom) {
        ceiling = b.material
        headroom = b.y - y
      }
    }
    const court = atriumFloor(x, z)
    const well = stairFloor(x, z)
    if (headroom === 28) headroom = well ? 4.08 : 4.42
    const eligible = vertical.filter(
      (a) => h > a.y && h < a.Y && x >= a.x - 19 && x <= a.X + 19 && z >= a.z - 19 && z <= a.Z + 19
    )
    const ranges: number[] = [],
      walls: number[] = []
    let open = 0,
      absorption = 0
    for (const [u, v] of normal) {
      let range = 18.5,
        material = -1
      for (const p of eligible) {
        const d = p.axis ? (p.x - x) / u : (p.z - z) / v
        if (!(d > 0.041 && d < range)) continue
        const r = p.axis ? z + v * d : x + u * d
        if (p.axis ? r >= p.z && r <= p.Z : r >= p.x && r <= p.X) {
          range = d
          material = p.material
        }
      }
      if (material < 0 || range > 10) open++
      absorption += material < 0 ? 0.45 : loss(material)
      ranges.push(range)
      walls.push(material)
    }
    const chords = ranges
      .slice(0, 8)
      .map((d, i) => d + ranges[i + 8])
      .sort((a, b) => a - b)
    const width = max(1.75, (chords[0] + chords[1] + chords[2]) / 3)
    const length = max(width, (chords[4] + chords[5] + chords[6] + 2 * chords[7]) / 5)
    const coupling = court ? fade(29.75, 31, z) * fade(40.94, 39.87, z) : 0
    // The space beyond an open catwalk or a stair landing shares part
    // of the reverberant field, despite the low soffit above the head.
    const height = well ? max(headroom, 10.3) : headroom + max(0, 24.5 - y - headroom) * coupling * 0.79
    const area = width * length
    const volume = area * height
    const absorb =
      area * ((water > 0.02 ? 0.02 : loss(floor)) + loss(ceiling)) +
      2 * (width + length) * height * (absorption / 16 + 0.025)
    const soft = loss(floor) > 0.46
    const rt60 = max(0.29, min(3.84, (0.161 * volume) / (absorb + 0.013 * volume + 0.031 * area)))
    const brightness = max(
      0.16,
      min(0.96, 1 - (1.28 * absorption) / 16 - 0.36 * loss(floor) - 0.47 * loss(ceiling))
    )
    const foot: Footing = water > 0.02 ? 'water' : classify(floor)
    const span = 1.38
    const returns: Return[] = []
    for (const i of [0, 4, 8, 12]) {
      if (walls[i] < 0 || ranges[i] > 14) continue
      // Image of the foot in each side wall. Suppress very short combs
      // and let a wall with an opening return a later, quieter reflection.
      const path = hypot(2 * ranges[i], span)
      const [u, v] = normal[i]
      const attenuation = loss(walls[i])
      const support = (ranges[(i + 15) % 16] + ranges[(i + 1) % 16]) * 0.5
      const coverage = 1 - 0.64 * fade(1.2, 4.1, support - ranges[i])
      const level =
        ((0.209 * coverage * sqrt(1 - attenuation) * span) / path) *
        fade(0.17, 0.79, ranges[i]) *
        (soft ? 0.72 : 1)
      if (level < 0.011) continue
      returns.push({
        seconds: (path - span) / 343,
        level,
        pan: 0.89 * (u * cos(yaw) - v * sin(yaw)),
        cutoff: (7200 * (1 - attenuation)) / (1 + 0.077 * path),
      })
    }
    const roof = max(2 * headroom - span, span + 0.32)
    returns.push({
      seconds: (roof - span) / 343,
      level: (0.46 * sqrt(1 - loss(ceiling)) * span) / roof,
      pan: 0,
      cutoff: 5430 * brightness,
    })
    const wetLevel = (soft ? 0.78 : 1) * min(0.77, 0.17 + 0.169 * rt60 + (0.103 * open) / 16)
    return { foot, volume, width, length, height, rt60, wetLevel, brightness, open: open / 16, returns }
  }
  return { sample }
}
export type AcousticRoom = ReturnType<ReturnType<typeof measureRooms>['sample']>
