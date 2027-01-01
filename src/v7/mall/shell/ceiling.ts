import { type Joinery, type V, k } from '../../../galleria/kit.ts'
import type { Room } from '../plan.ts'
import { bronze, dark, field, ivory, rubber, service, sides, steel } from './fabric.ts'

// Supply and return grilles occupy real 1200 × 600 bays in the same local
// grid as the lamps. Their backing, angled blades and outer frame have
// separate depths, including the mounting lip against the lay-in panels.
function vent(g: Joinery, x: number, y: number, z: number, supply: boolean) {
  g.place(x, y, z, 0, () => {
    const enamel = supply ? 0xb9b7a4 : 0x898980
    g.box(0, -0.018, 0, 1.187, 0.036, 0.59, enamel, k.enamel, 47)
    g.flat(-0.556, 0.556, -0.256, 0.256, -0.037, 0x24251f, k.steel, true)
    if (supply) {
      for (let i = 0; i < 4; i++) {
        const u = 0.532 - 0.054 * i, v = 0.232 - 0.054 * i
        for (const t of sides) {
          g.box(0, -0.064, t * v, u * 2, 0.036, 0.026, enamel, k.enamel, 35)
          g.box(t * (u - 0.013), -0.064, 0, 0.026, 0.036, v * 2 - 0.026, enamel, k.enamel, 44)
        }
      }
      g.box(0, -0.06, 0, 0.642, 0.051, 0.063, enamel, k.enamel, 47)
      for (const t of sides) g.box(t * 0.253, -0.043, 0, 0.013, 0.017, 0.486, steel, k.steel, 47)
    } else {
      for (let i = 0; i < 13; i++) {
        const depth = -0.23 + i * 0.038
        g.panel([-0.555, -0.039, depth - 0.012], [0.555, -0.039, depth - 0.012],
          [0.555, -0.079, depth + 0.012], [-0.555, -0.079, depth + 0.012], enamel, k.enamel)
        g.flat(-0.555, 0.555, depth + 0.009, depth + 0.017, -0.079, enamel, k.enamel, true)
      }
      g.box(0, -0.058, 0, 0.017, 0.044, 0.521, steel, k.steel, 47)
    }
    for (const t of sides) for (const a of sides) {
      const u = t * 0.572, v = a * 0.246
      g.flat(u - 0.005, u + 0.005, v - 0.005, v + 0.005, -0.037, dark, k.steel, true)
    }
  })
}

// One failed bay on the public route. The broken insert is hung against a
// mechanically braced galvanised frame. A conduit sags below the old cover.
function opened(g: Joinery, x: number, h: number, z: number) {
  g.place(x, h, z, 0, () => {
    g.flat(-0.602, 0.602, -0.302, 0.302, 0.192, 0x635e54, k.cement, true)
    for (const t of sides) {
      g.box(0, 0.094, t * 0.302, 1.204, 0.194, 0.011, 0x5b594e, k.cement, 15)
      g.box(t * 0.6, 0.094, 0, 0.012, 0.194, 0.604, 0x626052, k.cement, 15)
      g.box(0, 0.012, t * 0.29, 1.202, 0.042, 0.007, steel, k.steel, 35)
      g.box(0, -0.008, t * 0.292, 1.206, 0.007, 0.031, ivory, k.enamel, 35)
      g.box(t * 0.586, 0.015, 0, 0.009, 0.051, 0.578, steel, k.steel, 44)
      g.box(t * 0.589, -0.009, 0, 0.023, 0.006, 0.549, ivory, k.enamel, 44)
      g.box(t * 0.417, 0.116, 0, 0.041, 0.051, 0.598, steel, k.steel, 44)
      g.rod([t * 0.417, 0.03, 0.231], [t * 0.417, 0.104, 0.231], 0.006, bronze, k.steel, 5)
    }
    let p: V = [-0.58, 0.062, -0.06]
    for (let i = 1; i <= 12; i++) {
      const t = i / 12
      const q: V = [-0.58 + 0.938 * t, 0.062 - 0.85 * t * (1 - t), -0.06 + 0.19 * t]
      g.rod(p, q, 0.013, rubber, k.rubber, 6)
      p = q
    }
    g.box(0.357, 0.069, 0.061, 0.412, 0.074, 0.265, 0x898477, k.enamel)
    g.box(0.357, 0.032, 0.061, 0.45, 0.014, 0.281, 0x787367, k.steel, 47)
    g.flat(0.248, 0.457, -0.025, 0.062, 0.024, 0xc1b497, k.enamel, true)
  })
}

// Overhead wet riser and a smaller service pipe. Each turns into the slab
// through a collar. Hangers take both loads onto a crossbar every 2.25 m.
export function pipes(g: Joinery, length: number, elevation: number, setback: number) {
  const a = -length / 2 + 0.29, b = length / 2 - 0.29
  const y = elevation - 0.34, turn = 0.156
  g.detail(4, () => {
    for (const t of sides) {
      const z = setback + t * 0.114
      const radius = t < 0 ? 0.078 : 0.044, color = t < 0 ? 0x838374 : 0x803f32
      g.rod([a + turn, y, z], [b - turn, y, z], radius, color, k.steel, 9)
      for (const [x, sign] of [[a, 1], [b, -1]]) {
        let p: V = [x + sign * turn, y, z]
        for (let i = 1; i <= 6; i++) {
          const angle = i * Math.PI / 12
          const q: V = [x + sign * turn * (1 - Math.sin(angle)), y + turn * (1 - Math.cos(angle)), z]
          g.rod(p, q, radius, color, k.steel, 8, radius, true)
          p = q
        }
        g.rod(p, [x, elevation, z], radius, color, k.steel, 8)
        g.rod([x, elevation - 0.036, z], [x, elevation, z], radius + 0.036, steel, k.steel, 8,
          radius + 0.036, true)
      }
      for (let x = a + 1.53; x < b - 0.5; x += 4.57) {
        g.rod([x - 0.057, y, z], [x + 0.057, y, z], radius + 0.013, 0x626457, k.steel,
          8, radius + 0.013, true)
        for (const q of sides) g.rod([x + 0.057 * q, y, z], [x + 0.069 * q, y, z],
          radius + 0.021, bronze, k.steel, 9, radius + 0.021, true)
      }
    }
    for (let x = a + 0.613; x < b - 0.42; x += 2.25) {
      g.box(x, y - 0.093, setback, 0.044, 0.031, 0.542, steel, k.steel, 47)
      for (const t of sides) {
        const z = setback + 0.244 * t
        g.rod([x, y - 0.124, z], [x, elevation, z], 0.008, 0x565851, k.steel, 5)
        g.box(x, elevation - 0.014, z, 0.068, 0.028, 0.046, steel, k.steel, 47)
        g.box(x, y - 0.107, z, 0.025, 0.027, 0.025, bronze, k.steel, 47)
      }
      g.box(x, y - 0.06, setback + 0.114, 0.043, 0.036, 0.092, 0x4e5147, k.steel)
    }
  })
}

const openings: Record<string, [number, number]> = { prom: [-18, -9], phone: [-34.8, 1.2] }
const ventilation: Record<string, [number[], number]> = {
  prom: [[-24, -13.2, -2.4, 8.4, 19.2], -10.8],
  northWalk: [[-21.6, -9.6, 2.4, 14.4], -24],
  phone: [[-39.6, -28.8], 3.6], store: [[9.6, 14.4, 21.6], 7.8],
  arcade: [[-25.2, -14.4], -36], books: [[-8.4, 1.2], -36], electro: [[6, 13.2, 20.4], -36],
  lab: [[-24], -19.2], optics: [[-15.6], -19.2], gifts: [[-7.2], -19.2], disc: [[2.4], -19.2],
  watch: [[14.4], -21.6],
}

export function ceiling(g: Joinery, r: Room) {
  if (r.id === 'foam' || r.id === 'east') return
  const stock = service.has(r.id)
  const grid = (x0: number, x1: number, z0: number, z1: number) =>
    field(g, x0, x1, z0, z1, r.h, stock ? 0xaba797 : 0xc8c5b4, stock ? k.cement : k.ceiling, 7, true)
  const gap = openings[r.id]
  if (gap) {
    const [x, z] = gap
    grid(r.l, x - 0.6, r.t, r.b)
    grid(x + 0.6, r.right, r.t, r.b)
    grid(x - 0.6, x + 0.6, r.t, z - 0.3)
    grid(x - 0.6, x + 0.6, z + 0.3, r.b)
    g.detail(5, () => opened(g, x, r.h, z))
  } else grid(r.l, r.right, r.t, r.b)
  if (stock) {
    const horizontal = r.w > r.d
    g.place(r.x, 0, r.z, horizontal ? 0 : Math.PI / 2, () =>
      pipes(g, horizontal ? r.w : r.d, r.h, -Math.min(r.w, r.d) / 2 + 0.593))
    return
  }
  g.detail(4, () => {
    const bank = ventilation[r.id]
    if (bank) bank[0].forEach((x, i) => vent(g, x, r.h, bank[1], (i + r.id.length) % 2 === 0))
    // Continuous main tee sits proud of the finer joints in the tiles.
    for (let x = Math.ceil((r.l - 0.4) / 2.4) * 2.4 + 0.6; x < r.right - 0.2; x += 2.4)
      g.box(x, r.h - 0.009, r.z, 0.022, 0.018, r.d - 0.2, 0xaca99a, k.enamel, 44)
  })
}
