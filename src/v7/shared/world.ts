import survey from './survey.json' with { type: 'json' }
import type { XYZ } from './space'
import type { Object3D } from 'three'

export type Floor = keyof typeof survey.origin
export type Wing = 'main' | 'mall'
export type Flags = Partial<Record<string, number>>
export const owner = (floor: Floor): Wing => floor.startsWith('M') ? 'mall' : 'main'
export const origin = survey.origin as Record<Floor, XYZ>
const mirror = (floor: Floor) => survey.mirrorX.includes(floor) ? -1 : 1
const angle = (floor: Floor) => floor === '00' ? -Math.PI / 2 : 0

// Input and camera headings are world-space, even in mirrored areas.
// Displacements have no floor origin. In particular they must not change
// sign again when the next substep lands on a non-mirrored floor.
export function localStep(floor: Floor, dx: number, dz: number) {
  const a=angle(floor), c=Math.cos(a), s=Math.sin(a)
  return [mirror(floor)*(c*dx-s*dz),s*dx+c*dz] as const
}

export function align(root: Object3D, floor: Floor) {
  root.position.set(...origin[floor])
  root.scale.x = mirror(floor)
  root.rotation.y = angle(floor)
  root.updateMatrix()
}
export function world(floor: Floor, p: XYZ): XYZ {
  const [ox, oy, oz] = origin[floor]
  const a = angle(floor), c = Math.cos(a), s = Math.sin(a), x = p[0] * mirror(floor)
  return [ox + c * x + s * p[2], oy + p[1], oz + c * p[2] - s * x]
}
export function local(floor: Floor, p: XYZ): XYZ {
  const [ox, oy, oz] = origin[floor]
  const a = angle(floor), c = Math.cos(a), s = Math.sin(a)
  const x = p[0] - ox, z = p[2] - oz
  return [mirror(floor) * (c * x - s * z), p[1] - oy, c * z + s * x]
}

export type Passage = 'J' | 'K' | 'L' | 'M' | 'N'
export type Rift = 'dispatch' | 'redial'
export const passages: Record<Passage, [Floor, Floor]> = {
  J: ['B−2', 'M1'], K: ['M1', 'M2'], L: ['M1', 'M2'],
  M: ['M1', 'M−1'], N: ['M−1', 'M1'],
}
export const connectionJ = survey.J as [XYZ, XYZ]
export const rifts = {
  dispatch: { ...survey.dispatch, source: 'L0', target: 'M−1' },
  redial:   { ...survey.redial, source: 'M1', target: 'L0' },
} as const

// The ramp is behind bayramp. The stand-in exposes only its powered side.
// No anomaly is ever inserted in the walkable graph.
export function walkTo(id: Passage, from: Floor, flags: Flags): Floor | undefined {
  const [a, b] = passages[id]
  if (from !== a && from !== b) return
  if (id === 'J' && !flags.power) return
  if (from === 'M−1' && !flags.repair) return
  return from === a ? b : a
}
export function riftTo(id: Rift, floor: Floor, room: string, flags: Flags) {
  const edge = rifts[id]
  if (floor !== edge.source || room !== edge.from || !flags.night) return
  if (id === 'redial' && (flags.power || !flags.call || flags.roller === 1)) return
  return edge
}
