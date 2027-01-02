import { local, world, passages, type Passage, type Floor } from './world.ts'
import type { Pose } from './contract.ts'
import type { XYZ } from './space.ts'

// Local centre and outward unit normal on the basis floor, independent of
// the tuple order in passages. N hands off between the two handrails.
type Seam = { id: Passage; basis: Floor; x: number; z: number; y: number; nx: number; nz: number; half: number }
export const seams: Seam[] = [
  { id:'J', basis:'M1', x:-56.2, z:5.95, y:0, nx:-1, nz:0, half:1.10 },
  { id:'K', basis:'M1', x:-14.55, z:-8.05, y:5.8, nx:0, nz:-1, half:1.20 },
  { id:'L', basis:'M1', x:23.95, z:-22.05, y:5.8, nx:0, nz:1, half:1.20 },
  { id:'M', basis:'M1', x:-22.05, z:4, y:-4.55, nx:1, nz:0, half:1.10 },
  { id:'N', basis:'M1', x:15.05, z:3.47, y:-4.55, nx:0, nz:1, half:1.35 },
]

type Exit = { seam: Seam; other: Floor; radius: number; x: number; y: number; z: number; nx: number; nz: number }
const exits=new Map<Floor,Exit[]>()
// Resolve both coordinates and directions once per floor. At the far end,
// the point one metre inside the owner lies on the outward normal there.
export function exitsFrom(floor:Floor):readonly Exit[] {
  const cached=exits.get(floor)
  if(cached)return cached
  const list:Exit[]=[]
  for(const seam of seams){
    const {id,basis,x,y,z,nx,nz}=seam
    const pair=passages[id]
    if(!pair.includes(floor))continue
    const other=pair[pair[0]===floor?1:0]
    if(basis===floor){
      list.push({seam,other,radius:id==='J'?29:18,x,y,z,nx,nz})
      continue
    }
    if(basis!==other)throw Error('Invalid seam basis: '+id)
    const [a,h,b]=local(floor,world(basis,[x,y,z]))
    const [u,,v]=local(floor,world(basis,[x-nx,y,z-nz]))
    list.push({seam,other,radius:24,x:a,y:h,z:b,nx:u-a,nz:v-b})
  }
  exits.set(floor,list)
  return list
}

export function crossing(p: Pose, next: XYZ): Passage | undefined {
  const [u, , v] = next
  for (const q of exitsFrom(p.floor)) {
    if (Math.abs(p.y - q.y) > 0.12) continue
    const bound = (p.x - q.x) * q.nx + (p.z - q.z) * q.nz
    const after = (u - q.x) * q.nx + (v - q.z) * q.nz
    if (bound > 1e-6 || after <= 1e-6) continue
    // At an actual crossing, compare both jambs in their original basis.
    // Rounding the centre into the other floor can flip a strict edge test.
    const s=q.seam
    const [x,,z]=p.floor===s.basis?next:local(s.basis,world(p.floor,next))
    if (Math.abs((x - s.x) * s.nz - (z - s.z) * s.nx) < s.half) return s.id
  }
}

export function transfer(p: Pose, floor: Floor): Pose {
  const [x, y, z] = local(floor, world(p.floor, [p.x, p.y, p.z]))
  return { ...p, floor, x, y, z }
}
