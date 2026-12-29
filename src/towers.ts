import { court } from './courtLayout.ts'
import { rooms } from './hotelWindows.ts'
import { M, type V } from './plan.ts'
import type { Draught } from './annex.ts'

export const STOREY = 4.08
export const lower = 32.58,
  upper = 37.86
export const stairFloor = (x: number, z: number) => x > 36.36 && x < 47.1 && z > 29.69 && z < 40.76
export const atriumFloor = (x: number, z: number) => x > 10.08 && x < 20.82 && z > 29.71 && z < 40.95
export const levelNames = ['03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
const pi = Math.PI

export function towers({ flat, roof, side, block, arch, fixture, walls, steps }: Draught) {
  const south = 40.7,
    north = 29.94
  // Eight storeys fit around the former service light well. A hotel window
  // has the same spacing from every side, including at the corners.
  const a = 10.16,
    b = 20.74,
    height = 26.67
  walls.push([9.75, a, north, south], [b, 21.12, north, south])
  flat(a, b, north, south, 0, M.coping)
  side('z', a, north, south, 0, height, 1, M.facade)
  side('z', b, north, south, 0, height, -1, M.facade)
  // The third row of windows was converted into maintenance doors.
  side('x', north, a, b, 3.16, 8.16, 1, M.facade)
  side('x', north, a, b, 10.43, height, 1, M.facade)
  let start = a
  for (const x of [11.4825, 19.4175]) {
    side('x', north, start, x - 0.83, 8.16, 10.43, 1, M.facade)
    start = x + 0.83
  }
  side('x', north, start, b, 8.16, 10.43, 1, M.facade)
  side('x', south, a, b, 3.16, height, -1, M.facade)
  flat(a, b, north, south, height, M.skylit, -1, [2.81, 4.46, 6.13])
  const cast: V = [1.81, 1.198, 0.506]
  for (let i = 0; i < 8; i++) {
    const floor = 3.21 * i
    for (let j = 0; j < 4; j++) {
      const sign = j >= 2 ? -1 : 1
      const d = j % 2 ? 'z' : 'x',
        t = [north, a, south, b][j]
      const other = j % 2 ? north : a,
        span = j % 2 ? south - north : b - a
      const angle = d === 'x' ? (sign > 0 ? 0 : pi) : (sign * pi) / 2
      for (let l = 0; l < 4; l++) {
        if (i === 0 && d === 'x') continue
        const c = other + span * (0.125 + 0.25 * l)
        const lit = rooms[i][j * 4 + l]
        const y = floor + 1.684,
          plane = t + 0.041 * sign
        const p: V = d === 'x' ? [c, y, t] : [t, y, c]
        const cool = lit === 2
        if (i === 2 && j === 0 && (l === 0 || l === 3)) continue
        if (lit)
          side(
            d,
            plane,
            c - 0.851,
            c + 0.851,
            y - 0.823,
            y + 0.823,
            sign,
            M.opal,
            0,
            cool ? [0.81, 1.39, 1.636] : cast
          )
        fixture('motel', p, angle, lit ? 1 : 0, String(i) + '-' + j + '-' + l)
      }
      const origin: V = d === 'x' ? [other + span / 2, floor, t] : [t, floor, other + span / 2]
      fixture('sill', origin, angle, span)
    }
  }
  for (const x of [11.642, 19.17]) {
    for (const z of [31.573, 39.067]) {
      if (z > 39 && x > 18) continue
      block('x', z, x - 0.81, x + 0.81, 0, 0.452, 1.573, M.coping)
      fixture('green', [x, 0.452, z])
    }
  }
  // Plaques beside the two open doors.
  for (const [x, z, yaw] of [
    [12.7, north, 0],
    [18.191, north, 0],
    [15.382, south, pi],
  ]) {
    fixture('hotel-seal', [x, 1.715, z], yaw)
  }
  const [ashX, ashZ] = court.urn
  walls.push([ashX - 0.137, ashX + 0.137, ashZ - 0.137, ashZ + 0.137])
  fixture('atrium', [court.x, 0, court.z])
  // The back rail is on local -Z. Both seats look into the light well.
  for (const side of [-1, 1]) {
    const x = court.x + side * court.seat,
      z = 35.38
    block('z', x, z - 1.069, z + 1.069, 0, court.plinth, 0.467, M.coping)
    fixture('bench', [x, court.plinth, z], (-side * pi) / 2)
    const pipeX = court.x + side * court.leader,
      lampX = court.x + side * court.bollard
    walls.push([pipeX - 0.124, pipeX + 0.124, court.drainZ - 0.128, court.drainZ + 0.128])
    for (const lampZ of [court.z - court.lampZ, court.z + court.lampZ])
      walls.push([lampX - 0.119, lampX + 0.119, lampZ - 0.119, lampZ + 0.119])
  }
  // Two physical landings open onto the service floors. The return to
  // the first flight takes place at the far turn, behind the stair wall.
  const low = -2,
    high = 4
  const left = 39.22,
    right = 46.98,
    railL = 42.439,
    railR = 43.793
  walls.push(
    [36.38, 36.59, north, south],
    [36.57, 39.22, 32.51, south],
    [39.025, 39.22, north, 30.934],
    [39.025, 39.22, 32.404, south],
    [railL - 0.06, railR + 0.06, lower - 0.05, upper + 0.05],
    [right, 50.12, north, south]
  )
  // Only the floor below the player's feet participates in collision.
  steps.push([43.106, right, north, lower, STOREY], [left, right, upper, south, STOREY * 0.5])
  for (let i = 0; i < 12; i++) {
    const z = lower + i * 0.44
    steps.push([left, railL, z, z + 0.44, (i + 1) * 0.17])
    steps.push([railR, right, z, z + 0.44, STOREY - i * 0.17])
  }
  const h0 = low * STOREY,
    h1 = high * STOREY,
    concrete = M.service
  side('z', right, north, south, h0, h1, -1, concrete)
  side('x', south, left, right, h0, h1, -1, concrete)
  side('x', north, 36.59, right, h0, 0, 1, concrete)
  side('x', north, 38.346, right, 3.16, h1, 1, concrete)
  side('x', north, 36.59, 38.346, 3.16, STOREY, 1, concrete)
  for (const j of [1, 2])
    side('x', north, 36.59, 38.346, j * STOREY + 2.46, j === 1 ? 2 * STOREY : h1, 1, concrete)
  side('z', left, 32.404, south, h0, h1, 1, concrete)
  side('z', left, north, 30.934, h0, h1, 1, concrete)
  side('z', 36.59, north, 32.514, h0, h1, 1, concrete)
  side('x', 32.514, 36.59, 39.22, h0, h1, -1, concrete)
  flat(left, right, north, south, h0 - 0.04, M.riser)
  roof(left, right, north, south, h1, concrete)
  function panel(x0: number, x1: number, z0: number, z1: number, y: number) {
    flat(x0, x1, z0, z1, y, M.riser)
    roof(x0, x1, z0, z1, y - 0.18, M.riser)
  }
  for (let j = low; j < high; j++) {
    const y = j * STOREY
    side('z', left, 30.934, 32.404, y + 2.52, y + STOREY, 1, concrete)
    side('z', 39.025, 30.934, 32.404, y + 2.52, y + STOREY, -1, concrete)
    side('z', 39.025, north, 30.934, y, y + STOREY, -1, concrete)
    side('z', 39.025, 32.404, 32.514, y, y + STOREY, -1, concrete)
    for (const z of [30.934, 32.404]) side('x', z, 39.025, 39.22, y, y + 2.52, z < 31 ? 1 : -1, concrete)
    roof(39.025, 39.22, 30.934, 32.404, y + 2.52, concrete)
    panel(36.59, left, north, 32.514, y)
    panel(left, right, north, lower, y)
    panel(left, right, upper, south, y + STOREY * 0.5)
    side('x', lower, railL, railR, y - 0.18, y, 1, M.riser)
    side('x', upper, railL, railR, y + STOREY * 0.5 - 0.18, y + STOREY * 0.5, -1, M.riser)
    for (const s of [1, -1]) {
      const x0 = s === 1 ? left : railR,
        x1 = s === 1 ? railL : right
      for (let i = 0; i < 12; i++) {
        const z = lower + i * 0.44
        const h = y + (s === 1 ? (i + 1) * 0.17 : STOREY - i * 0.17)
        panel(x0, x1, z, z + 0.44, h)
        const front = s === 1 ? z : z + 0.44
        side('x', front, x0, x1, h - 0.17, h, -s, M.riser)
        side('x', front, x0, x1, h - 0.35, h - 0.18, s, M.riser)
        side('z', s === 1 ? x1 : x0, z, z + 0.44, h - 0.348, h, s, M.riser)
      }
      const z0 = s > 0 ? north : south,
        yy = y + (s > 0 ? 0 : STOREY * 0.5)
      const c = s > 0 ? 44.682 : 41.527
      side(
        'x',
        z0 + s * 0.128,
        c - 0.762,
        c + 0.762,
        yy + 2.79,
        yy + 3.017,
        s,
        M.opal,
        0,
        s > 0 ? [9.78, 14.45, 13.78] : [14.92, 12.43, 7.43]
      )
      fixture('stair-run', [s > 0 ? railL : railR, yy, s > 0 ? lower : upper], s > 0 ? 0 : pi)
      fixture('stair-wall', [c, yy, z0], s > 0 ? 0 : pi, 1, String(j))
    }
    flat(37.13, 38.44, 30.327, 30.762, y + 2.922, M.opal, -1, [3.323, 4.848, 4.917])
    if (j >= 0 && j <= 2) fixture('stair-lobby', [37.783, y, 31.58], 0, 1, String(j))
  }
}
