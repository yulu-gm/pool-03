import { axle } from './parade/shroud.ts'
import { flights, home, returnRun, mallWalls, columns, UP, liftZ, palms, trees, seats } from './plan.ts'
import { highGap, overhead } from './parade/clearance.ts'
import type { AABB } from '../plan.ts'

type Point = [number, number]
const { abs, min, max, hypot, atan2, sin, cos, PI } = Math
// Overlapping swept envelopes for the low trolley and the folded display.
// Keep the lower radius small enough for the rear handles to clear benches.
function network(deck: number) {
  const low = [
    ...mallWalls[deck],
    // Include the hole, not just the rail, and allow for the two marquees
    // and the hanging lamps in the food court.
    ...(deck
      ? ([
          [-16, 16, -7.4, 7.4],
          [-10.5, 10.5, -13.1, -12.19],
          ...trees.map(([x, z]) => [x - 0.71, x + 0.71, z - 0.71, z + 0.71]),
          [13.24, 14.84, 7.62, 9.17],
          [-11.77, -10.32, 7.6, 9.08],
        ] as AABB[])
      : ([
          // Only the eastern palm still has its canopy. Keep enough space for
          // the shoulders to pass under the curled tips without moving them.
          ...palms.map(([x, z]) => [x - 1.1, x + 1.1, z - 1.1, z + 1.1]),
          ...seats.map(([x, z]) => [x - 1.44, x + 1.44, z - 0.39, z + 0.39]),
          [11.01, 14.62, -7.53, -3.75],
          [-22, -21.71, 1.11, 2.1],
        ] as AABB[])),
    // The return bows project beyond the last tread at both landings.
    ...flights.map((t) => {
      const lip = t.side * (deck ? t.hi : t.lo),
        end = lip + t.side * (deck ? 1 : -1) * 0.531
      return [min(end, lip), max(end, lip), t.v - t.half, t.v + t.half] as AABB
    }),
    [20.82, 22, -12.4, 12.4] as AABB,
    ...flights.map(
      (t) =>
        [
          min(t.side * t.lo, t.side * t.hi),
          max(t.side * t.lo, t.side * t.hi),
          t.v - t.half,
          t.v + t.half,
        ] as AABB
    ),
  ]
  const blocks = [...low, ...overhead[deck]].map(([a, b, c, d], i) => {
    // A circumscribed octagon preserves the turning aperture between the
    // granite fountain and the rounded returns of the escalators.
    const r = i < low.length ? 1.13 : highGap,
      e = r * Math.SQRT2
    return [a - r, b + r, c - r, d + r, a + c - e, b + d + e, a - d - e, b - c + e]
  })
  function routeFree(x: number, z: number, X = x, Z = z) {
    if (max(abs(x), abs(X)) > 20.58 || max(abs(z), abs(Z)) > 11.46) return false
    const dx = X - x,
      dz = Z - z
    const u = x + z,
      v = x - z,
      du = dx + dz,
      dv = dx - dz
    for (const [a, b, c, d, l, r, g, h] of blocks) {
      if (max(x, X) < a || min(x, X) > b || max(z, Z) < c || min(z, Z) > d) continue
      if (max(u, X + Z) < l || min(u, X + Z) > r || max(v, X - Z) < g || min(v, X - Z) > h) continue
      const first = max(
        0,
        dx ? (dx > 0 ? a - x : b - x) / dx : 0,
        dz ? (dz > 0 ? c - z : d - z) / dz : 0,
        du ? (du > 0 ? l - u : r - u) / du : 0,
        dv ? (dv > 0 ? g - v : h - v) / dv : 0
      )
      const last = min(
        1,
        dx ? (dx > 0 ? b - x : a - x) / dx : 1,
        dz ? (dz > 0 ? d - z : c - z) / dz : 1,
        du ? (du > 0 ? r - u : l - u) / du : 1,
        dv ? (dv > 0 ? h - v : g - v) / dv : 1
      )
      if (first <= last) return false
    }
    return true
  }
  // A sparse network, including the original summer parade loop. Search
  // from the nearest accessible point, never through a closed storefront.
  const points: Point[] = deck ? [] : returnRun.slice()
  for (let x = -20; x <= 20; x += 2)
    for (const z of [
      -11.03, -10.51, -10.18, -9.82, -6.28, -4.48, -2.17, 0, 2.17, 4.48, 6.28, 9.82, 10.18, 10.51, 11.03,
    ])
      if (routeFree(x, z)) points.push([x, z])
  for (const s of [-1, 1])
    for (const [x, z] of [
      [3.84, 4.41],
      [4.31, -3.59],
      [17.62, 2.33],
      [18.56, -7.12],
      [-6.45, 9.74],
      [-5.61, 7.02],
    ])
      if (routeFree(x * s, z * s)) points.push([x * s, z * s])
  for (const s of [-1, 1])
    for (const x of [-18.4, 18.4])
      for (const z of [7.3, 9.8, 10.64]) if (routeFree(x, z * s)) points.push([x, z * s])
  let links: { to: number; cost: number }[][] | undefined
  const best = new Float32Array(points.length)
  function heading(x: number, z: number, tx: number, tz: number): Point {
    if (routeFree(x, z, tx, tz)) return [tx, tz]
    if (!links) {
      links = points.map(() => [])
      for (let i = 0; i < points.length; i++)
        for (let j = 0; j < i; j++) {
          const a = points[i],
            b = points[j],
            cost = hypot(a[0] - b[0], a[1] - b[1])
          if (cost > 9 || !routeFree(...a, ...b)) continue
          links[i].push({ to: j, cost })
          links[j].push({ to: i, cost })
        }
    }
    let target = -1,
      nearest = Infinity
    for (let i = 0; i < points.length; i++) {
      const [u, v] = points[i],
        d = hypot(u - tx, v - tz)
      if (d < nearest) {
        target = i
        nearest = d
      }
    }
    best.fill(Infinity)
    best[target] = 0
    const queue = [target]
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i]
      for (const { to, cost } of links[at]) {
        const next = best[at] + cost
        if (next < best[to] - 0.0001) {
          best[to] = next
          queue.push(to)
        }
      }
    }
    let out: Point = [x, z],
      distance = Infinity
    for (let i = 0; i < points.length; i++) {
      const [u, v] = points[i],
        d = hypot(u - x, v - z) + best[i]
      if (i !== target && hypot(u - x, v - z) < 0.078) continue
      if (
        (d < distance - 0.008 || (d < distance + 0.008 && best[i] < hypot(out[0] - tx, out[1] - tz))) &&
        routeFree(x, z, u, v)
      ) {
        out = points[i]
        distance = d
      }
    }
    return out
  }
  return { routeFree, heading }
}
const storeys = [network(0), network(1)]
export const { routeFree, heading } = storeys[0]
export const upperFree = storeys[1].routeFree
export const dock = -19.78,
  cage = -23.816
// Test sightlines against the concrete returns, the mezzanine slab, columns
// and the changing height of each stair, leaving glass and handrails open.
export function obscured(x: number, y: number, z: number, X: number, Y: number, Z: number) {
  const n = Math.ceil(hypot(X - x, Y - y, Z - z) / 0.19)
  for (let j = 1; j < n; j++) {
    const f = j / n,
      u = x + (X - x) * f,
      v = z + (Z - z) * f,
      h = y + (Y - y) * f
    if (h > UP - 0.53 && h < UP + 0.034 && (abs(u) > 16 || abs(v) > 7.4)) return true
    if (h < UP && abs(v) > 12.81 && abs(v) < 13.19) {
      const store = v < 0 ? abs(u) : u
      if (abs(store - 8.8) > 1.39 || h > 3.046) return true
    }
    if (abs(u - 22) < 0.17 && (abs(v) < (h < UP ? 5 : 6.4) || abs(v) > 10.23)) return true
    if (u < -22 && (v < 2.4 || v > 5.6 || h > 2.67) && abs(v - liftZ) > 1.47) return true
    if (abs(abs(v) - 7.98) < 0.34 && columns.some((c) => abs(c - u) < 0.34)) return true
    if (h < UP)
      for (const t of flights) {
        const along = u * t.side
        if (
          abs(v - t.v) < t.half &&
          along >= t.lo &&
          along <= t.hi &&
          h < 0.28 + (UP * (along - t.lo)) / (t.hi - t.lo)
        )
          return true
      }
  }
  return false
}
const rotate = (current: number, target: number, by: number) => {
  const d = atan2(sin(target - current), cos(target - current))
  return current + max(-by, min(d, by))
}
function initial() {
  return {
    x: home[0],
    z: home[1],
    angle: -PI / 2,
    heading: -PI / 2,
    velocity: 0,
    lean: 0,
    distance: 0,
    turn: 0,
    deck: 0,
    height: 0,
    door: 0,
    transfer: 0,
    visible: false,
    ready: false,
    done: false,
    brake: 0,
    remaining: 0,
  }
}
export function parade() {
  const state = initial()
  let stage = 0,
    upstairs = 0,
    downstairs = 0,
    lastTrip = -100
  let look = 0,
    hidden = 0,
    elapsed = 0,
    timer = 0,
    tilt = 0,
    pan = 0,
    coast = 0,
    away = 0,
    watch = 0,
    goalTimer = 0
  let aim: Point = [state.x, state.z]
  let cue = -1
  function reset() {
    Object.assign(state, initial())
    stage = upstairs = downstairs = 0
    lastTrip = -100
    look = hidden = elapsed = timer = tilt = pan = coast = away = watch = goalTimer = 0
    aim = [state.x, state.z]
    cue = -1
  }
  function call(seconds: number) {
    state.ready = true
    state.remaining = Math.max(seconds, state.remaining)
    timer = max(timer, seconds + 5.311)
    goalTimer = 0
  }
  function summon() {
    if (cue !== -1 || state.done) return
    cue = state.deck || state.transfer > 1 ? returnRun.length - 1 : 0
    call(2.16)
  }
  // The landing interlocks are mechanical. Nobody sees an instantaneous
  // change of deck, even if the return cue fires in the middle of the ride.
  function transport(dt: number, x: number, y: number, z: number) {
    const s = state,
      t = s.transfer
    const door = t === 2 || t === 4 || t === 6 || t === 8,
      boarding = t === 3
    const travel = door ? 1.235 : t === 5 ? 4.573 : 3.231
    const f = min(1, (stage + dt) / travel),
      v = f * f * (3 - 2 * f)
    s.turn = 0
    if (door) {
      s.velocity = 0
      s.door = t === 2 || t === 6 ? v : 1 - v
    } else if (t === 5) {
      s.height = UP * (s.deck ? 1 - v : v)
      if (f >= 1) s.deck = 1 - s.deck
    } else {
      const at = boarding ? dock + (cage - dock) * v : cage + (dock - cage) * v
      const d = hypot(x - s.x, z - s.z),
        next = hypot(x - at, z - liftZ)
      const blocked = abs(y - s.height - 1.58) < 2.53 && next < 1.56 && next < d
      if (blocked) {
        s.velocity = 0
        return
      }
      s.heading = boarding ? -PI / 2 : PI / 2
      s.velocity = abs(s.x - at) / dt
      s.distance += abs(s.x - at)
      s.x = at
      if (f === 1) {
        s.velocity = 0
        s.brake = 0.31
      }
    }
    stage += dt
    if (f === 1) {
      stage = 0
      if (t === 8) {
        s.transfer = 0
        lastTrip = elapsed
        downstairs = upstairs = goalTimer = 0
        call(2.341)
      } else s.transfer++
    }
  }
  function tick(
    dt: number,
    x: number,
    y: number,
    z: number,
    seen: boolean,
    mode: number,
    ending: boolean,
    hold = false,
    theatre = false
  ) {
    const s = state
    const gap = hypot(s.x - x, s.z - z)
    if (!mode) {
      s.velocity = 0
      return
    }
    elapsed += dt
    timer -= dt
    coast -= dt
    if (seen) {
      if (!s.visible) {
        coast = 0.217 + 0.131 * Math.sin(elapsed) * Math.sin(elapsed)
        watch = 0
      }
      look += dt
      hidden = 0
      watch += dt
    } else {
      hidden += dt
      watch = 0
    }
    s.visible = seen
    s.brake = Math.max(0, s.brake - dt)
    if (!s.ready && (look > 0.41 || gap < 11 || elapsed > (mode === 2 ? 4.72 : 16.722))) s.ready = true
    upstairs = y > 6.36 && x < 20.15 && !theatre ? upstairs + dt : 0
    downstairs = y < 2.17 ? downstairs + dt : 0
    const curtain = ending && !s.done
    if (!s.transfer && s.ready && !s.done) {
      const ascend = upstairs > 3.9 && !s.deck && !ending
      const descend = s.deck && (downstairs > 3.4 || (curtain && !hold))
      if ((ascend || descend) && (curtain || elapsed - lastTrip > 6.4)) s.transfer = 1
    }
    if (s.transfer === 1 && !s.deck && (ending || downstairs > 2.31 || theatre)) {
      s.transfer = 0
      goalTimer = 0
    }
    if (s.transfer > 1) {
      const prev = s.velocity
      transport(dt, x, y, z)
      return inertia(dt, prev)
    }
    const docked = s.transfer === 1 && hypot(s.x - dock, s.z - liftZ) < 0.0005
    if (docked) {
      const prev = s.velocity,
        angle = s.angle
      s.velocity = 0
      s.angle = rotate(angle, PI / 2, dt * 1.37)
      s.turn = (s.angle - angle) / dt
      if (abs(cos(s.angle)) < 0.001 && sin(s.angle) > 0.99) {
        s.transfer = 2
        stage = 0
      }
      return inertia(dt, prev)
    }
    const crossing = s.transfer === 1
    const { heading, routeFree } = storeys[s.deck]
    const chase = s.remaining > 0
    s.remaining = Math.max(0, s.remaining - dt)
    const last = returnRun.length - 1
    if (curtain && !crossing && !s.deck && cue >= 0 && cue < last && !(cue === 0 && hold)) {
      const [u, v] = returnRun[cue]
      if (hypot(s.x - u, s.z - v) < 0.224) {
        cue++
        goalTimer = 0
        if (cue === 1) call(2.18)
      }
    }
    const [u, v] = returnRun[cue < 0 ? last : cue]
    const tx = crossing ? dock : ending ? u : Math.min(19.61, Math.max(-17.95, x))
    const tz = crossing ? liftZ : ending ? v : Math.min(10.997, Math.max(-10.997, z))
    const target = hypot(s.x - tx, s.z - tz)
    const range = crossing ? 0 : abs(y - s.height - 1.58) > 2.58 ? 3.73 : chase || mode === 2 ? 2.17 : 3.56
    const step = mode === 2 ? 2.774 : 1.598
    if (curtain && !crossing && !s.deck && (cue === last || cue < 0) && target < 0.176) s.done = true
    // A heavy object cannot reset to a pose on the frame that it becomes
    // visible. Its rubber tread needs half a metre or more to settle.
    if (timer < 0 && s.ready && (watch > 5.3 || (mode === 2 && hidden > 0.95))) {
      timer = 9.5 + 3 * cos(elapsed * 1.17)
      away = mode === 2 ? 1.17 : 0.758
    }
    away -= dt
    const mayMove =
      s.ready &&
      !s.done &&
      (crossing ||
        ((!s.deck || !curtain || !hold) && (curtain || chase || away > 0 || hidden > 0.414 || coast > 0)))
    goalTimer -= dt
    if (mayMove && (goalTimer <= 0 || hypot(s.x - aim[0], s.z - aim[1]) < 0.048)) {
      aim = heading(s.x, s.z, tx, tz)
      goalTimer = 0.22
    }
    const a = aim[0] - s.x,
      b = aim[1] - s.z,
      length = hypot(a, b)
    const desired = length > 0.00035 ? atan2(a, b) : s.angle
    const oldAngle = s.angle
    if (mayMove && target > (crossing ? 0.031 : curtain ? 0.1 : range - 0.126) && length > 0.013) {
      s.angle = rotate(s.angle, desired, dt * (s.velocity < 0.39 ? 1.54 : 1.024))
    }
    s.turn = (s.angle - oldAngle) / dt
    const straight = sat((cos(desired - s.angle) + 0.48) * 0.708)
    const top = crossing ? 2.35 : chase ? 3.45 : curtain ? (cue === last ? 3.17 : 2.31) : step
    const stop = crossing ? 0 : curtain ? 0.07 : range
    const near = abs(y - s.height - 1.58) < 2.71 && (x - s.x) * a + (z - s.z) * b > 0
    const allowance = max(0, min(target - stop, near ? gap - 1.71 : 100))
    const turningPoint = cue > 0 && cue < last && curtain
    const brakingDistance = turningPoint ? allowance + 0.254 : allowance
    const speed =
      mayMove && length > (crossing ? 0.00035 : 0.013)
        ? min(top * straight, Math.sqrt(4.93 * brakingDistance))
        : 0
    const prev = s.velocity
    s.velocity = min(prev + (chase ? 3.65 : 1.76) * dt, max(prev - 3.427 * dt, speed))
    const d = min(s.velocity * dt, length, allowance)
    if (d > 0) {
      const tx = s.x + (a * d) / length,
        tz = s.z + (b * d) / length
      if (routeFree(s.x, s.z, tx, tz)) {
        s.x = tx
        s.z = tz
        s.distance += d
        s.heading = desired
      } else {
        s.velocity = 0
        goalTimer = 0
      }
    } else if (allowance < 0.012 || length < 0.018) s.velocity = 0
    return inertia(dt, prev)
  }
  function inertia(dt: number, prev: number) {
    const s = state
    const acceleration = (s.velocity - prev) / dt
    if (prev > 0.002 && s.velocity <= 0.002) s.brake = 0.32
    tilt += (-0.054 * acceleration - s.lean * 35 - tilt * 4.87) * dt
    s.lean = min(0.024, max(-0.021, s.lean + tilt * dt))
    const side = s.velocity * s.turn
    pan += (side * 0.004 - pan) * min(1, dt * 4.3)
    return {
      pitch: s.lean + 0.00126 * sin(s.distance / axle),
      roll: pan + 0.0014 * sin((2 * s.distance) / axle + 0.314),
    }
  }
  return { state, tick, reset, call, summon }
}
function sat(t: number) {
  return Math.max(0, Math.min(1, t))
}
