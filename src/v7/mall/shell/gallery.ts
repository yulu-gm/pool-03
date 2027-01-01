import { type Joinery, k } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { byId, paths } from '../plan.ts'
import { brass, bronze, dark, drum, field, ivory, sides, solid, steel, wells } from './fabric.ts'
import { galleryHeight as level } from './marquees.ts'

// Rail coordinates refer to the finished deck. Shared corners carry one
// post, including the re-entrant corners at the heads of the two belts.
function railings(g: Joinery, s: Survey) {
  const posts = new Set<string>()
  return (x: number, z: number, u: number, v: number, y: number, fascia = false) => {
    const length = Math.hypot(u - x, v - z), bays = Math.ceil(length / 1.51)
    g.place(x, y, z, -Math.atan2(v - z, u - x), () => {
      const mid = length / 2, lap = x === u ? 0.003 : 0
      solid(g, s, 'balustrade', mid, 0, length + 0.054, 0.096, 0, 1.107, true)
      g.detail(5, () => {
        if (fascia) {
          // Backed panels, drip edge and recessed bronze joint over the
          // structural edge beam. Joints run from post to post.
          // Keep the shadow of each drip edge tight to the 722 mm panel.
          // The rest of the railing uses the coarser hardware density.
          g.detail(22, () =>
            g.box(mid, -0.387, 0, length, 0.722, 0.104, 0xbab6a4, k.fascia, 15))
          g.box(mid, -0.043, 0, length, 0.094 + lap, 0.128, 0x726e63, k.stainless, 51)
          g.box(mid, -0.159, 0, length, 0.021 + lap, 0.114, 0x8e7554, k.brass, 51)
          g.box(mid, -0.73, 0, length, 0.046 + lap, 0.132, dark, k.steel, 51)
          for (let j = 1; j < bays; j++)
            g.box(j * length / bays, -0.397, 0, 0.009, 0.624, 0.108, 0x696659, k.enamel, 3)
        } else {
          g.box(mid, -0.051, 0, length - 0.01, 0.117 + lap, 0.119, 0x797366, k.stainless, 31)
        }
        for (let i = 0; i <= bays; i++) {
          const a = length * i / bays
          const key = g.here(a, 0, 0).map(q => q.toFixed(4)).join('/')
          if (!posts.has(key)) {
            posts.add(key)
            g.box(a, 0.023, 0, 0.133, 0.046, 0.136, steel, k.steel, 31)
            g.box(a, 0.549, 0, 0.06, 1.014, 0.06, 0x5f645e, k.stainless, 15)
            g.box(a, 1.048, 0, 0.086, 0.032, 0.077, bronze, k.steel, 47)
            for (const t of sides) {
              const q = a + t * 0.045
              g.flat(q - 0.008, q + 0.008, 0.037 * t - 0.008, 0.037 * t + 0.008, 0.047, dark, k.steel)
            }
          }
          if (i === bays) continue
          const bay = length / bays, center = a + bay / 2
          if (fascia) {
            // The laminated edge sits in the bottom shoe. It terminates
            // below the handrail and is clipped at both ends.
            g.front(center, 0.537, 0, bay - 0.093, 0.771, 0x91b8b5, k.glass)
            g.box(center, 0.925, 0, bay - 0.092, 0.009, 0.013, 0x70847b, k.enamel, 19)
            for (const t of sides)
              g.box(center + t * (bay / 2 - 0.054), 0.824, 0, 0.061, 0.051, 0.038, steel, k.steel)
          } else {
            for (const h of [0.44, 0.736])
              g.rod([a + 0.029, h, 0], [a + bay - 0.029, h, 0], 0.021, steel, k.stainless, 7)
          }
        }
        g.box(mid, 0.132, 0, length, 0.054 + lap, 0.049, 0x71736a, k.steel, 51)
        g.rod([0, 1.083, 0], [length, 1.083, 0], 0.042, 0x999688, k.stainless, 12, 0.042, true)
      })
    })
  }
}

export function rims(g: Joinery, s: Survey) {
  const rail = railings(g, s)
  const m = wells.phone, n = wells.store
  for (const z of [m.z0 - 0.057, m.z1 + 0.057]) rail(m.x0, z, m.x1 + 0.06, z, 0)
  rail(m.x1 + 0.06, m.z0 - 0.057, m.x1 + 0.06, m.z1 + 0.057, 0)
  for (const x of [n.x0 - 0.03, n.x1 + 0.03]) rail(x, n.z0, x, n.z1 + 0.03, 0)
  rail(n.x0 - 0.03, n.z1 + 0.03, n.x1 + 0.03, n.z1 + 0.03, 0)
  for (const d of [0.14, 0.262])
    g.flat(m.x0 - d - 0.023, m.x0 - d + 0.023, m.z0 + 0.06, m.z1 - 0.06, 0.003, d < 0.2 ? bronze : dark, k.steel)
}

function supports(g: Joinery, s: Survey, x: number, z: number, top: boolean) {
  drum(g, s, x, z)
  if (!top) return
  g.place(x + byId.foam.x, level, z + byId.foam.z, 0, () => {
    solid(g, s, 'foam:post', 0, 0, 0.497, 0.497, 0, 3.9)
    g.box(0, 1.95, 0, 0.46, 3.9, 0.46, 0xc3bfae, k.pier, 15)
    g.box(0, 0.108, 0, 0.496, 0.216, 0.496, steel, k.stainless, 31)
    g.box(0, 0.236, 0, 0.485, 0.04, 0.485, bronze, k.brass, 31)
    g.box(0, 3.843, 0, 0.75, 0.114, 0.75, ivory, k.enamel, 47)
    g.box(0, 3.763, 0, 0.57, 0.046, 0.57, 0x777367, k.steel, 47)
  })
}

// The south wall is unbroken in the survey. Jointed panels and a recessed
// return grille continue behind the lower colonnade without adding a door.
function south(g: Joinery) {
  const { x, b, w } = byId.foam
  g.place(x, 0, b - 0.151, Math.PI, () => {
    const width = w - 0.32, pitch = width / 15
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i) <= 3) continue // central tile mural and brass clock
      const u = pitch * i
      g.box(u, 2.492, 0.012, pitch, 4.696, 0.025, 0x786f5f, k.stone, 1)
      g.box(u, 1.254, 0.046, pitch - 0.015, 2.211, 0.054, i % 3 ? 0xa6a293 : 0xb1ab9b, k.stone, 29)
      g.box(u, 3.868, 0.043, pitch - 0.015, 1.918, 0.054, i % 4 ? 0xc7c1ab : 0xc9c6b9, k.stone, 45)
      g.box(u, 2.635, 0.042, pitch - 0.052, 0.464, 0.035, dark, k.steel, 1)
      for (let j = 0; j < 7; j++)
        g.box(u, 2.444 + j * 0.064, 0.084, pitch - 0.056, 0.031, 0.061, 0x696b60, k.enamel, 49)
      for (const t of sides)
        g.box(u + t * (pitch / 2 - 0.022), 2.636, 0.068, 0.031, 0.53, 0.101, 0x7d7463, k.steel, 13)
    }
    for (const h of [0.154, 2.376, 2.888]) for (const t of sides)
      g.box(t * 5.5 * pitch, h, 0.079, 4 * pitch, 0.029, 0.119, brass, k.brass, 49)
  })
}

// The three-sided gallery is part of M1 because it is always visible
// from the court. Only the aperture at the northern threshold touches M2.
export function* gallery(g: Joinery, s: Survey): Generator<void> {
  const { x, z } = byId.foam
  const inn = 14.48, edge = 10.7, end = 17.3, side = 13.8
  const outer = -11.35, inner = -8.7, head = paths.K[2][2] - z
  const rail = railings(g, s)
  const rim = (a: number, c: number, b: number, d: number) => rail(x + a, z + c, x + b, z + d, level, true)
  const slab = (a: number, b: number, c: number, d: number) => {
    const deck = { id: 'gallery', x0: a + x, x1: b + x, z0: c + z, z1: d + z }
    s.support({ ...deck, y: level, tag: 'K' })
    // The upper landing is flush with the top of the belts. Leave the
    // narrow eased nosing free so a 31 cm radius foot can roll over it.
    s.block({ ...deck, bottom: level - 0.75, top: level - 0.034 })
    field(g, a + x, b + x, c + z, d + z, level, 0xb8b4a3, k.floor, 12)
    field(g, a + x, b + x, c + z, d + z, level - 0.75, 0xb7b4a6, k.render, 9, true)
  }
  slab(-end, end, -side, -edge)
  slab(-end, end, edge, side)
  slab(-end, -inn, -edge, edge)
  slab(inn, end, -edge, -7.5)
  slab(inn, end, 7.5, edge)
  slab(outer, inner, -edge, edge)
  slab(inner, -5.1, head, edge)
  const kDoor = byId.foam.doors.find(d => d.tag === 'K')!
  slab(kDoor.x - x - 1.21, kDoor.x - x + 1.21, kDoor.z - z, -side)

  // Close the 100 mm wall return behind the bays and the south guard.
  g.place(x, level, z, 0, () => {
    for (const t of sides) {
      g.box(0, -0.368, t * (side + 0.057), 2 * end, 0.732, 0.114, steel, k.steel, 51)
      g.box(t * (end + 0.056), -0.368, 0, 0.112, 0.732, 2 * side, steel, k.steel, 60)
      g.box(0, -0.684, t * 11.22, 2 * end, 0.166, 1.013, 0xb1ad9e, k.render, 35)
    }
    for (const u of [outer + 0.14, inner - 0.14]) {
      g.box(u, -0.687, 0, 0.205, 0.224, edge * 2 - 0.034, 0x535851, k.steel, 47)
      g.box(u, -0.786, 0, 0.264, 0.034, edge * 2 - 0.022, 0x75786d, k.steel, 47)
      g.flat(u - 0.028, u + 0.028, -edge, edge, 0.004, bronze, k.brass)
    }
    for (let j = -4; j <= 4; j++)
      g.box((outer + inner) / 2, -0.748, j * 2.38, inner - outer - 0.366, 0.099, 0.055, 0x6b6c60, k.steel, 35)
    for (const t of sides)
      g.flat(outer + 0.045, inner - 0.045, t * (edge - 0.04) - 0.015,
        t * (edge - 0.04) + 0.015, 0.006, steel, k.stainless)
  })
  yield
  for (const t of sides) {
    rim(-inn, t * edge, outer, t * edge)
    rim(t < 0 ? inner : -5.1, t * edge, inn, t * edge)
    rim(inn, t * 7.5, inn, t * edge)
    rim(inn, t * 7.5, end, t * 7.5)
    yield
  }
  rim(-inn, -edge, -inn, edge)
  rim(outer, -edge, outer, edge)
  rim(inner, -edge, inner, head)
  rim(-5.1, head, -5.1, edge)
  yield
  rail(x - end, z + side, x + end, z + side, level)
  for (const t of sides) rail(x + end, z + t * 7.5, x + end, z + t * side, level)
  yield
  for (const t of sides) {
    for (const u of [-14.99, -9.69, -3.54, 3.54, 9.69, 14.99]) {
      supports(g, s, u, t * 11.22, Math.abs(u) !== 9.69)
      if (Math.abs(u) === 3.54 || u === 14.99) yield
    }
    for (const v of sides) supports(g, s, v * 14.99, t * 8, true)
    supports(g, s, -14.99, t * 3.45, false)
    yield
  }
  g.detail(6, () => south(g))
  yield
}
