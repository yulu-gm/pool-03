import { origin, type Flags } from './world.ts'
import type { Save, Pose } from './contract.ts'

const key = 'pool03.v7.slot1'
export const fresh = (pose: Pose, flags: Flags = {}): Save =>
  ({ version: 1, pose: { ...pose }, flags: { ...flags }, areas: { main: {}, mall: {} }, visited: [] })

function validFlags(obj: unknown): obj is Flags {
  return !!obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.entries(obj).every(([k, v]) => /^[a-zA-Z][a-zA-Z0-9_.-]{0,60}$/.test(k) &&
      Number.isSafeInteger(v) && v >= 0 && v < 100000)
}
export function deserialize(raw: string): Save | undefined {
  try {
    const s: Save = JSON.parse(raw)
    if (s.version !== 1 || !Object.hasOwn(origin, s.pose.floor) ||
      ![s.pose.x, s.pose.y, s.pose.z, s.pose.yaw, s.pose.pitch].every(Number.isFinite) ||
      Math.abs(s.pose.pitch) > Math.PI / 2 || !validFlags(s.flags) ||
      !validFlags(s.areas.main) || !validFlags(s.areas.mall) ||
      !Array.isArray(s.visited) || !s.visited.every(k => typeof k === 'string')) return
    // Transient contact cannot survive a restart without the cart.
    if (s.flags.roller === 1) s.flags.roller = 3
    return s
  } catch { return }
}
export function resume() {
  try { return deserialize(localStorage.getItem(key) ?? '') } catch { return }
}
export function persist(s: Save) {
  try { localStorage.setItem(key, JSON.stringify(s)); return true } catch { return false }
}
