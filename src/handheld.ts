// A shoulder, elbow and wrist carry the camera. Locomotion and the user's aim are
// integrated elsewhere. Springs here are perturbations in the operator's local axes.
const { sin, cos, abs, exp, PI, min, max, tanh } = Math
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const bound = (v: number, a: number, b: number) => max(a, min(b, v))

// Smooth, deterministic random process at several time scales. Hand movement does
// not reset on successive steps, and a saved path can be replayed at another fps.
const memory = (() => {
  const a = new Float32Array(2048)
  let s = 0x569ab
  for (let i = 0; i < a.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    a[i] = s / 2147483648 - 1
  }
  return a
})()
function noise(t: number) {
  const i = Math.floor(t),
    f = t - i
  return mix(memory[i & 2047], memory[(i + 1) & 2047], f * f * (3 - 2 * f))
}
class Spring {
  x = 0
  v = 0
  constructor(
    readonly w: number,
    readonly zeta: number
  ) {}
  reset() {
    this.x = 0
    this.v = 0
  }
  tick(target: number, dt: number) {
    // Implicit damping is stable at both mouse and low frame rates.
    this.v = (this.v + (target - this.x) * this.w * this.w * dt) / (1 + 2 * this.zeta * this.w * dt)
    this.x += this.v * dt
  }
}
export interface Movement {
  phase: number
  walk: number
  water: number
  pace: number
  step: number
  strafe: number
  run: number
  yawSpeed: number
  pitchSpeed: number
  fore: number
  side: number
  vy: number
  low: number
  zoom: number
}
export function handheld() {
  const side = new Spring(22.4, 0.68),
    up = new Spring(26.3, 0.65),
    forward = new Spring(19.4, 0.75)
  const yaw = new Spring(19.7, 0.68),
    pitch = new Spring(21.2, 0.63),
    roll = new Spring(15.9, 0.71)
  const shock = new Spring(34.1, 0.49),
    twist = new Spring(30.7, 0.57)
  const states = [side, up, forward, yaw, pitch, roll, shock, twist]
  let time = 0,
    weight = 1,
    scatter = 0,
    previousFore = 0,
    previousSide = 0,
    previousVY = 0,
    jerk = 0
  let scale = 1,
    plantIndex = 0,
    lastWalking = 0
  function reset() {
    states.forEach(x => x.reset())
    weight = 1
    time = scatter = previousFore = previousSide = previousVY = jerk = plantIndex = lastWalking = 0
  }
  function plant(leg: number, power: number, submerged: number, stair: number, carpet: boolean) {
    plantIndex++
    scatter = noise(4.138 * plantIndex + 56.39)
    weight = 1 + 0.13 * noise(plantIndex * 7.3 + 0.86) + 0.026 * leg
    const contact = power * weight * (1 - 0.38 * submerged) * (1 + 0.23 * stair) * (carpet ? 0.84 : 1)
    // Short transmitted impact followed by a slower elbow response.
    up.v -= 0.186 * contact
    forward.v += 0.081 * contact
    side.v += 0.043 * leg * contact
    pitch.v -= 0.061 * contact
    shock.v -= 0.194 * contact
    twist.v += leg * (0.104 + 0.067 * scatter) * contact
    yaw.v += leg * (0.019 + 0.038 * scatter) * contact
    jerk += contact
  }
  function tick(m: Movement, dt: number) {
    time += dt
    const k = m.phase
    const striding = m.walk * (1 - 0.26 * m.water) * (1 - 0.17 * m.low)
    const energy = striding * (1 + 0.47 * m.run) * weight
    const rolling = sin(k - 0.16),
      heel = cos(k * 2 - 0.49),
      support = sin(k * 2 - 0.54)
    const gait = energy * (1 - 0.31 * m.step)
    const alter = sin(k * 0.496 + 0.51)
    const inward = sin(k - 0.26 + 0.18 * scatter)
    const foreChange = m.fore - previousFore
    const sideChange = m.side - previousSide
    const fallChange = m.vy - previousVY
    previousFore = m.fore
    previousSide = m.side
    previousVY = m.vy
    lastWalking = energy
    jerk *= exp(-dt * 10.6)

    // A quick start briefly leaves the camera behind, while braking carries
    // it past the hand. This also responds to collisions and turning corners.
    forward.v -= bound(foreChange, -0.55, 0.55) * 0.224
    side.v -= bound(sideChange, -0.55, 0.55) * 0.185
    pitch.v += bound(foreChange, -0.55, 0.55) * 0.104 - bound(fallChange, -0.7, 0.7) * 0.081
    roll.v += bound(sideChange, -0.55, 0.55) * 0.134
    yaw.v -= bound(sideChange, -0.55, 0.55) * 0.078

    side.tick(gait * (0.043 * rolling + 0.0068 * support + 0.0047 * alter) + 0.01 * m.strafe, dt)
    up.tick(
      gait * (-0.028 * heel + 0.0057 * inward + 0.0038 * sin(4 * k + 0.36)) - 0.006 * m.run - 0.0045 * m.vy,
      dt
    )
    forward.tick(gait * (0.0134 * cos(k + 0.14) + 0.011 * support) - 0.018 * m.run + 0.009 * m.low, dt)

    const pan = tanh(m.yawSpeed * 0.66),
      tilt = tanh(m.pitchSpeed * 0.82)
    const brace = 1 / Math.pow(m.zoom, 0.49)
    const panGrip = pan * (1 - 0.28 * m.low)
    // Nearly independent joints: an alternating shoulder turn, a nod, and
    // a slight roll toward the load-bearing foot. No rotation is integrated
    // into the operator's control heading, so the reticle never drifts away.
    yaw.tick(
      brace * energy * (0.0096 * cos(k + 0.32) + 0.0034 * support + 0.0028 * scatter * alter) -
        0.011 * panGrip +
        0.004 * m.strafe,
      dt
    )
    pitch.tick(
      brace * energy * (-0.0078 * heel + 0.0033 * inward + 0.0034 * support + 0.0028 * alter) -
        0.009 * tilt -
        0.0047 * m.run +
        0.0103 * tanh(m.vy * 0.86) +
        0.0022 * m.strafe,
      dt
    )
    roll.tick(
      brace *
        (energy * (0.0139 * inward - 0.0034 * support + 0.0026 * scatter + 0.003 * alter) -
          0.0238 * panGrip -
          0.018 * m.strafe +
          0.005 * tilt * pan),
      dt
    )
    shock.tick(0, dt)
    twist.tick(0, dt)
  }
  function pose(idle: number, zoom: number) {
    const t = time + idle
    const b = t * 1.59 + 0.31 * noise(t * 0.42 + 4)
    const breathing = sin(b) + 0.28 * sin(2 * b - 0.7)
    const adjust = noise(t * 0.93 + 147.7)
    const effort = 1 + 0.61 * lastWalking + 0.86 * jerk
    const hand =
      effort * (0.00073 * noise(t * 9.36 + 2.3) + 0.00044 * noise(t * 17.54 + 2) + 0.00016 * sin(56.7 * t))
    const arm = effort * (0.00127 * noise(t * 3.41 + 76) + 0.00083 * noise(t * 5.34 + 7))
    const grip = 1 / Math.pow(zoom, 0.34)
    return {
      right: scale * bound(side.x + 0.0023 * breathing + 0.0021 * adjust, -0.082, 0.082),
      rise: scale * bound(up.x + 0.006 * breathing + 0.0021 * noise(t * 1.85 + 14), -0.092, 0.092),
      fore: scale * bound(forward.x + 0.0037 * sin(b - 0.43), -0.057, 0.057),
      yaw:
        scale *
        (yaw.x +
          twist.x * 0.47 +
          grip * (0.0032 * noise(t * 0.79 + 34) + 0.0017 * breathing + arm) +
          0.91 * hand),
      pitch:
        scale *
        (pitch.x +
          shock.x +
          grip * (0.0031 * breathing + 0.0033 * noise(t * 1.31 + 66.1) + 0.85 * arm) -
          hand),
      roll:
        scale *
        (roll.x + twist.x - 0.0054 + 0.0053 * adjust + 0.0026 * noise(t * 2.13 + 109) + hand * 0.54),
    }
  }
  return {
    tick,
    pose,
    plant,
    reset,
    setIntensity: (s: number) => {
      scale = bound(s, 0, 1.5)
    },
  }
}
