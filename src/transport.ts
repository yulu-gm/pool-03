// Front element and tape transport. All times use the walking clock, so that
// pausing a take freezes both evaporation and the position of the head.
const sat = (v: number) => Math.max(0, Math.min(1, v))
const ramp = (a: number, b: number, x: number) => {
  const f = sat((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export function frontElement() {
  let glass = 0,
    film = 0,
    tracks = 0
  function reset() {
    glass = film = tracks = 0
  }
  function advance(x: number, y: number, z: number, wet: number, valve: number, dt: number, cut: boolean) {
    // Only steam and transitions from a cooler room condense water. Leave
    // the centre mostly clear. The metal barrel warms much slower than air.
    const plume = valve * ramp(3.56, 0.39, Math.hypot(x - 40.29, z - 17.73, (y - 1.56) * 1.6))
    const shower = ramp(5.72, 1.64, Math.hypot(x - 5.34, z - 16.888))
    const humid = Math.max(shower * 0.87, wet * 0.56 * ramp(26, 20, x))
    const air = Math.max(humid, plume)
    if (cut || dt > 0.45) {
      reset()
      glass = humid
    }
    const step = cut ? 0 : Math.min(dt, 0.1)
    glass += (air - glass) * -Math.expm1(-step / (air > glass ? 10.6 : 14.2))
    const dew = ramp(0.13, 0.86, air - glass + plume * 0.53 + shower * 0.083)
    film += (dew - film) * -Math.expm1(-step * (dew > film ? 1.27 : 0.178 + 0.12 * (1 - air)))
    tracks += step * (film + 0.9 * plume)
    return { haze: film, tracks }
  }
  return { reset, advance }
}

// A lost packet is concealed with a small cluster of neighbouring 8x8
// blocks. Do not lay a looping interference texture over the image.
export const fieldRate = 60000 / 1001
function seed(id: number) {
  const n = Math.sin(id * 32.276 + 167.021) * 15731.472
  return n - Math.floor(n)
}
export function dropout(now: number) {
  const turn = Math.floor(now / 67)
  const tick = now - 67 * turn
  const start = 22 + 34 * seed(5 * turn + 1)
  const age = Math.floor((tick - start) * fieldRate)
  if (age < 0 || age >= 3) return null
  const x = Math.floor(3 + 73 * seed(5 * turn + 2))
  const edge = Math.floor(3 + 11 * seed(5 * turn + 3))
  const y = seed(5 * turn + 4) < 0.57 ? edge : 59 - edge
  return { x, y, age, seed: seed(5 * turn + 5) }
}
