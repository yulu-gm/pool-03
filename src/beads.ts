import type { Plan } from './plan.ts'

// One set of dimensions for the painted cylinders and the moisture on
// their underside. Radial segments run from +Z, with the bore along X.
export const wallHeights = [0.446, 1.255, 1.873, 2.206]
export const wallRadii = [0.077, 0.14, 0.089, 0.051]
export const mainRadius = 0.207
export const pipeStandOff = 0.104
export const hangerRise = 0.037
export const overheadRuns = [
  [-0.873, 0.106, 0x706b5c],
  [-0.615, 0.071, 0x827967],
  [0.53, 0.071, 0x959389],
  [0.735, 0.071, 0x8d493d],
] as const

export function beadSites(plan: Plan) {
  // Stations are measured along each tube, between the saddles. The wider
  // return clears the line beneath it. Leave the steam and hot mains dry.
  const stations = [
    [42.62, 15.66, 2, -4.25, 25.83, [2.73, 7.609, 10.028, 17.841, 24.301]],
    [42.62, 15.66, 1, 5.31, 30.67, [5.418, 15.12, 18.37, 25.244]],
    [48, 15.52, 2, -0.47, 21.65, [1.402, 10.752, 17.814]],
    [54.06, 15.66, 1, -7.55, 33.82, [8.732, 12.123, 22.76, 29.327]],
    [51.6, 9.495, -1, 1.84, 26.39, [4.184, 10.527, 20.738]],
  ] as const
  return stations.map(([x, z, index, along, period, beats]) => {
    const wall = index === -1
    const run = plan.sets.find(
      (s) => s.kind === (wall ? 'pipes' : 'overhead') && s.p[0] === x && s.p[2] === z
    )!
    const dx = Math.round(Math.cos(run.r)),
      dz = -Math.round(Math.sin(run.r))
    const [offset, radius] = wall ? [mainRadius + pipeStandOff, mainRadius] : overheadRuns[index]
    // An 18-sided pipe has a flat underside, about a millimetre above
    // the ideal tangent. At macro distance this gap is actually visible.
    const h = run.p[1] + (wall ? wallHeights[1] - radius : hangerRise - radius * Math.cos(Math.PI / 18))
    return {
      x: x + dx * along - dz * offset,
      z: z + dz * along + dx * offset,
      y: 0,
      deck: 0,
      h,
      dx,
      dz,
      radius,
      period,
      beats,
    }
  })
}
export type BeadSite = ReturnType<typeof beadSites>[number]

// Absolute impact times keep picture and sound aligned through dropped
// frames and seeks. The bead detaches one free-fall interval beforehand.
export function impact(site: { period: number; beats: readonly number[] }, now: number) {
  const { period, beats } = site
  const phase = now - Math.floor(now / period) * period
  let i = 0
  while (i < beats.length && beats[i] <= phase + 1e-9) i++
  const age = Math.max(0, phase - (i ? beats[i - 1] : beats[beats.length - 1] - period))
  const next = (i === beats.length ? beats[0] + period : beats[i]) - phase
  return { age, next }
}
