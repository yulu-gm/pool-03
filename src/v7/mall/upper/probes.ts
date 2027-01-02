import type { XYZ } from '../../shared/space.ts'
import { rooms } from './plan.ts'

// Local samples avoid the half-height partitions, tier edges and casework.
// Baked parallax uses the architectural envelope, not the shifted viewpoint.
const sample:Record<string,XYZ>={
  film:[0,2.83,-14.6],boxOffice:[-2.825,1.90,-.05],lightTrap:[-11.63,1.86,-10.35],
  filmStore:[13.09,1.86,-20.91],filmExit:[15.88,1.92,-4.3],bride:[23.95,1.81,-1.71],
  food:[-21.15,2.14,-1.24],kitchen:[-18.06,1.73,-10.2],
}
export const cells=rooms.map(({id,x,z,w,d,h})=>({
  centre:[x,h/2,z] as XYZ,half:[w/2,h/2,d/2] as XYZ,
  probe:sample[id]??[x,1.84,z] as XYZ,
}))
// One GPU material program is shared across K/L. The upstairs plate
// occupies the centre of the M1 dynamic-irradiance lattice.
export { volume } from '../lighting/probes.ts'
