import { type Kit, X, steel, dirZ, seeded } from './workshop'
import { bolt, hinge, screw } from './hardware'
import { closer } from './doors'

const reveal = 0x282822,
  nickel = 0x8b8c8a,
  satin = 0x827e72,
  frame = 0x535951

// Folded edges of a surface-mounted transfer grille. The blades have
// thickness, with a second turn along the low edge of each pressed strip.
function louvres(k: Kit, y: number, paint: number) {
  const { at, box, rect } = k
  at([0, y, 0.046], 0, () => {
    rect([0, 0, 0.0013], 0.826, 0.408, 0x242523, 6)
    k.shell(
      X,
      [
        [0.874, 0.456, 0.006, -0.001],
        [0.874, 0.456, 0.006, 0.004],
        [0.869, 0.451, 0.005, 0.007],
        [0.824, 0.406, 0.004, 0.007],
        [0.817, 0.399, 0.004, 0.016],
        [0.801, 0.383, 0.003, 0.016],
        [0.799, 0.381, 0.003, 0.002],
      ],
      paint,
      26,
      X,
      2,
      false
    )
    for (let i = 0; i < 14; i++) {
      const b = (i - 6.5) * 0.0271
      box([0, b, 0.0085], [0.803, 0.0189, 0.002], i === 0 ? 0x4e514b : 0x656961, 26, [-0.593, 0, 0])
      box([0, b - 0.0086, 0.0131], [0.802, 0.0033, 0.002], 0x464946, 26)
    }
    for (const x of [-0.423, 0.423]) for (const y of [-0.19, 0, 0.19]) screw(k, [x, y, 0.007], 0.0041, satin)
  })
}

// Mortise lock with a dead cylinder and spring return. The lever turns
// back towards the leaf a little, keeping its cut end out of the aisle.
function lock(k: Kit, index: number) {
  const { bevel, cyl, rect, ring } = k
  k.at([0.412, 1.044, 0.046], 0, () => {
    bevel([0, 0, 0.0008], [0.078, 0.24, 0.0032], reveal, 6, 0.0015)
    bevel([0, 0, 0.005], [0.073, 0.235, 0.006], nickel, 1, 0.0028)
    for (const y of [-0.102, 0.102]) screw(k, [0, y, 0.008], 0.0043, satin)
    cyl([0, 0.053, 0.011], 0.0213, 0.0067, satin, 1, dirZ, 0.023, 20)
    ring([0, 0.053, 0.0143], 0.0171, 0.0019, nickel, 1, X, 16, 5)
    cyl([0, 0.053, 0.0146], 0.0148, 0.0037, 0xa28656, 14, dirZ)
    rect([0, 0.053, 0.01682], 0.0041, 0.0171, reveal, 6)
    cyl([0, -0.034, 0.0117], 0.027, 0.0082, satin, 1, dirZ, 0.03, 20)
    cyl([0, -0.034, 0.0183], 0.0202, 0.0057, reveal, 6, dirZ)
    cyl([0, -0.034, 0.0221], 0.018, 0.007, nickel, 1, dirZ, 0.019)
    const grip = index === 2 ? 0x917454 : 0x727776
    k.pipe(
      [
        [0, -0.034, 0.023],
        [0, -0.034, 0.052],
        [-0.007, -0.034, 0.064],
        [-0.021, -0.034, 0.069],
        [-0.111, -0.035, 0.069],
        [-0.124, -0.035, 0.063],
        [-0.13, -0.035, 0.049],
        [-0.13, -0.035, 0.037],
      ],
      0.0119,
      grip,
      1,
      20,
      10
    )
    cyl([-0.13, -0.035, 0.037], 0.0117, 0.003, satin, 1, dirZ, 0.0117, 10)
  })
}

// Local origin at z=29.878, facing -Z. The plaster meets the rear lip
// at -18 mm. The mounted number plates share the leaf plane at +46 mm.
export function mechanicalDoor(k: Kit, index: number) {
  const { box, bevel } = k
  const paint = [0x898979, 0x837f71, 0x777e76, 0x838477][index]
  box([0, 1.151, -0.004], [1.17, 2.298, 0.02], reveal, 6)
  for (const s of [-1, 1]) {
    bevel([0.5575 * s, 1.127, 0.021], [0.069, 2.254, 0.078], frame, 26, 0.003)
    box([0.527 * s, 1.127, 0.061], [0.009, 2.254, 0.008], 0x707064, 26)
    box([0.519 * s, 1.128, 0.015], [0.009, 2.251, 0.028], reveal, 6)
  }
  bevel([0, 2.281, 0.021], [1.184, 0.054, 0.078], frame, 26, 0.003)
  box([0, 2.2585, 0.061], [1.063, 0.009, 0.008], 0x707064, 26)
  bevel([0, 1.137, 0.025], [1.032, 2.222, 0.042], paint, 26, 0.004)
  k.receive([0, 1.137, 0.04624], 1.026, 2.214, X, 128, 0.74, 0.118, 0.014)
  // The stop is set behind the knuckles. A spacer beds each leaf on
  // the recessed panel, keeping the hinge axis clear of the return.
  for (const y of [0.282, 1.174, 2.014]) {
    box([-0.504, y, 0.0557], [0.023, 0.112, 0.02], frame, 26)
    box([-0.54, y, 0.063], [0.019, 0.112, 0.007], satin, 1)
    hinge(k, [-0.521, y, 0.072], 0.116, 0x77796e, 0.0102)
  }
  // The closer shoe bridges the projecting frame stop. A turnbuckle
  // shortens the forearm between the shoe and its pivot.
  k.at([-0.307, 2.174, 0.0865], 0, () => {
    box([0, 0, -0.0355], [0.271, 0.073, 0.011], frame, 26)
    closer(k, X, -1, 0x6b6f69)
    for (const x of [-0.175, -0.101]) screw(k, [x, 0.098, -0.0104], 0.0046)
    k.cyl([-0.14, 0.085, -0.002], 0.012, 0.027, satin, 1, X, 0.012, 12)
    k.rod([-0.132, 0.085, 0.007], [-0.114, 0.085, 0.063], 0.011, frame, 1, 0.011, 8)
    bolt(k, [-0.091, 0.0545, 0.134], 0.009, satin, dirZ, true)
  })
  lock(k, index)
  louvres(k, 0.61, paint)

  // Polish only the kick plate where carts and boots scrape it.
  bevel([0, 0.17, 0.0482], [0.974, 0.214, 0.005], satin, 1, 0.0022)
  for (const x of [-0.466, 0, 0.466]) for (const y of [0.083, 0.257]) screw(k, [x, y, 0.0507], 0.0047)
  const random = seeded(309 + 73 * index)
  for (let i = 0; i < 4 + index; i++)
    k.rect(
      [-0.31 + 0.65 * random(), 0.1 + 0.019 * i + 0.007 * random(), 0.0511],
      0.024 + 0.112 * random(),
      0.0008 + 0.002 * random(),
      i % 2 ? 0x625c50 : steel,
      7,
      [0, 0, random() * 0.3 - 0.15]
    )
  bevel([0, 0.008, 0.071], [1.046, 0.016, 0.134], 0x837f72, 1, 0.006)
  for (const z of [0.081, 0.098, 0.115]) box([0, 0.0162, z], [1.023, 0.0017, 0.004], 0x47453e, 6)
  for (const x of [-0.474, 0.474]) screw(k, [x, 0.016, 0.059], 0.0052, satin, [-Math.PI / 2, 0, 0])
  box([0, 0.022, 0.031], [1.025, 0.015, 0.016], reveal, 6)
}
