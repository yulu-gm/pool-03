import type { Ground } from './body.ts'
import type { Rect, XZ } from './space.ts'
import { WALKER } from './space.ts'
import { overlaps } from './body.ts'

// One raster per actor size and floor. It is derived from the same final
// fixtures as walking. Dynamic doors are checked on every visited edge,
// not frozen in the first search or treated as permanent shortcuts.
export function navigation(ground: Ground, bounds: Rect, h = 2.1, radius = 0.316, pitch = 0.24,
    elevation?:(x:number,z:number)=>number, bodyRadius=radius) {
  const { x0, z0 } = bounds
  const w = Math.ceil((bounds.x1 - x0) / pitch) + 1
  const d = Math.ceil((bounds.z1 - z0) / pitch) + 1
  const n = w * d
  const staticMask = new Int8Array(n)
  const costs = new Float32Array(n)
  const prev = new Int32Array(n)
  const mark = new Int32Array(n)
  const nodes: number[] = [], weights: number[] = []
  let run = 0

  function allowed(x: number, z: number, dynamic: boolean, clearance=radius) {
    const feet=elevation?.(x,z)??0
    return Math.abs(ground.floor(x, z, feet)-feet) < 0.012 &&
      !ground.hit(x, z, feet, h, clearance, dynamic)
  }
  function walkable(i: number) {
    const x = x0 + (i % w) * pitch, z = z0 + Math.floor(i / w) * pitch
    if (!staticMask[i]) staticMask[i] = allowed(x, z, false) ? 1 : -1
    if (staticMask[i] === -1) return false
    const y=elevation?.(x,z)??0
    for (const b of ground.moving) if (overlaps(b, x, z, y, h, radius)) return false
    return true
  }
  function sweep(a: XZ, b: XZ, clearance:number) {
    const dx = b[0] - a[0], dz = b[1] - a[1]
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.055))
    let y=elevation?.(...a)??0
    for (let i = 0; i <= steps; i++) {
      const x=a[0]+dx*i/steps, z=a[1]+dz*i/steps
      if (!allowed(x,z,true,clearance)) return false
      if(elevation){
        const next=elevation(x,z)
        if(Math.abs(next-y)>WALKER.step+.0001)return false
        y=next
      }
    }
    return true
  }
  const clear=(a:XZ,b:XZ)=>sweep(a,b,radius)
  // A planned segment has clearance for sub-frame variations where a
  // curved obstacle falls between samples. Only the actual body should
  // stop a short stride at those points, not the planner's extra margin.
  const stride=(a:XZ,b:XZ)=>sweep(a,b,bodyRadius)
  const point = (i: number): XZ => [x0 + (i % w) * pitch, z0 + Math.floor(i / w) * pitch]
  function closest(p: XZ) {
    const cx = Math.round((p[0] - x0) / pitch)
    const cz = Math.round((p[1] - z0) / pitch)
    let best = -1, dist = Infinity
    for (let z = Math.max(0, cz - 3); z <= Math.min(d - 1, cz + 3); z++) {
      for (let x = Math.max(0, cx - 3); x <= Math.min(w - 1, cx + 3); x++) {
        const v = (p[0] - x0 - x * pitch) ** 2 + (p[1] - z0 - z * pitch) ** 2
        const j = z * w + x
        if (v < dist && walkable(j) && clear(p, point(j))) {
          dist = v
          best = j
        }
      }
    }
    return best
  }
  function insert(i: number, score: number) {
    let p = nodes.length
    while (p) {
      const j = (p - 1) >> 1
      if (weights[j] <= score) break
      nodes[p] = nodes[j]
      weights[p] = weights[j]
      p = j
    }
    nodes[p] = i
    weights[p] = score
  }
  function pop() {
    const i = nodes[0], tail = nodes.pop()!, score = weights.pop()!
    if (nodes.length) {
      let j = 0
      while (2 * j + 1 < nodes.length) {
        let c = 2 * j + 1
        if (c + 1 < nodes.length && weights[c + 1] < weights[c]) c++
        if (weights[c] >= score) break
        nodes[j] = nodes[c]
        weights[j] = weights[c]
        j = c
      }
      nodes[j] = tail
      weights[j] = score
    }
    return i
  }
  const dirs = [1,-1,w,-w,w-1,w+1,-w-1,-w+1]
  function route(a: XZ, b: XZ): XZ[] | null {
    if (clear(a, b)) return [a, b]
    const start = closest(a), finish = closest(b)
    if (start < 0 || finish < 0) return null
    const gx = finish % w, gz = Math.floor(finish / w)
    const id = ++run
    nodes.length = weights.length = 0
    insert(start, 0)
    costs[start] = 0
    prev[start] = -1
    mark[start] = id
    while (nodes.length) {
      const i = pop()
      if (mark[i] === -id) continue
      mark[i] = -id
      if (i === finish) {
        const chain: XZ[] = [b]
        for (let j = finish; j !== -1; j = prev[j]) chain.push(point(j))
        chain.push(a)
        const result = [a]
        // Greedy forward string pull. Never cut through a cart or the
        // short return of a display case when simplifying the polyline.
        let k = chain.length - 1
        while (k > 0) {
          let next = k - 1
          if (!clear(chain[k], chain[next])) return null
          while (next > 0 && clear(chain[k], chain[next - 1])) next--
          if (next === 0 || Math.hypot(chain[k][0]-chain[next][0],chain[k][1]-chain[next][1]) > 1e-5)
            result.push(chain[next])
          k = next
        }
        return result
      }
      const x = i % w
      for (let q = 0; q < dirs.length; q++) {
        const j = i + dirs[q]
        if (j < 0 || j >= n || mark[j] === -id || Math.abs(j % w - x) > 1) continue
        const cost = costs[i] + (q < 4 ? 1 : Math.SQRT2)
        if ((mark[j] === id && costs[j] <= cost + 1e-5) || !walkable(j)) continue
        if (q >= 4 && (!walkable(i + (q % 2 ? 1 : -1)) || !walkable(i + (q < 6 ? w : -w)))) continue
        const u = Math.abs(j % w - gx), v = Math.abs(Math.floor(j / w) - gz)
        if(elevation&&!clear(point(i),point(j)))continue
        mark[j] = id
        costs[j] = cost
        prev[j] = i
        insert(j, cost + Math.max(u,v) + 0.41421356 * Math.min(u,v))
      }
    }
    return null
  }
  return { route, clear, stride, visible: (a:XZ,b:XZ) => !elevation?ground.sight(a,b):
    ground.sight(a,b,elevation(...a)+1.58,false,elevation(...b)+1.58) }
}
