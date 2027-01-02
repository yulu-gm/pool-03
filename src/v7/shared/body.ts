import type { Block, Rect, Support, XZ } from './space.ts'
import { contains, heightAt, WALKER } from './space.ts'

const CELL = 2
const key = (ix: number, iz: number) => ix + iz * 4096
const empty: never[] = []
class Index<T extends Rect> {
  readonly cells = new Map<number, T[]>()
  constructor(items: T[], padding: number) {
    for (const b of items) {
      for (let iz = Math.floor((b.z0 - padding) / CELL); iz <= (b.z1 + padding) / CELL; iz++) {
        for (let ix = Math.floor((b.x0 - padding) / CELL); ix <= (b.x1 + padding) / CELL; ix++) {
          const id = key(ix, iz), list = this.cells.get(id)
          if (list) list.push(b)
          else this.cells.set(id, [b])
        }
      }
    }
  }
  at(x: number, z: number): T[] {
    return this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? empty
  }
}

export function overlaps(b: Block, x: number, z: number, feet: number, h: number, r: number) {
  if (b.bottom >= feet + h - 0.001 || b.top <= feet + 0.16) return false
  if (b.radius !== undefined) {
    const dx = x - (b.x0 + b.x1) / 2, dz = z - (b.z0 + b.z1) / 2
    return dx * dx + dz * dz < (r + b.radius) ** 2 - 1e-9
  }
  const dx = Math.max(0, b.x0 - x, x - b.x1)
  const dz = Math.max(0, b.z0 - z, z - b.z1)
  return dx * dx + dz * dz < r * r - 1e-9
}

function crosses(b: Block, x: number, z: number, dx: number, dz: number, eye:number, target:number, vertical=0) {
  let lo = 0, hi = 1
  if(eye!==target) {
    const a=(b.bottom-vertical-eye)/(target-eye),c=(b.top+vertical-eye)/(target-eye)
    lo=Math.max(lo,Math.min(a,c))
    hi=Math.min(hi,Math.max(a,c))
    if(lo>hi)return false
  }
  if (b.radius !== undefined) {
    const ax = (b.x0 + b.x1) / 2 - x, az = (b.z0 + b.z1) / 2 - z
    const t = Math.min(hi, Math.max(lo, (dx * ax + dz * az) / (dx * dx + dz * dz || 1)))
    return (dx * t - ax) ** 2 + (dz * t - az) ** 2 <= b.radius ** 2
  }
  if (Math.abs(dx) < 1e-8) {
    if (x < b.x0 || x > b.x1) return false
  } else {
    const t = (b.x0 - x) / dx, u = (b.x1 - x) / dx
    lo = Math.max(lo, Math.min(t, u))
    hi = Math.min(hi, Math.max(t, u))
  }
  if (Math.abs(dz) < 1e-8) {
    if (z < b.z0 || z > b.z1) return false
  } else {
    const t = (b.z0 - z) / dz, u = (b.z1 - z) / dz
    lo = Math.max(lo, Math.min(t, u))
    hi = Math.min(hi, Math.max(t, u))
  }
  return hi >= lo
}

export type Feet = { x: number; y: number; z: number }

export class Ground {
  readonly blocks: Index<Block>
  readonly supports: Index<Support>
  readonly moving: Block[]
  constructor(source: { blocks: Block[]; supports: Support[]; dynamic?: Block[] }) {
    this.blocks = new Index(source.blocks, 0.55)
    this.supports = new Index(source.supports, 0.001)
    this.moving = source.dynamic ?? []
  }

  floor(x: number, z: number, previous = 0) {
    let best = -Infinity
    for (const s of this.supports.at(x, z)) {
      if (!contains(s, x, z, 1e-5)) continue
      const y = heightAt(s, x, z)
      if (y > best && Math.abs(y - previous) <= WALKER.step + 0.0001) best = y
    }
    return best
  }
  hit(x: number, z: number, feet = 0, h: number = WALKER.height, r: number = WALKER.radius, dynamic = true) {
    for (const b of this.blocks.at(x, z)) if (overlaps(b, x, z, feet, h, r)) return b
    if (dynamic) for (const b of this.moving) if (overlaps(b, x, z, feet, h, r)) return b
  }
  sight(a: XZ, b: XZ, eye = 1.58, opaqueGlass = false, target = eye, vertical = 0) {
    const dx = b[0] - a[0], dz = b[1] - a[1]
    // Index overlap is 55 cm. Step shorter than the diameter so a ray
    // clipping the corner of a cell still considers every obstacle.
    const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.88))
    const blocks = (o: Block) =>
      o.bottom < Math.max(eye,target)+vertical && o.top > Math.min(eye,target)-vertical && (opaqueGlass || !o.transparent) &&
      crosses(o, a[0], a[1], dx, dz, eye, target, vertical)
    for (let i = 0; i <= count; i++) {
      for (const ob of this.blocks.at(a[0] + dx * i / count, a[1] + dz * i / count)) if (blocks(ob)) return false
    }
    return !this.moving.some(blocks)
  }
  // Always sweep in short segments, including when a frame stalls. The
  // camera follows the resulting feet, never an unswept desired endpoint.
  step(p: Feet, x: number, z: number, h: number = WALKER.height, radius: number = WALKER.radius) {
    const y = this.floor(x, z, p.y)
    if (!Number.isFinite(y) || this.hit(x, z, y, h, radius)) return false
    p.x = x
    p.y = y
    p.z = z
    return true
  }
  move(p: Feet, dx: number, dz: number, h: number = WALKER.height) {
    const count = Math.ceil(Math.hypot(dx, dz) / 0.045)
    for (let i = 0; i < count; i++) {
      const x = p.x + dx / count, z = p.z + dz / count
      if (this.step(p, x, z, h)) continue
      if (Math.abs(dx) > 1e-8) this.step(p, x, p.z, h)
      if (Math.abs(dz) > 1e-8) this.step(p, p.x, z, h)
    }
  }
}
