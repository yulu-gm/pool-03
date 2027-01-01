import raw from './m1.json' with { type: 'json' }
import type { XZ, XYZ } from '../shared/space'

export type ShopLink = 'J'|'K'|'L'|'M'|'N'
export type Door = {
  key: string; o: string; x: number; z: number; width: number
  s: 'E'|'W'|'N'|'S'; up?: number; internal?: boolean; tag?: ShopLink
}
export type Room = {
  id: string; title: string; x: number; z: number; w: number; d: number; h: number
  l: number; t: number; right: number; b: number; doors: Door[]
}
export type Hide = {
  id: string; room: string; kind: 'desk'|'locker'; name: string
  x: number; z: number; a: number; fronts: XZ[]; note: string
}
export const rooms = raw.rooms as Room[]
export const byId = Object.fromEntries(rooms.map(r => [r.id, r]))
export const paths = raw.paths as Record<ShopLink, XYZ[]>
export const hides = raw.hides as Hide[]
export const circuits = raw.circuits
export const anchors = raw.anchors as Record<keyof typeof raw.anchors, XZ>
export const landings = raw.landings as Record<ShopLink, XZ>
export const chases = raw.chases as Array<{label:string;title:string;start:XZ;hunter:XZ;dest:XZ;exit:string;tip:string}>
export const roomAt = (x: number, z: number) => rooms.find(r => x >= r.l && x <= r.right && z >= r.t && z <= r.b)
