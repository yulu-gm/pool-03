// Calibrate the prismatic throw, lower opal and its reflection
// from the same relative output. The second lamp has aged further.
export const pendantTint=0xffe5bf
export const pendantFlux=[.079,.065] as const
export function opalOutput(power:number){return power*18.3}
// Each submerged fitting has the same reflector profile. The two
// central fittings have a lower output than those near the steps.
export const portFlux=.0435, centreTrim=.56, depression=.728
export const portTint=0x92bfc7
export const portGain=(middle:boolean)=>portFlux*(middle?centreTrim:1)
