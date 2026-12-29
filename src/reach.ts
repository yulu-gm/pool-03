import * as T from 'three'
import { workingHand } from './grip'
import { type Studio } from './workshop'
import { shell, type Profile } from './puppet'
import { twill } from './organic'
import type { Walker } from './simulation'

type Switch = 'green' | 'red' | 'bell' | 'breaker'
type Pads = Record<Switch, T.Mesh>
const { sin, cos, PI, hypot, atan2, min, max } = Math
const { smoothstep, smootherstep, clamp } = T.MathUtils
const V = T.Vector3

// The DV stays at the right eye. Build only when we actually put the
// other hand out. A long-distance action never pulls the camera forward.
export function controls(studio: Studio, group: T.Group, pads: Pads, shade: T.Vector4) {
  let part: Switch | undefined
  let rig: ReturnType<typeof makeSleeve> | undefined
  let land = 0,
    heading = 0,
    yaw = 0,
    start = 0,
    originX = 0,
    originZ = 0
  const centre = new V(),
    shoulder = new V(),
    pad = new V(),
    aim = new V(),
    shift = new V()
  function centreOf(key: Switch) {
    const m = pads[key]
    if (key === 'breaker')
      return centre.set(-0.029, -0.161, 0.041).applyQuaternion(m.quaternion).add(m.position)
    centre.copy(m.position)
    if (key === 'bell') centre.y += 0.165
    return centre
  }
  function clear() {
    if (rig) rig.hide()
    part = undefined
    shade.w = 0
  }
  function begin(key: Switch, now: number, p: ReturnType<Walker['position']>, height: number) {
    const mark = centreOf(key)
    const dx = mark.x - p.x,
      dz = mark.z - p.z
    const d = hypot(dx, dz)
    const forward = -dx * sin(p.yaw) - dz * cos(p.yaw)
    const lateral = dx * cos(p.yaw) - dz * sin(p.yaw)
    if (key === 'bell' && height < 1.331) return 0
    if (d > 0.888 || forward < d * 0.526 || lateral > 0.457 || lateral < -0.641 || p.deck) return 0
    if ((key === 'breaker' ? p.z - mark.z : p.x - mark.x) < 0.25) return 0
    part = key
    if (!rig) rig = makeSleeve(studio, group)
    start = now
    originX = p.x
    originZ = p.z
    yaw = p.yaw
    heading = key === 'breaker' ? 0 : PI * 0.5
    const delay = (key === 'breaker' ? 0.426 : key === 'bell' ? 0.279 : 0.319) + max(0, d - 0.52) * 0.203
    land = now + delay
    return delay
  }
  function update(now: number, eye: T.Vector3) {
    if (!part || !rig) return
    const t = now - land
    const pull = part === 'breaker',
      tap = part === 'bell'
    const done = pull ? 0.478 : tap ? 0.074 : 0.139
    const duration = pull ? 0.478 : 0.342
    const travel = hypot(originX - eye.x, originZ - eye.z)
    if (t > done + duration || now + 0.124 < start || travel > 0.69 || Math.abs(eye.y - 1.27) > 1.026)
      return clear()
    if (now < start) return
    const lift = smootherstep(now, start, land)
    const withdraw = max(smootherstep(t, done, done + duration), smoothstep(travel, 0.32, 0.673))
    const f = lift * (1 - withdraw)
    const pressure = smoothstep(t, -0.038, 0.052) * (1 - smoothstep(t, done, done + 0.071))
    const target = centreOf(part)
    const { root, grip, point } = rig.hand
    root.visible = true
    // The forearm turns inward under the eye, with the thumb on the
    // operator's right. A pull wraps the fingers round the horizontal
    // grip, a tap is solved at the index pad, never at the hand pivot.
    const s = sin(heading),
      c = cos(heading)
    const side = (eye.x - target.x) * c - (eye.z - target.z) * s
    const reach = (eye.x - target.x) * s + (eye.z - target.z) * c
    const turn = clamp(atan2(side - 0.211, reach), -0.677, 0.355)
    const pitch = (pull ? 0.196 : tap ? -0.319 : 0.225) + 0.337 * (1 - f) + 0.034 * sin(11.36 * t) * f
    root.rotation.set(
      pitch,
      heading + turn * (pull ? 0.24 : tap ? 1.062 : 0.875) - (tap ? 0.383 : 0.044),
      pull ? 0.022 : tap ? -0.136 : 0.184 - 0.108 * f,
      'YXZ'
    )
    shoulder.set(
      eye.x - 0.207 * cos(yaw) + 0.053 * sin(yaw),
      eye.y - 0.246,
      eye.z + 0.207 * sin(yaw) + 0.053 * cos(yaw)
    )
    if (pull) {
      grip(
        0.037 + 0.927 * smoothstep(now, land - 0.172, land - 0.018) * (1 - smoothstep(t, 0.386, 0.546)),
        0.043
      )
      pad.set(0, -0.012, 0.004).applyQuaternion(root.quaternion)
      aim.copy(target)
      aim.y += 0.086 * (1 - smoothstep(now, land - 0.168, land - 0.048)) + 0.082 * smoothstep(t, 0.407, 0.57)
    } else {
      point(smoothstep(f, 0.18, 0.897), pressure, tap)
      root.position.set(0, 0, 0)
      rig.hand.pad.getWorldPosition(pad)
      aim.copy(target)
      if (tap) aim.y += 0.0095
      else aim.x += 0.0091
    }
    shift.set(
      shoulder.x - (tap ? 0.327 : 0.109) * c - 0.178 * s,
      tap ? max(1.211, eye.y - 0.363) : eye.y - 0.861,
      shoulder.z + (tap ? 0.327 : 0.109) * s - 0.178 * c
    )
    const arc = sin(f * PI)
    // Arc clear of the switchbox before lowering the sleeve. The eye
    // is free to move or look aside throughout.
    const gap = pull ? 0.154 : 0.076
    aim.lerp(shift, 1 - f)
    aim.x += s * arc * gap - c * arc * 0.058
    aim.z += c * arc * gap + s * arc * 0.058
    aim.y += arc * (tap ? 0.153 : pull ? 0.18 : 0.082)
    root.position.copy(aim).sub(pad)
    if (pull) aim.y += 0.035
    else aim.y += 0.004
    shade.set(aim.x, aim.y, aim.z, f * (pull ? 0.986 : tap ? 0.69 : 0.771))
    rig.sleeve(shoulder, yaw, tap)
  }
  function within(p: ReturnType<Walker['position']>) {
    if (!part || p.deck || hypot(p.x - originX, p.z - originZ) > 0.321) return false
    const a = centreOf(part)
    return hypot(a.x - p.x, a.z - p.z) < 1.024
  }
  // Measure the pad after all finger rotations. The held lever uses its
  // own transverse axis, so its contact lives in the palm.
  function contact() {
    if (!part || !rig?.hand.root.visible) return null
    const { root, pad } = rig.hand
    const surface = centreOf(part)
    const tip =
      part === 'breaker' ? root.localToWorld(new V(0, -0.012, 0.004)) : pad.getWorldPosition(new V())
    return { part, tip: tip.toArray(), surface: surface.toArray() }
  }
  return { begin, update, clear, within, contact, report: () => part }
}

// A cloth tube swept over a two-bone arm. The upper sleeve must run
// back behind the near plane even if the operator stands nose-to-glass.
function makeSleeve(studio: Studio, group: T.Group) {
  const hand = workingHand(studio, true)
  const sides = 22,
    count = 23
  const kit = studio.kit()
  const profile: Profile = []
  for (let j = 0; j <= count; j++) {
    const r =
      0.055 +
      0.009 * smoothstep(j, 0, 6) +
      0.017 * smoothstep(j, 10, 22) +
      (0.0026 + 0.003 * sin(j * 0.447)) * sin(j * 2.114 + 0.71 * cos(j * 0.834))
    profile.push([j / count, r, 0.88 * r])
  }
  shell(kit, profile, 0x343c40, twill, 0.047, sides)
  const cloth = kit.finish()
  cloth.frustumCulled = false
  group.add(hand.root, cloth)
  const pos = cloth.geometry.getAttribute('position')
  const norm = cloth.geometry.getAttribute('normal')
  const source = pos.clone()
  // Cloth gathers at an angle, especially on the inside of the elbow.
  for (let j = 0; j <= count; j++) {
    const press = smoothstep(j, 3, 8) * (1 - smoothstep(j, 13, 18))
    for (let k = 0; k <= sides; k++) {
      const i = j * (sides + 1) + k
      const a = (2 * PI * k) / sides
      const crease = sin(j * 2.62 + sin(3 * a + 0.86 * j) + 1.4 * cos(a + 1.3))
      const radius = 1 + (0.029 + 0.087 * press * max(0, -cos(a))) * crease
      source.setXYZ(i, source.getX(i) * radius, source.getY(i), source.getZ(i) * radius)
    }
  }
  const end = new V(),
    elbow = new V(),
    axis = new V(),
    out = new V(),
    plane = new V(),
    origin = new V()
  const base = new V(),
    tip = new V(),
    right = new V(),
    up = new V(),
    centre = new V(),
    normal = new V(),
    tangent = new V()
  function sleeve(shoulder: T.Vector3, yaw: number, tap: boolean) {
    cloth.visible = true
    end.set(0, 0.06, 0.149).applyQuaternion(hand.root.quaternion).add(hand.root.position)
    axis.subVectors(shoulder, end)
    const d = max(0.001, axis.length())
    axis.multiplyScalar(1 / d)
    // A relaxed elbow hangs down and slightly outside the jacket.
    const side = tap ? 0.894 : 0.487
    out.set(-side * cos(yaw), -1, side * sin(yaw))
    plane.copy(out).addScaledVector(axis, -axis.dot(out)).normalize()
    const fore = 0.246,
      upper = 0.337
    const front = clamp(((d * d + fore * fore - upper * upper) * 0.5) / d, -0.046, d * 0.48)
    const drop = Math.sqrt(max(0.0022, fore * fore - front * front))
    elbow.copy(end).addScaledVector(axis, front).addScaledVector(plane, drop)
    if (tap) elbow.y = max(elbow.y, 1.187)
    origin.copy(shoulder).addScaledVector(out, 0.026)
    base.lerpVectors(end, elbow, 0.719)
    tip.lerpVectors(elbow, origin, 0.27)
    right.set(1, 0, 0).applyQuaternion(hand.root.quaternion)
    const path = (v: T.Vector3, t: number) => {
      if (t < 0.338) return v.lerpVectors(end, base, t / 0.338)
      if (t > 0.613) return v.lerpVectors(tip, origin, (t - 0.613) / 0.387)
      const u = (t - 0.338) / 0.275
      return v
        .copy(base)
        .multiplyScalar((1 - u) * (1 - u))
        .addScaledVector(elbow, 2 * u * (1 - u))
        .addScaledVector(tip, u * u)
    }
    for (let j = 0; j <= count; j++) {
      const t = j / count
      path(centre, t)
      path(tangent, t + 0.008)
        .sub(path(normal, t - 0.008))
        .normalize()
      tangent
        .lerp(
          normal.set(0, 0.208, 1).normalize().applyQuaternion(hand.root.quaternion),
          1 - smoothstep(t, 0, 0.124)
        )
        .normalize()
      up.crossVectors(tangent, right).normalize()
      right.crossVectors(up, tangent).normalize()
      for (let k = 0; k <= sides; k++) {
        const i = j * (sides + 1) + k
        normal.copy(right).multiplyScalar(source.getX(i)).addScaledVector(up, -source.getZ(i))
        pos.setXYZ(i, centre.x + normal.x, centre.y + normal.y, centre.z + normal.z)
        normal.normalize()
        norm.setXYZ(i, normal.x, normal.y, normal.z)
      }
    }
    pos.needsUpdate = norm.needsUpdate = true
  }
  function hide() {
    hand.root.visible = cloth.visible = false
  }
  hide()
  return { hand, sleeve, hide }
}
