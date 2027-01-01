// Floor-local metres. All heights are absolute within the floor, including negative stairs.
export type XZ = [number, number]
export type XYZ = [number, number, number]
export type Rect = { x0: number; x1: number; z0: number; z1: number }
export type Block = Rect & {
  id: string
  bottom: number
  top: number
  transparent?: boolean
  // Narrow phase for cylinders. The rect is still used for the broad phase.
  radius?: number
}
export type Support = Rect & {
  id: string
  y: number
  dx?: number
  dz?: number
  tag?: string
}
export interface Survey {
  block(b: Block): void
  support(s: Support): void
}

export const rect = (x: number, z: number, w: number, d: number): Rect =>
  ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
export const obstacle = (id: string, x: number, z: number, w: number, d: number, top: number, bottom = 0): Block =>
  ({ id, ...rect(x, z, w, d), top, bottom })
export const contains = (r: Rect, x: number, z: number, pad = 0) =>
  x >= r.x0 - pad && x <= r.x1 + pad && z >= r.z0 - pad && z <= r.z1 + pad
export const heightAt = (s: Support, x: number, z: number) =>
  s.y + (x - s.x0) * (s.dx ?? 0) + (z - s.z0) * (s.dz ?? 0)
export const WALKER = { radius: 0.31, height: 1.75, eye: 1.586, step: 0.22 } as const
