import { looseEnds } from './parade/motion.ts'
import * as T from 'three'
import { type Joinery, PI } from './kit.ts'
import { home } from './plan.ts'
import { face } from './parade/face.ts'
import { fringe } from './parade/fringe.ts'
import { shoulders, forearms } from './parade/arms.ts'
import { carriage, robe, fork, rubber, streamer, axle, trail, wheelX, wheelZ } from './parade/shroud.ts'

// All component meshes are built locally from sections, rods, sheet paper
// and flowers. No photographs or video frames are loaded onto the cast.
export function procession(add: (name: string, draw: (g: Joinery) => void) => T.Group) {
  const base = new T.Group(),
    castors: T.Group[] = [],
    tyres: T.Group[] = [],
    pendants: T.Group[] = []
  const hull = add('chassis', carriage)
  const crown = add('effigy', (g) => {
    robe(g)
    shoulders(g)
    face(g)
    fringe(g)
  })
  const arms = forearms(add, crown)
  base.add(hull, crown)
  for (const s of [-1, 1]) {
    const ribbon = add('streamer', streamer)
    ribbon.position.set(0.286 * s, 0.814, -0.947)
    pendants.push(ribbon)
    hull.add(ribbon)
    for (const j of [-1, 1]) {
      const w = add('castor', fork)
      w.position.set(s * wheelX, 0, j * wheelZ)
      const tyre = add('wheel', rubber)
      tyre.position.set(0, axle, -trail)
      w.add(tyre)
      castors.push(w)
      tyres.push(tyre)
      base.add(w)
    }
  }
  base.position.set(home[0], 0.001, home[1])
  base.rotation.y = -PI / 2
  // The tread sits behind the steering pin. A turn shifts its contact
  // patch even while the chassis is stationary.
  const patches = [new T.Vector4(), new T.Vector4()]
  function contact() {
    for (let i = 0; i < castors.length; i++) {
      const c = castors[i]
      const side = patches[i >> 1]
      side.setComponent(2 * (i % 2), c.position.x - trail * Math.sin(c.rotation.y))
      side.setComponent(2 * (i % 2) + 1, c.position.z - trail * Math.cos(c.rotation.y))
    }
  }
  contact()
  return { base, crown, castors, tyres, pendants, ...arms, drape: looseEnds(), patches, contact }
}
