import { handheld } from './handheld'
import RAPIER from '@dimforge/rapier3d-compat'
import { ground, type Plan, SEA, type AABB } from './plan'

const { exp, cos, sin, min, max, hypot, PI, abs } = Math
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi))
export const smooth = (v: number, w: number, a: number, dt: number) => v + (w - v) * (1 - exp(-a * dt))
function blend(a: number, b: number, v: number) {
  const x = clamp((v - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}
export const START = { x: -1.965, z: 9.54, yaw: -0.192, pitch: -0.129, fov: 66 }
export const shots = [
  [START.x, START.z, START.yaw, START.pitch],
  [-4.8, -13.46, -0.132, -0.07],
  [11.82, 8.27, -1.24, -0.04],
  [-6.82, 16.93, -2.83, -0.075],
  [26.92, 11.74, -0.028, -0.06],
  [-3.46, -32.35, -0.015, 0.15],
  [16.14, -31.15, 0.34, -0.081],
] as const
export type Controls = {
  forward: number
  right: number
  turn: number
  tilt: number
  fast: boolean
  crouch: boolean
  zoom: boolean
}
export type FootContact = {
  x: number
  z: number
  water: number
  office: boolean
  side: number
  impulse: number
  pace: number
  heading: number
  velocityX: number
  velocityZ: number
  stair: number
}
export type Pose = {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
  fov: number
}
const inside = (x: number, z: number, [a, b, c, d]: AABB) => x >= a && x <= b && z >= c && z <= d

// The acoustic boundary extends into each passage. Low-pass air and reverb transition before the floor changes.
export function atmosphere(x: number, z: number) {
  const dryN = Math.min(x - 3.7, -9.5 - z),
    dryE = x - 10.5
  const dry = max(dryE, dryN)
  let wet = 1 - blend(-1.37, 3.38, dry)
  if (x > 10.5 && x < 11.8 && z < -9.5) wet *= 1 - blend(0, 3.2, -9.5 - z)
  if (z < -28.3) {
    const flood = blend(-28.3, -31.55, z)
    const high = 1 - blend(-49.05, -52.25, z)
    const north = (1 - blend(5.44, 7.7, x)) * 0.98 + 0.02
    wet = Math.max(wet * (1 - flood), flood * Math.max(north, 0.36 + 0.34 * high))
    if (z < -30.27) return { wet, office: x > 5.7, zone: x > 5.7 ? '浸水办公区' : '01 号池' }
  }
  return {
    wet,
    office: dry > 0,
    zone: dry > 0 ? '办公区' : z > 12.22 ? '更衣室' : z < -9.19 ? '02 号池' : '03 号池',
  }
}
export async function createWalker(plan: Plan, onStep: (e: FootContact) => void) {
  await RAPIER.init()
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 })
  const addWall = ([a, b, c, d]: AABB) => {
    const col = RAPIER.ColliderDesc.cuboid((b - a) / 2, 2, (d - c) / 2).setTranslation(
      (a + b) / 2,
      1,
      (c + d) / 2
    )
    world.createCollider(col)
  }
  for (const wall of plan.walls) addWall(wall)
  // The stems and curved portions of rails are continuous obstacles. Collision for a ladder
  // leaves the centre clear so the operator can walk out along it.
  for (const o of plan.prop) {
    if (o.kind !== 'rail' && o.kind !== 'ladder') continue
    const bounds = (x0: number, x1: number, z0: number, z1: number) => {
      const p = (x: number, z: number) => [
        o.p[0] + x * cos(o.r) + z * sin(o.r),
        o.p[2] - x * sin(o.r) + z * cos(o.r),
      ]
      let [a, c] = p(x0, z0),
        [b, d] = p(x1, z1)
      addWall([min(a, b), max(a, b), min(c, d), max(c, d)])
    }
    if (o.kind === 'rail') bounds(-0.025, 0.025, -1.614, 0.4)
    else for (const x of [-0.298, 0.298]) bounds(x - 0.022, x + 0.022, -0.23, 0.34)
  }
  const kcc = world.createCharacterController(0.011)
  kcc.setSlideEnabled(true)
  const player = world.createCollider(
    RAPIER.ColliderDesc.capsule(0.47, 0.215).setTranslation(START.x, 0.85, START.z)
  )
  world.step()
  let x: number = START.x,
    z: number = START.z,
    floor = 0,
    vy = 0
  let yaw: number = START.yaw,
    pitch: number = START.pitch,
    targetYaw: number = yaw,
    targetPitch: number = pitch
  const rig = handheld()
  const flights = plan.steps.filter(t => t[3] - t[2] < 0.52)
  let vx = 0,
    vz = 0,
    strafe = 0,
    phase = 0.73,
    stepIndex = -1,
    travel = 0,
    walk = 0
  let low = 0,
    zoom = 1,
    rack = 0,
    zoomDial = 1,
    water = 0,
    run = 0,
    stairs = 0
  let sensitivity = 1,
    stepSize = 1,
    stepTravel = -1,
    rng = 54321
  function random() {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
    return rng / 4294967296
  }
  const position = () => ({ x, z, y: floor, water, yaw, pitch, travel, ...atmosphere(x, z) })
  function moveTo(nx: number, nz: number, nyaw: number, npitch: number) {
    x = nx
    z = nz
    yaw = targetYaw = nyaw
    pitch = targetPitch = npitch
    vx = vz = vy = travel = walk = low = run = strafe = stairs = 0
    stepIndex = stepTravel = -1
    phase = 0.73
    stepSize = 1
    rng = 54321
    zoomDial = zoom = 1
    rack = 0
    rig.reset()
    floor = ground(plan, x, z)
    water = blend(0.0, 0.36, SEA - floor)
    player.setTranslation({ x, y: 0.85, z })
    world.step()
  }
  function look(dx: number, dy: number) {
    const k = (0.00204 * sensitivity) / Math.pow(zoom, 0.91)
    targetYaw -= dx * k
    targetPitch = clamp(targetPitch - dy * k, -1.437, 1.464)
  }
  function tick(dt: number, input: Controls) {
    const { forward, right } = input
    look(input.turn * dt * 815, input.tilt * dt * 645)
    const oldYaw = yaw,
      oldPitch = pitch
    yaw = smooth(yaw, targetYaw, 32, dt)
    pitch = smooth(pitch, targetPitch, 29, dt)
    let stairAhead = 0,
      runOfTread = 0.411
    for (const t of flights) {
      if (x < t[0] || x > t[1] || z < t[2] - 0.44 || z > t[3] + 0.44) continue
      const v = 1 - blend(0.04, 0.435, max(t[2] - z, z - t[3]))
      if (v > stairAhead) {
        stairAhead = v
        runOfTread = t[3] - t[2]
      }
    }
    stairs = smooth(stairs, stairAhead, 14, dt)
    const slower = input.crouch ? 0.627 : 1
    const speed =
      slower *
      ((input.fast ? 3.14 : 1.627) * (1 - (input.fast ? 0.504 : 0.39) * water) * (1 - stairs) +
        (input.fast ? 1.346 : 0.929) * stairs)
    const len = max(1, hypot(forward, right))
    const f = ((forward < 0 ? 0.72 : 1) * forward) / len,
      r = (0.89 * right) / len
    const drag = (forward || right ? 11.2 : 15.6) * (1 - 0.23 * water)
    vx = smooth(vx, (cos(yaw) * r - sin(yaw) * f) * speed, drag, dt)
    vz = smooth(vz, (-cos(yaw) * f - sin(yaw) * r) * speed, drag, dt)
    let delta = 0,
      dx = 0,
      dz = 0
    if (hypot(vx, vz) > 0.002) {
      kcc.computeColliderMovement(player, { x: vx * dt, y: 0, z: vz * dt })
      const d = kcc.computedMovement()
      const tx = x + d.x,
        tz = z + d.z
      if (inside(tx, tz, [-9.8, 31.6, -53.36, 25.8])) {
        dx = d.x / dt
        dz = d.z / dt
        delta = hypot(d.x, d.z)
        x = tx
        z = tz
        player.setTranslation({ x, y: 0.85, z })
        world.step()
      }
    }
    const groundY = ground(plan, x, z)
    const before = water
    water = smooth(water, blend(0, 0.4, SEA - groundY), 11, dt)
    // A damped vertical travel keeps individual treads visible, with a softer lift at the coping.
    const rate = groundY - floor > 0.26 ? 8.1 : 13.3
    const diff = floor - groundY,
      coeff = vy + rate * diff,
      fade = exp(-rate * dt)
    floor = groundY + (diff + coeff * dt) * fade
    vy = (vy - coeff * dt * rate) * fade
    const pace = delta / max(0.0001, dt)
    travel += delta
    // The gait is driven by actual displacement, including bumps into furniture.
    // Shorten the stride on a stair, settle on a tread and recover at the landing.
    const crossing = stairs * blend(0.15, 0.73, abs(dz))
    const levelStep = 0.765 + 0.157 * blend(1.58, 3.16, pace) - 0.146 * water - 0.172 * low
    const stride = max(0.32, levelStep * (1 - crossing) + runOfTread * crossing)
    phase += delta / (stride * stepSize)
    const entering = groundY < SEA && before < 0.075 && water >= 0.075
    if (entering && delta > 0.00001 && travel - stepTravel > 0.196) phase = max(phase, 0.98)
    if (phase >= 1) {
      phase -= 1
      stepIndex++
      stepTravel = travel
      const side = stepIndex % 2 === 0 ? 1 : -1
      const impulse = clamp((0.37 + 0.43 * pace + 0.17 * stairs) * (0.932 + 0.132 * random()), 0.46, 1.55)
      stepSize = 1 + (0.97 - stairs * 0.72) * (0.093 * (random() - 0.5) + 0.017 * side)
      const offset = (0.1 + 0.021 * random()) * side
      const footX = x + cos(yaw) * offset + dx * 0.108,
        footZ = z - sin(yaw) * offset + dz * 0.108
      const office = atmosphere(x, z).office
      const w = groundY < SEA ? max(0.42, water) : 0
      onStep({
        x: footX,
        z: footZ,
        side,
        impulse,
        water: w,
        office,
        pace,
        heading: yaw,
        velocityX: dx,
        velocityZ: dz,
        stair: stairs,
      })
      rig.plant(side, impulse, w, stairs, office)
    }
    walk = smooth(walk, blend(0.0, 0.94, pace), pace < 0.1 ? 7.81 : 12, dt)
    run = smooth(run, blend(1.78, 3.07, pace), 6, dt)
    const across = dx * cos(yaw) - dz * sin(yaw),
      ahead = -dx * sin(yaw) - dz * cos(yaw)
    strafe = smooth(strafe, clamp(across / 1.61, -1, 1), 8, dt)
    low = smooth(low, input.crouch ? 1 : 0, 10, dt)
    // The zoom motor has a limited travel speed. The power lever ramps up and
    // brakes before hitting the end stop, without changing the operator's aim.
    const goal = Math.log(clamp(zoomDial * (input.zoom ? 1.92 : 1), 1, 3.65))
    const from = Math.log(zoom),
      residual = goal - from
    rack = smooth(rack, clamp(13 * residual, -2.66, 2.32), 24.7, dt)
    const travelZoom = rack * dt
    if (abs(residual) < 0.0003 || (travelZoom * residual > 0 && abs(travelZoom) >= abs(residual))) {
      rack = 0
      zoom = Math.exp(goal)
    } else zoom = clamp(Math.exp(from + travelZoom), 1, 3.65)
    rig.tick(
      {
        walk,
        water,
        phase: (stepIndex + phase) * PI,
        pace,
        step: stairs,
        strafe,
        run,
        yawSpeed: (yaw - oldYaw) / dt,
        pitchSpeed: (pitch - oldPitch) / dt,
        fore: ahead,
        side: across,
        vy,
        low,
        zoom,
      },
      dt
    )
  }
  function pose(aspect: number, idleTime = 0): Pose {
    const h = rig.pose(idleTime, zoom)
    const fy = 1.587 + floor + h.rise - 0.48 * low
    const fov = (2 * Math.atan(Math.tan(((START.fov + 1.37 * run) * PI) / 360) / zoom) * 180) / PI
    return {
      x: x + cos(yaw) * h.right - sin(yaw) * h.fore,
      z: z - sin(yaw) * h.right - cos(yaw) * h.fore,
      y: max(0.254, fy),
      yaw: yaw + h.yaw,
      pitch: clamp(pitch + h.pitch, -1.47, 1.48),
      roll: h.roll,
      fov: Math.min(94, fov + (aspect < 1 ? 15 * (1 - aspect) : 0)),
    }
  }
  function step(dt: number, input: Controls) {
    // A click may start play after rAF has already timestamped this frame.
    // Zero elapsed time must not feed the angular-velocity calculation.
    if (!(dt > 0) || !Number.isFinite(dt)) return
    const count = max(1, Math.ceil(dt * 100))
    for (let i = 0; i < count; i++) tick(dt / count, input)
  }
  function operator() {
    return {
      x,
      z,
      floor,
      angle: yaw,
      stride: walk,
      phase: (stepIndex + phase) * PI,
      crouch: low,
      step: stairs,
      vx,
      vz,
    }
  }
  return {
    position,
    step,
    pose,
    look,
    moveTo,
    zoomLevel: () => zoom,
    motor: () => rack,
    operator,
    reset: () => moveTo(START.x, START.z, START.yaw, START.pitch),
    zoom: (v: number) => (zoomDial = clamp(zoomDial * Math.exp(v), 1, 3.25)),
    clearZoom: () => (zoomDial = 1),
    configure: (steady: boolean, scale: number, intensity = 1) => {
      rig.setIntensity(steady ? 0 : intensity)
      sensitivity = scale
    },
    dispose: () => world.free(),
  }
}
export type Walker = Awaited<ReturnType<typeof createWalker>>
