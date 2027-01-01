import type { Walker } from './simulation'
import { LOBBY, MOON } from './annex'

// A tab-local escape hatch for drivers that never return a lost context.
// Ordinary loads, normal saves and other tabs do not create recovery points.
const key = 'pool03.context.1'
const entry = location.pathname + '?' + (new URLSearchParams(location.search).get('scene') || '')

export function bookmark(p: ReturnType<Walker['position']>, duration: number, light: boolean) {
  // After a manual reload the elevator starts with the doors closed.
  const landing = p.z < -30.43 ? MOON : LOBBY
  const inCar = p.deck === 0 && p.x > 33.1 && p.x < 35.8 && Math.abs(p.z - landing) < 1.48
  const pose = [inCar ? 32.35 : p.x, inCar ? landing : p.z, p.yaw, p.pitch, p.deck]
  try {
    sessionStorage.setItem(key, JSON.stringify({ entry, pose, duration, light, at: Date.now() }))
    return true
  } catch {
    return false
  }
}

export function interruptedTake() {
  try {
    const item = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (
      !item ||
      item.entry !== entry ||
      !Number.isFinite(item.at) ||
      Math.abs(Date.now() - item.at) > 1800000
    )
      return
    const pose = item.pose
    if (
      !Array.isArray(pose) ||
      pose.length !== 5 ||
      !pose.every(Number.isFinite) ||
      Math.abs(pose[0]) > 180 ||
      Math.abs(pose[1]) > 100 ||
      ![0, 1, 2].includes(pose[4]) ||
      !Number.isFinite(item.duration) ||
      item.duration < 0
    )
      return
    return { pose: pose as number[], duration: Number(item.duration), light: item.light === true }
  } catch {}
}

export function clearBookmark() {
  try {
    sessionStorage.removeItem(key)
  } catch {}
}
