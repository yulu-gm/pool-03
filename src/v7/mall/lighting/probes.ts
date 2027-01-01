import { rooms } from '../plan'
import type { V } from '../../../galleria/kit'

// Centres offset from the taller merchandise; the reflected ray is
// reprojected against the actual shop volume, not an infinite environment.
export const cells = rooms.map(({id,x,z,w,d}) => {
  const h = id === 'foam' ? 9.7 : 4.8
  const centre: V = [x, h / 2, z]
  const probe: V = [x, Math.min(3.18, h / 2), z]
  if (id === 'foam') probe[2] -= .91
  if (id === 'store') probe[0] += 1.15
  return { centre, probe, half: [w/2, h/2, d/2] as V }
})
cells.push({ centre: [-48.575,1.48,5.95], probe: [-48.575,1.48,5.95], half: [7.625,1.48,1.1] })

// Six cosine lobes, in ±X, ±Y, ±Z order, stored below the static charts.
// Each plane occupies 100 × 64 texels and covers the entire walking plate.
export const volume = { x: -57, z: -41, nx: 100, nz: 64, y: -4.3, dy: .8, ny: 18, columns: 40 }
