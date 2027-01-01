import { Joinery, PI, sin, cos, k, type V } from './kit.ts'
import { EDGE, UP, VOID, roofHeight } from './plan.ts'

// Survey line at the handrail. The two short returns terminate flush with
// the stair and escalator throats. On the other corners the slab is cast
// out into the void. A common section keeps the grout and all the reveals
// continuous as the skirting rounds a corner.
type Station = { x: number; z: number; nx: number; nz: number; extend: number }
type Run = { a: Station; b: Station; start: number; end: number; first: boolean; last: boolean }
type Section = [y: number, offset: number, colour?: number, finish?: number]
const enamel = 0xbfc1b9,
  oxide = 0x685d50,
  aluminium = 0x97958a,
  rubber = 0x282a28
const point = (s: Station, y: number, d: number): V => [s.x + s.nx * d, y, s.z + s.nz * d]

function circuit(x: number, z: number, r: number, open: boolean) {
  const corners = Array.from({ length: 4 }, (_, i) => {
    const east = i < 2 ? 1 : -1,
      south = i === 0 || i === 3 ? 1 : -1
    const R = !open || i % 2 ? r : i === 0 ? 0.531 : 0.406
    const n = R < 1 ? 6 : 12
    return Array.from({ length: n + 1 }, (_, j): Station => {
      const theta = (i + j / n) * PI * 0.5,
        nx = sin(theta),
        nz = cos(theta)
      return { x: east * (x - R) + R * nx, z: south * (z - R) + R * nz, nx, nz, extend: R }
    })
  })
  let distance = 0
  const runs: Run[] = []
  const add = (a: Station, b: Station, first = false, last = false) => {
    const start = distance
    distance += Math.hypot(a.x - b.x, a.z - b.z)
    runs.push({ a, b, start, end: distance, first, last })
  }
  for (let i = 0; i < 4; i++) {
    const arc = corners[i]
    for (let j = 1; j < arc.length; j++) add(arc[j - 1], arc[j])
    const a = arc[arc.length - 1],
      b = corners[(i + 1) % 4][0]
    if (open && i % 2 === 0) {
      const lo = i === 0 ? 6.8 : -6.92,
        hi = i === 0 ? 3.6 : -3.48
      add(a, { ...a, z: lo }, false, true)
      distance += Math.abs(lo - hi)
      add({ ...b, z: hi }, b, true)
    } else add(a, b)
  }
  return runs
}

// These two failed panels have been taken down. Recess the carrier
// channels and the service lines into the opening, with full-depth
// reveals visible when the player looks up from the escalator.
function openBay(
  g: Joinery,
  a: Station,
  start: number,
  end: number,
  y: number,
  h: number,
  d: number,
  c: number,
) {
  const low = y < 6,
    target = low ? -9.523 : 8.328
  const from = Math.floor((start + (target - a.x) / a.nz) / 0.819) * 0.819
  const to = from + 0.819 * (low ? 1 : 2),
    half = (h - y) * 0.5
  const A = low ? 0 : half
  const at = (u: number, t: number): V => [a.x + (u - start) * a.nz, y + t, a.z + d * a.nz]
  const tile = (l: number, r: number, b: number, t: number) => {
    g.panel(at(r, b), at(l, b), at(l, t), at(r, t), c, k.fascia, undefined, [r, b, l, b, l, t, r, t])
  }
  tile(start, from, 0, h - y)
  tile(to, end, 0, h - y)
  if (low) tile(from, to, half, h - y)
  else tile(from, to, 0, half)
  const w = (to - from) * 0.5
  g.place(...at((from + to) * 0.5, A), a.nz < 0 ? 0 : PI, () => {
    g.front(0, half * 0.5, -0.061, w * 2, half, 0x514b43, k.enamel)
    g.flat(-w, w, -0.061, 0, 0, oxide, k.steel)
    g.flat(-w, w, -0.061, 0, half, 0xb6b29e, k.enamel, true)
    for (const s of [-1, 1]) {
      g.wall(s * w, half * 0.5, -0.03, 0.06, half, -s * PI * 0.5, oxide, k.steel)
      g.box(s * (w - 0.128), half * 0.5, -0.046, 0.048, half, 0.029, 0x938b7b, k.steel, 13)
      for (const z of [0.046, half - 0.046])
        g.rod(
          [s * (w - 0.128), z, -0.031],
          [s * (w - 0.128), z, -0.023],
          0.008,
          oxide,
          k.steel,
          7,
          0.009,
          true,
        )
    }
    for (const k1 of [0, 1]) {
      const q = half * 0.351 + k1 * 0.041
      g.rod([-w, q, -0.014], [w, q - 0.018, -0.014], 0.011, k1 ? 0x766952 : rubber, k.rubber, 7)
    }
    g.box(-w + 0.129, half * 0.717, -0.012, 0.123, 0.083, 0.039, 0x4d514b, k.steel)
    g.box(-w + 0.129, half * 0.717, 0.012, 0.114, 0.077, 0.015, oxide, k.enamel)
  })
}

function wrap(g: Joinery, runs: Run[], profile: Section[]) {
  for (const { a, b, start, end } of runs) {
    for (let i = 1; i < profile.length; i++) {
      const [y, d] = profile[i - 1],
        [h, w, c, m] = profile[i]
      if (
        m === k.fascia &&
        d < 0 &&
        end - start > 20 &&
        ((y < 6 && a.nz < 0) || (y > 10 && y < 13 && a.nz > 0))
      ) {
        openBay(g, a, start, end, y, h, d, c!)
        continue
      }
      g.panel(
        point(b, y, d),
        point(a, y, d),
        point(a, h, w),
        point(b, h, w),
        c!,
        m,
        undefined,
        m === k.fascia ? [end, 0, start, 0, start, h - y, end, h - y] : undefined,
      )
    }
  }
}

// Join a rounded opening to the four existing rectangular slabs without
// placing a second ceiling or floor over any of the four tangent lines.
function shelf(g: Joinery, runs: Run[], outerX: number, outerZ: number, y: number, d: number, down: boolean) {
  const outer = (s: Station): V => {
    const t = 1 / Math.max(Math.abs(s.nx), Math.abs(s.nz))
    return [
      s.x + s.nx * ((s.extend + outerX) * t - s.extend),
      y,
      s.z + s.nz * ((s.extend + outerZ) * t - s.extend),
    ]
  }
  for (const { a, b } of runs) {
    const A = outer(a),
      B = outer(b),
      I = point(a, y, d),
      J = point(b, y, d)
    const corner = Math.abs(a.nx - b.nx) + Math.abs(a.nz - b.nz) > 0.001
    if (!corner && Math.abs(I[0] - A[0]) + Math.abs(I[2] - A[2]) < 0.0001) continue
    const normal: V = [0, down ? -1 : 1, 0]
    const smoothing = corner ? [normal, normal, normal, normal] : undefined
    if (down) g.panel(I, J, B, A, 0xbfbdaf, k.ceiling, smoothing)
    else g.panel(A, B, J, I, 0xc6c6be, k.floor, smoothing)
  }
}

function guard(g: Joinery, runs: Run[], floor: number, tall: boolean) {
  const h = floor + 1.072
  // A broad flat on the crown is visible from above. The lower section
  // returns behind the packing channel, leaving a fine shadow line.
  wrap(g, runs, [
    [h - 0.046, 0.028],
    [h - 0.046, -0.028, oxide, k.steel],
    [h - 0.026, -0.041, aluminium, k.steel],
    [h + 0.016, -0.041, enamel, k.steel],
    [h + 0.036, -0.019, 0xededde, k.steel],
    [h + 0.036, 0.021, 0xe2ded1, k.steel],
    [h + 0.014, 0.041, 0xc5c5bc, k.steel],
    [h - 0.024, 0.041, aluminium, k.steel],
    [h - 0.046, 0.028, oxide, k.steel],
  ])
  const sill = floor + (tall ? 0.546 : 0.416)
  wrap(g, runs, [
    [sill, 0.021],
    [sill, -0.019, oxide, k.enamel],
    [sill + 0.032, -0.019, aluminium, k.enamel],
    [sill + 0.032, 0.021, enamel, k.steel],
    [sill, 0.021, aluminium, k.steel],
  ])
  let serial = 0
  for (const { a, b, start, end, first, last } of runs) {
    const angle = Math.atan2(a.z - b.z, b.x - a.x),
      L = end - start
    const curve = Math.abs(a.nx - b.nx) + Math.abs(a.nz - b.nz) > 0.001
    const count = Math.max(1, Math.ceil(L / 1.432))
    const pane = (h - 0.046 + sill + 0.032) / 2
    g.place(a.x, 0, a.z, angle, () => {
      for (let i = 0; i < count; i++) {
        const x = (L * i) / count
        const post = (u: number) => {
          g.box(u, (h + sill) * 0.5 - 0.022, 0, 0.044, h - sill - 0.015, 0.044, 0xadada3, k.steel, 15)
          g.box(u, sill - 0.029, 0, 0.078, 0.079, 0.076, aluminium, k.steel)
          g.box(u, h - 0.039, 0, 0.063, 0.029, 0.067, oxide, k.enamel)
        }
        if ((!curve || serial % 3 === 0 || first) && (!last || L > 0.153)) post(first && i === 0 ? 0.039 : x)
        if (i === count - 1 && last) post(L - 0.039)
        // Tinted safety glass is held in the bottom shoe. A few panes
        // have been removed and only the weathered rubber remains.
        if ((serial * 7 + 3) % 19 !== 1 && L > 0.15)
          g.front(
            x + (L / count) * 0.5,
            pane,
            0,
            L / count - (curve ? 0.002 : 0.049),
            h - 0.096 - sill,
            0x859998,
            k.glass,
          )
        serial++
      }
      for (const end of [0, 1]) {
        if (!(end ? last : first)) continue
        const u = end ? L : 0
        g.box(u, h - 0.005, 0, 0.009, 0.072, 0.077, oxide, k.steel)
        g.box(
          u,
          (floor + sill) * 0.5 - 0.341,
          -0.028,
          0.016,
          sill - floor + 0.674,
          0.174,
          aluminium,
          k.steel,
          12,
        )
      }
    })
  }
}

export const mezzanine = 11.133
export const loftX = 18.774,
  loftZ = 10.498
export function deck(g: Joinery, tall = false) {
  g.group(tall ? 'loft' : 'rail')
  const y = tall ? mezzanine : UP,
    x = tall ? 15.39 : VOID,
    z = tall ? 6.79 : EDGE
  const runs = circuit(x, z, tall ? 2.813 : 2.119, !tall)
  const foot = tall ? 10.45 : 4.67
  const base = tall ? 10.288 : 4.557,
    top = y + (tall ? 0.456 : 0.332)
  const edge = top + 0.052
  // Rolled aluminium hems protect the bottom of the cladding. A deep
  // drip channel separates it from the removable soffit tiles behind.
  g.detail(tall ? 9 : 14, () => {
    shelf(g, runs, VOID - x, EDGE - z, foot, -0.032, true)
    shelf(g, runs, tall ? loftX - x : 0, tall ? loftZ - z : 0, y, -0.033, false)
    wrap(g, runs, [
      [foot, -0.032],
      [base, -0.032, oxide, k.steel],
      [base, -0.143, rubber, k.rubber],
      [base + 0.039, -0.143, aluminium, k.steel],
      [base + 0.053, -0.112, oxide, k.steel],
      [top, -0.112, tall ? 0xd5d3cd : 0xd9d8cf, k.fascia],
      [top + 0.009, -0.124, oxide, k.steel],
      [edge, -0.124, aluminium, k.steel],
      [edge, 0.066, enamel, k.steel],
      [top, 0.066, aluminium, k.enamel],
      [top, 0.052, rubber, k.rubber],
      [y + 0.045, 0.052, 0xcac7bc, k.fascia],
      [y + 0.045, 0.066, oxide, k.steel],
      [y, 0.066, 0x7c7064, k.enamel],
    ])
  })
  g.detail(3, () => guard(g, runs, y, tall))
}

export const apertureX = 14.869,
  apertureZ = 6.269,
  weather = roofHeight
export function lantern(g: Joinery) {
  g.group('roof')
  const runs = circuit(apertureX, apertureZ, 3.044, false)
  g.detail(5, () => {
    shelf(g, runs, loftX - apertureX, loftZ - apertureZ, 14.933, -0.033, true)
    wrap(g, runs, [
      [14.933, -0.033],
      [14.683, -0.033, rubber, k.rubber],
      [14.683, -0.198, oxide, k.steel],
      [14.716, -0.198, enamel, k.steel],
      [14.716, -0.121, oxide, k.enamel],
      [14.786, -0.121, rubber, k.rubber],
      [14.786, -0.157, aluminium, k.steel],
      [15.707, -0.157, 0xd3d3c9, k.fascia],
      [15.762, -0.196, aluminium, k.steel],
      [15.798, -0.196, oxide, k.enamel],
      [15.798, 0.026, oxide, k.steel],
      [15.839, 0.026, aluminium, k.steel],
      [15.839, 0.109, enamel, k.steel],
      [weather, 0.109, 0xbacad4, k.sky],
    ])
    for (const y of [15.874, 17.134, 17.678]) {
      const h = y > 17.5 ? 0.093 : 0.029
      wrap(g, runs, [
        [y - h, 0.109],
        [y - h, -0.014, oxide, k.steel],
        [y + h, -0.014, aluminium, k.steel],
        [y + h, 0.109, aluminium, k.steel],
      ])
    }
    for (const { a, b, start, end } of runs) {
      const n = Math.ceil((end - start) / 1.44)
      for (let i = 0; i < n; i++) {
        const u = i / n
        g.place(a.x + (b.x - a.x) * u, 16.795, a.z + (b.z - a.z) * u, Math.atan2(a.nx, a.nz), () => {
          g.box(0, 0, 0.031, 0.053, 1.932, 0.153, 0x77766e, k.steel, 15)
        })
      }
    }
    g.flat(-15.12, 15.12, -6.48, 6.48, weather, 0xb6ced4, k.sky, true)
    // Built-up rafters and the narrower cap bars over wired glass.
    for (let j = -6; j <= 6; j++) {
      const x = j * 2.135
      const w = j % 3 === 0 ? 0.122 : 0.074
      g.box(x, 17.599, 0, w, 0.317, 12.672, oxide, k.steel, 60)
      g.box(x, 17.432, 0, w + 0.037, 0.033, 12.68, aluminium, k.steel, 60)
    }
    for (let j = -3; j <= 3; j++) {
      g.box(0, 17.68, j * 1.612, 29.849, 0.148, 0.068, 0x78786f, k.steel, 51)
    }
  })
}
