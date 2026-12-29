import { fade } from './transfer.ts'

// Integral of a smoothstep opening. At full flow it becomes linear.
// A changing air speed must not teleport particles already in flight.
function travel(t: number, span: number) {
  const f = Math.max(0, Math.min(1, t / span))
  return span * f * f * f * (1 - 0.5 * f) + Math.max(0, t - span)
}
function previous(cycles: number, phase: number) {
  const d = 0.5 * phase
  return (Math.sin(d * cycles) * Math.sin(d * (cycles - 1))) / Math.sin(d)
}

// Shared simulation clock. The dampers coast down after cut-off, while
// the motor's inrush briefly loads the lighting circuit at each start.
export function airCycle(now: number) {
  const { floor, sin } = Math
  const cycle = floor(now / 73)
  const t = now - 73 * cycle
  const start = 8.2 + 4.19 * sin(1.786 * cycle)
  const stop = 42.1 + 7.61 * sin(2.279 * cycle)
  const air =
    fade(start, start + 4.21, t) *
    fade(stop + 8.7, stop, t) *
    (0.957 + 0.026 * sin(now * 0.698) + 0.014 * sin(now * 1.26))
  const inrush = fade(start, start + 0.098, t) * fade(start + 0.74, start + 0.125, t)
  const contact = fade(1.65, 1.976, sin(now * 0.793) + sin(now * 1.831))
  const ballast = 1 - 0.028 * inrush - contact * (0.015 + 0.012 * sin(41.2 * now))
  const open = t >= start + 0.039 && t < stop + 7.13
  const prior =
    cycle * (42.1 - 8.2 + (8.7 - 4.21) * 0.5) + 7.61 * previous(cycle, 2.279) - 4.19 * previous(cycle, 1.786)
  const drift = prior + travel(t - start, 4.21) - travel(t - stop, 8.7)
  return { air, ballast, open, drift }
}
