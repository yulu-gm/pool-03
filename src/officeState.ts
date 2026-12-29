// The chair and its Rapier cylinder use exactly the same path. The
// upholstered upper half is free to swivel independently of the spider.
export const seatAt = (f: number) => ({
  x: 12.619 + 0.044 * f,
  z: 6.327 + 0.522 * f,
  turn: 1.056 - 1.36 * f,
})
export type Plant = { steam: boolean; flame: boolean; pump: boolean; moved: boolean }
export const originalPlant = (): Plant => ({ steam: true, flame: true, pump: true, moved: false })
// Older folders did not store machinery. Restore normally-open valves,
// not guesses based on the operator's earlier notes about steam.
export function restorePlant(input?: Partial<Plant> | null): Plant {
  return {
    steam: input?.steam !== false,
    flame: input?.flame !== false,
    pump: input?.pump !== false,
    moved: input?.moved === true,
  }
}
