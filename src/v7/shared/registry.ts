import type { Area, ImportArea, Services } from './contract'
import type { Floor } from './world'
import { align } from './world'

// A separate promise per floor deduplicates same-frame requests (two belts,
// a preload and a crossing). A retired load must never remount late.
export class Registry {
  private factories = new Map<Floor, ImportArea>()
  private pending = new Map<Floor, Promise<Area | undefined>>()
  private loaded = new Map<Floor, Area>()
  constructor(private services: Services) {}
  register(floor: Floor, recipe: ImportArea) {
    if (this.factories.has(floor)) throw Error('Duplicate floor: ' + floor)
    this.factories.set(floor, recipe)
  }
  get(floor: Floor) { return this.loaded.get(floor) }
  has(floor: Floor) { return this.factories.has(floor) }
  all() { return this.loaded.values() }
  load(floor: Floor): Promise<Area | undefined> {
    const cached = this.loaded.get(floor)
    if (cached) return Promise.resolve(cached)
    const old = this.pending.get(floor)
    if (old) return old
    const recipe = this.factories.get(floor)
    if (!recipe) return Promise.reject(Error('Missing floor: ' + floor))
    const load = recipe().then(async ({ create }) => {
      if (this.pending.get(floor) !== load) return
      const area = await create(this.services)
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
    }).finally(() => {
      if (this.pending.get(floor) === load) this.pending.delete(floor)
    })
    this.pending.set(floor, load)
    return load
  }
  unload(floor: Floor) {
    this.pending.delete(floor)
    const area = this.loaded.get(floor)
    if (!area) return
    this.loaded.delete(floor)
    area.root.removeFromParent()
    area.dispose()
  }
  dispose() {
    this.pending.clear()
    for (const floor of this.loaded.keys()) this.unload(floor)
  }
}
