import { inMall, levelAt, mallColliders } from './galleria/plan'
import { ground, type Plan, type AABB } from './plan'
import { stairFloor, STOREY } from './towers'
import { flightHeight, onFlight, onRamp, rampHeight, walls } from './levels'
import type { Operator } from './operator'
import { around } from './blocking'
const { sin, cos, PI, hypot, abs, min, max } = Math
const clamp = (v: number, a: number, b: number) => min(b, max(a, v))
const ease = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export type Sole = {
  x: number
  y: number
  z: number
  angle: number
  lift: number
  pitch: number
  level: number
}

// The shoe and the negative left on the floor share the same heel strike.
// Plant on the measured tread, not the damped vertical camera trajectory.
export function floorUnder(plan: Plan, p: Operator, x: number, z: number) {
  const level = p.deck || 0
  if (inMall(x)) return levelAt(x, z, level)
  if (stairFloor(x, z)) {
    const y = ground(plan, x, z)
    return y + STOREY * Math.round((p.floor - y) / STOREY)
  }
  if (onRamp(x, z, level)) return rampHeight(z)
  if (onFlight(x, z, level)) return flightHeight(z)
  return level ? level * STOREY : ground(plan, x, z)
}
function separate(walls: AABB[], pt: { x: number; z: number }, fx: number, fz: number) {
  // Sweep the heel and toe circles. Turn against a pillar on the planted
  // foot instead of swinging a long boot through the skirting board.
  for (const w of walls) {
    if (pt.x < w[0] - 0.223 || pt.x > w[1] + 0.223 || pt.z < w[2] - 0.223 || pt.z > w[3] + 0.223) continue
    for (const d of [-0.087, 0, 0.086]) {
      const x = pt.x + fx * d,
        z = pt.z + fz * d
      const dx = x - clamp(x, w[0], w[1]),
        dz = z - clamp(z, w[2], w[3])
      const r = hypot(dx, dz)
      if (r >= 0.066) continue
      if (r > 0.00001) {
        pt.x += dx * (0.066 / r - 1)
        pt.z += dz * (0.066 / r - 1)
      } else {
        const b = min(x - w[0], w[1] - x, z - w[2], w[3] - z)
        if (b === x - w[0]) pt.x -= b + 0.066
        else if (b === w[1] - x) pt.x += b + 0.066
        else if (b === z - w[2]) pt.z -= b + 0.066
        else pt.z += b + 0.066
      }
    }
  }
}

// Flow down the stairs on a planted sole. Project both ends onto a single
// tread (the camera itself can be between treads). We record this point
// once and reuse it for the wet print, splash, foley and the later push-off.
function support(plan: Plan, p: Operator, x: number, z: number, angle: number) {
  const fx = -sin(angle),
    fz = -cos(angle)
  const pt = { x, z }
  if (!p.deck || stairFloor(x, z)) separate(plan.walls, pt, fx, fz)
  separate(walls[p.deck || 0], pt, fx, fz)
  if (inMall(x)) separate(mallColliders[p.deck || 0], pt, fx, fz)
  x = pt.x
  z = pt.z
  const ramp = onRamp(x, z, p.deck || 0)
  const level = floorUnder(plan, p, x, z)
  const fore = floorUnder(plan, p, x + 0.143 * fx, z + 0.143 * fz)
  const aft = floorUnder(plan, p, x - 0.143 * fx, z - 0.143 * fz)
  const slope = ramp ? Math.atan((fore - aft) / 0.286) : 0
  if (!ramp && abs(fore - aft) > 0.021 && abs(fore - aft) < 0.53) {
    const direction = abs(fore - level) > abs(aft - level) ? 1 : -1
    for (let j = 0; j < 11; j++) {
      x -= direction * 0.014 * fx
      z -= direction * 0.014 * fz
      if (abs(floorUnder(plan, p, x + 0.143 * direction * fx, z + 0.143 * direction * fz) - level) < 0.012)
        break
    }
  }
  return { x, z, level, slope }
}
export function placeFoot(
  plan: Plan,
  p: Operator,
  side: number,
  offset: number,
  dx: number,
  dz: number,
  project = 0
) {
  const s = sin(p.angle),
    c = cos(p.angle)
  const speed = max(0.001, hypot(dx, dz))
  const cross = ease(abs((dx * c - dz * s) / speed), 0.51, 0.975)
  const over = (offset + 0.149 * cross) * side
  const lead = min(0.108, 0.245 / speed) + project / speed
  const heel = 0.201 * cross + 0.113 * ease((dx * s + dz * c) / speed, 0.43, 1)
  return support(
    plan,
    p,
    p.x + c * over + lead * dx + s * heel,
    p.z - s * over + lead * dz + c * heel,
    p.angle - side * 0.104
  )
}

export function soleAt(plan: Plan, p: Operator, side: number, dt = 0): Sole {
  const s = sin(p.angle),
    c = cos(p.angle),
    moving = p.stride
  const index = side < 0 ? 0 : 1
  const u = (p.phase / PI + 1 - index + 4) % 2
  const plant = p.planted?.[index]
  const toeOff = 0.929
  const t = clamp((u - toeOff) / (2 - toeOff), 0, 1)
  const advance = ease(t, 0, 1)
  const forward = clamp((-p.vx * s - p.vz * c) / max(0.001, hypot(p.vx, p.vz)), -1, 1)
  const lateral = side * (0.129 + 0.062 * p.crouch) - 0.037
  const behind = 0.268 + 0.071 * side + 0.14 * p.crouch
  const heading = p.angle - side * 0.104
  const base = support(plan, p, p.x + c * lateral + s * behind, p.z - s * lateral + c * behind, heading)
  const origin = plant && hypot(plant.x - p.x, plant.z - p.z) < 1.92 ? plant : undefined
  const twist = origin ? around(origin.heading - p.angle) : 0
  const angle = heading + twist * (1 - advance) * moving * (1 - ease(abs(twist), 0.54, 1.56))
  const fx = -sin(angle),
    fz = -cos(angle)
  const firstX = origin?.x ?? base.x,
    firstZ = origin?.z ?? base.z
  const start = origin?.floor ?? base.level
  // Swing in world space. Retain the old contact until the toe has
  // lifted. Anticipate the next footfall from the same stride estimator.
  const next =
    t > 0 ? placeFoot(plan, p, side, 0.11, p.vx, p.vz, (2 - u) * (p.distancePerStep ?? 0.73)) : base
  const x0 = firstX + (next.x - firstX) * advance
  const z0 = firstZ + (next.z - firstZ) * advance
  let x = base.x + (x0 - base.x) * moving,
    z = base.z + (z0 - base.z) * moving
  const correction = max(0, 0.075 - side * (c * (x - p.x) - s * (z - p.z) + 0.016))
  x += c * correction * side
  z -= s * correction * side
  const rise = next.level - start
  const shift = rise > 0 ? ease(t, 0.012, 0.438) : ease(t, 0.576, 0.989)
  const level = base.level + (start + rise * shift - base.level) * moving
  const stride = sin(PI * t) * moving
  const lift = stride * (0.115 + 0.089 * p.step) + 0.049 * sin(PI * moving)
  const pitch = base.slope - 0.286 * stride * forward * cos(PI * t)
  const shoe: Sole = {
    x: x - 0.055 * fx,
    y: level + 0.084 + lift,
    z: z - 0.055 * fz,
    angle,
    lift,
    pitch,
    level,
  }
  const last = p.feet?.[index]
  // Keep the vertical rise continuous even on the first partial step,
  // before there are two logged heel strikes to interpolate between.
  const held = last && dt > 0 && abs(p.floor - last.y) < 1.17 && hypot(p.x - last.x, p.z - last.z) < 1.7
  const rate = (4.42 + 1.415 * max(0.0, hypot(p.vx, p.vz) - 1.62)) * dt
  if (held) {
    const dx = shoe.x - last.x,
      dz = shoe.z - last.z,
      alpha = min(1, rate / max(0.000001, hypot(dx, dz)))
    shoe.x = last.x + dx * alpha
    shoe.z = last.z + dz * alpha
    shoe.angle = last.angle + clamp(around(shoe.angle - last.angle), -dt * 8.31, dt * 8.31)
    shoe.pitch = last.pitch + clamp(shoe.pitch - last.pitch, -dt * 4.81, dt * 4.81)
  }
  const at = (target: Sole) => {
    const sx = -sin(target.angle),
      sz = -cos(target.angle)
    let h = -Infinity
    for (const d of [-0.072, 0, 0.056, 0.168, 0.188]) {
      const level = floorUnder(plan, p, target.x + sx * d, target.z + sz * d)
      if (abs(level - p.floor) > 0.821) continue
      h = max(h, level + 0.084 - d * sin(target.pitch))
    }
    return h
  }
  const bottom = at(shoe)
  if (held) {
    // A toe meets the riser before the instep. Lift first, then clear
    // the edge. A trailing heel keeps its height on the way down.
    const upper = last.y + dt * 2.884
    if (bottom > upper + 0.0001) {
      shoe.x = last.x
      shoe.z = last.z
      shoe.angle = last.angle
      shoe.pitch = last.pitch
    }
    shoe.y = clamp(max(shoe.y, bottom), last.y - 2.94 * dt, upper)
  } else shoe.y = max(shoe.y, bottom)
  if (Number.isFinite(bottom)) {
    shoe.level = held && bottom > shoe.y + 0.001 ? last.level : bottom - 0.084
    shoe.lift = max(0, shoe.y - shoe.level - 0.084)
  }
  return shoe
}
