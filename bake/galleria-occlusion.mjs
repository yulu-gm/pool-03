import * as T from 'three'
import { Joinery, WIDTH } from '../src/galleria/kit.ts'
import { procession } from '../src/galleria/float.ts'

// The detached mannequin sits beyond the 70 metre ray limit of the hall.
// Record only occlusion there. Reorienting the dolly in the scene can
// never leave a baked silhouette behind on the tiles.
export function selfOcclusion(kit, triangles) {
  const pieces = []
  const actor = procession((name, draw) => {
    const part = new T.Group()
    const j = new Joinery((batch) => pieces.push({ part, batch }))
    j.dynamic = true
    j.group(name)
    draw(j)
    j.group('done')
    return part
  })
  actor.base.position.set(128, 0, 0)
  actor.base.rotation.set(0, 0, 0)
  actor.base.updateMatrixWorld(true)
  const p = new T.Vector3(),
    n = new T.Vector3()
  let vertex = 0,
    faces = 0
  for (const { part, batch } of pieces) {
    const { matrixWorld } = part
    const { pos, normals, ix } = batch
    for (let i = 0; i < pos.length; i += 3) {
      p.fromArray(pos, i).applyMatrix4(matrixWorld)
      n.fromArray(normals, i).transformDirection(matrixWorld)
      if (n.lengthSq() < 0.01) n.set(0, 1, 0)
      p.toArray(pos, i)
      const x = vertex % WIDTH,
        y = kit.map.height + Math.floor(vertex / WIDTH)
      kit.chartData.push(p.x, p.y, p.z, x, 0, 0, 0, y, 0, 0, 0, 1, n.x, n.y, n.z, 1)
      vertex++
    }
    const tri = new Float32Array(ix.length * 6)
    for (let i = 0; i < ix.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        p.fromArray(pos, ix[i + j] * 3)
        p.toArray(tri, i * 6 + j * 3)
      }
    }
    triangles.push(Buffer.from(tri.buffer))
    faces += ix.length / 3
  }
  kit.map.height += Math.ceil(vertex / WIDTH)
  return faces
}
