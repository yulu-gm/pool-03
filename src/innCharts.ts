// Metric light charts for the guest wing. Both the offline transport pass
// and Three build the layout from the same construction operations. No
// second mesh, per-triangle UV file or platform-specific decoder at run time.
import * as T from 'three'
import { suitePage } from './suite'
import { type Plan, M } from './plan'
export const sheetWidth = 4096
export function inInn(x: number, y: number, z: number) {
  if (y < -0.04 || x < 9.72 || z < 26.29 || x > 50.12 || z > 44.34) return false
  if (y <= 3.18 && (z <= 29.64 || z >= 40.997)) return true
  if (x >= 9.91 && x <= 20.99 && z > 29.591 && z < 41.053 && y <= 26.689) return true
  return x > 21.08 && x < 32.635 && y <= 6.88
}
type Panel = { x: number; y: number; w: number; h: number; turn: boolean }
type Strip = { x: number; y: number; h: number; end: number }
const prepared = new WeakMap<T.BufferGeometry, number[]>()
// The offline solver needs each original vertex range to pair the two
// sides of thin cloth and foliage after the render batches have merged.
export function guestParts(g: T.BufferGeometry): readonly number[] {
  return prepared.get(g) ?? []
}
export function saveParts(g: T.BufferGeometry, parts: number[]) {
  if (parts.length) prepared.set(g, parts)
}
export function guestCharts(plan: Plan) {
  const walls = new Map<number, Panel>()
  const strips: Strip[] = suitePage.strips.map((s) => ({ ...s, end: suitePage.width }))
  strips.push({ x: suitePage.width, y: 0, h: suitePage.rows, end: sheetWidth })
  let height = suitePage.rows,
    used = suitePage.area
  function place(w: number, h: number): Panel {
    const turn = w < h
    const span = turn ? h : w,
      depth = turn ? w : h
    let index = -1,
      score = Infinity
    for (let i = 0; i < strips.length; i++) {
      const s = strips[i],
        free = s.end - s.x
      if (s.h < depth || free < span) continue
      const cost = (s.h - depth) * sheetWidth + free
      if (cost < score) {
        index = i
        score = cost
      }
      if (depth === s.h) break
    }
    if (index < 0) {
      strips.unshift({ x: 0, y: height, h: depth, end: sheetWidth })
      height += depth
      index = 0
    }
    const shelf = strips[index]
    const { x, y } = shelf
    // Split off a complete horizontal shelf below this panel. Even the
    // 1-texel-wide rails can reuse the much wider strips below a facade.
    if (shelf.h > depth && span > 32) {
      strips.push({ x, y: y + depth, h: shelf.h - depth, end: shelf.end })
      shelf.h = depth
    }
    shelf.x += span
    used += w * h
    if (shelf.x === shelf.end) strips.splice(index, 1)
    return { x, y, w, h, turn }
  }
  const ordered: { id: number; w: number; h: number }[] = []
  for (let id = plan.annexStart; id < plan.faces.length; id++) {
    const { m, p, u, v, bakeOnly, emit } = plan.faces[id]
    if (bakeOnly || emit[0] > 0 || m === M.distemper || m === M.sky || m === M.opal || m === M.night) continue
    const x = p[0] + 0.5 * (u[0] + v[0]),
      y = p[1] + 0.5 * (u[1] + v[1]),
      z = p[2] + 0.5 * (u[2] + v[2])
    if (!inInn(x, y, z) && m !== M.bridge) continue
    const density =
      m === M.facade
        ? y > 12
          ? 46
          : 67
        : m === M.coping
          ? 84
          : m === M.brocade
            ? 56
            : m === M.velvet
              ? 51
              : m === M.bridge
                ? 54
                : 32
    ordered.push({
      id,
      w: Math.round(Math.hypot(...u) * density) + 1,
      h: Math.round(Math.hypot(...v) * density) + 1,
    })
  }
  const sort = (a: { w: number; h: number }, b: { w: number; h: number }) =>
    Math.min(b.h, b.w) - Math.min(a.h, a.w) || Math.max(b.h, b.w) - Math.max(a.h, a.w)
  for (const p of ordered.sort(sort)) walls.set(p.id, place(p.w, p.h))
  const shell = height
  function mount(meshes: T.Mesh[]) {
    type Flat = { w: number; h: number; i: number; coords: Int16Array }
    const flat: Flat[] = []
    const curved: { i: number; end: number; coords: Int16Array }[] = []
    for (const { geometry: g } of meshes) {
      const parts = prepared.get(g)
      if (!parts) continue
      const pos = g.getAttribute('position')
      const coords = new Int16Array(pos.count * 2)
      g.setAttribute('inn', new T.BufferAttribute(coords, 2))
      const edge = (a: number, b: number) =>
        Math.hypot(pos.getX(a) - pos.getX(b), pos.getY(a) - pos.getY(b), pos.getZ(a) - pos.getZ(b))
      for (let j = 0; j < parts.length; j += 3) {
        const first = parts[j],
          end = parts[j + 1],
          type = parts[j + 2]
        if (!type) {
          curved.push({ i: first, end, coords })
          continue
        }
        const y = pos.getY(first)
        const tea =
          y < 0.284 && Math.abs(pos.getX(first) - 14.236) < 0.35 && Math.abs(pos.getZ(first) - 26.691) < 0.283
        const linen =
          y < 1.3 && Math.abs(pos.getX(first) - 20.88) < 0.8 && Math.abs(pos.getZ(first) - 26.873) < 0.38
        const d = tea ? 238 : linen ? 86 : y > 12 ? 15 : y > 4 ? 24 : 34
        // Quantise to millimetres before branching. Nearly equal world
        // positions must produce the same island count across JS engines.
        const texels = (m: number) =>
          Math.round(m * 1000) < 24 ? 1 : Math.round((Math.round(m * 1000) * d) / 1000) + 1
        for (let i = first; i < end; i += 4)
          flat.push({ w: texels(edge(i, i + 1)), h: texels(edge(i, i + 2)), coords, i })
      }
    }
    for (const { w, h, i, coords } of flat.sort(sort)) {
      const a = place(w, h)
      for (let j = 0; j < 4; j++) {
        let s = (j & 1) * (w - 1),
          t = (j >> 1) * (h - 1)
        coords[2 * (i + j)] = a.x + (a.turn ? t : s) + 1
        coords[2 * (i + j) + 1] = a.y + (a.turn ? s : t) + 1
      }
    }
    // Curves use one irradiance value per construction vertex. The
    // negative abscissa selects interpolation *after* the vertex fetch.
    let index = height * sheetWidth
    const start = index
    for (const { i, end, coords } of curved) {
      for (let j = i; j < end; j++) {
        coords[2 * j] = -((index % sheetWidth) + 1)
        coords[2 * j + 1] = 1 + Math.floor(index++ / sheetWidth)
      }
    }
    return {
      shell,
      panels: flat.length,
      flat: height,
      used: used + index - start,
      vertices: index - start,
      height: Math.ceil(index / sheetWidth),
    }
  }
  return { walls, mount }
}
export function innTexel(chart: Panel, s: number, t: number) {
  const a = s * (chart.w - 1),
    b = t * (chart.h - 1)
  return [chart.x + (chart.turn ? b : a) + 0.5, chart.y + (chart.turn ? a : b) + 0.5]
}
