import { local, world, passages, type Passage, type Floor } from './world.ts'
import type { Pose } from './contract.ts'
import type { XYZ } from './space.ts'

// Centres of the physical hand-offs in M1 coordinates. Signed normals
// point *away* from the landing's owner. N hands off within the two
// handrails, leaving the lower market's east-west aisle at z=0 clear.
type Seam = { id: Passage; x: number; z: number; y: number; nx: number; nz: number; half: number }
export const seams: Seam[] = [
  { id:'J', x:-56.2, z:5.95, y:0, nx:-1, nz:0, half:1.10 },
  { id:'K', x:-14.55, z:-8.05, y:5.8, nx:0, nz:-1, half:1.20 },
  { id:'L', x:23.95, z:-22.05, y:5.8, nx:0, nz:1, half:1.20 },
  { id:'M', x:-22.05, z:4, y:-4.55, nx:1, nz:0, half:1.10 },
  { id:'N', x:15.05, z:3.47, y:-4.55, nx:0, nz:1, half:1.35 },
]

export function crossing(p: Pose, next: XYZ): Passage | undefined {
  const toM1 = (v: XYZ) => p.floor === 'M1' ? v : local('M1', world(p.floor, v))
  const [x, y, z] = toM1([p.x, p.y, p.z])
  const [u, , v] = toM1(next)
  const sign = p.floor === 'M1' ? 1 : -1
  for (const q of seams) {
    if (!passages[q.id].includes(p.floor) || Math.abs(y - q.y) > 0.12) continue
    const bound = (x - q.x) * q.nx + (z - q.z) * q.nz
    const after = (u - q.x) * q.nx + (v - q.z) * q.nz
    if (sign * bound > 1e-6 || sign * after <= 1e-6) continue
    if (Math.abs((u - q.x) * q.nz - (v - q.z) * q.nx) < q.half) return q.id
  }
}

export function transfer(p: Pose, floor: Floor): Pose {
  const [x, y, z] = local(floor, world(p.floor, [p.x, p.y, p.z]))
  return { ...p, floor, x, y, z }
}
