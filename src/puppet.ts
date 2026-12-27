import * as T from 'three'
import type { V } from './plan'
import { type Studio, type Kit, type Coating, pi, X } from './workshop'

// Animators work in local metres with +Z pointing forwards. A profile describes
// height, horizontal and sagittal radii and an optional shift down the spine.
export type Profile = [number, number, number, number?][]
export function shell(k: Kit, shape: Profile, c: Coating, m: number, fold = 0.0, count = 24) {
  const geo = new T.BufferGeometry()
  const v: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (const [i, [y, w, d, z = 0]] of shape.entries())
    for (let j = 0; j <= count; j++) {
      const a = (j * pi * 2) / count
      const r =
        1 +
        fold *
          (Math.cos(9 * a + y * 0.6) + 0.431 * Math.cos(6 * a - y * 3.78) + 0.18 * Math.sin(a * 3 + y * 18))
      v.push(w * Math.sin(a) * r, y, z + d * Math.cos(a) * r)
      uv.push(j / count, i / (shape.length - 1))
      if (i && j) {
        const p = i * (count + 1) + j
        idx.push(p - count - 2, p - count - 1, p, p, p - 1, p - count - 2)
      }
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  // Close the normal seam without welding the cylindrical UVs.
  const normals = geo.getAttribute('normal'),
    nv = new T.Vector3()
  for (let i = 0; i < shape.length; i++) {
    const a = (count + 1) * i,
      b = a + count
    nv.set(
      normals.getX(a) + normals.getX(b),
      normals.getY(a) + normals.getY(b),
      normals.getZ(a) + normals.getZ(b)
    ).normalize()
    for (const j of [a, b]) normals.setXYZ(j, nv.x, nv.y, nv.z)
  }
  k.add(geo, X, [1, 1, 1], c, m)
  geo.dispose()
}
export function segment(studio: Studio, parent: T.Object3D, p: V, draw: (k: Kit) => void) {
  const k = studio.kit()
  draw(k)
  const mesh = k.finish()
  mesh.position.set(...p)
  parent.add(mesh)
  return mesh
}
export function between(obj: T.Object3D, hip: T.Vector3, ankle: T.Vector3, length: number) {
  obj.position.copy(hip)
  delta.subVectors(ankle, hip)
  obj.scale.y = delta.length() / length
  obj.quaternion.setFromUnitVectors(down, delta.normalize())
}
export function tripod(
  base: T.Vector3,
  tip: T.Vector3,
  a: number,
  b: number,
  axis: T.Vector3,
  target: T.Vector3
) {
  delta.subVectors(tip, base)
  const d = Math.max(0.00001, delta.length())
  delta.multiplyScalar(1 / d)
  const reach = (a * a - b * b + d * d) / (0.00001 + 2 * d)
  const flex = Math.sqrt(Math.max(0.00028, a * a - reach * reach))
  side.copy(axis).addScaledVector(delta, -delta.dot(axis)).normalize()
  return target.copy(base).addScaledVector(delta, reach).addScaledVector(side, flex)
}
export const tau = Math.PI * 2
export const vec = (...v: V) => new T.Vector3(...v)
const down = vec(0, -1, 0),
  delta = new T.Vector3(),
  side = new T.Vector3()
export function limbs(group: T.Group, studio: Studio, capacity = 1450, sides = 7) {
  const n = capacity * (sides + 1)
  const width = sides + 1
  const index = new Uint32Array(n * 6)
  const p = new Float32Array(n * 3),
    norm = new Float32Array(n * 3),
    col = new Float32Array(n * 3),
    coat = new Float32Array(n)
  const uv = new Float32Array(2 * n)
  const g = new T.BufferGeometry()
  const attrs = [
    new T.BufferAttribute(p, 3),
    new T.BufferAttribute(norm, 3),
    new T.BufferAttribute(col, 3),
    new T.BufferAttribute(coat, 1),
    new T.BufferAttribute(uv, 2),
  ]
  for (const [i, n] of ['position', 'normal', 'pigment', 'coating', 'uv'].entries())
    g.setAttribute(n, attrs[i].setUsage(T.DynamicDrawUsage))

  g.setIndex(new T.BufferAttribute(index, 1).setUsage(T.DynamicDrawUsage))
  const mesh = new T.Mesh(g, studio.mat)
  mesh.frustumCulled = false
  group.add(mesh)
  let cursor = 0,
    offset = 0,
    ordinal = 0
  const frames: T.Vector3[] = []
  const along = new T.Vector3(),
    trans = new T.Vector3(),
    up = new T.Vector3(),
    normal = new T.Vector3()
  const pigment = new T.Color()
  const sin = Array.from({ length: sides }, (_, i) => Math.sin((i * tau) / sides))
  const cos = Array.from({ length: sides }, (_, i) => Math.cos((i * tau) / sides))
  function chain(knots: T.Vector3[], r: number | number[], color: Coating, m = 15, flat = 1) {
    if (cursor + knots.length > capacity) throw Error('Limb geometry overrun')
    if (typeof color === 'number') pigment.setHex(color)
    else pigment.setRGB(...color)
    const id = ordinal++
    let travel = 0
    for (let i = 0; i < knots.length; i++) {
      const center = knots[i]
      along.subVectors(knots[Math.min(i + 1, knots.length - 1)], knots[Math.max(0, i - 1)]).normalize()
      if (!i) {
        const frame = (frames[id] ??= new T.Vector3(0, 1, 0))
        trans.copy(frame)
      } else travel += knots[i - 1].distanceTo(center)
      if (Math.abs(trans.dot(along)) > 0.991)
        trans.set(0, Math.abs(along.y) < 0.8 ? 1 : 0, Math.abs(along.y) < 0.8 ? 0 : 1)
      trans.addScaledVector(along, -trans.dot(along)).normalize()
      if (!i) frames[id].copy(trans)
      up.crossVectors(along, trans).normalize()
      const radius = typeof r === 'number' ? r : r[i]
      const lower = Math.max(0, i - 1),
        upper = Math.min(i + 1, knots.length - 1)
      const slope =
        typeof r === 'number'
          ? 0
          : T.MathUtils.clamp((r[upper] - r[lower]) / (0.0001 + knots[upper].distanceTo(knots[lower])), -2, 2)
      for (let h = 0; h <= sides; h++) {
        const b = cursor * width + h,
          o = 3 * b,
          j = h % sides
        uv[b * 2] = h / sides
        uv[b * 2 + 1] = travel * 1.84
        normal
          .copy(trans)
          .multiplyScalar(cos[j])
          .addScaledVector(up, sin[j] * flat)
        p[o] = center.x + normal.x * radius
        p[o + 1] = center.y + normal.y * radius
        p[o + 2] = center.z + normal.z * radius
        normal
          .copy(trans)
          .multiplyScalar(cos[j])
          .addScaledVector(up, sin[j] / flat)
          .addScaledVector(along, -slope)
          .normalize()
        norm[o] = normal.x
        norm[o + 1] = normal.y
        norm[o + 2] = normal.z
        col[o] = pigment.r
        col[o + 1] = pigment.g
        col[o + 2] = pigment.b
        coat[b] = m
        if (i && h < sides) {
          const a = b - width
          index[offset++] = a
          index[offset++] = a + 1
          index[offset++] = b + 1
          index[offset++] = a
          index[offset++] = b + 1
          index[offset++] = b
        }
      }
      cursor++
    }
  }
  function start() {
    cursor = offset = ordinal = 0
  }
  function end() {
    g.setDrawRange(0, offset)
    g.index!.clearUpdateRanges()
    g.index!.addUpdateRange(0, offset)
    g.index!.needsUpdate = true
    for (const attr of attrs) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, cursor * width * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  return { start, chain, end }
}
