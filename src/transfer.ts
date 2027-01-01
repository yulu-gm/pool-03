import { UP, JOIN, CX, CZ } from './galleria/plan.ts'
import { invert, north, lobby, top, toe, spindle, throat, riser } from './galleria/marketPlan.ts'
import { STOREY } from './towers.ts'
import { well } from './levels.ts'

// All mixes are continuous in metres. A hinged door and a flight of stairs
// have very different acoustic widths, even at the same walking speed.
export function fade(a: number, b: number, x: number) {
  const f = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return f * f * (3 - 2 * f)
}
function windowAt(x: number, a: number, b: number, s: number) {
  return fade(a - s, a + s, x) * fade(b + s, b - s, x)
}
export function surroundings(x: number, y: number, z: number) {
  const tower = windowAt(x, 36.42, 47.07, 0.51) * windowAt(z, 29.97, 40.86, 1.079)
  const court = windowAt(x, 10.16, 20.74, 1.4) * windowAt(z, 29.94, 40.7, 1.36)
  const plant = fade(29.28, 34.7, x) * windowAt(z, -30.43, 26.31, 2.7)
  const lodging = fade(23.84, 28.51, z)
  const loading = windowAt(x, 48, 61.45, 2.6) * windowAt(z, -24, -5.24, 3.52)
  const deck = fade(2.74, 5.41, y) * Math.max(plant, lodging * fade(8.74, 12, x), loading) * (1 - tower)
  const high = deck * fade(6.33, 9.744, y)
  const sky = deck * windowAt(x, 32.84, 40.42, 1.65) * windowAt(z, 16.2, 26.28, 2.146)
  const exchange = deck * (1 - high) * windowAt(z, 5.11, 16.2, 2.94)
  const salt = windowAt(x, 21, 36.4, 1.76) * fade(-29.14, -32.21, z) * fade(35.26, 30.76, x)
  const tape = fade(34.83, 38.3, x) * fade(-35.6, -38.4, z)
  const pit = windowAt(x, well[0], well[1], 1.94) * windowAt(z, well[2], well[3], 1.9)
  // Red / blue bias is the residual of fluorescent, sodium and daylight.
  // Exposure and focus still come from the actual recorded image.
  const cool =
    0.037 * plant +
    0.041 * sky +
    0.047 * court +
    0.048 * salt -
    0.043 * lodging -
    0.074 * exchange -
    0.038 * tape
  const haze = 0.074 * sky + 0.061 * court + 0.054 * salt + 0.017 * exchange
  const shoulder = 0.019 * sky + 0.031 * court + 0.019 * exchange + 0.023 * tower
  const factory = plant * (1 - 0.424 * deck - 0.561 * high) * (1 - 0.871 * sky)
  const hotel = lodging * (1 - 0.344 * high - 0.324 * court) + 0.493 * tape
  const tail = Math.max(0.381 * sky, 0.431 * court, 0.119 * tower, 0.142 * pit)
  const mall = fade(JOIN, JOIN + 15, x)
  const courtLight = fade(75, 88, x) * fade(21, 6, Math.abs(z + 9)) * fade(137, 123, x)
  if (mall)
    return {
      tower: 0,
      court: 0,
      high: 0,
      plant: plant * (1 - mall),
      deck,
      sky: 0,
      exchange: 0,
      cool: cool * (1 - mall) + 0.017 * courtLight,
      haze: 0.045 * courtLight,
      shoulder: 0.024 * courtLight,
      factory: factory * (1 - mall),
      hotel: 0,
      salt: 0,
      tail: 0.21 * mall + 0.27 * courtLight,
    }
  return { tower, court, high, plant, deck, sky, exchange, cool, haze, shoulder, factory, hotel, salt, tail }
}
// Rough floor reflections follow the current slab. Sloping runs and the
// void itself have no reflective plane. Fade before changing plane.
export function floorAt(x: number, y: number, z: number) {
  if (x > JOIN) {
    const u = x - CX,
      v = z - CZ
    // Fade before a stair changes the reflection plane. No change in
    // exposure or light bank is tied to the individual tread heights.
    if (y < 3 && (v > north || (u < -33.39 && v > 5.6) || (Math.abs(u - spindle) < throat && v >= 13))) {
      let floor = invert,
        power = 1
      if (u < -33.4) {
        if (v < 10.08) {
          floor = 0
          power = fade(8.28, 7.45, v)
        } else if (v < 15.5) {
          floor = -12 * riser
          power = fade(11.88, 12.61, v) * fade(14.3, 13.6, v)
        } else if (v < 25) {
          floor = lobby
          power = fade(16.7, 17.48, v) * fade(25, 23.6, v)
        } else power = fade(25, 26.97, v)
      } else if (Math.abs(u - spindle) < throat) {
        if (v < (top + toe) / 2) {
          floor = 0
          power = fade(top, top - 0.7, v)
        } else power = fade(toe, toe + 0.8, v)
      }
      return {
        floor,
        power:
          power *
          fade(0.24, 0.97, y - floor) *
          (floor === invert ? fade(3.81, 2.86, y - floor) : fade(3.21, 2.1, y - floor)),
      }
    }
    const floor = y > UP * 0.74 ? UP : 0
    return { floor, power: fade(0.24, 0.97, y - floor) * fade(3.21, 2.1, y - floor) }
  }
  const upper = (x > 32.1 && z > -25.5 && z < 30.1) || (x > 10.1 && x < 41 && z > 26.1 && z < 30)
  const level = upper ? (y > 7.37 ? 2 : y > 3.55 ? 1 : 0) : 0
  const floor = STOREY * level
  const fadeY = fade(0.19, 0.99, y - floor) * fade(3.34, 2.09, y - floor)
  const tower = windowAt(x, 36.3, 47.2, 0.36) * fade(28.53, 30.27, z)
  const fadeSlip = level === 1 ? 1 - windowAt(x, 54.74, 57.23, 0.67) * windowAt(z, -18.79, -7.817, 0.93) : 1
  const fadeCourt = level === 2 ? 1 - windowAt(x, 10.09, 20.91, 0.49) * fade(28.2, 29.91, z) : 1
  const incline = 1 - windowAt(x, 32.823, 35.57, 0.48) * windowAt(z, 16.18, 26.22, 0.75)
  const region = level
    ? fadeSlip * fadeCourt * incline
    : Math.max(fade(29.21, 32.4, x), fade(23.02, 26.63, z) * fade(7.92, 10.27, x)) * fade(-38.97, -35.83, z)
  return { floor, power: region * fadeY * (1 - tower) }
}
