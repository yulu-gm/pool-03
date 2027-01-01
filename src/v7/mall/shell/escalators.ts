import { type Joinery, type V, k } from '../../../galleria/kit.ts'
import { handrail } from '../../../galleria/structure.ts'
import { type Survey, rect } from '../../shared/space.ts'
import { paths } from '../plan.ts'
import { brass, bronze, dark, rubber, sides, solid, steel, wells } from './fabric.ts'

// Both pairs are stopped. The comb, tread array, supporting truss, smooth
// walking slope and clearance below derive from the same pair of landings.
type Pair = ReturnType<typeof dimensions>
function dimensions(tag: 'K' | 'N') {
  const court = tag === 'K', path = paths[tag]
  const [x, low, start] = path[1], [, high, end] = path[2]
  const span = court ? 1.554 : 1.272, plate = court ? 0.246 : 0.15
  const centre = x + (court ? 1 : -1) * span / 2
  const run = Math.abs(end - start), rise = high - low
  return { tag, court, low, high, start, end, run, rise, span, plate, centre,
    steps: court ? 29 : 24, slope: rise / run, newel: court ? 0.619 : 0.442,
    radius: court ? 0.315 : 0.229, height: court ? 1.005 : 0.96 }
}

function tread(g: Joinery, q: Pair, cx: number) {
  const { run, rise, steps, span, plate, court } = q
  const width = span - plate, depth = run / steps, h = rise / steps
  const a = cx - width / 2, b = cx + width / 2
  for (let i = 0; i < steps; i++) {
    const z = i * depth, y = h * (i + 1)
    g.flat(a, b, z, z + depth, y, i % 13 === 9 ? 0x898a7d : 0x72756d, k.ribbed)
    g.wall(cx, y - h / 2, z, width, h, Math.PI, 0x54564f, k.ribbed)
    g.box(cx, y - 0.003, z + 0.019, width - 0.013, 0.018, 0.043, 0xae8745, k.steel, 31)
    g.flat(a + 0.021, b - 0.021, z + 0.011, z + 0.024, y + 0.007, 0x735d38, k.ribbed)
    for (const t of sides) {
      const x = cx + t * (width / 2 - 0.018)
      g.flat(x - 0.014, x + 0.014, z + 0.049, z + depth - 0.009, y + 0.002, 0xb39254, k.enamel)
    }
  }
  for (const t of sides) {
    const top = t > 0, z = top ? run : 0, y = top ? rise : 0
    const apron = court ? top ? 1.38 : 1.302 : 0.91
    const mid = z + t * apron * 0.5
    g.box(cx, y + 0.01, mid, width - 0.006, 0.02, apron, 0x77796d, k.steel, 31)
    g.flat(a + 0.027, b - 0.027, mid - apron / 2 + 0.052, mid + apron / 2 - 0.052,
      y + 0.021, 0x949388, k.comb)
    g.box(cx, y + 0.026, z + t * 0.046, width - 0.023, 0.011, 0.089, 0xb68e49, k.comb, 31)
    for (const sign of sides) {
      const x = cx + sign * (width * 0.5 - 0.078)
      for (const at of [0.081, 0.5, 0.92]) {
        const v = z + t * at * apron
        g.flat(x - 0.012, x + 0.012, v - 0.012, v + 0.012, y + 0.033, dark, k.steel)
      }
    }
  }
}

function chassis(g: Joinery, s: Survey, q: Pair) {
  const { span, plate, steps, run, rise, slope, tag } = q
  const w = span + plate / 2, pitch = run / steps, h = rise / steps
  for (let i = 0; i < steps; i++) {
    const z = (i + 0.5) * pitch, y = (i + 0.5) * h
    // A conservative envelope under the sloping truss, separate from its
    // support. The upper run leaves the ground-floor escape aisle open.
    solid(g, s, tag + ':truss', 0, z, 2 * w, pitch, y - 0.591, y - 0.208)
    for (const x of [-span, 0, span])
      solid(g, s, tag + ':skirt', x, z, plate, pitch, y - 0.53, y + 0.348)
  }
  const nose = 0.50 / slope
  g.panel([-w, 0, nose], [w, 0, nose], [w, rise - 0.5, run], [-w, rise - 0.5, run], 0x8c8d80, k.enamel)
  g.wall(0, rise - 0.615, run - 0.003, 2 * w, 0.23, Math.PI, 0x62675d, k.steel)
  for (let j = 1; j < 10; j++) {
    const z = nose + (run - nose) * j / 10
    g.box(0, slope * z - 0.506, z, w * 2, 0.033, 0.033, 0x6c6c62, k.stainless, 47)
  }
  for (const x of [-w + 0.118, 0, w - 0.118]) {
    g.rod([x, -0.02, nose], [x, rise - 0.52, run], 0.035, 0x505149, k.steel, 5)
  }
}

function belt(g: Joinery, s: Survey, q: Pair, x: number) {
  const { span, plate, slope, rise, run, height, radius, newel, tag } = q
  const half = plate / 2, count = Math.ceil(run / 1.172)
  const track: V[] = []
  for (let i = 0; i <= 14; i++) {
    const phi = Math.PI * (1 - i / 14)
    track.push([x, height - radius + radius * Math.cos(phi), -newel - radius * Math.sin(phi)])
  }
  track.push([x, height, -0.183], [x, height + 0.028, 0])
  for (let i = 0; i <= count; i++) {
    const f = i / count, z = 0.155 + (run - 0.31) * f
    track.push([x, height + slope * z, z])
  }
  track.push([x, rise + height - 0.028, run], [x, rise + height, run + 0.183])
  for (let i = 0; i <= 14; i++) {
    const phi = Math.PI * i / 14
    track.push([x, rise + height - radius + radius * Math.cos(phi), run + newel + radius * Math.sin(phi)])
  }
  handrail(g, track, true)
  const skirt = (side: number, a: number, b: number, color: number, material: number, offset = half) => {
    const u = x + side * offset
    const face = (z: number, h: number): V => [u, h + z * slope, z]
    if (side > 0) g.panel(face(0, a), face(0, b), face(run, b), face(run, a), color, material)
    else g.panel(face(run, a), face(run, b), face(0, b), face(0, a), color, material)
  }
  for (const t of sides) {
    skirt(t, -0.5, 0.312, 0x85887d, k.stainless)
    skirt(t, 0.216, 0.269, dark, k.steel, half + 0.003)
    skirt(t, 0.279, 0.295, brass, k.brass, half + 0.003)
  }
  const plane = (y: number, width: number, color: number) => g.panel(
    [-width + x, y + rise, run], [width + x, y + rise, run], [width + x, y, 0], [-width + x, y, 0], color, k.steel)
  plane(0.312, half, 0xaaa999)
  plane(0.326, 0.024, 0x464746)
  for (let i = 0; i < count; i++) {
    const a = i / count * run, b = (i + 1) / count * run
    const face = (z: number, h: number): V => [x, z * slope + h, z]
    g.panel(face(a, 0.322), face(a, height - 0.012), face(b, height - 0.012), face(b, 0.322), 0x93b2af, k.glass)
    solid(g, s, tag + ':rail', x, (a + b) / 2, 0.081, b - a, a * slope + 0.31, b * slope + height + 0.042, true)
    for (const d of sides) {
      const z = a + 0.097, h = z * slope
      g.box(x + d * 0.016, h + 0.369, z, 0.019, 0.121, 0.087, 0x9d9887, k.stainless)
    }
    if (i) g.box(x, a * slope + (height + 0.3) / 2, a, 0.018, height - 0.316, 0.019, 0x768481, k.enamel, 15)
  }
  for (const t of sides) {
    const z = t < 0 ? 0 : run, y = t < 0 ? 0 : rise, depth = newel + radius
    solid(g, s, tag + ':newel', x, z + t * depth / 2, plate, depth, y, y + height + 0.042)
    g.box(x, y + 0.151, z + t * newel / 2, plate, 0.302, newel, 0x76786f, k.stainless, 31)
    g.box(x, y + 0.314, z + t * newel / 2, plate + 0.017, 0.024, newel + 0.009, 0xb7b3a8, k.steel)
    g.box(x, y + (height - radius) / 2, z + t * (newel - 0.042), 0.094, height - radius, 0.086, steel, k.stainless)
    g.panel([x, y + 0.311, z], [x, y + height - 0.013, z],
      [x, y + height - 0.013, z + t * newel], [x, y + 0.311, z + t * newel], 0x96b4b0, k.glass)
    for (let i = 0; i < 12; i++) {
      const bend = (j: number): V => {
        const phi = Math.PI * j / 12
        return [x, y + height - radius + radius * Math.cos(phi), z + t * (newel + radius * Math.sin(phi))]
      }
      const at: V = [x, y + height - radius, z + t * newel]
      g.panel(at, bend(i), bend(i + 1), bend(i + 1), 0x96b4b0, k.glass)
    }
    if (Math.abs(x) === span) {
      // Exposed red emergency stop and a steel ingress guard. Their
      // orientation follows the newel rather than the floor's world axis.
      g.place(x, y, z + t * newel, t > 0 ? 0 : Math.PI, () => {
        g.box(0, 0.169, 0.008, 0.133, 0.237, 0.026, 0x555650, k.enamel)
        g.box(0, 0.218, 0.023, 0.099, 0.104, 0.015, 0xafa25c, k.enamel, 61)
        g.rod([0, 0.218, 0.027], [0, 0.218, 0.067], 0.028, 0xad3122, k.enamel, 10, 0.039, true)
        g.box(0, 0.099, 0.022, 0.094, 0.03, 0.011, dark, k.rubber)
        g.box(0, height - 2 * radius, -0.031, 0.122, 0.088, 0.091, rubber, k.rubber)
      })
    }
  }
}

export function* escalators(g: Joinery, s: Survey): Generator<void> {
  for (const tag of ['K', 'N'] as const) {
    const q = dimensions(tag)
    const { centre, start, end, high, low, court, slope, run, span, plate } = q
    s.support({ id: tag + ':belt', tag, ...rect(centre, (start + end) / 2, span * 2 + plate, run),
      y: court ? low : high, dz: court ? slope : -slope })
    g.group('flight:' + tag)
    if (!court) {
      // Hand-off is beyond the returning belt, inside the lower room.
      // Its permanent deck belongs to M−1, not the opening above it.
      const apron = paths.N[0][2] - start
      s.support({ id: 'N:landing', tag, ...rect(centre, start + apron / 2, 3.2, apron), y: low })
      const cut = wells.store, wall = start - 5.55
      for (const t of sides)
        g.wall(centre + t * 1.6, (low - 0.77) / 2, (wall + cut.z0) / 2,
          wall - cut.z0, -0.77 - low, -t * Math.PI / 2, 0x978e7c, k.cement)
      g.front(centre, (low - 0.77) / 2, cut.z0, 3.2, -0.77 - low, 0x938f80, k.cement)
    }
    const at = (fn: () => void) => g.place(centre, low, start, court ? 0 : Math.PI, fn)
    at(() => {
      for (const t of sides) tread(g, q, t * span / 2)
      chassis(g, s, q)
    })
    yield
    for (const x of [-span, 0, span]) {
      at(() => g.detail(6, () => belt(g, s, q, x)))
      yield
    }
  }
}
