import type { Kit } from './workshop'
import { roofPitch } from './courtLayout'

// Coordinates about the centre of the well. Glazing rails bear on the
// purlins, which sit on five riveted trusses and the intermediate joists.
// Keep the two rows of flanges at different elevations where they cross.
export function lantern(k: Kit) {
  const { box, rod } = k
  const grey = 0x535a57,
    iron = 0x424742,
    rust = 0x645344,
    putty = 0x877e69
  const [px, pz] = roofPitch
  for (const sign of [-1, 1]) {
    box([0, 26.179, sign * 5.302], [10.57, 0.413, 0.171], grey, 7)
    box([0, 25.989, sign * 5.243], [10.566, 0.038, 0.179], iron, 1)
    box([sign * 5.222, 26.303, 0], [0.141, 0.481, 10.418], grey, 7)
    box([sign * 5.171, 26.566, 0], [0.232, 0.059, 10.459], iron, 1)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * px,
      z = i * pz
    // Top chord, separate web and lower flange.
    box([x, 26.459, 0], [0.134, 0.032, 10.701], iron, 1)
    box([x, 26.345, 0], [0.047, 0.201, 10.718], grey, 7)
    box([x, 26.232, 0], [0.124, 0.031, 10.709], iron, 1)
    box([0, 26.49, z], [10.562, 0.028, 0.132], iron, 1)
    box([0, 26.543, z], [10.541, 0.081, 0.041], grey, 7)
    box([0, 26.59, z], [10.54, 0.019, 0.072], iron, 1)
    box([0, 26.633, z], [10.493, 0.071, 0.038], putty, 7)
    // Short muntins carried by each pair of purlins.
    for (let j = -5; j < 5; j++) {
      const start = Math.max(-5.324, j * pz) + 0.0191
      const end = Math.min(5.324, (j + 1) * pz) - 0.0191
      box([x, 26.638, (start + end) * 0.5], [0.048, 0.063, end - start], putty, 7)
    }
    if (i % 2 === 0) {
      box([x, 25.302, 0], [0.116, 0.127, 10.712], grey, 1)
      for (let j = 0; j <= 7; j++) {
        const a = -5.202 + j * 1.487
        // Gussets bridge both webs. Stack the return flange in front
        // of the bearing, leaving a small shadow seam at each bend.
        box([x, 26.164, a], [0.089, 0.169, 0.231], iron, 7)
        if (j === 7) continue
        const b = a + 0.7435
        box([x, 25.424, b], [0.094, 0.177, 0.243], rust, 7)
        rod([x, 26.21, a], [x, 25.357, b], 0.035, grey, 7, 0.035, 10)
        rod([x, 25.357, b], [x, 26.21, a + 1.487], 0.035, grey, 7, 0.035, 10)
      }
      for (const sign of [-1, 1]) {
        box([x, 25.804, 5.312 * sign], [0.157, 1.271, 0.136], iron, 7)
        box([x, 25.197, sign * 5.262], [0.29, 0.087, 0.245], rust, 7)
      }
    }
  }
}
