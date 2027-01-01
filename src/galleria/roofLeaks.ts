import { impact } from '../beads.ts'
import { CX, CZ } from './plan.ts'

// The two low spots are directly under joints on the lowest flange of
// the skylight. Each beat is a landing, measured on the scene clock.
export const flangeHeight = 17.4155
export const leaks = [
  { x: -12.81, z: 3.962, period: 38.733, beats: [1.287, 5.649, 12.277, 15.448, 21.302, 32.641] },
  { x: -2.135, z: -3.502, period: 31.884, beats: [3.569, 10.615, 15.132, 19.599, 28.428] },
] as const

// A drop falling seventeen metres reaches terminal velocity well before
// the splash. Integrate quadratic drag analytically, including after seeks.
const terminal = 8.63,
  gravity = 9.81,
  scale = terminal ** 2 / gravity
export const dropTime = (terminal / gravity) * Math.acosh(Math.exp(flangeHeight / scale))
export function falling(remaining: number) {
  const t = (Math.max(0, dropTime - remaining) * gravity) / terminal
  return {
    speed: terminal * Math.tanh(t),
    height: Math.max(0, flangeHeight - scale * Math.log(Math.cosh(t))),
  }
}
type Microphone = { x: number; z: number; yaw: number; y: number }
export function roofHits(
  p: Microphone,
  now: number,
  dt: number,
  play: (pan: number, range: number, take: number, level: number) => void,
) {
  const x = p.x - CX,
    z = p.z - CZ
  if (Math.abs(x) > 21.99 || Math.abs(z) > 12.98 || dt <= 0 || dt > 0.25) return
  for (const site of leaks) {
    const a = site.x - x,
      b = site.z - z
    const range = Math.hypot(a, b, p.y + 1.55)
    if (range >= 10.9 || impact(site, now).age >= dt - 1e-8) continue
    const side = (a * Math.cos(p.yaw) - b * Math.sin(p.yaw)) / range
    const strength = 0.464 * Math.min(1, 0.309 * (10.9 - range))
    play(side, range, Math.floor(now * 1.374) % 4, strength)
  }
}
