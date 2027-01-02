// Gravity release from the wet bleeder lip (.695 m) to the trapped waste
// (.273 m). Shift the phase to land the first drop 340 ms into a new film.
// A single clock drives the model and the sound, including after a restore.
const fall=Math.sqrt(2*.422/9.81)
const period=5.84
export function sumpPhase(t:number):{y:number;cycle:number}{
  const pos=t+period-.34
  const n=Math.floor(pos/period)
  const r=pos-n*period
  const i=r<1.08?0:r<2.81?1:r<4.04?2:3
  const until=(i===0?1.08:i===1?2.81:i===2?4.04:period)-r
  return {y:Math.max(0,1-until/fall)**2,cycle:n*4+i}
}
