import { type Joinery, k } from '../../../galleria/kit.ts'
import { type Survey, type Rect, obstacle } from '../../shared/space.ts'
import { byId, type Room } from '../plan.ts'

// Common finishes and sections. Room coordinates always describe masonry
// centrelines. Finish dimensions never enter the survey as a scale factor.
export const steel = 0x827e73, bronze = 0x8c7046, brass = 0xb79e67, dark = 0x373a36
export const ivory = 0xd1cbbc, teal = 0x435e59, rubber = 0x302f2b
export const sides = [-1, 1] as const
export const service = new Set(['phoneLink', 'courtLink', 'alley', 'stockRun'])

// Convert an axis-aligned part inside a Joinery place() into a floor-local
// collision record. All architectural transforms are multiples of 90°.
export function solid(g: Joinery, s: Survey, id: string, x: number, z: number, w: number, d: number,
                      bottom: number, top: number, transparent = false) {
  const [u, y, v] = g.here(x, bottom, z)
  const [a,, b] = g.vector([w, 0, d])
  const block = obstacle(id, u, v, Math.abs(a), Math.abs(b), y + top - bottom, y)
  if (transparent) block.transparent = true
  s.block(block)
}

// The near edge of each stair well is the head of its descent, not the
// nominal door of the room below. No quad, contact sheet or support spans it.
export const wells: Record<string, Rect> = {
  phone: { x0: -38.35, x1: -30.50, z0: 0.20, z1: 2.40 },
  store: { x0: 13.45, x1: 16.65, z0: -4.70, z1: 0.90 },
}

function paving(id: string) {
  if (id === 'foam' || id === 'east' || id === 'phone') return [0xc1bdb1, k.floor]
  if (id === 'prom' || id === 'northWalk') return [0xb4b1a5, k.terrazzo]
  if (service.has(id)) return [0x969489, k.cement]
  if (id === 'arcade' || id === 'books' || id === 'disc') return [id === 'arcade' ? 0x57484a : 0x706359, k.carpet]
  return [0xbcb6a6, k.tile]
}

// Roll packs charts into rows of a common height. A separate 480-pixel
// row for a single atrium plane would discard nearly two million texels.
// Slice only the short axis and quantise the sample interval. Neighbouring
// strips retain identical world-space edge coordinates and material phase.
export function field(g: Joinery, x0: number, x1: number, z0: number, z1: number, y: number,
                      color: number, kind: number, density: number, down = false) {
  const vertical = x1 - x0 < z1 - z0
  const short = vertical ? x1 - x0 : z1 - z0
  const n = Math.max(1, Math.ceil(short * density / 48))
  const pitch = short / n
  const intervals = Math.max(1, Math.round((pitch * density + 1) / 5) * 5 - 1)
  g.detail(intervals / pitch, () => {
    for (let i = 0; i < n; i++) {
      if (vertical) g.flat(x0 + i * pitch, x0 + (i + 1) * pitch, z0, z1, y, color, kind, down)
      else g.flat(x0, x1, z0 + i * pitch, z0 + (i + 1) * pitch, y, color, kind, down)
    }
  })
}

export function plate(g: Joinery, s: Survey, r: Room) {
  const cut = wells[r.id], [finish, material] = paving(r.id)
  const part = (x0: number, x1: number, z0: number, z1: number) => {
    field(g, x0, x1, z0, z1, 0, finish, material, r.id === 'foam' ? 17 : 13)
    s.support({ id: r.id, x0, x1, z0, z1, y: 0 })
    if (cut) {
      // This exposed section is visible from the opposite staircase.
      field(g, x0, x1, z0, z1, -0.77, 0xaaa697, k.cement, 6, true)
      s.block({ id: r.id + ':soffit', x0, x1, z0, z1, bottom: -0.77, top: -0.04 })
    }
  }
  if (cut) {
    const { x0, x1, z0, z1 } = cut
    part(r.l, x0, r.t, r.b)
    part(x1, r.right, r.t, r.b)
    part(x0, x1, r.t, z0)
    part(x0, x1, z1, r.b)
    const rim = (x: number, z: number, w: number, yaw: number) => {
      g.place(x, 0, z, yaw, () => {
        const lap = yaw === 0 || yaw === Math.PI ? 0.002 : 0
        g.front(0, -0.385, 0, w, 0.77, 0xb2ac99, k.stone)
        g.box(0, -0.069, 0.005, w, 0.131 + lap, 0.01, steel, k.stainless, 61)
        g.front(0, -0.162, 0.0015, w, 0.019, bronze, k.brass)
        g.box(0, -0.739, 0.008, w, 0.062 + lap, 0.016, dark, k.steel, 61)
      })
    }
    rim(x0, (z0 + z1) / 2, z1 - z0, Math.PI / 2)
    rim(x1, (z0 + z1) / 2, z1 - z0, -Math.PI / 2)
    rim((x0 + x1) / 2, z0, x1 - x0, 0)
    rim((x0 + x1) / 2, z1, x1 - x0, Math.PI)
  } else part(r.l, r.right, r.t, r.b)

  if (r.id === 'foam') {
    // Keep the double inlaid octagon flush with the field tile. The insert
    // radii refer to the vertices, not the apothems of the fountain.
    g.place(r.x, 0, r.z, 0, () => {
      for (const radius of [4.14, 4.56]) {
        const half = radius < 4.3 ? 0.032 : 0.08
        const inner = radius * Math.cos(Math.PI / 8) - half, outer = inner + half * 2
        const a = inner * Math.tan(Math.PI / 8), b = outer * Math.tan(Math.PI / 8)
        for (let i = 0; i < 8; i++) g.place(0, 0.002, 0, (i + 0.5) * Math.PI / 4, () => {
          g.panel([-b, 0, outer], [b, 0, outer], [a, 0, inner], [-a, 0, inner],
            radius < 4.3 ? brass : 0x59716c, radius < 4.3 ? k.brass : k.stone)
        })
      }
      for (const offset of [0, 0.20]) {
        const x = 13.45 + offset, z = 9.36 + offset
        for (const t of sides) {
          const c = offset ? 0x5e716d : brass, m = offset ? k.stone : k.brass
          g.flat(x * t - 0.035, x * t + 0.035, -z - 0.035, z + 0.035, 0.002, c, m)
          g.flat(-x + 0.035, x - 0.035, z * t - 0.035, z * t + 0.035, 0.002, c, m)
        }
      }
      for (const a of sides) for (const b of sides)
        g.place(13.55 * a, 0.004, 9.46 * b, Math.PI / 4, () => {
          g.flat(-0.335, 0.335, -0.335, 0.335, 0, 0x555b53, k.stone)
          g.flat(-0.24, 0.24, -0.24, 0.24, 0.001, 0xab9267, k.stone)
          g.flat(-0.205, 0.205, -0.205, 0.205, 0.002, 0x677971, k.stone)
        })
    })
  } else if (r.id === 'prom' || r.id === 'northWalk') {
    for (const t of sides) {
      const z = r.z + t * (r.d / 2 - 0.527)
      g.flat(r.l, r.right, z - 0.038, z + 0.038, 0.002, bronze, k.brass)
      g.flat(r.l, r.right, z - t * 0.082 - 0.017, z - t * 0.082 + 0.017, 0.002, 0x40645c, k.stone)
    }
  }
}

function squarePier(g: Joinery, s: Survey, r: Room, x: number, z: number, width: number) {
  g.place(r.x + x, 0, r.z + z, 0, () => {
    const h = r.h
    solid(g, s, r.id + ':pier', 0, 0, width + 0.09, width + 0.09, 0, h)
    g.box(0, h / 2, 0, width, h, width, ivory, k.pier, 15)
    g.box(0, 0.137, 0, width + 0.09, 0.274, width + 0.09, 0x78796c, k.stone, 31)
    g.box(0, 0.291, 0, width + 0.085, 0.034, width + 0.085, bronze, k.brass, 31)
    g.box(0, h - 0.105, 0, width + 0.33, 0.21, width + 0.33, 0xb6b1a5, k.enamel, 47)
    g.box(0, h - 0.242, 0, width + 0.132, 0.064, width + 0.132, steel, k.steel, 47)
    for (const a of sides) for (const b of sides)
      g.box(a * (width / 2 - 0.009), 2.417, b * (width / 2 - 0.009), 0.027, 4.218, 0.027, 0x978664, k.brass, 15)
  })
}

export function columns(g: Joinery, s: Survey, r: Room) {
  if (r.id === 'phone') for (const t of sides) squarePier(g, s, r, t * 4.21, -11.8, 0.58)
  if (r.id === 'store' || r.id === 'east') {
    const east = r.id === 'east'
    for (const u of sides) for (const v of sides) for (const z of east ? [5.44, 10.39] : [6.71, 12.02])
      squarePier(g, s, r, u * (east ? 5.57 : 6.34), z * v, east ? 0.59 : 0.445)
  }
}

export function drum(g: Joinery, s: Survey, x: number, z: number) {
  const { x: cx, z: cz } = byId.foam
  const radius = 0.458
  s.block({ ...obstacle('foam:pier', cx + x, cz + z, 2 * radius, 2 * radius, 5.05), radius })
  g.place(cx + x, 0, cz + z, 0, () => {
    g.lathe(0, 0, [[0, radius], [0.119, radius], [0.131, 0.448], [0.131, 0.427], [0.275, 0.427],
      [0.298, 0.415], [0.298, 0.376]], 0x78766b, k.stainless, 16)
    g.lathe(0, 0, [[0.298, 0.4], [0.315, 0.4], [0.315, 0.38]], bronze, k.brass, 16)
    const shaft = Array.from({ length: 11 }, (_, i) => [0.315 + 0.4375 * i, 0.38])
    g.lathe(0, 0, [...shaft, [4.83, 0.51], [4.93, 0.51]], 0xcac8bb, k.pier, 20)
    g.lathe(0, 0, [[4.916, 0.51], [4.916, 0.528], [4.948, 0.528]], 0x767467, k.steel, 16)
    g.box(0, 4.999, 0, 1.24, 0.102, 1.24, ivory, k.enamel, 47)
  })
}
