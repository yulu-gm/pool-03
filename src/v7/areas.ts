import type { Registry } from './shared/registry'
import type { Pose, WingModule } from './shared/contract'
import { owner, type Floor, type Wing } from './shared/world'
import { mall } from './mall/register'
import { standIns } from './stubs/register'

// The only composition point. Replace standIns with main/register when
// the building is ready. Private room and renderer code stays lazy.
const wings: Record<Wing, WingModule> = {mall, main:standIns}
export function supportsCheckpoint(floor: Floor) {
  const load=wings[owner(floor)].floors[floor]
  return !!load && !load.transient
}
const entries: WingModule['entries'] = Object.create(null)
export const views: Record<string,Pose> = Object.create(null)
for (const wing of Object.values(wings)) {
  for (const [key, entry] of Object.entries(wing.entries)) {
    if (key in entries) throw Error('Duplicate entry: '+key)
    entries[key]=entry
  }
  for (const [key, pose] of Object.entries(wing.views)) {
    if (key in views) throw Error('Duplicate view: '+key)
    views[key]=pose
  }
}
export const opening = (entry?: string|null, scene?: string|null) => {
  const start = entries[entry??''] ?? entries.court
  return {pose: entry && entries[entry] ? start.pose : views[scene??''] ?? start.pose, flags:start.flags}
}
export function registerAreas(registry: Registry) {
  for (const [name,wing] of Object.entries(wings)) {
    for (const [id,load] of Object.entries(wing.floors)) {
      const floor = id as Floor
      if (owner(floor)!==name) throw Error('Wrong floor owner: '+id)
      registry.register(floor,load)
    }
  }
}
