// The offline irradiance solver and live renderer run this same millwork.
// Nothing position-dependent is sorted during packing. Pixel centres give
// every chart its own filtering domain, including narrow nosings and stiles.
export type V = [number, number, number]
export const { sin, cos, sqrt, abs, PI, hypot, max, min } = Math
export const TAU = PI * 2
export const k = {
  paint: 0,
  mosaic: 1,
  floor: 2,
  brass: 3,
  tile: 4,
  stone: 5,
  steel: 6,
  wood: 7,
  cloth: 8,
  render: 9,
  glass: 10,
  ceiling: 11,
  shutter: 12,
  tread: 13,
  leaf: 14,
  bulb: 15,
  ink: 16,
  neon: 17,
  sky: 18,
  enamel: 19,
  rubber: 20,
  film: 21,
  water: 22,
  carpet: 23,
  cement: 24,
  wall: 25,
  rim: 26,
  sail: 27,
  print: 28,
  trace: 29,
  contact: 30,
  grille: 31,
  mirror: 32,
  face: 33,
  screen: 34,
  vinyl: 35,
  crt: 36,
  fibre: 37,
  gesso: 38,
  vitreous: 39,
  twill: 40,
  drum: 41,
  comb: 42,
  belt: 43,
  foil: 44,
  flower: 45,
  badge: 46,
  lid: 47,
  mouth: 48,
  chickenWire: 49,
  mulch: 50,
  sword: 51,
  palm: 52,
  fig: 53,
  skirt: 54,
  backup: 55,
  laminate: 56,
  fascia: 57,
  blind: 58,
  casing: 59,
  wired: 60,
  strike: 61,
  terrazzo: 62,
  subwayTile: 63,
  formwork: 64,
  ribbed: 65,
  glaze: 66,
  pier: 67,
  guide: 68,
  stainless: 69,
  resin: 71,
  garment: 72,
} as const
export type Kind = number
export const plus = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: V, b: number): V => [a[0] * b, a[1] * b, a[2] * b]
export const unit = (v: V) => scale(v, 1 / (hypot(...v) || 1))
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const linear = Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2))
export const colour = (t: number): V => [linear[(t >> 16) & 255], linear[(t >> 8) & 255], linear[t & 255]]
export const WIDTH = 4096,
  PAPER = 4096
export type Plate = { key: string; x: number; y: number; w: number; h: number }
type Row = { x: number; y: number }
class Roll {
  height = 0
  rows = new Map<number, Row>()
  use(w: number, h: number) {
    // The rounding before allocation is also important across browser
    // libm implementations: a one-ulp difference must not shift a row.
    const step = h < 10 ? 1 : h < 40 ? 2 : h < 100 ? 5 : 10
    const r = Math.ceil(h / step) * step
    let row = this.rows.get(r)
    if (!row || row.x + w > WIDTH) {
      row = { x: 0, y: this.height }
      this.rows.set(r, row)
      this.height += r
    }
    if (w > WIDTH) throw Error('Oversized chart')
    const x = row.x
    row.x += w
    return [x, row.y]
  }
}
// The sign shop packs a few dozen photographs and decals of conflicting
// aspect ratios. Use a skyline here to keep the labels on one sheet.
class Press {
  height = 0
  top = new Uint16Array(PAPER / 4)
  use(w: number, h: number) {
    const n = Math.ceil(w / 4)
    let y = Infinity,
      x = 0
    for (let i = 0; i <= this.top.length - n; i++) {
      let t = 0
      for (let j = i; j < i + n; j++) {
        t = max(t, this.top[j])
        if (t >= y) {
          i = j
          break
        }
      }
      if (t < y) {
        x = i
        y = t
      }
      if (!y) break
    }
    if (!isFinite(y)) throw Error('Print too wide')
    this.top.fill(y + h, x, x + n)
    this.height = max(this.height, y + h)
    return [x * 4, y]
  }
}
export type Batch = {
  tag: string
  pos: number[]
  normals: number[]
  material: number[]
  uv: number[]
  light: number[]
  ix: number[]
}
function empty(tag: string): Batch {
  return { tag, pos: [], normals: [], material: [], uv: [], light: [], ix: [] }
}
const across: V = [1, 0, 0],
  up: V = [0, 1, 0]
export class Joinery {
  map = new Roll()
  print = new Press()
  plates = new Map<string, Plate>()
  lampData: number[] = []
  chartData: number[] = []
  q = empty('hall')
  glass = empty('hall')
  private org: V = [0, 0, 0]
  private tx = 1
  private tz = 0
  density = 13
  dynamic = false
  readonly send: (data: Batch, glass: boolean) => void
  readonly offline: boolean
  constructor(send: (data: Batch, glass: boolean) => void, offline = false) {
    this.send = send
    this.offline = offline
  }
  group(tag: string) {
    if (this.q.ix.length) this.send(this.q, false)
    if (this.glass.ix.length) this.send(this.glass, true)
    this.q = empty(tag)
    this.glass = empty(tag)
  }
  here(x: number, y: number, z: number): V {
    return [this.org[0] + x * this.tx + z * this.tz, this.org[1] + y, this.org[2] + z * this.tx - x * this.tz]
  }
  vector(p: V): V {
    return [p[0] * this.tx + p[2] * this.tz, p[1], p[2] * this.tx - p[0] * this.tz]
  }
  place(x: number, y: number, z: number, a: number, fn: () => void) {
    const prev = this.org,
      c = this.tx,
      s = this.tz,
      co = cos(a),
      si = sin(a)
    this.org = this.here(x, y, z)
    this.tx = c * co - s * si
    this.tz = s * co + c * si
    fn()
    this.org = prev
    this.tx = c
    this.tz = s
  }
  detail(scale: number, fn: () => void) {
    const d = this.density
    this.density = scale
    fn()
    this.density = d
  }
  lamp(x: number, y: number, z: number, color: number, power: number, radius = 0.23, cosine = 1) {
    this.lampData.push(...this.here(x, y, z), radius, ...scale(colour(color), power), cosine)
  }
  private patch(p: V, u: V, v: V, n: V, w: number, h: number) {
    const [x, y] = this.map.use(w, h)
    if (this.offline) this.chartData.push(...p, x, ...u, y, ...v, w, ...n, h)
    return [x + 0.5, y + 0.5]
  }
  // Quads are counterclockwise on the finished side. Curved strips can
  // provide four distinct normals and sample the irradiance per vertex.
  panel(a: V, b: V, c: V, d: V, col: number, m: Kind = 0, smooth?: V[], tex?: number[], energy = 1) {
    if (this.q.pos.length > 132000) this.group(this.q.tag)
    const p = this.here(...a),
      b1 = this.here(...b),
      c1 = this.here(...c),
      d1 = this.here(...d)
    let u = sub(b1, p),
      v = sub(d1, p)
    let n = unit(cross(u, v))
    if (!dot(n, n)) n = unit(cross(sub(c1, p), v))
    const transparent = m === k.glass
    // Light passes through the lattice and the shallow puddles, so both
    // share the glass batch. Each still has its own irradiance chart.
    const q = transparent || m === k.grille || m === k.water ? this.glass : this.q
    const i = q.pos.length / 3
    const [r, g, h] = scale(colour(col), energy)
    const U = hypot(...u),
      V = hypot(...v)
    q.pos.push(...p, ...b1, ...c1, ...d1)
    q.ix.push(i, i + 1, i + 2, i + 2, i + 3, i)
    if (tex) q.uv.push(...tex)
    else q.uv.push(0, 0, U, 0, U, V, 0, V)
    for (let j = 0; j < 4; j++) q.material.push(r, g, h, m)
    let ns: V[] | undefined
    if (smooth) {
      ns = smooth.map((t) => this.vector(t))
      q.normals.push(...ns[0], ...ns[1], ...ns[2], ...ns[3])
    } else q.normals.push(...n, ...n, ...n, ...n)
    if (
      transparent ||
      this.dynamic ||
      m === k.sky ||
      m === k.bulb ||
      m === k.film ||
      m === k.neon ||
      m === k.contact
    ) {
      q.light.push(0, 0, 0, 0, 0, 0, 0, 0)
      return
    }
    if (ns) {
      let j = 0
      for (const e of [p, b1, c1, d1]) {
        const side = ns[j++]
        // Pull silhouette samples just inside the facet before tracing.
        const o = plus(scale(e, 0.977), scale(plus(p, c1), 0.0115))
        const [x, y] = this.patch(plus(o, scale(n, 0.001)), [0, 0, 0], [0, 0, 0], side, 1, 1)
        q.light.push(-x, y)
      }
    } else {
      const size = (l: number) =>
        max(1, Math.ceil(l * this.density - 1e-5) + (l * this.density > 1.5 + 1e-5 ? 1 : 0))
      let w = size(U),
        h = size(V)
      const flip = w < h
      if (flip) {
        const t = w
        w = h
        h = t
        const s = u
        u = v
        v = s
      }
      const [x, y] = this.patch(p, u, v, n, w, h)
      const r = x + w - 1,
        t = y + h - 1
      if (flip) q.light.push(x, y, x, t, r, t, r, y)
      else q.light.push(x, y, r, y, r, t, x, t)
    }
  }
  // Positive z faces the reader, positive x runs along a counter.
  front(x: number, y: number, z: number, w: number, h: number, col: number, m: Kind = 0, energy = 1) {
    const a = x - w / 2,
      b = x + w / 2,
      c = y - h / 2,
      d = y + h / 2
    this.panel([a, c, z], [b, c, z], [b, d, z], [a, d, z], col, m, undefined, undefined, energy)
  }
  flat(
    a: number,
    b: number,
    c: number,
    d: number,
    y: number,
    col: number,
    m: Kind = 0,
    down = false,
    energy = 1
  ) {
    if (down) {
      const t = d
      d = c
      c = t
    }
    this.panel([a, y, d], [b, y, d], [b, y, c], [a, y, c], col, m, undefined, undefined, energy)
  }
  wall(x: number, y: number, z: number, len: number, h: number, angle: number, col: number, m: Kind = 0) {
    this.place(x, y, z, angle, () => this.front(0, 0, 0, len, h, col, m))
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: number, m: Kind = 0, mask = 63) {
    const a = x - w * 0.5,
      b = x + w * 0.5,
      l = y - h * 0.5,
      t = y + h * 0.5,
      c = z - d * 0.5,
      e = z + d * 0.5
    if (mask & 1) this.panel([a, l, e], [b, l, e], [b, t, e], [a, t, e], col, m)
    if (mask & 2) this.panel([b, l, c], [a, l, c], [a, t, c], [b, t, c], col, m)
    if (mask & 4) this.panel([a, l, c], [a, l, e], [a, t, e], [a, t, c], col, m)
    if (mask & 8) this.panel([b, l, e], [b, l, c], [b, t, c], [b, t, e], col, m)
    if (mask & 16) this.flat(a, b, c, e, t, col, m)
    if (mask & 32) this.flat(a, b, c, e, l, col, m, true)
  }
  // Machined rim with true bevel highlight and an inset cap. Also used
  // without caps for the balustrade and conduit bends.
  rod(
    a: V,
    b: V,
    r: number,
    col: number,
    m: Kind = k.steel,
    sides = 7,
    end = r,
    caps = false,
    rounded = false
  ) {
    const dir = unit(sub(b, a))
    const i = unit(cross(abs(dir[1]) > 0.94 ? across : up, dir)),
      j = cross(dir, i)
    const off = (t: number): V => plus(scale(i, cos(t)), scale(j, sin(t)))
    const base = off(0)
    let n = base,
      lo = plus(a, scale(base, r)),
      hi = plus(b, scale(base, end))
    for (let s = 1; s <= sides; s++) {
      const o = s === sides ? base : off((TAU * s) / sides)
      const l = plus(a, scale(o, r)),
        h = plus(b, scale(o, end))
      this.panel(lo, l, h, hi, col, m, rounded ? [n, o, o, n] : undefined)
      if (caps) {
        this.panel(a, l, lo, lo, col, m)
        this.panel(b, hi, h, h, col, m)
      }
      lo = l
      hi = h
      n = o
    }
  }
  // Lens, bottle neck, finial or rolled lip. Each pair gives y, radius.
  lathe(x: number, z: number, profile: number[][], col: number, m: Kind = 0, sides = 16, arc = TAU) {
    for (let s = 0; s < sides; s++) {
      const a = (arc * s) / sides,
        b = (arc * (s + 1)) / sides
      const v = (j: number, t: number): V => [
        x + sin(t) * max(0.00003, profile[j][1]),
        profile[j][0],
        z + cos(t) * max(0.00003, profile[j][1]),
      ]
      for (let j = 1; j < profile.length; j++) {
        const p = profile[j - 1],
          q = profile[j]
        const n = (t: number): V => unit([sin(t) * (q[0] - p[0]), p[1] - q[1], cos(t) * (q[0] - p[0])])
        this.panel(v(j - 1, a), v(j - 1, b), v(j, b), v(j, a), col, m, [n(a), n(b), n(b), n(a)])
      }
    }
  }
  card(key: string, w: number, h: number) {
    if (!this.plates.has(key)) {
      const [x, y] = this.print.use(w + 8, h + 8)
      this.plates.set(key, { x: x + 4, y: y + 4, w, h, key })
    }
    const p = this.plates.get(key)!
    const a = (p.x + 0.5) / PAPER,
      c = (p.y + 0.5) / PAPER,
      b = (p.x + p.w - 0.5) / PAPER,
      d = (p.y + p.h - 0.5) / PAPER
    return [a, d, b, d, b, c, a, c]
  }
  sign(
    key: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    px = 512,
    py = 128,
    m: Kind = k.ink,
    col = 0xffffff,
    energy = 1
  ) {
    this.panel(
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      col,
      m,
      undefined,
      this.card(key, px, py),
      energy
    )
  }
}
