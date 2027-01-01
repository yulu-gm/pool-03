import { Color, Matrix4, Quaternion, Vector3 } from 'three'

// Borrow the actual neighbouring plates, jambs and ceiling light positions
// for transport across K/L/M/N. These small, low density charts are private
// to the solver. Neither neighbouring model is linked into the M1 renderer.
export function thresholds(g, { buildDeck, seams, passages, origin, k }) {
  const matrix = new Matrix4(), position = new Vector3(), size = new Vector3()
  const color = new Color(), rotation = new Quaternion()
  const floor0 = new Vector3(...origin.M1)
  g.density = 1.25
  for (const floor of ['M2', 'M−1']) {
    const ports = seams.filter(q => passages[q.id].includes(floor))
    const area = buildDeck(floor)
    try {
      const boxes = area.root.getObjectByName('decks')
      const delta = area.root.position.clone().sub(floor0)
      const count = g.lampData.length
      g.group('threshold:' + floor)
      for (let i = 0; i < boxes.count; ++i) {
        boxes.getMatrixAt(i, matrix)
        matrix.decompose(position, rotation, size)
        const { x, y, z } = position.add(delta)
        const { x:w, y:h, z:d } = size
        const yaw = 2 * Math.atan2(rotation.y, rotation.w)
        const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw))
        const dx = (w*c+d*s)/2, dz = (w*s+d*c)/2
        const gap = Math.min(...ports.map(p => Math.hypot(
          Math.max(0, Math.abs(p.x-x)-dx), Math.max(0, Math.abs(p.z-z)-dz))))
        if (gap > 8.25) continue
        boxes.getColorAt(i, color)
        const luminous = color.r > 2 && h < .04
        if (luminous) {
          // Use only fixtures that are actually modelled. Each aperture
          // keeps a nearby battery fitting live during an M1 outage.
          const tint = color.multiplyScalar(1/color.r).getHex()
          const flux = floor === 'M2' ? 2.86 : 1.37
          g.lamp(x, y-h/2-.018, z, tint, flux, w/2, gap < 3.6 ? -3 : -1)
          g.flat(x-w/2, x+w/2, z-d/2, z+d/2, y-h/2, tint, k.bulb, true, 2.65)
        } else if (w*h*d > .002) {
          // The closed backs prevent a remote strip shining through an
          // adjacent room, particularly at the west end of the market.
          g.place(x, y, z, yaw, () => g.box(0,0,0,w,h,d,color.getHex(),k.cement))
        }
      }
      if (g.lampData.length === count) throw Error('No adjacent light at ' + floor)
    } finally {
      area.dispose()
    }
  }
  g.group('end')
}
