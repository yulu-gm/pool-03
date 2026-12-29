import { around, route } from './blocking'

// A closed circuit between the two pressure doors. Its clock belongs to
// the return line, not to a room visit. The first and last tangents match.
export const returnMain = route(
  1.06,
  [46.12, 3.387],
  [42.62, 3.387],
  [42.62, 15.509],
  [53.46, 15.509],
  [53.46, 3.387],
  [46.12, 3.387]
)

const { sin, cos, PI, hypot, abs, exp, min, max } = Math
const loop = (d: number) => ((d % returnMain.length) + returnMain.length) % returnMain.length
const bound = (v: number, top: number) => max(-top, min(top, v))
type SavedMeters = { charge: number; elapsed: number; arc: number; reverse: boolean }
export const readMeters = (input?: Partial<SavedMeters> | null): SavedMeters => {
  const read = (value: number | undefined, top: number) =>
    Number.isFinite(value) ? min(top, max(0, value!)) : 0
  return {
    charge: read(input?.charge, 166),
    elapsed: read(input?.elapsed, 1e7),
    arc: read(input?.arc, returnMain.length),
    reverse: input?.reverse === true,
  }
}
export type Meters = ReturnType<typeof readMeters>

export function circuit() {
  let elapsed = 0,
    arc = 0,
    sign = 1,
    yaw = 0,
    speed = 0,
    phase = 0,
    crouch = 0,
    wait = 0
  let running = false,
    exposed = false,
    nextRustle = 0
  const spot = () => returnMain.at(arc)
  function restore(idle: boolean, saved = readMeters()) {
    elapsed = idle ? saved.elapsed : 0
    arc = idle ? saved.arc : 0
    sign = idle && saved.reverse ? -1 : 1
    yaw = around(spot().yaw + (sign < 0 ? PI : 0))
    wait = speed = phase = crouch = 0
    nextRustle = elapsed + 1.7
    running = idle
    exposed = idle && elapsed > 1.86
  }
  function tick(dt: number, idle: boolean, x: number, z: number, lit: boolean, observed: boolean) {
    if (!idle && (!exposed || !observed)) {
      if (running) restore(false)
      return
    }
    if (!running) restore(true)
    elapsed += dt
    if (elapsed < 1.86) return
    // A visitor looking straight into the garage can miss the emergence.
    // Wait beyond the sight line instead of revealing the body mid-floor.
    if (!exposed && observed) return
    exposed = true
    const q = spot(),
      dx = x - q.x,
      dz = z - q.z
    const dist = hypot(dx, dz)
    const ahead = (dx * sin(q.yaw) + dz * cos(q.yaw)) * sign
    const urgent = dist < 2.46
    const fleeing = lit || dist < 3.84 || !idle
    // Backpedal while turning. A latch prevents an oscillating choice
    // at a bend or when the torch sweeps across the animal twice.
    if (dist < (lit ? 9.3 : 4.82) && ahead > 0.41 && (elapsed >= wait || urgent)) {
      sign = -sign
      wait = elapsed + 1.7
    }
    const stride = 1.96 + 0.31 * sin(elapsed * 1.61) + 0.23 * cos(elapsed * 0.76)
    // Listen at the two pipe chases. Unequal pauses put a little drift
    // between each pass, without starting new timers at the doorways.
    const rest = min(1, hypot(q.x - 48.78, q.z - 15.509) / 1.81, hypot(q.x - 49.26, q.z - 3.387) / 1.23)
    const moving = fleeing
      ? urgent
        ? 4.53
        : 3.58
      : stride * max(0.057 + 0.093 * (0.5 + 0.5 * sin(elapsed * 0.37)), rest)
    speed += (moving - speed) * (1 - exp(-(fleeing ? 10.6 : 4.88) * dt))
    arc = loop(arc + sign * speed * dt)
    const at = spot()
    yaw = around(yaw + bound(around(at.yaw + (sign < 0 ? PI : 0) - yaw), (fleeing ? 7.2 : 4.1) * dt))
    phase += dt * (2.17 + speed * 4.247)
    crouch += ((lit ? 0.883 : fleeing ? 0.42 : 0.091) - crouch) * (1 - exp(-dt * 6.4))
    const rustle = elapsed >= nextRustle && speed > 0.82
    if (rustle) nextRustle = elapsed + 1.88 + 0.479 * cos(elapsed)
    return { ...at, yaw, speed, crouch, phase, rustle }
  }
  return {
    tick,
    spot,
    restore,
    save: (charge: number) => ({ charge, elapsed, arc, reverse: sign < 0 }),
    active: () => running,
    state: () => ({ ...spot(), yaw, exposed, speed, elapsed, arc, sign }),
  }
}
export type Circuit = ReturnType<typeof circuit>
