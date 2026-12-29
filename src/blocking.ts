// Metre-parametrised tracks with circular corners. The bends are tangent
// to both straight runs, so that even a fast retreat has a continuous yaw.
export type Node = [number, number]
export type Mark = { x: number; z: number; yaw: number }
const { sin, cos, hypot, min, max, PI, atan2 } = Math
export const around = (a: number) => atan2(sin(a), cos(a))
export function route(r: number, ...points: Node[]) {
  type Section = { x: number; z: number; yaw: number; start: number; end: number; bend: number }
  const parts: Section[] = []
  let total = 0
  let [x, z] = points[0]
  function add(length: number, yaw: number, bend = 0) {
    const part = { x, z, yaw, start: total, end: total + length, bend }
    total += length
    parts.push(part)
    const end = sample(part, total)
    x = end.x
    z = end.z
  }
  function sample(p: Section, u: number): Mark {
    const d = u - p.start,
      angle = p.yaw + d * p.bend
    if (!p.bend) return { x: p.x + sin(angle) * d, z: p.z + cos(angle) * d, yaw: angle }
    return {
      x: p.x + (cos(p.yaw) - cos(angle)) / p.bend,
      z: p.z + (sin(angle) - sin(p.yaw)) / p.bend,
      yaw: angle,
    }
  }
  for (let i = 1; i < points.length; i++) {
    const [u, v] = points[i],
      a = atan2(u - x, v - z),
      d = hypot(u - x, v - z)
    const next = points[i + 1]
    if (!next) {
      add(d, a)
      break
    }
    const [l, m] = next
    const theta = around(atan2(l - u, m - v) - a),
      k = Math.tan(Math.abs(theta) * 0.5)
    const f = min(d * 0.86, hypot(l - u, m - v) * 0.469, r * k)
    add(d - f, a)
    if (f > 0.0001) {
      const radius = f / k
      add(radius * Math.abs(theta), a, Math.sign(theta) / radius)
    }
  }
  return {
    length: total,
    at(offset: number) {
      const u = min(total, max(0, offset))
      const p = parts.find((p) => p.end >= u) || parts[parts.length - 1]
      const q = sample(p, u)
      q.yaw = around(q.yaw)
      return q
    },
  }
}
export type Route = ReturnType<typeof route>

export function stacksRoute(z: number, side: number, crossing = false) {
  const north = z > 0.69,
    d = north ? 1 : -1
  const gap = north ? (z > 8 ? -5.106 : -9.426) : z < -7 ? 7.855 : 12.175
  const next = gap + d * (Math.abs(z - gap) > 13 ? 8.64 : 4.32)
  const cx = 27.146
  // The wall at the beginning of the aisle hides both the first reach
  // round the corner and the eventual weight transfer into a side aisle.
  const start = cx + side * (side > 0 ? 3.751 : 3.987),
    exit = cx - side * (side > 0 ? 4.017 : 3.754)
  if (crossing)
    return route(
      0.794,
      [start, gap - 1.846 * d],
      [start, gap - 0.306 * d],
      [exit, gap + 0.318 * d],
      [exit, gap - 3.824 * d]
    )
  return route(
    0.817,
    [start, gap - 1.804 * d],
    [start, gap],
    [cx, gap],
    [cx, next],
    [exit, next],
    [exit, next - 3.827 * d]
  )
}
// Sample the curve on each side, including its bends. A straight-line
// estimate alone would send the figure toward the operator as it rounds
// the next column. A moving observer changes its choice of exit.
export function aisleEscape(track: Route, travel: number, x: number, z: number, vx: number, vz: number) {
  const current = track.at(travel)
  const along = Math.sin(current.yaw) * (x - current.x) + Math.cos(current.yaw) * (z - current.z)
  const clearance = (dir: number) => {
    let closest = Infinity,
      last = 0
    for (const s of [0.32, 0.72, 1.14, 1.69]) {
      const p = track.at(travel + dir * s * 2.87)
      const t = Math.min(s, 1.3)
      last = Math.hypot(p.x - x - vx * t, p.z - z - vz * t)
      closest = Math.min(closest, last)
    }
    return closest + 0.24 * last
  }
  const back = clearance(-1),
    forward = clearance(1)
  // Carry the crossing through the opposite doorway at a safe distance.
  // Marginally more space behind is no reason to pivot back into view.
  const direction = forward < 4.23 && back > forward + 0.413 ? -1 : 1
  return { along, back, forward, direction }
}
// Start under cover and cross an opening beyond the operator. Keep the
// two 188 thresholds clear when arriving from either guest corridor.
export function nightDeskRoute(x: number, z: number) {
  if (z < 35.32) {
    // Someone coming from the filing room already occupies the service
    // arch. They see the far crossing from the stair into the plant room.
    if (x >= 22.7 && x <= 31.65)
      return route(0.962, [37.44, 31.59], [37.44, 28.11], [42.63, 28.07], [42.62, 23.24])
    // A profile briefly crosses the bright carpet, then turns through
    // the archive door. Start behind the return on the observer's side.
    const west = x < 27
    return route(
      1.08,
      west ? [24.409, 32.179] : [29.618, 32.222],
      [west ? 24.944 : 29.209, 30.585],
      [27.12, 28.674],
      [27.128, 24.326],
      [30.557, 24.281]
    )
  }
  if (x < 27)
    return route(
      1.37,
      [26.909, 37.915],
      [27.182, 41.233],
      [29.643, 42.593],
      [58.499, 42.658],
      [58.589, 38.082]
    )
  return route(0.886, [19.065, 38.574], [19.044, 42.613], [7.427, 42.633], [7.35, 38.217])
}
// Decide while the clerk is still behind the return. Never retract a
// visible stride. Include the camera's approach speed, so a runner does
// not arrive at the same opening at the same time as the attendant.
export function deskPassClear(path: Route, x: number, z: number, vx: number, vz: number) {
  const crossing = path.at(4.3)
  if (hypot(x - crossing.x, z - crossing.z) < 7.45) return false
  for (let t = 0; t <= 8; t += 0.25) {
    const q = path.at(max(0, t - 0.19) * 1.039)
    if (hypot(x + vx * t - q.x, z + vz * t - q.z) < (t ? 3.35 : 6)) return false
  }
  return true
}

export function alarmRoute(z: number) {
  const start = z < 20 ? 8.088 : 42.625
  const end = z < 20 ? 22.139 : 28.103
  return route(0.684, [54.917, start], [58.638, start], [58.638, end], [54.718, end])
}
export function craneRoute(east: boolean) {
  if (east)
    return {
      enter: route(0.943, [50.99, 3.467], [53.417, 3.467], [53.37, 9.291], [53.241, 15.414]),
      exit: route(0.898, [53.241, 15.414], [49.012, 15.51], [45.027, 15.484]),
    }
  return {
    enter: route(
      1.061,
      [45.461, 3.137],
      [42.615, 3.137],
      [42.671, 9.924],
      [42.217, 13.218],
      [42.229, 15.421]
    ),
    exit: route(0.786, [42.229, 15.421], [42.069, 13.297], [37.417, 13.273], [33.517, 13.279]),
  }
}
export function arcBack(angle: number, time: number, direction: number) {
  return angle + direction * PI * time * time * (3 - 2 * time)
}
