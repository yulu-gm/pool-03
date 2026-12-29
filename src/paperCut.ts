import * as T from 'three'
import type { Plan } from './plan'

export const wearSpots: Plan['sets'] = [
  { kind: 'loss', p: [25.627, 0.732, 6.39], r: 0, size: 0.155, tag: 'edge' },
  { kind: 'loss', p: [14.266, 2.241, 4.34], r: 0, size: 0.186, tag: 'line' },
  { kind: 'loss', p: [28.54, 0.586, -2.394], r: -Math.PI / 2, size: 0.129, tag: 'heel' },
  { kind: 'loss', p: [17.034, 1.833, -12.44], r: 0, size: 0.094, tag: 'file' },
]

export function paperCut(o: Plan['sets'][number]) {
  const edge = o.tag === 'edge',
    line = o.tag === 'line'
  const id = Math.round((o.p[0] + o.p[2] + 40) * 213),
    width = o.size
  const length = edge ? 0.278 : line ? 0.463 : width * 1.318
  let seed = id
  function r() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const dx = 12,
    dy = 24,
    side = id % 2 ? 1 : -1
  const base = new T.PlaneGeometry(width, length, dx, dy)
  const face = base.clone()
  const L = base.getAttribute('position'),
    F = face.getAttribute('position')
  const nick = Array.from({ length: dx + 1 }, () => r())
  for (let row = 0; row <= dy; row++) {
    const t = row / dy,
      wiggle = (r() - 0.5) * 0.037
    const breadth = (line ? 0.424 : 0.296) + 0.484 * Math.pow(t, 0.67) + 0.119 * r()
    for (let j = 0; j <= dx; j++) {
      const i = j + row * (dx + 1),
        u = j / dx
      const f = side * (u - 0.5) + 0.5
      const v = t * (1 - (0.215 - 0.063 * nick[j]) * Math.pow(f, 3)) + Math.pow(t, 13) * nick[j] * 0.045
      const x =
        width *
        ((u - 0.5) * breadth + side * (wiggle + t * 0.226 + Math.sin(5.66 * t) * 0.127) + 0.019 * (r() - 0.5))
      const ridge = Math.max(0, (v - 0.51 + f * 0.24) * 1.78)
      const lift = length * (0.024 * v + 0.14 * ridge * ridge + 0.021 * Math.sin(1.74 + t * 5.23) * v)
      const y = -length * v
      L.setXYZ(i, x, y, 0.0011)
      F.setXYZ(
        i,
        x - width * side * 0.063 * ridge * ridge,
        y + length * 0.095 * ridge * ridge * ridge,
        0.0022 + lift + 0.008 * v * Math.sin(u * 3.1)
      )
    }
  }
  base.computeVertexNormals()
  face.computeVertexNormals()
  return { face, base, width, length, side }
}
