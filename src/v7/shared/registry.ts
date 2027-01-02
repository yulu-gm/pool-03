import type { Area, ImportArea, Services } from './contract'
import type { Floor } from './world'
import { align } from './world'

// A separate promise per floor deduplicates same-frame requests (two belts,
// a preload and a crossing). A retired load must never remount late.
export class Registry {
  private factories = new Map<Floor, ImportArea>()
  private pending = new Map<Floor, Promise<Area | undefined>>()
  private loaded = new Map<Floor, Area>()
  private scopes = new Map<Floor, AbortController>()
  private closed = false
  constructor(private services: Services) {}
  get disposed() { return this.closed }
  register(floor: Floor, recipe: ImportArea) {
    if (this.closed) return
    if (this.factories.has(floor)) throw Error('Duplicate floor: ' + floor)
    this.factories.set(floor, recipe)
  }
  get(floor: Floor) { return this.loaded.get(floor) }
  has(floor: Floor) { return this.factories.has(floor) }
  all() { return this.loaded.values() }
  load(floor: Floor): Promise<Area | undefined> {
    if (this.closed) return Promise.resolve(undefined)
    const cached = this.loaded.get(floor)
    if (cached) return Promise.resolve(cached)
    const old = this.pending.get(floor)
    if (old) return old
    const recipe = this.factories.get(floor)
    if (!recipe) return Promise.reject(Error('Missing floor: ' + floor))
    const scope = new AbortController()
    const load = recipe().then(async ({ create }) => {
      if (this.pending.get(floor) !== load) return
      const area = await create({...this.services, signal:scope.signal})
      if (this.pending.get(floor) !== load || area.floor !== floor) {
        area.dispose()
        if (area.floor !== floor) throw Error('Wrong floor returned: ' + floor)
        return
      }
      align(area.root, floor)
      // Loading an anomaly target only warms it. Journey explicitly makes
      // active areas and sight lines through ordinary passages visible.
      area.root.visible = false
      this.services.scene.add(area.root)
      this.loaded.set(floor, area)
      return area
    }).catch(error => {
      // A retired import or decode may fail after another visit has
      // started. Only the current request can fail the active journey.
      if (this.pending.get(floor) === load) {
        this.scopes.delete(floor)
        scope.abort()
        throw error
      }
      return undefined
    }).finally(() => {
      if (this.pending.get(floor) === load) this.pending.delete(floor)
    })
    this.scopes.set(floor,scope)
    this.pending.set(floor, load)
    return load
  }
  unload(floor: Floor) {
    this.pending.delete(floor)
    const scope=this.scopes.get(floor)
    this.scopes.delete(floor)
    const area = this.loaded.get(floor)
    this.loaded.delete(floor)
    scope?.abort()
    if (!area) return
    area.root.removeFromParent()
    area.dispose()
  }
  dispose() {
    // Unlike unload(), shutdown is final. A cut can outlive the page and
    // request a new floor after all outstanding visits have been retired.
    this.closed = true
    this.factories.clear()
    for (const floor of this.scopes.keys()) this.unload(floor)
  }
}
