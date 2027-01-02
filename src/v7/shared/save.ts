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
function decode(raw: string): Save | 'newer' | 'unknown-floor' | undefined {
  try {
    const s: Save = JSON.parse(raw)
    if (Number.isSafeInteger(s?.version) && s.version > 1) return 'newer'
    if (s.version !== 1 || typeof s.pose?.floor !== 'string' || !s.pose.floor ||
      ![s.pose.x, s.pose.y, s.pose.z, s.pose.yaw, s.pose.pitch].every(Number.isFinite) ||
      Math.abs(s.pose.pitch) > Math.PI / 2 || !validFlags(s.flags) ||
      !validFlags(s.areas.main) || !validFlags(s.areas.mall) ||
      !Array.isArray(s.visited) || !s.visited.every(k => typeof k === 'string')) return
    // Another build can add a floor without changing the record format.
    // Leave its bytes alone until the player explicitly chooses a new run.
    if (!Object.hasOwn(origin, s.pose.floor)) return 'unknown-floor'
    // Transient contact cannot survive a restart without the cart.
    if (s.flags.roller === 1) s.flags.roller = 3
    return s
  } catch { return }
}
export function deserialize(raw: string): Save | undefined {
  const save = decode(raw)
  if (typeof save === 'object') return save
}
// The two local builds may share an origin. Remember the exact string,
// including fields a later version might add. A stale page must not undo
// a save that was already written in the other window.
export function openSlot(reset=false) {
  let previous:string|null|undefined
  try { previous=localStorage.getItem(key) } catch { /* storage unavailable */ }
  const stored = previous&&!reset ? decode(previous) : undefined
  return {
    stored,
    write(save:Save):boolean|'changed' {
      if(previous===undefined||typeof stored==='string')return false
      try {
        if(localStorage.getItem(key)!==previous)return 'changed'
        const raw=JSON.stringify(save)
        localStorage.setItem(key,raw)
        previous=raw
        return true
      } catch { return false }
    }
  }
}
