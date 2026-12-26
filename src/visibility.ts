import type { AABB } from './plan'

// Clipped horizontal segment. Share wall and doorway visibility with
// positional audio, the viewfinder and line-of-sight behaviour.
export function obscured(walls: AABB[], x: number, z: number, tx: number, tz: number, pad = 0) {
  const dx = tx - x,
    dz = tz - z
  const a = 1 / (Math.abs(dx) < 1e-8 ? 1e-8 : dx),
    b = 1 / (Math.abs(dz) < 1e-8 ? 1e-8 : dz)
  for (const w of walls) {
    const x0 = (w[0] - pad - x) * a,
      x1 = (w[1] + pad - x) * a
    const z0 = (w[2] - pad - z) * b,
      z1 = (w[3] + pad - z) * b
    const start = Math.max(0.00001, Math.min(x0, x1), Math.min(z0, z1))
    const end = Math.min(0.9999, Math.max(x0, x1), Math.max(z0, z1))
    if (end > start) return true
  }
  return false
}
