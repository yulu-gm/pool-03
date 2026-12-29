// Dry, mono mechanical contacts. The game adds room reflections,
// occlusion and transmission through the nearest openings.
import { fade } from './transfer.ts'

const { sin, exp, PI } = Math

export function contactNoise(ac: BaseAudioContext, kind: 'castor' | 'check') {
  const wheel = kind === 'castor'
  const rate = 24000
  const clip = ac.createBuffer(1, rate * (wheel ? 0.67 : 0.42), rate)
  const out = clip.getChannelData(0)
  // A split nylon wheel meets the metal carpet strip, drops off the far
  // lip, then the fork rocks back. The check disc seats and rebounds once.
  const impacts = wheel
    ? [
        [0.046, 0.25],
        [0.255, 0.87],
        [0.264, 0.34],
        [0.312, 1],
        [0.329, 0.29],
        [0.518, 0.23],
      ]
    : [
        [0, 1],
        [0.016, 0.45],
        [0.072, 0.28],
      ]
  let seed = wheel ? 9216 : 3428
  let bass = 0,
    mid = 0,
    top = 0
  for (let i = 0; i < out.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const v = seed / 2147483648 - 1,
      t = i / rate
    bass += 0.021 * (v - bass)
    mid += 0.123 * (v - mid)
    top += 0.562 * (v - top)
    const rasp = top - mid
    if (wheel) {
      // Same 52 cm travel and eased throw as the chair. A small flat spot
      // loads the fork once per revolution of the 51 mm wheel.
      const u = t / 0.794
      const s = u ** 3 * (10 + u * (6 * u - 15))
      const travel = (2 * s - s * s) * 2 * PI * 3.27
      const speed = 24 * (1 - s) * (1 - u) ** 2 * u * u
      const load = speed * (0.93 + 0.25 * sin(travel) + 0.14 * sin(3 * travel + 0.53))
      const slip = fade(0.361, 0.445, t) * fade(0.572, 0.447, t)
      const pivot = 2 * PI * (647 * t - 212 * t * t) + 0.72 * sin(92 * t) + 0.27 * mid
      out[i] =
        load * (0.676 * bass + 0.793 * mid + 0.156 * rasp) +
        slip * (0.113 * sin(pivot) + 0.046 * sin(1.97 * pivot) + 0.23 * rasp)
    }
    for (const [start, force] of impacts) {
      const age = t - start
      if (age < 0 || age > 0.345) continue
      const a = 2 * PI * age
      const body = wheel
        ? (0.168 * sin(a * 164) + 0.262 * sin(a * 396) + 0.133 * sin(a * 819)) * exp(-48 * age)
        : (0.34 * sin(a * 81) + 0.216 * sin(a * 177) + 0.094 * sin(a * 396)) * exp(-18 * age)
      const strike = 0.641 * rasp * exp(-169 * age) + 0.766 * mid * exp(-48 * age)
      out[i] += force * fade(0, 0.001, age) * (strike + body)
    }
  }
  return clip
}
