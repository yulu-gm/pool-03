// Mouse events and animation frames have different cadences. Keep this
// independent of the rig, so a bad input cannot become a persistent heading.
type Sample = { x: number; y: number; time: number; distance: number }

function follows(a: Sample | undefined, b: Sample) {
  if (!a || b.time < a.time || b.time - a.time > 84) return false
  const ratio = b.distance / a.distance
  return ratio > 0.36 && ratio < 2.75 && a.x * b.x + a.y * b.y > 0.73 * a.distance * b.distance
}

export function mouseLook() {
  let previous: Sample | undefined, possible: Sample | undefined
  let packets: PointerEvent[] | undefined
  let stamp = -1
  let horizontal = 0,
    vertical = 0
  function reset() {
    horizontal = vertical = 0
    previous = possible = packets = undefined
  }
  function accept(s: Sample) {
    horizontal += s.x
    vertical += s.y
    previous = s
  }
  function sample(x: number, y: number, time: number) {
    const distance = Math.hypot(x, y)
    if (!distance) return
    // Recentring can report a displacement the size of a window, sometimes
    // followed by its inverse. Do not feed either one to the camera spring.
    if (!Number.isFinite(time) || distance > 220) {
      possible = undefined
      return
    }
    const next = { x, y, distance, time }
    // Fine aiming is immediate. An unusually large change must be supported
    // by a neighbour in the same direction. Never replay it on a timer.
    if (possible && follows(possible, next)) accept(possible)
    possible = undefined
    const ordinary =
      previous && time >= previous.time && time - previous.time < 50
        ? Math.min(48, 18 + previous.distance * 3.5)
        : 43
    if (distance <= ordinary || follows(previous, next)) accept(next)
    else possible = next
  }
  // A fast, deliberate swipe can arrive as one large mousemove. Only
  // substitute its fine-grained pointer samples when the sums agree.
  // The pointer and compatibility mouse events must never both rotate.
  function observe(e: PointerEvent) {
    stamp = e.timeStamp
    packets = e.getCoalescedEvents?.()
  }
  function locked(e: MouseEvent) {
    const parts = packets
    packets = undefined
    if (stamp === e.timeStamp && parts && parts.length > 1) {
      let x = 0,
        y = 0
      for (const p of parts) {
        x += p.movementX
        y += p.movementY
      }
      if (x === e.movementX && y === e.movementY) {
        for (const p of parts) sample(p.movementX, p.movementY, p.timeStamp)
        return
      }
    }
    sample(e.movementX, e.movementY, e.timeStamp)
  }
  function apply(dt: number, scale: number, look: (x: number, y: number) => void) {
    if (!(dt > 0)) return
    const length = Math.hypot(horizontal, vertical)
    if (!length) return
    // Multiple valid packets can pile up across a stalled draw. Bound the
    // delivered angle, with at most one more frame of carry for a fast pan.
    const limit = Math.min(0.266, 0.024 + 11.36 * dt) / scale
    const part = Math.min(1, limit / length)
    look(horizontal * part, vertical * part)
    const carry = Math.min(1 - part, part)
    horizontal *= carry
    vertical *= carry
  }
  return { sample, locked, observe, apply, reset }
}
