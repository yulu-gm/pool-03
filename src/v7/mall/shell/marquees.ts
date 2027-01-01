import { byId } from '../plan.ts'

export type Marquee = {
  id: string
  x: number
  y: number
  z: number
  yaw: number
  w: number
  h: number
  tint: number
}

// Each artwork sits just clear of its enamel cassette. Local +Z faces the reader.
export const fascias: Record<string, number> = {
  lab: 0x325e56, optics: 0x496884, gifts: 0x9d5930, disc: 0x3e4148, watch: 0x7c583c,
  arcade: 0x894335, books: 0x305954, electro: 0x355567,
}
// Centre of the laminated panes, measured outwards from the shop line.
export const shopPane = .137
export const marquees: Marquee[] = Object.entries(fascias).map(([id, tint]) => {
  const { x, b, w } = byId[id]
  return { id, x, y: 2.86, z: b + 0.286, yaw: 0, w: w - 0.54, h: 0.555, tint }
})

const court = byId.foam
export const galleryHeight = court.doors.find(d => d.tag === 'K')!.up!
const brands = [0x3e5553, 0x664c3c, 0x7a7469, 0x694743, 0x4b555d, 0x55534a]
export const windows: (Marquee & { base: number; span: number; index: number })[] = []

function run(x: number, z: number, yaw: number, length: number, count: number, base = 0) {
  const span = length / count
  for (let i = 0; i < count; i++) {
    const index = windows.length
    const offset = (i + 0.5) * span - length / 2
    const panel = {
      id: 'foam-' + String(index + 1).padStart(2, '0'), base, index, yaw, span,
      x: court.x + x + offset * Math.cos(yaw), y: base + 3.293,
      z: court.z + z - offset * Math.sin(yaw), w: span - 0.25, h: 0.454,
      tint: brands[index % brands.length],
    }
    windows.push(panel)
    marquees.push(panel)
  }
}
// The eastern edge above the pressure door is open. At the upper level the
// north arcade shifts by 4.4 m to align with the M2 threshold instead of M1.
for (const s of [-1, 1]) {
  run(s * 9.09, -13.174, 0, 14.91, 3)
  run(-16.668, s * 7.755, Math.PI / 2, 10.79, 2)
  run(-16.668, s * 7.755, Math.PI / 2, 10.79, 2, galleryHeight)
  run(16.668, s * 9.05, -Math.PI / 2, 8.86, 2)
}
run(-11.2825, -13.174, 0, 10.525, 2, galleryHeight)
run(6.8825, -13.174, 0, 19.325, 4, galleryHeight)
run(-16.668, 0, Math.PI / 2, 4.701, 1, galleryHeight)
