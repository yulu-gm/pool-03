import * as T from 'three'
import type { V } from './plan'
import { vec } from './puppet'
import { around } from './blocking'

// The feet live in room coordinates. A moving hip can never pull a loaded
// foot along with it. Estimate the next supporting point from the movement
// of its socket, including the arc traversed during a turn in place.
const { min, max, sin, cos, PI } = Math
const saturate = (n: number) => min(1, max(0, n))
export function footing(
  root: T.Group,
  sockets: V[],
  stride: number,
  lift: number,
  groups?: number[],
  pad = 0.097
) {
  const tracks = sockets.map(([x, y, z], j) => ({
    x,
    y,
    z,
    team: groups?.[j] ?? j % 2,
    centre: vec(0, y, 0),
    last: vec(0, y, 0),
    velocity: new T.Vector3(),
    from: vec(0, y, 0),
    pin: vec(0, y, 0),
    to: vec(0, y, 0),
    local: new T.Vector3(),
    gain: 0,
    heading: 0,
    fromYaw: 0,
    yaw: 0,
  }))
  const marks = tracks.map((o) => ({ point: o.local, radius: pad, height: o.y }))
  root.userData.prints = marks
  let last = -100,
    team = -1,
    previous = -1,
    air = 0,
    duration = 0.38
  const a = new T.Vector3(),
    b = new T.Vector3()
  function tick(t: number) {
    const r = root.rotation.y,
      x = root.position.x,
      z = root.position.z,
      c = cos(r),
      s = sin(r)
    const dt = t - last
    const gap =
      dt < 0 ||
      dt > 0.29 ||
      Math.hypot(
        x + c * tracks[0].x + s * tracks[0].z - tracks[0].centre.x,
        z - s * tracks[0].x + c * tracks[0].z - tracks[0].centre.z
      ) >
        stride * 1.57
    last = t
    if (gap) {
      team = previous = -1
      air = 0
    }
    let error = 0,
      request = -1,
      speed = 0.001
    for (const o of tracks) {
      o.centre.set(x + c * o.x + s * o.z, o.y, z - s * o.x + c * o.z)
      if (gap) {
        o.velocity.setScalar(0)
        o.pin.copy(o.centre)
        o.gain = 0
        o.heading = r
      } else if (dt > 1e-6) {
        a.subVectors(o.centre, o.last).multiplyScalar(1 / dt)
        o.velocity.lerp(a, 1 - Math.exp(-dt * 19))
      }
      o.last.copy(o.centre)
      speed = max(speed, o.velocity.length())
      const d = o.pin.distanceTo(o.centre) * (o.team === previous ? 0.66 : 1)
      if (d > error) {
        error = d
        request = o.team
      }
    }
    if (team < 0 && error > stride * (speed > 0.113 ? 0.383 : 0.277)) {
      team = request
      air = 0
      duration = min(0.484, max(0.114, (stride * 0.927) / speed))
      for (const o of tracks)
        if (o.team === team) {
          o.from.copy(o.pin)
          o.fromYaw = o.heading
          a.copy(o.velocity)
            .multiplyScalar(duration * 1.463)
            .clampLength(0, 1.44 * stride)
          o.to.copy(o.centre).add(a)
          o.gain = lift * min(1, o.from.distanceTo(o.to) / (stride * 1.633))
        }
    }
    let landed = -1
    if (team >= 0) {
      air = saturate(air + max(0, dt) / duration)
      const u = air * air * (3 - 2 * air),
        w = sin(PI * air)
      for (const o of tracks)
        if (o.team === team) {
          // During the swing, allow a slowly moving target for braking and
          // turns. The final portion of the descent is committed.
          if (air < 0.88) {
            b.copy(o.velocity)
              .multiplyScalar((1.413 - air) * duration)
              .clampLength(0, stride * (1.43 - air))
            a.addVectors(o.centre, b)
            o.to.lerp(a, saturate(dt * 12))
          }
          o.heading = o.fromYaw + around(r - o.fromYaw) * u
          o.pin.lerpVectors(o.from, o.to, u)
          o.pin.y += o.gain * w * (1 + 0.22 * cos(air * PI))
        }
      if (air >= 1) {
        landed = previous = team
        team = -1
      }
    }
    for (const o of tracks) {
      const dx = o.pin.x - x,
        dz = o.pin.z - z
      o.local.set(c * dx - s * dz, o.pin.y, s * dx + c * dz)
      o.yaw = around(o.heading - r)
    }
    return landed
  }
  return {
    tick,
    tracks,
    reset() {
      last = -100
    },
  }
}
