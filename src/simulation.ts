import {
  mallShots,
  CX,
  CZ,
  inMall,
  mallZone,
  levelAt,
  UP,
  stairAt,
  widthOf,
  mallBounds,
  mallColliders,
} from './galleria/plan'
import { subStair } from './galleria/marketPlan'
import { placeFoot, soleAt, type Sole } from './inStep'
import { seatAt } from './officeState'
import { atriumFloor, stairFloor, STOREY } from './towers'
import {
  deckName,
  onRamp,
  onFlight,
  rampHeight,
  flightHeight,
  walls as levelWalls,
  inBounds,
  flight,
} from './levels'
import { GATE, SILL, inLibrary, inService } from './archive'
import { LOBBY, MOON } from './annex'
import { handheld } from './handheld'
import { clearLeaf, leafAngle } from './swivel'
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
  [34.43, -0.13, -0.658, -0.092],
  [42.87, 24.99, 0.056, -0.094],
  [12.24, 28.11, -1.61, -0.045],
  [27.13, 28.64, 2.978, 0.131],
  [-2.16, 29.17, -3.086, -0.147],
  [58.46, 6.65, -3.164, -0.076],
  [31.69, -43.17, 1.14, 0.071],
  [15.35, 30.61, -3.34, 0.81],
  [40.22, 30.77, -2.828, 0.319],
  [47.13, -25.771, 0.003, -0.079],
  [47.14, -38.184, -0.006, -0.043],
  [55.674, -25.894, -3.115, 0.181],
  [51.23, 8.47, 1.833, -0.038, 1],
  [36.78, 17.88, 2.712, 0.29, 1],
  [19.37, 32.09, 2.58, 0.04, 2],
  [42.574, 19.55, -3.08, -0.153, 1],
  [41.86, 30.716, 3.09, 0.042, 1],
  [39.26, 15.177, 1.2, -0.156, 2],
  [36.74, 28.07, 1.607, -0.044, 2],
  [40.23, 31.46, -2.893, 0.06, 2],
  [56.26, -5.114, 0.056, -0.25, 1],
  ...mallShots,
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
  floor: number
  deck: number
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
export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; fov: number }
const inside = (x: number, z: number, [a, b, c, d]: AABB) => x >= a && x <= b && z >= c && z <= d

// The acoustic boundary extends into each passage. Low-pass air and reverb transition before the floor changes.
export function atmosphere(x: number, z: number) {
  if (inMall(x)) return { wet: 0, office: false, zone: mallZone(x, z, 0) }
  if (inLibrary(x, z)) return { wet: 0, office: true, zone: '录像资料室' }
  if (inService(x, z)) return { wet: 0, office: false, zone: '停电通道' }
  if (stairFloor(x, z)) return { wet: 0, office: false, zone: '循环楼梯' }
  if (atriumFloor(x, z)) return { wet: 0, office: false, zone: '188 中庭' }
  if (z < -30.5 && x > 21) return { wet: 1, office: false, zone: x > 32.71 ? '电梯' : '00 号池' }
  if (z > 26.16 || x > 31.96) {
    if (z > 26.16 && x < 9.62) return { wet: 1 - blend(24.25, 28.41, z), office: false, zone: '宴会厅' }
    if ((x > 56.74 && z > 5.16) || (z > 26.16 && x > 50.26))
      return { wet: 0, office: false, zone: '疏散长廊' }
    if (z > 26.16)
      return {
        wet: 0,
        office: !(x > 21.12 && x < 32.62 && z > 29.62 && z < 41.02),
        zone:
          x > 32.71 && x < 36 && Math.abs(z - 35.32) < 1.45
            ? '电梯'
            : x > 21.12 && x < 32.62 && z > 29.62 && z < 41.02
              ? '旅馆大堂'
              : '旅馆客房层',
      }
    return { wet: 0, office: false, zone: z > 5.16 ? '管道间' : '地下停车层' }
  }
  const dryN = Math.min(x - 3.7, -9.5 - z),
    dryE = x - 10.5
  const dry = max(dryE, dryN)
  let wet = 1 - blend(-1.37, 3.38, dry)
  if (x < 9.62) wet *= 1 - blend(24.25, 28.41, z)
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
  const addWall = ([a, b, c, d]: AABB, layer = 0) => {
    const col = RAPIER.ColliderDesc.cuboid((b - a) / 2, 2, (d - c) / 2).setTranslation(
      (a + b) / 2,
      1 + layer * 6,
      (c + d) / 2
    )
    return world.createCollider(col)
  }
  // Rapier sweeps the capsule in one of three isolated horizontal slices.
  // All three have the same stair core so changing slice never changes a
  // tread, pushes through a banister or catches the operator on the landing.
  for (const wall of plan.walls) {
    addWall(wall)
    const [a, b, c, d] = wall
    if (a >= 36.01 && b <= 50.12 && c >= 29.94 && d <= 40.79) {
      addWall(wall, 1)
      addWall(wall, 2)
    }
  }
  levelWalls.forEach((set, f) => {
    for (const box of set) addWall(box, f)
    if (f > 0) {
      addWall([36.38, 47.1, 40.7, 41.02], f)
      addWall([38.346, 47.1, 29.79, 29.94], f)
      addWall([36.38, 36.59, 29.79, 29.94], f)
    }
  })
  mallColliders.forEach((walls, f) => walls.forEach((w) => addWall(w, f)))
  const float = world.createCollider(RAPIER.ColliderDesc.cylinder(1.8, 0.938).setTranslation(-100, 1, -100))
  function exhibit(cx: number, cz: number, layer = 0) {
    const p = float.translation()
    if (Math.abs(p.x - cx) + Math.abs(p.z - cz) + Math.abs(p.y - 1 - 6 * layer) < 0.0001) return
    float.setTranslation({ x: cx, y: 1 + 6 * layer, z: cz })
    world.step()
  }
  const parked = seatAt(0)
  const chair = world.createCollider(
    RAPIER.ColliderDesc.cylinder(0.58, 0.315).setTranslation(parked.x, 0.45, parked.z)
  )
  let lastRoll = 0
  function rollSeat(progress: number) {
    if (progress === lastRoll) return
    lastRoll = progress
    const { x, z } = seatAt(progress)
    chair.setTranslation({ x, y: 0.45, z })
    world.step()
  }
  const shutter = addWall([GATE - 1.46, GATE + 1.46, SILL - 0.119, SILL + 0.119])
  function hatch(raised: number) {
    const block = raised < 0.884
    if (shutter.isEnabled() !== block) {
      shutter.setEnabled(block)
      world.step()
    }
  }
  const gates = [LOBBY, MOON].map((center) => addWall([32.713, 32.852, center - 0.89, center + 0.89]))
  function car(at: number, gap: number) {
    gates.forEach((gate, i) => {
      const blocked = gap < 0.86 || (i === 0 ? LOBBY : MOON) !== at
      if (gate.isEnabled() !== blocked) {
        gate.setEnabled(blocked)
        world.step()
      }
    })
  }
  function ride(deltaZ: number) {
    z += deltaZ
    vx = vz = 0
    player.setTranslation({ x, y: 0.85 + 6 * deck, z })
    world.step()
  }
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
  let laps = 0,
    deck = 0,
    lastTread = 0
  let x: number = START.x,
    z: number = START.z,
    floor = 0,
    vy = 0
  let yaw: number = START.yaw,
    pitch: number = START.pitch,
    targetYaw: number = yaw,
    targetPitch: number = pitch
  const rig = handheld()
  const planted: (FootContact | undefined)[] = []
  let feet: Sole[] = []
  const flights = plan.steps.filter((t) => t[3] - t[2] < 0.52 || t[1] - t[0] < 0.52)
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
    distancePerStep = 0.765,
    stepSize = 1,
    stepTravel = -1,
    rng = 54321
  function random() {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
    return rng / 4294967296
  }
  let swing = leafAngle(0)
  function locker(open: number) {
    swing = leafAngle(open)
    if (deck) return
    const p = clearLeaf(x, z, swing)
    if (!p) return
    x = p[0]
    z = p[1]
    player.setTranslation({ x, y: 0.85 + 6 * deck, z })
    world.step()
  }
  const air = () =>
    inMall(x)
      ? { wet: 0, office: false, zone: mallZone(x, z, deck) }
      : stairFloor(x, z) || (!deck && !onRamp(x, z, 0))
        ? atmosphere(x, z)
        : { wet: 0, office: false, zone: deckName(x, z, deck) }
  const position = () => ({ x, z, y: floor, deck, water, yaw, pitch, travel, laps, ...air() })
  function moveTo(nx: number, nz: number, nyaw: number, npitch: number, level: number = 0) {
    deck = clamp(Math.round(level), 0, 2)
    laps = 0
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
    planted.length = feet.length = 0
    lastTread = ground(plan, x, z)
    floor = inMall(x)
      ? levelAt(x, z, deck)
      : onRamp(x, z, deck)
        ? rampHeight(z)
        : onFlight(x, z, deck)
          ? flightHeight(z)
          : (deck && !stairFloor(x, z) ? 0 : lastTread) + deck * STOREY
    water = inMall(x) ? 0 : blend(0.0, 0.36, SEA - floor)
    player.setTranslation({ x, y: 0.85 + 6 * deck, z })
    world.step()
  }
  const lookScale = () => 0.00204 * sensitivity
  function settleLook() {
    targetYaw = yaw
    targetPitch = pitch
  }
  function look(dx: number, dy: number) {
    const k = lookScale() / Math.pow(zoom, 0.91)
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
      runOfTread = 0.411,
      eastbound = false
    if (deck && inBounds(x, z, flight, 0.44) && x < flight[1]) {
      stairAhead = 1 - blend(0.04, 0.435, max(flight[2] - z, z - flight[3]))
      runOfTread = 0.42
    }
    if (!deck || stairFloor(x, z))
      for (const t of flights) {
        const cross = t[1] - t[0] < 0.52
        if (
          cross
            ? z < t[2] || z > t[3] || x < t[0] - 0.44 || x > t[1] + 0.44
            : x < t[0] || x > t[1] || z < t[2] - 0.44 || z > t[3] + 0.44
        )
          continue
        const v = 1 - blend(0.04, 0.435, cross ? max(t[0] - x, x - t[1]) : max(t[2] - z, z - t[3]))
        if (v > stairAhead) {
          stairAhead = v
          runOfTread = cross ? t[1] - t[0] : t[3] - t[2]
          eastbound = cross
        }
      }
    const runInMall = stairAt(x, z, 0.22)
    if (runInMall) {
      stairAhead = 1
      runOfTread = widthOf(runInMall)
      eastbound = true
    }
    const lower = inMall(x) && subStair(x - CX, z - CZ)
    if (lower) {
      stairAhead = 1
      runOfTread = lower.tread
      eastbound = lower.alongX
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
      let tx = x + d.x,
        tz = z + d.z
      const clear = !deck && clearLeaf(tx, tz, swing)
      if (clear) {
        tx = clear[0]
        tz = clear[1]
      }
      if (inside(tx, tz, [-9.8, 61.92, -55.76, 44.12]) || mallBounds(tx, tz)) {
        dx = (tx - x) / dt
        dz = (tz - z) / dt
        delta = hypot(tx - x, tz - z)
        x = tx
        z = tz
      }
    }
    const previous = deck
    const tower = stairFloor(x, z)
    let groundY: number
    if (inMall(x)) {
      groundY = levelAt(x, z, deck)
      deck = +(groundY > UP / 2)
    } else if (tower) {
      const tread = ground(plan, x, z)
      if (lastTread - tread > 3.8) laps++
      else if (tread - lastTread > 3.8) laps--
      lastTread = tread
      groundY = tread + Math.round((floor - tread) / STOREY) * STOREY
      // Only the fourth pair of flights folds back into the first. Put the
      // seam in the middle of the opposite landing, out of sight of the doors.
      const wrap = z > 37.86 ? (x > 43.106 && groundY > 9.9 ? -3 : x < 43.106 && groundY < -0.35 ? 3 : 0) : 0
      floor += wrap * STOREY
      groundY += wrap * STOREY
      deck = clamp(Math.round(groundY / STOREY), 0, 2)
    } else {
      lastTread = 0
      if (onRamp(x, z, deck)) {
        groundY = rampHeight(z)
        deck = +(groundY > STOREY * 0.5)
      } else if (onFlight(x, z, deck)) {
        groundY = flightHeight(z)
        deck = 1 + +(groundY > STOREY * 1.5)
      } else groundY = deck ? deck * STOREY : ground(plan, x, z)
    }
    if (delta || deck !== previous) {
      player.setTranslation({ x, y: 0.85 + 6 * deck, z })
      world.step()
    }
    const before = water
    // The south market is below the pool datum but on a dry slab.
    const dry = tower || inMall(x)
    water = smooth(water, dry ? 0 : blend(0, 0.4, SEA - groundY), 11, dt)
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
    const crossing = stairs * blend(0.15, 0.73, abs(eastbound ? dx : dz))
    const levelStep = 0.765 + 0.157 * blend(1.58, 3.16, pace) - 0.146 * water - 0.172 * low
    const lateral = blend(0.51, 0.975, abs(dx * cos(yaw) - dz * sin(yaw)) / max(0.001, pace))
    const stride = max(
      0.32,
      (levelStep * (1 - lateral) + 0.344 * lateral) * (1 - crossing) + runOfTread * crossing
    )
    distancePerStep = stride * stepSize
    phase += delta / distancePerStep
    const entering = groundY < SEA && before < 0.075 && water >= 0.075
    if (entering && delta > 0.00001 && travel - stepTravel > 0.196) phase = max(phase, 0.98)
    if (phase >= 1) {
      phase -= 1
      stepIndex++
      stepTravel = travel
      const side = stepIndex % 2 === 0 ? 1 : -1
      const impulse = clamp((0.37 + 0.43 * pace + 0.17 * stairs) * (0.932 + 0.132 * random()), 0.46, 1.55)
      stepSize = 1 + (0.97 - stairs * 0.72) * (0.093 * (random() - 0.5) + 0.017 * side)
      const offset = 0.1045 + 0.011 * random()
      const atFoot = placeFoot(plan, operator(), side, offset, dx, dz)
      const footX = atFoot.x,
        footZ = atFoot.z
      const office = air().office
      const w = !dry && atFoot.level < SEA ? max(0.42, water) : 0
      const at = {
        floor: atFoot.level,
        deck,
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
      }
      planted[side < 0 ? 0 : 1] = at
      onStep(at)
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
    // Taking up slack on a reversal costs a few milliseconds. The motor
    // follows the same shaft velocity as the lens and the operator's thumb.
    const reverse = rack * residual < 0
    const top = (residual < 0 ? 2.66 : 2.32) * (1 - 0.054 * Math.sin(from * 4.87))
    rack = smooth(rack, clamp(13 * residual, -top, top), reverse ? 14.65 : 23.87, dt)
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
        rack,
      },
      dt
    )
  }
  function pose(aspect: number, idleTime = 0): Pose {
    const h = rig.pose(idleTime, zoom)
    const fy = 1.587 + floor + h.rise - 0.48 * low
    const fov = (2 * Math.atan(Math.tan(((START.fov + 0.12 * run) * PI) / 360) / zoom) * 180) / PI
    return {
      x: x + cos(yaw) * h.right - sin(yaw) * h.fore,
      z: z - sin(yaw) * h.right - cos(yaw) * h.fore,
      // The waterline belongs to the baths. The shopping subway and
      // the folded stair tower both pass under it on solid ground.
      y: inMall(x) || stairFloor(x, z) ? fy : max(0.254, fy),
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
    for (let i = 0; i < count; i++) {
      tick(dt / count, input)
      const p = operator()
      feet = [soleAt(plan, p, -1, dt / count), soleAt(plan, p, 1, dt / count)]
    }
  }
  function operator() {
    return {
      x,
      z,
      floor,
      deck,
      planted,
      distancePerStep,
      feet,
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
    lookScale,
    settleLook,
    moveTo,
    locker,
    exhibit,
    rollSeat,
    hatch,
    car,
    ride,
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
