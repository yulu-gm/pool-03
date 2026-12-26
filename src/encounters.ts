import { type Plan, type V } from './plan'
import type { Walker } from './simulation'
import { clamp, smooth } from './simulation'
import type { Effect } from './audio'
import type { scenery } from './scenery'
import type { Moments } from './afterhours'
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
  const clock = new Map<string, number>()
  const visible: { i: number; x: number; y: number; z: number; weight: number }[] = []
  const triggered = new Set<string>()
  function reset() {
    cast.clear()
    visible.length = 0
    region = ''
    attention = pace = phase = lastStep = cooling = dim = 0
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
    coverage: number,
    a = 0,
    b = 0,
    c = 0,
    d = 0
  ) {
    const fade = coverage * ease(0.977, 1.816, distance(x, z))
    if (fade < 0.008) return
    cast.show(i, [x, y, z], rotation, hour, a, b, c, d, fade)
    if (fade > 0.54 && distance(x, z) < 23 && sees(x, z))
      visible.push({ i, x, y: y + target, z, weight: fade })
  }
  function threshold(name: string) {
    if (region === name) return
    reset()
    region = name
    start = hour
    side = 0
    switch (name) {
      case 'paper': {
        sign = pz > 1 ? 1 : -1
        ax = 27.13
        az = sign > 0 ? -10.156 : 12.123
        break
      }
      case 'alarm': {
        sign = pz < 20 ? 1 : -1
        ax = 58.62
        az = sign > 0 ? 6.21 : 43.47
        front = az
        break
      }
      case 'garage': {
        slot = pz < -15 ? -19.62 : pz < -7.5 ? -12.54 : -5.46
        ax = px > 48.2 ? 50.72 : 43.68
        sign = px > ax ? -1 : 1
        az = slot + (pz < slot ? 1 : -1) * 1.03
        break
      }
      case 'hotel': {
        sign = px < 29 ? 1 : -1
        ax = sign > 0 ? 20.37 : 38.43
        az = pz > 35 ? 42.65 : 28.08
      }
    }
  }
  function tick(t: number, dt: number, flash: number, events: Moments) {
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
    if (p.zone === '188 中庭') next = 'court'
    else if (p.zone === '循环楼梯') next = 'stair'
    else if (events.night && px < 32.73) next = 'moon'
    else if (px > 56.81 && pz > 4.76) next = 'alarm'
    else if (px > 31.28 && pz > 5.11 && pz < 26.16) next = 'plant'
    else if (px > 31.04 && pz > -30.22 && pz <= 5.11) next = 'garage'
    else if (pz > 25.98 && px < 9.65) next = 'party'
    else if (pz > 26.16 && px > 9.65 && px < 50.3) next = 'hotel'
    else if (px > 21.66 && px < 31.73 && pz > -12.24 && pz < 15.99) next = 'paper'
    else if (px < 3.34 && pz < -11.7 && pz > -30.2) next = 'atrium'
    else if (mode === 2 && px < 5.39 && pz > -8.4 && pz < 9.1) next = 'pool'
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
    switch (region) {
      case 'court': {
        const visit = active ? 12 : 21.13
        const r = age % visit
        const y = Math.floor(age / visit) % 2 === 0 ? 11.314 : 8.104
        const enter = ease(0.916, 3.354, r),
          leave = ease(7.345, 9.177, r)
        const alpha = ease(0.66, 1.89, r) * ease(9.203, 8.14, r)
        const here = -0.966 + 0.781 * enter + 1.176 * leave
        objects.windowShade(here, y, alpha)
        if (r > 2.41 && r < 2.87) sound('glass', 9, () => effect('knock', 14.11, 40.63, 0.72, 1.39))
        if (r > 2.97 && r < 3.31) sound('answer', 9, () => effect('knock', 14.11, 40.63, 0.53, 1.164))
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
      case 'paper': {
        const loop = active ? 21 : 42
        const cycle = age % loop,
          u = cycle - (active ? 0.47 : 1.96)
        if (u <= 0) {
          attention = pace = phase = cooling = lastStep = 0
          az = sign > 0 ? -10.156 : 12.123
          break
        }
        const dist = distance(ax, az)
        const watch = seenFor(ax, az)
        const lit = nearLight(ax, az)
        const before = (pz - az) * sign > 0
        if (cooling == 0 && (dist < 2.77 || !before || (lit && attention > 0.6) || u > 17)) cooling = t
        const retreat = cooling > 0
        const leave = retreat ? t - cooling : -1
        const reveal = ease(0, 1.26, u) * ease(1.81, 0.26, leave)
        if (reveal < 0.008) break
        const speed = retreat
          ? -2.166
          : watch && (attention > 4.04 || dist < 6.87)
            ? 0.0
            : watch
              ? 0.82
              : 1.84
        pace = smooth(pace, speed, 6, dt)
        az = clamp(az + dt * sign * pace, -10.85, 12.81)
        phase += dt * pace * 3.303
        const rate = clamp(abs(pace) * 0.751, 0, 1)
        if (phase > lastStep + PI * 0.99) {
          lastStep = phase
          effect('step', ax, az, 0.57, 0.634)
        }
        if (leave > 0) lastStep = phase
        if (u > 1 && u < 3.1) sound('wire', loop - 2, () => effect('drag', ax, az, 0.75, 0.71))
        if (watch && dist < 10.4 && u > 2.63)
          sound('breath', 7.8, () => effect('breath', ax, az, 0.91, 0.687))
        if (leave > 0 && leave < 0.4)
          sound('retreat', 3, () => effect('pull', ax, az, 0.436, 1.19, 0.17, 1.892))
        const yaw = sign === 1 ? 0 : PI
        const faceYaw = face(ax, az) - yaw
        perform(
          0,
          ax,
          0,
          az,
          yaw,
          1.412,
          reveal,
          phase,
          rate,
          ease(0.6, 4.79, attention) * 0.619,
          clamp(atan2(sin(faceYaw), cos(faceYaw)), -0.771, 0.771)
        )
        break
      }
      case 'alarm': {
        // The lit route runs away from the entrance. Meeting the figure
        // head on or taking a side passage always ends the pursuit.
        const advance = (pz - az) * sign
        if (!side && (advance > 5.09 || (active && advance > 3.45)) && age > 0.79) {
          side = 1
          scurry = hour
          effect('pull', ax, az, 0.604, 0.73)
        }
        if (!side) break
        const u = hour - scurry
        if (
          !cooling &&
          (distance(ax, az) < 2.53 || u > 16.71 || (nearLight(ax, az) && seenFor(ax, az) && attention > 0.52))
        )
          cooling = t
        const retreat = cooling > 0,
          h = retreat ? t - cooling : 0
        const fade = ease(0.0, 0.96, u) * ease(1.55, 0.0, h)
        const speed = retreat ? -2.31 : active ? 2.79 : 1.81
        pace = smooth(pace, speed, 4, dt)
        az = clamp(az + pace * sign * dt, 6.11, 43.762)
        phase += dt * pace * 3.881
        if (!retreat && phase > lastStep + PI) {
          lastStep = phase
          effect('step', ax, az, 0.574, 0.668)
        }
        if (fade > 0.3 && u > 1.21) sound('clatter', 4.85, () => effect('drag', ax, az, 0.486, 1.256))
        front = az * sign
        dim = fade
        perform(0, ax, 0, az, sign === 1 ? 0 : PI, 1.32, fade, phase, 0.97, 0.659, 0.0)
        break
      }
      case 'garage': {
        const period = active ? 14.61 : 27.88,
          r = age % period
        if (r < 0.52) {
          cooling = 0
          break
        }
        let peep = ease(0.52, 2.66, r) * ease(active ? 11.87 : 14.7, active ? 9.6 : 12.63, r)
        const x = ax - sign * 0.923 * peep
        const z = az
        const fright = nearLight(x, z) || distance(x, z) < 3.69
        if (fright && !cooling && peep > 0.22) cooling = t
        if (cooling) peep *= ease(1.18, 0.23, t - cooling)
        const here = ax - sign * 0.923 * peep
        const outward = sees(here, z)
        if (peep > 0.46 && outward)
          sound('teeth', 11.1, () => effect('legs', here, z, 0.465, 0.658, 0.271, 2.2))
        if (cooling && t - cooling < 0.51) sound('flinch', 4, () => effect('breath', here, z, 0.57, 1.27))
        perform(
          1,
          here,
          1.25,
          z,
          face(here, z),
          0.012,
          ease(0.086, 0.65, peep),
          -0.116 * sign,
          fright ? 0.228 : 1,
          -0.067 * sign
        )
        break
      }
      case 'plant': {
        const wake = t - events.hiss,
          woken = wake >= 0.0 && wake < 11.51
        if (!woken && (!active || age < 1.13)) break
        const u = woken ? wake : (age - 1.13) % 19
        const fade = ease(0.37, 1.384, u) * ease(10.93, 9.28, u)
        if (fade < 0.006) break
        const travel = ease(0.87, 4.77, u)
        const away = ease(6.73, 10.81, u)
        const east = px > 48 && !woken
        const x = (east ? 53.73 : 42.753) - 0.858 * travel + sin(1.561 * u) * 0.287
        const z = 9.17 + travel * 6.51 - 9.3 * away
        const hunt = travel > 0.86 && away < 0.09
        const yaw = hunt ? face(x, z) : ease(6.27, 7.508, u) * PI
        const speed = hunt ? 0.11 : 0.82
        phase += dt * speed * 12.62
        sound('legs', 3.26, () => effect('legs', x, z, 0.654, hunt ? 0.77 : 1.43, 0.48, 3.996))
        if (hunt) sound('hush', 4.657, () => effect('breath', x, z, 0.51, 1.144))
        perform(2, x, 0.0, z, yaw, 0.419, fade, phase, speed, nearLight(x, z) ? 0.86 : 0.06)
        break
      }
      case 'hotel': {
        const r = t - events.ring
        if (r < 18.34 && r >= 0.0) {
          const x = 22.418,
            z = 35.387
          const shift = ease(0.734, 3.143, r) * ease(17.16, 14.247, r)
          const angle = face(x, z) - PI / 2
          const nod = ease(3.93, 5.864, r) * ease(10, 8.83, r)
          const gaze = atan2(sin(angle), cos(angle))
          if (r > 1.18 && r < 2.33) sound('arrive', 4.2, () => effect('knock', 22.176, 35.05, 0.37, 0.824))
          if (r > 5.48 && r < 6.31) sound('key', 4.2, () => effect('bell', 22.99, 35.43, 0.29, 0.62))
          perform(
            3,
            x,
            -0.941 * (1 - shift),
            z,
            PI / 2,
            1.586,
            ease(0.062, 0.52, shift),
            0,
            0,
            clamp(gaze, -1.04, 1.04),
            nod
          )
        } else {
          const u = (age % (active ? 22 : 49)) - (active ? 1.044 : 3.28)
          const path = clamp(u, 0, 12.938)
          const z = az,
            x = ax + sign * path * 0.697
          const fade = ease(0, 1.334, u) * ease(13.73, 11.828, u) * ease(1.58, 3.09, distance(x, z))
          if (fade > 0.033) {
            const yaw = sign > 0 ? PI / 2 : -PI / 2
            const angle = face(x, z) - yaw
            if (aim(x, z) > 0.29) sound('heel', 0.741, () => effect('step', x, z, 0.351, 0.81))
            perform(
              3,
              x,
              0,
              z,
              yaw,
              1.293,
              fade,
              path * 4.34,
              0.765,
              clamp(atan2(sin(angle), cos(angle)), -1.126, 1.126) * ease(9, 4, distance(x, z)),
              0.037
            )
          }
        }
        break
      }
      case 'party': {
        const u = t - events.extinguish
        if (u < 0.3 || u > 24 || events.candles > 0.233) break
        const drift = ease(1, 9.47, u) * ease(21.9, 16.224, u)
        const x = -0.163 - 0.461 * drift + 0.241 * sin(u * 0.801),
          z = 41.298 - 3.219 * drift
        const fade = ease(0.661, 2.58, u) * ease(21.79, 19.677, u)
        if (u > 1.28 && u < 1.9) sound('paper', 4, () => effect('legs', x, z, 0.417, 0.514, 0.24, 1.664))
        if (u > 4.37 && u < 15.91)
          sound('flutter', 6.83, () => effect('pull', x, z, 0.37, 0.613, 0.093, 3.841))
        perform(4, x, 0, z, face(x, z), 1.483, fade, drift)
        break
      }
      case 'atrium':
      case 'moon':
      case 'pool': {
        const night = region === 'moon'
        const open = region === 'pool'
        const u = age % (active || night ? 19.6 : 34.1)
        const angle = u * 0.367 - 1.174
        const a = night ? 1.29 : 1.593,
          b = night ? 4.104 : 2.213
        const x = (night ? 25.843 : open ? -1.22 : -3.676) + a * sin(angle)
        const z = (night ? -43.37 : open ? -0.198 : -21.28) + b * cos(angle)
        const vx = a * cos(angle) * 0.367,
          vz = -b * sin(angle) * 0.367
        const rise = ease(0.8, 2.973, u) * ease(14, 11.197, u)
        const fade = ease(0.18, 1.91, u) * ease(15.172, 13.229, u)
        if (fade < 0.005) break
        const lift = rise * ease(1.317, 2.465, distance(x, z)) * (nearLight(x, z) ? 0.047 : 1)
        pace = smooth(pace, lift, 2.62, dt)
        if (pace > 0.23)
          sound('ripples', 0.53, () => {
            wave(x, -0.064 + z, t, 0.434 + 0.232 * pace, vx, vz)
            if (pace > 0.45) sound('fin', 2.55, () => effect('splash', x, z, 0.447, 0.689))
          })
        perform(5, x, -0.507 + pace * 0.154, z, atan2(vx, vz), 0.213 * pace, fade, angle, pace)
        break
      }
    }
    objects.emergency(dim, front)
  }
  const testPoint = new T.Vector3()
  function subject(camera: T.Camera) {
    for (const obj of visible) {
      const p = testPoint.set(obj.x, obj.y, obj.z).project(camera)
      if (p.z >= 1 || p.z <= 0 || abs(p.x) > 0.46 || abs(p.y) > 0.543) continue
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
