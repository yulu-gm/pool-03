import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V } from './plan'

// Rounding in Three expands the six 3 x 3 face grids to triangles. On
// each face every reference to a grid point has identical position, normal
// and UV. Restore the indices within that face and retain all six UV seams.
const grid = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
export function rounded(d: V, radius: number) {
  const source = new RoundedBoxGeometry(...d, 1, radius)
  const order = grid.index!
  if (source.index || order.count !== source.getAttribute('position').count) return source
  const result = new T.BufferGeometry()
  for (const key of ['position', 'normal', 'uv']) {
    const a = source.getAttribute(key),
      b = grid.getAttribute(key)
    const values = new Float32Array(b.itemSize * b.count)
    for (let i = 0; i < order.count; i++) {
      const dest = b.itemSize * order.getX(i)
      for (let c = 0; c < b.itemSize; c++) values[dest + c] = a.array[i * b.itemSize + c]
    }
    result.setAttribute(key, new T.BufferAttribute(values, b.itemSize))
  }
  result.setIndex(order)
  source.dispose()
  return result
}

// Positions stay metric float32. Normalised 16-bit UVs keep the print
// sheet accurate to under 0.025 texel. Only unscaled extrusions use UVs
// outside the unit square, in which case the batch keeps float coordinates.
export function bundle(
  pos: number[],
  norm: number[],
  rgb: number[],
  coats: number[],
  st: number[],
  indices: number[]
) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const n = new Int16Array(norm.length)
  for (let i = 0; i < n.length; i++) n[i] = Math.round(32767 * norm[i])
  geo.setAttribute('normal', new T.BufferAttribute(n, 3, true))
  const colors =
    'Float16Array' in globalThis ? new T.Float16BufferAttribute(rgb, 3) : new T.Float32BufferAttribute(rgb, 3)
  geo.setAttribute('pigment', colors)
  let unit = true
  const tex = new Uint16Array(st.length)
  for (let i = 0; i < tex.length; i++) {
    const u = st[i]
    if (u < -0.000001 || u > 1.000001) {
      unit = false
      break
    }
    tex[i] = Math.round(u * 65535)
  }
  geo.setAttribute('uv', unit ? new T.BufferAttribute(tex, 2, true) : new T.Float32BufferAttribute(st, 2))
  geo.setAttribute('coating', new T.Uint8BufferAttribute(coats, 1))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  return geo
}
