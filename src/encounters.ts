import { type Plan, type V } from './plan'
import type { Walker } from './simulation'
import { clamp, smooth } from './simulation'
import type { Effect } from './audio'
import type { scenery } from './scenery'
import type { Moments } from './afterhours'
import { crossing } from './lasttake'
import { poolRoute } from './shoal'
import {
  deskPassClear,
  nightDeskRoute,
  alarmRoute,
  aisleEscape,
  stacksRoute,
  craneRoute,
  around,
  type Route,
} from './blocking'
import { obscured } from './visibility'
import * as T from 'three'

const { abs, atan2, sin, cos, hypot, min, max, PI } = Math
function ease(a: number, b: number, t: number) {
  const f = clamp((t - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
type Wave = (x: number, z: number, t: number, power: number, vx: number, vz: number) => void
// The time inside a room starts at its threshold. Pausing freezes all clocks.
// Each route is tied to its architecture; these are not camera-relative
// sprites. The same objects are rendered into the reflection and the film.
export function encounters(
  plan: Plan,
  objects: ReturnType<typeof scenery>,
  walker: Walker,
  effect: Effect,
  wave: Wave
) {
  const { cast } = objects
  const cashier: [number, number, number, number][] = [
    [23.091, 23.231, 32.475, 34.528],
    [21.777, 23.227, 32.763, 32.841],
  ]
  const high = plan.walls.filter(([a, b, c, d]) => !(a > 21 && b < 24 && c > 31 && d < 40))
  let mode = 1,
    region = '',
    start = 0,
    hour = 0,
    torch = 0
  let px = 0,
    pz = 0,
    heading = 0,
    sign = 1,
    slot = 0,
    pace = 0,
    phase = 0
  let ax = 0,
    az = 0,
    cooling = 0,
    attention = 0,
    scurry = 0,
    side = 0,
    lastStep = 0
  let dim = 0,
    front = 0,
    lastLap = 0,
    response = -20
  let path: Route,
    exit: Route,
    travel = 0,
    facing = 0,
    bias = 0,
    miss = -1,
    retire = 0,
    arrival = 0
  let take = 0,
    ring = -80,
    view = 0,
    aimTime = 0,
    delay = 0,
    lean = 0,
    current = 0
  const visits = new Map<string, number>()
  const random = (n: number) => {
    const v = Math.sin(23.621 * n + 97.27 * take + 17.31 * start) * 3147.273
    return v - Math.floor(v)
  }
  const offset = (x: number, z: number, yaw: number, u: number, v: number) =>
    [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v] as const
  const clock = new Map<string, number>()
  const visible: { i: number; x: number; y: number; z: number; weight: number }[] = []
  const triggered = new Set<string>()
  const rotation = (from: number, towards: number, speed: number, dt: number) =>
    from + clamp(around(towards - from), -dt * speed, dt * speed)
  function reset() {
    cast.clear()
    visible.length = 0
    region = ''
    attention = pace = phase = lastStep = cooling = dim = 0
    ring = -80
    view = travel = facing = lean = bias = retire = arrival = aimTime = delay = current = 0
    miss = -1
    clock.clear()
    triggered.clear()
    objects.emergency(0, 0)
    response = -20
    objects.windowShade(0, 0, 0)
  }
  const face = (x: number, z: number) => atan2(px - x, pz - z)
  const aim = (x: number, z: number) => cos(face(x, z) - heading)
  const distance = (x: number, z: number) => hypot(px - x, pz - z)
  const sees = (x: number, z: number) => !obscured(high, px, pz, x, z, -0.024)
  const sound = (key: string, interval: number, send: () => void) => {
    if (hour >= (clock.get(key) ?? -1)) {
      send()
      clock.set(key, hour + interval)
    }
  }
  const once = (key: string, send: () => void) => {
    if (triggered.has(key)) return
    triggered.add(key)
    send()
  }
  function perform(
    i: number,
    x: number,
    y: number,
    z: number,
    rotation: number,
    target: number,
    a = 0,
    b = 0,
    c = 0,
    d = 0
  ) {
    cast.show(i, [x, y, z], rotation, hour, a, b, c, d)
    if (i === 1) {
      // Assess the exposed head rather than the hidden pivot behind B4.
      const q = offset(x, z, rotation, a, 0.101 + 0.179 * min(1, abs(a) * 1.27))
      x = q[0]
      z = q[1]
    }
    if (distance(x, z) < 23 && distance(x, z) > 0.59 && sees(x, z))
      visible.push({ i, x, y: y + target, z, weight: 1 })
  }
  function aisle(room: string) {
    sign = room === 'paper' ? (pz > 0.69 ? 1 : -1) : pz < 20 ? 1 : -1
    const h = (take % 2 === 0 ? 1 : -1) * (px < 26.4 ? 1 : -1)
    // A passing silhouette is usually glimpsed across the aisle. Vary
    // the side on return visits without staging a second approach on cue.
    const across = take % 3 !== 2 || Math.abs(px - 27.146) < 1.25
    path = room === 'paper' ? stacksRoute(pz, h, across) : alarmRoute(pz)
    const entry = path.at(0)
    ax = entry.x
    az = entry.z
    facing = entry.yaw
    front = az * sign
    delay = mode === 2 ? 0.19 : 0.49 + random(6) * 0.721
    if (room === 'paper' && aim(ax, az) > 0.63 && sees(ax, az)) {
      path = stacksRoute(pz, -h, across)
      const other = path.at(0)
      ax = other.x
      az = other.z
      facing = other.yaw
    }
  }
  function pillar() {
    slot = pz < -15 ? -19.62 : pz < -7.5 ? -12.54 : -5.46
    const x = px > 48.2 && pz < -7.5 ? 50.72 : 43.68
    facing = face(x, slot)
    sign =
      abs(around(facing - heading)) > 0.276 ? Math.sign(around(facing - heading)) : take % 2 === 0 ? 1 : -1
    ax = x - 0.979 * sin(facing)
    az = slot - 0.979 * cos(facing)
    delay = mode === 2 ? 0.326 : 0.615 + random(4) * 0.693
  }
  function threshold(name: string) {
    if (region === name) return
    reset()
    region = name
    start = hour
    side = 0
    take = visits.get(name) ?? 0
    visits.set(name, take + 1)
    switch (name) {
      case 'paper':
      case 'alarm':
        aisle(name)
        break
      case 'garage':
        pillar()
        break
      case 'hotel': {
        path = nightDeskRoute(px, pz)
        const q = path.at(0)
        ax = q.x
        az = q.z
        facing = q.yaw
        delay = mode === 2 ? 0.937 : 1.414 + random(17) * 1.861
        break
      }
    }
  }
  function tick(t: number, dt: number, flash: number, events: Moments) {
    const previous = visible[0]
    cast.clear()
    visible.length = 0
    if (!mode) return
    hour = t
    torch = flash
    const p = walker.position()
    px = p.x
    pz = p.z
    heading = p.yaw
    let next = ''
    if (px > 62.12) next = ''
    else if (p.zone === '188 中庭' || p.zone === '188 连桥') next = 'court'
    else if (p.zone === '循环楼梯') next = 'stair'
    else if (p.deck) next = 'gallery'
    else if (events.night && px < 32.73) next = 'moon'
    else if (px > 56.81 && pz > 4.76) next = 'alarm'
    else if (px > 31.28 && pz > 5.11 && pz < 26.16) next = 'plant'
    else if (px > 31.04 && pz > -30.22 && pz <= 5.11) next = 'garage'
    else if (pz > 25.98 && px < 9.65) next = 'party'
    else if (pz > 26.16 && px > 9.65 && px < 50.3) next = 'hotel'
    else if (px > 21.66 && px < 31.73 && pz > -12.24 && pz < 21.04) next = 'paper'
    else if (px < 3.34 && pz < -11.7 && pz > -30.2) next = 'atrium'
    else if (mode === 2 && px < 5.39 && pz > -8.4 && pz < 9.1) next = 'pool'
    // Crossing a volume boundary cannot erase something still in frame.
    // Keep its old path until a wall or the edge of the lens masks it.
    if (
      next !== region &&
      previous &&
      !p.deck &&
      distance(previous.x, previous.z) < 22.6 &&
      aim(previous.x, previous.z) > 0.28 &&
      sees(previous.x, previous.z)
    )
      next = region
    if (next !== region) lastLap = p.laps
    threshold(next)
    const age = hour - start,
      active = mode === 2
    const seenFor = (x: number, z: number) => {
      const watching = aim(x, z) > 0.862 && sees(x, z)
      attention = clamp(attention + (watching ? 1 : -3) * dt, 0, 8)
      return watching
    }
    const nearLight = (x: number, z: number) => torch > 0.37 && aim(x, z) > 0.897 && distance(x, z) < 12
    // A pump stop opens a continuous route through the pressure doors.
    // Do not run a second copy of the V-02 encounter in the same shot.
    // The low, dry scraping is audible from the other side of a wall.
    const round = events.round
    let patrolling = false
    if (round && (events.stopped || round.active())) {
      const a = round.spot()
      const nearby = distance(a.x, a.z) < 23.8 && !p.deck
      const exposed = nearby && (aim(a.x, a.z) > 0.067 || distance(a.x, a.z) < 1.73) && sees(a.x, a.z)
      const walking = region === 'plant' && arrival > 0
      const q = round.tick(dt, events.stopped, px, pz, exposed && nearLight(a.x, a.z), exposed || walking)
      if (q && !walking) {
        if (q.rustle && nearby)
          effect('legs', q.x, q.z, exposed ? 0.315 : 0.16, 1.11 + 0.12 * cos(q.phase), 0, 1.261)
        patrolling = true
        if (nearby && (region === 'plant' || region === 'garage')) {
          const angle = clamp(around(face(q.x, q.z) - q.yaw), -0.664, 0.664)
          perform(2, q.x, 0, q.z, q.yaw, 0.352, q.phase, min(1, q.speed * 0.311), q.crouch, angle)
        }
      }
    }
    switch (region) {
      case 'court': {
        // A visitor at eye level may glimpse a cuff at the window. The
        // second pass, if any, is a floor lower and much farther apart.
        const visit = active ? 14.71 : 31.94
        const r = age % visit
        const y = (Math.floor(age / visit) + take) % 2 === 0 ? 11.314 : 8.104
        const enter = ease(0.437, 2.113, r),
          leave = ease(6.285, 8.463, r)
        const alpha = ease(0.49, 1.327, r) * ease(8.412, 7.034, r)
        const here = -1.154 + 0.935 * enter + 1.437 * leave + 0.017 * sin(r * 5.21) * (1 - enter + leave)
        objects.windowShade(here, y, alpha, r)
        if (r > 2.754 && r < 2.914)
          sound('glass', 9, () => effect('knock', 14.11, 40.63, 0.513, 1.46, 0.045, 0.328))
        if (r > 2.923 && r < 3.167)
          sound('answer', 9, () => effect('knock', 14.11, 40.63, 0.379, 1.231, 0.041, 0.309))
        if (r > 3.607 && r < 3.823)
          sound('pane', 9, () => effect('brass', 14.11, 40.63, 0.17, 0.941, 0.896, 0.759))
        break
      }
      case 'stair': {
        if (lastLap !== p.laps) {
          lastLap = p.laps
          response = t
        }
        const delay = t - response
        const far = p.laps >= 0 ? 45.61 : 40.886
        for (let i = 0; i < 4; i++) {
          const beat = 0.593 + i * 0.574
          if (delay >= beat && delay < beat + 0.165)
            sound('reply' + i, 2.1, () =>
              effect('step', far, 34.13 + i * 0.441, 0.671 - 0.064 * i, 0.661 + 0.027 * i)
            )
        }
        if (delay > 3.11 && delay < 3.31)
          sound('door', 4, () => effect('knock', 37.722, 31.331, 0.576, 0.614))
        break
      }
      case 'paper':
      case 'alarm': {
        const red = region === 'alarm'
        if (retire) {
          dim = smooth(dim, 0, 3, dt)
          if (hour > retire && !red && aim(ax, az) < 0.717) {
            take++
            aisle(region)
            retire = arrival = side = travel = attention = cooling = pace = phase = lastStep = aimTime = 0
            miss = -1
            start = t
          }
          break
        }
        if (!arrival) {
          if (red && ((pz - az) * sign < (active ? 3.57 : 4.837) || age < 0.59)) break
          if (age < delay) break
          if (
            distance(ax, az) < 3.72 ||
            (aim(ax, az) > 0.47 && sees(ax, az) && (!red || distance(ax, az) < 14.83))
          )
            break
          arrival = hour
          effect(red ? 'pull' : 'drag', ax, az, 0.553, red ? 0.781 : 0.714)
        }
        const u = hour - arrival
        const watching = seenFor(ax, az),
          lit = nearLight(ax, az) && sees(ax, az)
        const dist = distance(ax, az)
        if (watching) aimTime += dt
        const passed = red ? (pz - az) * sign < 0.38 : false
        const stare = !red && watching && attention > 0.28 && aimTime < 1.16 && dist > 7.35
        const leaveNow = red ? passed || aimTime > 5.273 + random(8) : aimTime > 0.723 + random(8) * 0.637
        if (
          !cooling &&
          ((lit && attention > 0.279) || dist < (red ? 4.794 : 6.328) || leaveNow || u > 15.9)
        ) {
          cooling = t
          side = red && (dist < 4.82 || passed) ? -1 : 1
          if (!red) {
            const { vx, vz } = walker.operator()
            side = aisleEscape(path, travel, px, pz, vx, vz).direction
          }
          if (sees(ax, az)) effect('pull', ax, az, 0.331, 1.123, 0.19, 1.993)
        }
        if (cooling && dist < 6.38) {
          const { vx, vz } = walker.operator()
          const { along, back, forward, direction } = aisleEscape(path, travel, px, pz, vx, vz)
          const wrong = side * along > 0.476 || Math.min(back, forward) < 2.354
          if (direction !== side && wrong && Math.abs(back - forward) > 0.744) {
            side = direction
            cooling = t
          }
        }
        const flight = cooling ? t - cooling : 0
        const urgent = dist < 4.47
        const turn = side === -1 ? ease(0.008, urgent ? 0.568 : 0.819, flight) : 0
        const exitPace = urgent ? 3.587 : red ? 2.661 : 2.683
        const speed =
          side === -1
            ? -exitPace * ease(urgent ? 0.037 : 0.253, urgent ? 0.411 : 0.781, flight)
            : side === 1
              ? exitPace
              : red
                ? active
                  ? 2.79
                  : 2.057
                : stare
                  ? 1.063
                  : 1.792 + 0.151 * sin(1.73 * u)
        pace = smooth(pace, speed, urgent ? 14.4 : side === -1 ? 11.72 : 5.93, dt)
        const old = travel
        travel = clamp(travel + pace * dt, 0, path.length)
        const motion = path.at(travel)
        ax = motion.x
        az = motion.z
        phase += abs(travel - old) * 4.47 + dt * turn * (1 - turn) * 13.87
        const target = motion.yaw + turn * PI
        facing += clamp(around(target - facing), -dt * 5.2, dt * 5.2)
        const rate = clamp(abs(pace) * 0.561, 0, 1)
        const gaze = clamp(around(face(ax, az) - facing), -1.028, 1.028)
        bias = smooth(
          bias,
          gaze *
            (red
              ? 0.431
              : (0.187 + 0.467 * ease(0.046, 0.541, attention)) * (1 - 0.892 * ease(0.121, 0.917, flight))),
          6.74,
          dt
        )
        if (watching && dist < 11.47 && u > 2.453)
          sound('breath', 8.573, () => effect('breath', ax, az, 0.627, 0.631))
        if (red) {
          front = az * sign
          dim = smooth(dim, 1, 3.117, dt)
          if (u > 1.313) sound('clatter', 4.89, () => effect('drag', ax, az, 0.366, 1.28))
        }
        const away = travel >= path.length - 0.0001 || (side === -1 && travel < 0.003)
        if (away && (!sees(ax, az) || aim(ax, az) < 0.279)) {
          if (miss < 0) miss = t
          if (t - miss > 0.82) {
            retire = t + (active ? 6.91 : 19.14) + random(11) * 8
            break
          }
        } else miss = -1
        perform(
          0,
          ax,
          0,
          az,
          facing,
          1.396,
          phase,
          away ? 0 : rate,
          red ? 0.619 : ease(0.189, 1.29, attention) * (0.73 - 0.383 * ease(0.11, 0.835, flight)),
          bias
        )
        if (!red && events.shift === 2 && rate > 0.53 && distance(ax, az) < 10.83 && sees(ax, az))
          once('paper-key', () => effect('drag', ax, az, 0.236, 0.864, 1.826, 0.649))
        const step = cast.figures[0].root.userData.step
        if (step >= 0 && t - lastStep > 0.151) {
          lastStep = t
          effect('step', ax, az, step ? 0.48 : 0.56, step ? 0.597 : 0.648)
        }
        break
      }
      case 'garage': {
        if (patrolling && px > 37 && pz > -0.15 && arrival === 0 && lean === 0) break
        if (retire) {
          if (hour > retire && (!sees(ax, az) || aim(ax, az) < 0.4)) {
            take++
            pillar()
            retire = cooling = attention = lean = 0
            start = t
          }
          break
        }
        const u = age - delay
        if (u < 0) break
        const [hx, hz] = offset(ax, az, facing, lean, 0.261)
        const visible = sees(hx, hz)
        const fright =
          (nearLight(hx, hz) && visible) ||
          distance(hx, hz) < 2.914 ||
          abs(around(face(ax, az) - facing)) > 1.071
        const watch = seenFor(hx, hz)
        if (events.shift === 2 && visible && Math.abs(lean) > 0.51)
          once('garage-key', () => effect('ringlet', hx, hz, 0.379))
        if (u < 0.154) sound('teeth', 11.1, () => effect('legs', ax, az, 0.391, 0.61, 0.271, 2.2))
        if (
          !cooling &&
          ((fright && u > 0.91) || u > (active ? 9.7 : 11.1) + random(12) * 3.54 || attention > 6.132)
        ) {
          cooling = t
          current = fright ? 0.63 : 1.94
          view = abs(lean)
        }
        if (cooling && t - cooling < 0.51 && visible)
          sound('flinch', 4, () => effect('breath', hx, hz, 0.439, 1.27))
        const startle = cooling ? ease(0.043, current, t - cooling) : 0
        const peek =
          0.438 * ease(0.017, 1.32, u) +
          0.433 * ease(1.321, 2.574, u) -
          0.116 * ease(4.27, 4.968, u) +
          0.096 * ease(6.497, 7.567, u)
        lean = sign * (cooling ? view * (1 - startle) : peek + 0.012 * sin(u * 2.726))
        bias = smooth(bias, clamp(around(face(hx, hz) - facing), -0.468, 0.468), watch ? 8.26 : 3.71, dt)
        if (startle === 1 && (!sees(ax, az) || aim(ax, az) < 0.231)) {
          retire = t + (active ? 4.43 : 16.63) + random(13) * 9.17
          break
        }
        perform(
          1,
          ax,
          1.25,
          az,
          facing,
          -0.047,
          lean,
          fright ? 0.119 : 1,
          -0.211 * lean + 0.037 * sin(t * 1.928),
          bias
        )
        break
      }
      case 'plant': {
        if (patrolling) break
        const wake = t - events.hiss,
          woken = wake >= 0 && wake < 1.204
        if ((woken && arrival < events.hiss) || (active && !arrival && age > 1.748 && retire < hour)) {
          const tracks = craneRoute(px > 48.31 && !woken)
          path = tracks.enter
          exit = tracks.exit
          arrival = woken ? events.hiss : hour
          const q = path.at(0)
          ax = q.x
          az = q.z
          facing = q.yaw
          side = delay = cooling = phase = pace = lean = travel = attention = 0
        }
        if (!arrival) break
        const u = t - arrival
        if (u < 0.38) break
        const lit = nearLight(ax, az) && sees(ax, az)
        const hunt = side === 1
        if (!side) {
          const left = path.length - travel
          pace = smooth(pace, min(3.331 + sin(u * 5.641) * 0.304, Math.sqrt(11.3 * left)), 10.861, dt)
          travel = min(travel + dt * pace, path.length)
          const mark = path.at(travel)
          ax = mark.x
          az = mark.z
          facing = rotation(facing, mark.yaw, 4.7, dt)
          if (travel >= path.length - 0.005) {
            side = 1
            delay = t
            pace = 0
            travel = 0
          }
        } else if (hunt) {
          // Probing with the pedipalps leads the heavier carapace. It
          // brakes before planting again to turn back into the cross pipe.
          const d = distance(ax, az)
          const goal = clamp(around(face(ax, az)), -1.179, 1.179)
          facing = rotation(facing, goal, 1.394, dt)
          if (t - delay > 0.33) sound('hush', 4.57, () => effect('breath', ax, az, 0.421, 1.134))
          if (t - delay > 2.816 + random(33) * 0.816 || d < 1.538 || (lit && t - delay > 0.917)) {
            side = 2
            cooling = t
            bias = around(exit.at(0).yaw - facing) > 0 ? 1 : -1
            effect('legs', ax, az, 0.439, 1.31, 0.733, 1.44)
          }
        } else {
          const q = exit.at(travel)
          facing = rotation(facing, q.yaw, 3.271, dt)
          const h = t - cooling
          const alignment = abs(around(q.yaw - facing))
          pace = smooth(pace, 3.633 * ease(0.916, 0.143, alignment) * ease(0.37, 0.86, h), 11.1, dt)
          travel = min(travel + pace * dt, exit.length)
          const mark = exit.at(travel)
          ax = mark.x
          az = mark.z
          if (travel >= exit.length - 0.023 && (!sees(ax, az) || aim(ax, az) < 0.27)) {
            arrival = 0
            retire = t + 6.8 + random(32) * 8.97
            break
          }
        }
        if (!hunt) sound('legs', 2.586, () => effect('legs', ax, az, 0.511, 1.273, 0.48, 2.853))
        phase += dt * (2.17 + pace * 4.247)
        const velocity = clamp(pace * 0.311, 0, 1)
        lean = smooth(lean, lit ? 0.91 : hunt ? 0.173 : 0.041, 7.39, dt)
        perform(
          2,
          ax,
          0.0,
          az,
          facing,
          0.352,
          phase,
          velocity,
          lean,
          clamp(around(face(ax, az) - facing), -0.664, 0.664)
        )
        break
      }
      case 'hotel': {
        if (events.shift === 8 && px < 34.16 && pz > 31.71 && pz < 39.12) break
        // A bell during the presentation does not teleport the attendant
        // back to the service partition or reset the pendulum.
        if (events.ring > ring && t - events.ring < 1.341 && t - ring > 12.93) ring = events.ring
        const r = t - ring
        const behind = obscured(cashier, px, pz, 22.314, 33.417)
        if (r >= 0 && (r < 15.722 || (retire === 1 && !behind && aim(22.314, 33.417) > 0.178))) {
          const to = ease(0.51, 3.351, r),
            back = ease(12.308, 15.476, r)
          const z = 33.417 + (to - back) * 1.931
          const x = 22.314 + 0.182 * (to - back)
          const angle = face(x, z) - PI / 2
          const nod = ease(3.966, 5.587, r) * ease(11.082, 9.424, r)
          const yaw = PI * 0.5 * (0.037 + 0.963 * ease(2.081, 3.269, r) + 0.961 * ease(11.758, 13.323, r))
          const turn = events.shift === 3 ? ease(4.796, 5.53, r) * ease(9.714, 7.382, r) : 0
          const glance = 0.217 * ease(3.31, 3.858, r) * ease(4.904, 4.29, r)
          const gaze =
            -glance +
            (clamp(around(angle + PI / 2 - yaw), -0.98, 0.983) * (1 - turn) + 0.779 * turn) *
              ease(1.194, 2.967, r) *
              ease(13.619, 11.77, r)
          if (r > 1.04 && r < 2.11) sound('arrive', 4.2, () => effect('knock', 22.267, 33.511, 0.29, 0.864))
          if (r > 4.92 && r < 5.73) sound('key', 4.2, () => effect('ringlet', 22.92, 35.451, 0.189))
          const rate = sin(PI * to) + sin(PI * back)
          perform(3, x, 0, z, yaw, 1.544, (to + back) * 10.54, rate, gaze, nod)
          if (obscured(cashier, px, pz, x, z)) visible.length = 0
          if (cast.figures[3].root.userData.step >= 0 && rate > 0.109) effect('step', x, z, 0.241, 0.831)
          retire = 1
          break
        }
        if (events.shift === 3 || events.shift === 7 || events.shift === 8) break
        if (retire) {
          retire = 2
          break
        }
        if (age < delay) break
        if (!arrival) {
          // Miss the pass if the operator is already at the opening.
          // The clerk never appears in the doorway that we are using.
          const { vx, vz } = walker.operator()
          if (!deskPassClear(path, px, pz, vx, vz)) {
            retire = 1
            break
          }
          if (aim(ax, az) > 0.32 && sees(ax, az)) break
          arrival = t
        }
        pace = smooth(pace, 1.039 + 0.04 * sin(hour * 1.516), 5.214, dt)
        travel = min(path.length, travel + pace * dt)
        phase += dt * pace * 5.622
        const q = path.at(travel)
        ax = q.x
        az = q.z
        facing = rotation(facing, q.yaw, 2.34, dt)
        const away = travel >= path.length
        if (away && (!sees(ax, az) || aim(ax, az) < 0.271)) {
          retire = 1
          break
        }
        const angle = around(face(ax, az) - facing)
        perform(
          3,
          ax,
          0,
          az,
          facing,
          1.428,
          phase,
          away ? 0 : 0.787,
          clamp(angle, -0.49, 0.49) * ease(2.97, 3.594, travel) * ease(4.681, 3.879, travel),
          0
        )
        if (cast.figures[3].root.userData.step >= 0) effect('step', ax, az, 0.37, 0.818)
        break
      }
      case 'party': {
        // The costume hangs from the same eight knots throughout the pass.
        // The draught reaches the cluster a moment before it reaches the hem.
        if (events.extinguish > arrival && t - events.extinguish < 1.046 && !arrival) {
          retire = cooling = 0
          arrival = events.extinguish
          sign = px < -0.247 ? 1 : -1
        }
        if (!arrival) break
        const u = t - arrival
        if (u < 0.517 || u > 23.19) {
          if (u > 23.19) arrival = 0
          break
        }
        const out = ease(0.732, 4.291, u),
          inside = ease(18.161, 22.946, u)
        const wing = out * (1 - inside)
        const pull = ease(3.453, 10.613, u) - ease(15.811, 19.61, u)
        let deck = 1 - ease(0.091, 0.453, pull)
        let x =
          -0.245 +
          sign * (2.677 * (1 - out) - 2.669 * inside) +
          wing * (-0.246 + 0.245 * sin(u * 0.78) + 0.174 * cos(u * 1.276))
        let z = 43.457 - 1.076 * wing - 4.124 * pull
        // A close approach drives the rig back towards the inaccessible
        // stage. Retreat along the depth and slip to one side, retaining
        // clearance at the operator's head even on a fast walk.
        if (!retire && u > 2.921 && u < 18.916 && distance(x, z) < 2.295) {
          retire = t
          current = px < x ? 1 : -1
          effect('pull', x, z, 0.391, 0.834, 0.271, 1.948)
        }
        if (retire) {
          const retreat = t - retire
          const slip = ease(0.024, 0.568, retreat) * ease(18, 15, u)
          x += current * 1.39 * slip
          z += max(0, 42.442 - z) * ease(0.053, 1.87, retreat)
          deck += (1 - deck) * ease(0.074, 1.92, retreat)
        }
        const draft =
          sin(t * 0.583) * 0.32 +
          0.49 * (sin(PI * out) + sin(PI * inside)) +
          sin(PI * pull) * (u < 13 ? 0.94 : -0.91)
        const gaze = around(face(x, z) - PI)
        bias = smooth(bias, clamp(gaze, -0.589, 0.589) * pull, 1.76, dt)
        const yaw = PI + bias + 0.126 * sin(t * 0.86) + sign * (1 - wing) * 1.348 - 0.132 * draft
        if (u > 1.28 && u < 1.9) sound('paper', 4, () => effect('legs', x, z, 0.35, 0.514, 0.24, 1.664))
        if (u > 4.37 && u < 15.91)
          sound('flutter', 6.83, () => effect('pull', x, z, 0.317, 0.613, 0.093, 3.841))
        if (u > 18.578) sound('sweep', 7, () => effect('legs', x, z, 0.217, 0.624, 0.641, 1.464))
        perform(4, x, 0, z, yaw, 1.397 + 0.41 * deck, pull, deck, draft)
        if (wing < 0.433) visible.length = 0
        break
      }
      case 'atrium':
      case 'moon':
      case 'pool': {
        const night = region === 'moon',
          open = region === 'pool'
        // The last tape supplies the route. Only the wake reaches the rail.
        // Leave the landing quiet until the operator looks back over the pool.
        if (night && events.shift >= 4) {
          const rt = t - events.reprise
          if (rt >= 0 && rt < 4.86 && events.shift <= 7) {
            const q = crossing(rt)
            const vx = sin(q.yaw) * 1.72,
              vz = cos(q.yaw) * 1.72
            if (q.rise > 0.116)
              sound('crossing', 0.292, () => {
                wave(q.x, q.z, t, 0.431 + 0.26 * q.rise, vx, vz)
                if (rt > 3.62) once('under', () => effect('splash', q.x, q.z, 0.401, 0.761, 0.072, 0.894))
              })
            perform(5, q.x, q.y, q.z, q.yaw, 0.1 * q.rise, q.d, q.rise, 3.61 * rt, 1.72)
            if (q.rise < 0.398) visible.length = 0
          }
          break
        }
        const channel = poolRoute(night ? -43 : open ? 0 : -19)
        if (!arrival) {
          arrival = t || 0.001
          travel = random(51) * 0.767
        }
        const q = channel.sample(travel)
        const dist = distance(q.x, q.z)
        const spooked = nearLight(q.x, q.z) || dist < 1.94
        const nextBreath = age - delay
        const rise = ease(1.721, 3.563, nextBreath) * ease(11.326, 8.695, nextBreath)
        if (nextBreath > (active || night ? 19.763 : 31.392) + random(0) * 7.36) delay = age
        if (spooked) cooling = t
        const safe = cooling ? ease(0.962, 3.139, t - cooling) : 1
        const lift = rise * safe
        lean = smooth(lean, lift, spooked ? 4.278 : 1.861, dt)
        const speed =
          (night ? 1.291 : open ? 1.059 : 0.981) +
          0.146 * cos(t * 1.769) +
          0.159 * sin(travel * 1.587) +
          0.633 * (1 - safe)
        pace = smooth(pace, speed, 2.721, dt)
        phase += dt * (2.589 + 1.28 * pace + 0.311 * sin(travel * 1.19))
        const vx = sin(q.yaw) * pace,
          vz = cos(q.yaw) * pace
        const depth = -channel.depth + 0.198
        const h = depth + (-0.183 - depth) * lean + 0.011 * sin(phase * 0.463)
        if (lean > 0.193)
          sound('ripples', 0.427, () => {
            wave(q.x + 0.104 * vx, q.z + 0.104 * vz, t, 0.326 + 0.353 * lean, vx, vz)
            if (lean > 0.76) {
              const aft = channel.sample(travel - 0.967)
              wave(aft.x, aft.z, t, 0.271, -0.68 * vz, 0.68 * vx)
              sound('fin', 2.92, () => effect('splash', q.x, q.z, 0.361, 0.659))
            }
          })
        if (spooked && lean > 0.52)
          sound('dive', 4.85, () => {
            wave(q.x, q.z, t, 0.793, vx, vz)
            effect('splash', q.x, q.z, 0.626, 0.812)
          })
        perform(5, q.x, h, q.z, q.yaw, 0.1 * lean, travel, lean, phase, pace)
        if (lean < 0.432) visible.length = 0
        travel = (travel + dt * pace) % channel.length
        break
      }
    }
    objects.emergency(dim, front)
  }
  const testPoint = new T.Vector3()
  function subject(camera: T.Camera) {
    for (const obj of visible) {
      const p = testPoint.set(obj.x, obj.y, obj.z).project(camera)
      if (p.z >= 1 || p.z <= 0 || abs(p.x) > 0.612 || abs(p.y) > 0.602) continue
      return obj.i
    }
    return -1
  }
  return {
    tick,
    subject,
    reset,
    configure: (value: number) => {
      if (mode !== value) {
        reset()
        mode = value
      }
    },
    state: () => ({
      region,
      mode,
      hour,
      visible: visible.map((v) => v.i),
      figures: cast.figures.filter((f) => f.root.visible).map((f) => f.root.position.toArray()),
    }),
  }
}
