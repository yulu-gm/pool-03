import { type Joinery, k } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { type Door, type Room, rooms } from '../plan.ts'
import { brass, bronze, dark, ivory, rubber, service, sides, solid, steel, teal } from './fabric.ts'
import { fascias, galleryHeight } from './marquees.ts'
import { loadingDoors, strippedFrame } from './loading.ts'
import { hasStockDoor, stockDoor } from './stockdoors.ts'

const axis = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 }
const opposite = { N: 'S', S: 'N', E: 'W', W: 'E' } as const
const plane = (r: Room, dir: Door['s']) => ({ N: r.t, S: r.b, W: r.l, E: r.right })[dir]
const secondary = new Set(['prom', 'northWalk', 'westCut', 'eastCut'])

// Return strips run past the outside arris by the proud profile depth.
// Close that end without overlapping the face on the incoming wall.
function trim(g: Joinery, turn: number, w: number, y: number, h: number, z: number, d: number,
              col: number, m: number, mask = 49) {
  if (!turn) return g.box(0, y, z, w, h, d, col, m, mask)
  const lip = z + d / 2
  g.box(turn * lip / 2, y, lip / 2, w + lip, h, lip, col, m, mask | (turn > 0 ? 8 : 4))
}

// The two faces of one lintel often belong to different rooms. Continue
// the local surface, fascia band and ceiling angle across each opening.
export function upperFinish(g: Joinery, id: string, w: number, h: number, base: number, turn = 0) {
  const stock = service.has(id), passage = secondary.has(id)
  const lap = Math.abs(g.vector([1, 0, 0])[2]) > 0.5 ? 0.002 : 0
  const skin = stock ? 0xb4b1a4 : passage ? 0xb8b6a3 : 0xccc5b1
  g.front(0, (h + base) / 2, 0, w, h - base, skin, stock ? k.cement : passage ? k.wall : k.paint)
  if (passage && base < 2.75) {
    g.front(0, 2.995, 0.001, w, 0.41, 0x78816f, k.enamel)
    for (const t of sides) trim(g, turn, w, 2.995 + 0.221 * t, 0.032 + lap, .023, .046, bronze, k.steel)
  }
  if (id !== 'foam') {
    g.front(0, h - 0.036, 0.001, w, 0.072, 0x706e64, k.cement)
    trim(g, turn, w, h - .057, .046 + lap, .026, .056, ivory, k.enamel)
  }
}

function lining(g: Joinery, id: string, w: number, h: number, turn = 0) {
  const stock = service.has(id), passage = secondary.has(id)
  // The transverse runs overlap the longitudinal trims by one millimetre
  // at each arris. They do not share a horizontal face at a corner.
  const lap = Math.abs(g.vector([1, 0, 0])[2]) > 0.5 ? 0.002 : 0
  const cap = stock ? 1.12 : passage ? 0.91 : 0.718
  const foot = stock ? 0x62685d : passage ? 0x807c68 : 0x686258
  const frame = passage ? 0x8c8f77 : 0xafa594
  upperFinish(g, id, w, h, cap, turn)
  g.front(0, (cap + 0.135) / 2, 0, w, cap - 0.135, stock ? 0x728783 : frame, stock ? k.paint : k.stone)
  trim(g, turn, w, .0675, .135, .007, .014, foot, stock ? k.rubber : k.stone, 1)
  trim(g, turn, w, .134, .012 + lap, .009, .022, dark, k.rubber)
  if (stock) {
    g.front(0, cap + 0.028, 0.001, w, 0.036, 0x496665, k.enamel)
    g.front(0, cap + 0.081, 0.001, w, 0.012, 0xb29058, k.enamel)
  } else {
    trim(g, turn, w, cap, .037 + lap, .011, .024, passage ? bronze : steel, k.steel)
    g.front(0, cap + 0.007, 0.024, w, 0.006, brass, k.brass)
    const n = Math.ceil(w / 1.3)
    g.detail(4, () => {
      for (let i = 1; i < n; i++) {
        const x = (i / n - 0.5) * w
        g.front(x, (cap + 0.135) / 2, 0.0015, 0.005, cap - 0.135, 0x817966, k.stone)
      }
    })
  }
}

export function threshold(g: Joinery, width: number, depth: number) {
  const b = width / 2
  const flange = depth + 0.038
  g.flat(-b, b, -depth, depth, 0.014, 0x989488, k.stainless)
  for (const t of sides) {
    g.panel([-t * b, 0, t * flange], [t * b, 0, t * flange],
      [t * b, 0.014, t * depth], [-t * b, 0.014, t * depth], 0x9c988c, k.steel)
    g.flat(-b, b, t * (depth - 0.041) - 0.009, t * (depth - 0.041) + 0.009, 0.0155, rubber, k.rubber)
    const count = Math.max(3, Math.round(width / 0.52))
    for (let i = 0; i < count; i++) {
      const u = (i / (count - 1) - 0.5) * (width - 0.136), z = t * (depth - 0.017)
      g.flat(u - 0.005, u + 0.005, z - 0.005, z + 0.005, 0.016, 0x515049, k.steel)
    }
  }
}

function casing(g: Joinery, s: Survey, d: Door, h: number, half: number, store: boolean) {
  const { width, key } = d
  const opening = width / 2 - 0.16, depth = half + 0.075
  const paint = store ? 0x666357 : d.tag ? 0x526662 : 0x888477
  const trim = store ? bronze : steel
  const emergency = !!d.tag || d.width < 2.32
  for (const t of sides) {
    const x = (opening + 0.08) * t
    solid(g, s, 'jamb:' + key, x, 0, 0.161, depth * 2, 0, h)
    g.box(x, h / 2, 0, 0.16, h, depth * 2, paint, k.enamel, 15)
    // Folded edges and inner rebate of the paired steel liner.
    for (const a of sides) {
      g.box(x + t * 0.065, h / 2, a * (depth + 0.005), 0.057, h, 0.013, trim, k.steel, 15)
      g.box(x - t * 0.052, 0.176, a * (depth + 0.003), 0.076, 0.352, 0.008, 0x767265, k.stainless, 31)
    }
    g.box(t * (opening - 0.006), h / 2, 0, 0.012, h, 0.071, 0x45443e, k.rubber, 15)
    if (emergency) {
      if (d.tag !== 'J' && !hasStockDoor(key)) strippedFrame(g, t, opening, depth, h)
      for (const y of [0.06, 0.229, 1.35, 2.043])
        g.front(x, y, depth + 0.0015, 0.009, 0.009, 0x4f4c43, k.steel)
    }
  }
  g.box(0, h + 0.08, 0, width, 0.16, 2 * depth, paint, k.enamel, 35)
  g.box(0, h - 0.006, 0, opening * 2 - 0.024, 0.012, 0.071, rubber, k.rubber, 35)
  for (const a of sides) {
    g.box(0, h + 0.145, a * (depth + 0.005), width + 0.026, 0.042, 0.013, trim, k.steel)
  }
  if (d.tag === 'J') loadingDoors(g, s, opening, depth, h)
  else if (hasStockDoor(key)) stockDoor(g,s,key,opening,depth,h)
  threshold(g, opening * 2, depth)
}

// Half-open interval ownership prevents coincident faces. Each south and
// east wall owns its neighbour's return too, including T intersections.
export function partitions(g: Joinery, s: Survey, r: Room) {
  for (const dir of ['N', 'S', 'W', 'E'] as const) {
    if (dir === 'S' && fascias[r.id]) continue // punched glazed shopfront
    const horizontal = dir === 'N' || dir === 'S'
    const lo = (room: Room) => horizontal ? room.l : room.t
    const hi = (room: Room) => horizontal ? room.right : room.b
    const at = (d: Door) => horizontal ? d.x : d.z
    const edge = plane(r, dir), negative = dir === 'N' || dir === 'W'
    const near = rooms.filter(q => q !== r && Math.abs(plane(q, opposite[dir]) - edge) < 0.001 &&
      hi(q) > lo(r) && lo(q) < hi(r))
    const gates = r.doors.filter(d => d.s === dir && !d.internal && !d.up)
    const cuts = [lo(r), hi(r)]
    for (const side of near) for (const v of [lo(side), hi(side)]) if (lo(r) < v && v < hi(r)) cuts.push(v)
    for (const d of gates) cuts.push(at(d) - d.width / 2, at(d) + d.width / 2)
    cuts.sort((a, b) => a - b)
    for (let i = 1; i < cuts.length; i++) {
      const w = cuts[i] - cuts[i - 1], u = (cuts[i] + cuts[i - 1]) / 2
      if (w < 0.001) continue
      const adj = near.find(q => lo(q) < u && u < hi(q))
      if (negative && adj) continue
      const gate = gates.find(d => Math.abs(u - at(d)) < d.width / 2)
      const half = adj ? 0.1 : 0.15
      g.place(horizontal ? u : edge, 0, horizontal ? edge : u, axis[dir], () => {
        if (gate) {
          const pressure = gate.key === 'foamstore'
          const header = pressure ? 3.35 : gate.tag ? 2.4 : 2.29
          solid(g, s, 'header:' + gate.key, 0, 0, w, half * 2, header, r.h)
          g.place(0, 0, half, 0, () => upperFinish(g, r.id, w, r.h, header))
          if (adj) g.place(0, 0, -half, Math.PI, () => upperFinish(g, adj.id, w, r.h, header))
          // The two external doors back onto cement-faced stairs and J.
          else g.wall(0, (r.h + header) / 2, -half, w, r.h - header, Math.PI,
            gate.tag === 'L' ? 0xb7b4a3 : 0xaaa795, k.cement)
          if (pressure) g.flat(-w/2, w/2, -half, half, header, ivory, k.enamel, true)
          if (!pressure) casing(g, s, gate, header, half, w > 2.6)
          return
        }
        solid(g, s, 'wall:' + r.id, 0, 0, w, half * 2, 0, r.h)
        // The thicker outer leaf owns each step back to a shared wall,
        // including N/W where the neighbour builds the thinner face.
        if (!adj) for (const t of sides) {
          const high = (dir === 'N' || dir === 'E') === (t === 1)
          if (!near.some(q => high ? lo(q) === cuts[i] : hi(q) === cuts[i - 1])) continue
          g.place(t * w / 2, 0, .125, t * Math.PI / 2, () => lining(g, r.id, .05, r.h, -t))
        }
        g.place(0, 0, half, 0, () => lining(g, r.id, w, r.h))
        if (adj) g.place(0, 0, -half, Math.PI, () => lining(g, adj.id, w, r.h))
      })
    }
  }
}

export function atriumWalls(g: Joinery, s: Survey, court: Room) {
  const kDoor = court.doors.find(d => d.tag === 'K')!
  const bottom = court.h, upper = galleryHeight, h = upper + 3.9
  const half = 0.1
  // The low internal street is directly below the northern gallery.
  // Only the high opening goes to the M2 promenade.
  const wall = (x: number, z: number, w: number, yaw: number, base = bottom) => {
    g.place(x, 0, z, yaw, () => {
      solid(g, s, 'wall:clerestory', 0, 0, w, half * 2, base, h)
      g.front(0, (h + base) / 2, half, w, h - base, 0xc5c1ae, k.wall)
      const back = Math.max(base,upper)
      if (yaw === 0) g.wall(0, (h + back) / 2, -half, w, h - back, Math.PI, ivory, k.wall)
      const lap = Math.abs(Math.sin(yaw)) > 0.5 ? 0.002 : 0
      g.box(0, h - 0.103, half + 0.032, w, 0.206 + lap, 0.067, 0x898577, k.enamel, 33)
      g.box(0, h - 0.206, half + 0.042, w, 0.021 + lap, 0.092, brass, k.brass, 49)
    })
  }
  const l = kDoor.x - kDoor.width / 2, r = kDoor.x + kDoor.width / 2
  wall((court.l + l) / 2, court.t, l - court.l, 0)
  wall((court.right + r) / 2, court.t, court.right - r, 0)
  wall(court.x, court.b, court.w, Math.PI)
  wall(court.l, court.z, court.d, Math.PI / 2)
  wall(court.right, court.z, court.d, -Math.PI / 2)
  wall(kDoor.x, kDoor.z, kDoor.width, 0, upper + 2.4)
  g.place(kDoor.x, upper, kDoor.z, 0, () => {
    g.box(0, -0.5, 0, kDoor.width, 1, 0.2, 0xc5c1ae, k.wall, 3)
    casing(g, s, kDoor, 2.4, half, false)
    g.box(0, 2.91, half + 0.067, kDoor.width + 0.44, 0.54, 0.138, teal, k.enamel)
    for (const t of sides) g.box(0, 2.91 + t * 0.207, half + 0.141, kDoor.width + 0.426, 0.019, 0.012, brass, k.brass)
  })
}
