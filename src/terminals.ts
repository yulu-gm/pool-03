// Fixed crossbar equipment. The same cabinets are visible from either aisle.
// Depth, ferrules and links are geometry. Only the small parts behind the
// relay covers, the paper inserts and the engraved legends use the print atlas.
import { chips, peel } from './remnants'
import { leafFinish } from './enamel'
import { type Kit, X, dirZ, pi, steel, up, seeded } from './workshop'
import { movement } from './linebench'
import { frames, rackRows } from './levels'
import { STOREY } from './towers'
import { type Mark, graphic, fill, line, type, circle, stain, border, barcode } from './print'

const iron = 0x51574f,
  casework = 0x687368,
  shadow = 0x191b19
const bakelite = 0x39362d,
  brass = 0xa48250
const step = 0.728

const inserts = Array.from({ length: 5 }, (_, variant) =>
  graphic('pbx-relay-' + variant, 148, 62, (g, w, h) => {
    // Recessed armatures, copper winding, shielding tape and a partial
    // paper service band, viewed through a pair of smoked relay covers.
    const rnd = seeded(121 + variant)
    fill(g, '#211f1d', 0, 0, w, h)
    for (let i = 0; i < 2; ++i) {
      const x = 3 + i * 73
      const tint = (variant + i * 2) % 5
      const housing = g.createLinearGradient(x, 0, x + 67, 0)
      housing.addColorStop(0, '#302a23')
      housing.addColorStop(0.12, '#4d4b40')
      housing.addColorStop(0.2, '#211f18')
      housing.addColorStop(0.96, '#171612')
      housing.addColorStop(1, '#4e4536')
      g.fillStyle = housing
      g.fillRect(x, 2, 67, 57)
      fill(g, '#201c15', x + 4, 5, 58, 13)
      for (let t = 0; t < 8; ++t) {
        const d = x + 5 + t * 7
        const linked = (t + variant) % 3
        fill(g, linked ? '#7b694f' : '#625940', d, 7, 4, 14)
        fill(g, linked ? '#b39e79' : '#a0895d', d, 7, 2.4, 7 + rnd() * 4)
        line(g, '#5c4832', 1.5, d + 2, 19, d + 3, 23, d + 7, 22)
      }
      const winding = g.createLinearGradient(0, 21, 0, 46)
      winding.addColorStop(0, '#2e2217')
      winding.addColorStop(0.23, ['#a17d4b', '#bf7a49', '#85715f', '#536160', '#80604c'][tint])
      winding.addColorStop(0.47, ['#83512b', '#935229', '#6d5844', '#444a43', '#754726'][tint])
      winding.addColorStop(1, '#251d17')
      for (const d of [x + 7, x + 35]) {
        fill(g, '#141512', d - 1, 18, 26, 31)
        g.fillStyle = winding
        g.fillRect(d + 2, 21, 20, 21)
        for (let b = 0; b < 10; b++) fill(g, b % 2 ? '#582c152e' : '#160d0669', d + 2 + b * 2, 22, 1.13, 19)
        for (const e of [d, d + 22]) {
          fill(g, '#4d4739', e, 19, 2, 25)
          fill(g, '#a99674', e, 19, 1.15, 16)
        }
        fill(g, '#766852', d + 1, 44, 23, 3)
        circle(g, '#a19886', d + 5, 50, 2.9)
        circle(g, '#3b3026', d + 5, 50, 1.6)
        line(g, rnd() < 0.5 ? '#8b5741' : '#999273', 1.85, d + 7, 53, d + 17, 51, d + 21, 42)
      }
      if (tint === 0 || tint === 2) {
        fill(g, tint === 2 ? '#af9f7a' : '#988b6a', x + 26, 26, 31, 12)
        type(g, tint === 0 ? 'R–7' : '48 V', x + 41, 32, 8, '#4a3e33', 29, 'bold monospace')
      }
      if (tint === 1 || tint === 4) fill(g, tint === 4 ? '#b89854' : '#985139', x + 48, 16, 11, 5)
      border(g, '#bfb69152', x + 1, 3, 64, 55, 1)
      line(g, '#d9d8bf55', 1.1, x + 6, 4, x + 61, 4)
      line(g, '#fbf3d527', 2, x + 3, 6, x + 3, 45)
    }
    const sheen = g.createLinearGradient(0, 0, 5, h)
    sheen.addColorStop(0, '#9fbfb329')
    sheen.addColorStop(0.18, '#aac2b308')
    sheen.addColorStop(0.53, '#899d9c21')
    sheen.addColorStop(0.65, '#9caaa015')
    sheen.addColorStop(0.69, '#8f8b7306')
    sheen.addColorStop(1, '#0b0a0c86')
    g.fillStyle = sheen
    g.fillRect(0, 0, w, h)
    border(g, '#5c5848', 1, 1, w - 2, h - 2, 1.2)
    stain(g, w, h, 0.265)
  })
)
const blocks = Array.from({ length: 2 }, (_, i) =>
  graphic('pbx-carbon-' + i, 118, 47, (g, w, h) => {
    fill(g, i ? '#484538' : '#33372f', 0, 0, w, h)
    border(g, '#25231d', 2, 2, w - 4, h - 4, 2)
    for (let x = 9; x < w; x += 14) {
      for (const y of [9, 37]) {
        circle(g, '#131310', x, y, 4.8)
        circle(g, '#bc9965', x, y, 3.6)
        line(g, '#493621', 1.3, x - 2, y + 2, x + 2, y - 2)
      }
    }
    fill(g, '#c3b791', 7, 17, 103, 13)
    type(g, i ? 'T  /  12    COIL' : 'A–6   48 V', 59, 24, 10, '#463526', 96, 'bold monospace')
    stain(g, w, h, 0.16)
  })
)
const cards = Array.from({ length: 15 }, (_, n) =>
  graphic('pbx-bank-' + n, 66, 16, (g, w, h) => {
    fill(g, ['#c9c3ab', '#beb79a', '#ded8c3'][n % 3], 0, 0, w, h)
    type(
      g,
      'R' + (1 + Math.floor(n / 5)) + '   0' + ((n % 5) + 1),
      w * 0.5,
      h * 0.51,
      13,
      '#282923',
      w - 5,
      'bold monospace'
    )
  })
)
const plates = frames.map((_, i) =>
  graphic('pbx-number-' + i, 110, 41, (g, w, h) => {
    fill(g, '#313731', 0, 0, w, h)
    border(g, '#b7ae8c', 1.5, 1.5, w - 3, h - 3, 1.3)
    type(g, 'P B X    /    0' + (i + 1), 55, 15, 16, '#ece0bf', 99, 'bold monospace')
    type(g, 'FRAME       ' + (i * 3 + 11) + ' – ' + (i * 3 + 13), 55, 31, 10, '#c7c1a9', 100, 'monospace')
  })
)
function serviceCard(i: number, j: number) {
  const n = 11 + i * 3 + j
  return graphic('pbx-card-' + n, 118, 40, (g, w, h) => {
    fill(g, '#d7cbb2', 0, 0, w, h)
    type(g, 'LINE   /   ' + n, 59, 10, 15, '#212424', 106, 'bold monospace')
    line(g, '#605545', 1, 6, 19, 112, 19)
    barcode(g, 6, 22, 54, 12, n)
    type(g, 'T ' + (i + 1) + '–' + (j + 1), 88, 29, 11, '#5e251f', 43, 'bold monospace')
    stain(g, w, h, 0.123)
  })
}

// A missing service slip leaves part of a torn paper backing in the groove.
const fragment = graphic('pbx-stub', 137, 42, (g, w, h) => {
  g.save()
  g.beginPath()
  g.moveTo(0, 0)
  for (let y = 0; y <= h; y += 2) g.lineTo(19 + y * 0.54 + Math.sin(y * 9.94) * 4 + Math.sin(y * 3.47) * 2, y)
  g.lineTo(0, h)
  g.closePath()
  g.clip()
  fill(g, '#ac9c7f', 0, 0, w, h)
  fill(g, '#d1c6ab', 0, 0, 18, h)
  line(g, '#696053', 1.4, 3, 19, 49, 19)
  barcode(g, 7, 23, 58, 13, 8)
  stain(g, w, h, 0.25)
  g.restore()
})
function screw(k: Kit, x: number, y: number, z: number) {
  k.cyl([x, y, z], 0.006, 0.005, steel, 1, dirZ, 0.007, 6)
  k.rect([x, y, z + 0.0028], 0.008, 0.0015, shadow, 6, [0, 0, Math.sin(127 * x + y * 28)])
}
function louvres(k: Kit, x: number, y: number, z: number, rows: number) {
  k.rect([x, y, z], 0.486, 0.025 * rows + 0.012, 0x121711, 6)
  for (let i = 0; i < rows; i++) {
    k.box(
      [x, y + (i - (rows - 1) * 0.5) * 0.025 + 0.005, z + 0.006],
      [0.481, 0.017, 0.018],
      iron,
      26,
      [-0.46, 0, 0]
    )
  }
  for (const s of [-1, 1])
    k.box([x + s * 0.243, y, z + 0.007], [0.009, 0.025 * rows + 0.012, 0.015], casework, 26)
}

function door(k: Kit, p: number, i: number, j: number, card: Mark) {
  const { box, rect, at, print, cyl } = k
  const coat = [0x646e60, 0x7f7e6c, 0x636d64, 0x5b655e][(i + Math.floor(j / 2)) % 4]
  at([p, 1.186, 0.036], 0, () => {
    k.bevel(X, [0.713, 1.971, 0.063], coat, leafFinish.exchange + i * 3 + j, 0.0047)
    // A single contact patch sees the finger pull, hinge leaves, card
    // rails and the closely spaced pressed lips of both ventilation slots.
    k.receive([0, 0, 0.03181], 0.701, 1.952, X, 153, 0.721, 0.071, 0.008)
    louvres(k, 0, 0.673, 0.032, 8)
    louvres(k, 0, -0.701, 0.032, 4)
    // Recessed latch, barrel lock, tapered handle and two hinge barrels.
    rect([0.279, -0.029, 0.032], 0.066, 0.216, shadow, 6)
    k.bevel([0.279, -0.029, 0.038], [0.057, 0.204, 0.01], iron, 1, 0.0033)
    rect([0.279, -0.043, 0.044], 0.045, 0.154, shadow, 6)
    k.bevel([0.279, -0.046, 0.052], [0.031, 0.129, 0.019], 0x9c9883, 1, 0.0058, [-0.097, 0, 0])
    box([0.279, -0.096, 0.042], [0.019, 0.021, 0.018], 0x494133, 7)
    cyl([0.279, 0.045, 0.049], 0.016, 0.015, brass, 1, dirZ, 0.017, 11)
    rect([0.279, 0.045, 0.057], 0.004, 0.021, shadow, 6, [0, 0, -0.37])
    for (const y of [-0.655, 0.665]) {
      box([-0.335, y, 0.036], [0.046, 0.111, 0.01], iron, 1)
      cyl([-0.355, y, 0.043], 0.009, 0.118, steel, 1, X, 0.009, 7)
      screw(k, -0.323, y, 0.042)
    }
    if (j === 0 && i % 2 === 0) print(card, [0, 0.357, 0.0325], 0.264, 0.098)
    else {
      k.bevel([0, 0.357, 0.036], [0.239, 0.089, 0.008], 0x54574a, 1, 0.002)
      const slip = (i + j) % 4 ? serviceCard(i, j) : fragment
      print(slip, [0, 0.357, 0.04072], 0.209, 0.069, slip === fragment && i % 2 ? [0, 0, pi] : X)
      for (const s of [-1, 1]) {
        box([0, 0.357 + s * 0.036, 0.0424], [0.222, 0.007, 0.007], 0x838477, 1)
        box([0, 0.357 + s * 0.0326, 0.04545], [0.221, 0.004, 0.002], 0x7b7162, 1)
        cyl([s * 0.114, 0.357, 0.041], 0.004, 0.004, steel, 1, dirZ, 0.0035, 8)
      }
    }
  })
}

function crossbar(k: Kit, i: number, j: number, face: number) {
  const { at, box, cyl, pipe, print } = k
  const rnd = seeded(5177 + 113 * i + j * 31 + face)
  const hasMeter = (i + j) % 3 === 1
  const vintage = seeded(975 + 229 * i + j * 82 + face)
  // Leave the cabinet edge and the track in shadow. The centre row has
  // proper test jacks, independent of the MR relay cartridges behind it.
  box([-0.354, 1.158, 0.037], [0.032, 2.06, 0.073], 0x71786b, 1)
  for (let m = 0; m < 5; m++) {
    const y = 0.453 + m * 0.348,
      patch = (m + j + i) % 3 === 0,
      meter = hasMeter && m === 3
    const service = (i + j + m + face) % 4 === 0
    at([0, y, 0], 0, () => {
      box([0, -0.012, 0.003], [0.67, 0.308, 0.014], 0x211f1a, 6)
      for (let r = -1; r <= 1; r++) {
        const h = r * 0.094 - 0.015
        const plain = service && r === 1
        box([0, h + 0.041, 0.024], [0.641, 0.011, 0.037], r === 0 ? 0x6e7164 : iron, 1)
        for (let c = 0; c < 4; c++) {
          if (meter && (c === 1 || c === 2)) continue
          const x = (c - 1.5) * 0.159,
            socket = patch && r === 0 && (c === 0 || c === 3)
          if (!socket && !meter && rnd() < 0.025) {
            // A missing relay exposes only its recessed mounting plate.
            print(blocks[1], [x, h, 0.011], 0.132, 0.056, X, 0xb8af98)
            box([x, h - 0.031, 0.019], [0.132, 0.006, 0.017], brass, 1)
            continue
          }
          const d = socket ? 0.045 : plain ? 0.032 : 0.034 + 0.014 * rnd()
          const casing = socket ? 0x292928 : plain ? 0x565448 : vintage() < 0.3 ? 0x2f302b : bakelite
          box([x, h, 0.009 + d * 0.5], [0.149, 0.071, d], casing, 27)
          if (socket) {
            for (const sign of [-1, 1]) {
              const px = x + sign * 0.039
              cyl([px, h, 0.056], 0.023, 0.011, 0x826942, 14, dirZ, 0.024, 8)
              cyl([px, h, 0.062], 0.013, 0.006, shadow, 6, dirZ, 0.014, 8)
            }
          } else {
            const id = plain ? blocks[(i + c) % 2] : inserts[Math.floor(rnd() * inserts.length)]
            const tint = [0xdcd6c5, 0xe8e3d4, 0xc6c2af, 0xf5efe2, 0xbabdb3][Math.floor(vintage() * 5)]
            print(id, [x, h, 0.0096 + d], 0.139, 0.057, X, plain ? 0xcecab5 : tint)
            if (!plain && ((m + r + j) % 3 !== 1 || vintage() < 0.3)) {
              // Stamped steel keeper, on the seam between the two covers.
              box([x, h, 0.011 + d], [0.006, 0.072, 0.006], vintage() < 0.36 ? 0x8e876e : 0x65665c, 1)
              if (c === 0 || c === 3) box([x, h + 0.031, 0.013 + d], [0.016, 0.009, 0.009], iron, 1)
            }
          }
        }
      }
      if (patch) {
        // Keep the lead outside the cartridge lips on the bank underneath.
        const tint = rnd() > 0.54 ? 0x97452b : rnd() > 0.42 ? 0x4c3928 : 0x292823
        const a = 0.2775
        for (const x of [-a, a]) {
          cyl([x, -0.015, 0.071], 0.015, 0.019, steel, 1, dirZ, 0.018, 8)
          cyl([x, -0.015, 0.091], 0.012, 0.028, tint, 6, dirZ, 0.017, 10)
          cyl([x, -0.015, 0.101], 0.011, 0.014, tint, 6, dirZ, 0.012, 8)
        }
        const sag = 0.137 + 0.124 * rnd()
        pipe(
          [
            [-a, -0.015, 0.099],
            [-a, -0.017, 0.118],
            [-a + 0.024, -0.061, 0.139],
            [-0.184, -sag * 0.77, 0.154],
            [-0.047, -sag, 0.155],
            [0.151, -sag * 0.79, 0.149],
            [a - 0.022, -0.069, 0.137],
            [a, -0.019, 0.116],
            [a, -0.015, 0.099],
          ],
          0.0062,
          tint,
          6,
          20,
          6
        )
      }
      box([0, 0.154, 0.037], [0.69, 0.034, 0.061], casework, 26)
      for (const s of [-1, 1]) screw(k, s * 0.326, 0.154, 0.0695)
      box([0.253, 0.154, 0.07], [0.117, 0.029, 0.005], 0x413f34, 1)
      if (rnd() > 0.041) print(cards[m + j * 5], [0.253, 0.154, 0.0732], 0.108, 0.024)
    })
  }
  if (hasMeter) {
    box([0, 1.494, 0.068], [0.246, 0.177, 0.123], 0x211f19, 27)
    at([0, 1.502, 0.1301], 0, () => movement(k, (i + 2 * j) % 3, 0.205, 0.124))
    for (const x of [-0.113, 0.113]) screw(k, x, 1.494, 0.13)
  }
  box([0, 2.085, 0.026], [0.68, 0.136, 0.09], 0x605f57, 26)
  for (let n = 0; n < 6; n++) {
    const x = -0.251 + n * 0.098
    const on = rnd() < 0.094
    cyl([x, 2.089, 0.078], 0.027, 0.021, shadow, 6, dirZ, 0.03, 9)
    cyl(
      [x, 2.089, 0.092],
      0.018,
      0.012,
      on ? [1.12, 0.471, 0.065] : n === 5 ? 0x69312a : 0x827454,
      on ? 5 : 28,
      dirZ,
      0.022,
      9
    )
  }
}

function tray(k: Kit, x: number) {
  const { box, cyl, rod, at } = k
  at([x, STOREY, 0], 0, () => {
    // Steel trapeze hangers, with nuts below the crossmember. Leave a
    // clear path between the threaded rods for the ladder stringers.
    for (const z of [9.61, 13.09]) {
      box([0, 2.867, z], [0.854, 0.052, 0.064], iron, 1)
      for (const s of [-1, 1]) {
        const dx = s * 0.401
        rod([dx, 2.811, z], [dx, 3.656, z], 0.0095, steel, 1, 0.0095, 7)
        cyl([dx, 2.832, z], 0.021, 0.018, 0x706f63, 1, X, 0.021, 6)
        box([dx, 3.641, z], [0.092, 0.041, 0.109], iron, 1)
      }
    }

    // Tray ends at a steel wall plate except above the open stair and
    // the north entry. There the feeder bends into a ceiling ferrule.
    const bottom = x > 48 ? 7.536 : 7.421,
      top = x < 36 ? 16.021 : x > 48 ? 16.198 : 16.097
    for (const s of [-1, 1])
      k.project('rail' + x + '|' + s, () =>
        box([s * 0.36, 2.973, (bottom + top) * 0.5], [0.042, 0.161, top - bottom + 0.018], steel, 1)
      )
    // The outer channel is spliced with overlapping zinc straps.
    for (const s of [-1, 1])
      k.project(
        'rail' + x + '|' + s,
        () => {
          for (const b of [-1, 1])
            box([s * 0.38, 2.973 + b * 0.076, (bottom + top) / 2], [0.019, 0.011, top - bottom], 0x73766d, 1)
          for (const z of [10.085, 12.774, 15.463]) {
            box([s * 0.385, 2.973, z], [0.01, 0.123, 0.248], 0x70756e, 1)
            for (const y of [2.939, 3.006])
              for (const dz of [-0.087, 0.087]) {
                cyl([s * 0.391, y, z + dz], 0.013, 0.006, 0x515752, 7, [0, 0, pi / 2], 0.013, 10)
                cyl([s * 0.397, y, z + dz], 0.0094, 0.011, steel, 1, [0, 0, pi / 2], 0.0094, 6)
              }
          }
        },
        s < 0 ? 2 : 3
      )
    k.project(
      'trunk' + x,
      () => {
        for (let i = 0; i < 20; i++) box([0, 2.922, 7.66 + i * 0.433], [0.708, 0.05, 0.067], casework, 1)
      },
      5
    )
    for (const s of [-1, 1]) {
      const z = s < 0 ? bottom : top
      const bend = s < 0 ? x > 48 : x < 36
      if (bend) {
        box([0, 3.639, z], [0.667, 0.054, 0.222], iron, 26)
        box([0, 3.608, z], [0.517, 0.024, 0.156], shadow, 6)
        box([0, 2.923, z], [0.711, 0.049, 0.074], iron, 1)
      } else {
        box([0, 2.992, z], [0.85, 0.316, 0.092], iron, 26)
        box([0, 2.992, z - 0.053 * s], [0.656, 0.172, 0.029], shadow, 6)
        for (const dx of [-0.383, 0.383])
          for (const y of [2.894, 3.09]) cyl([dx, y, z - s * 0.049], 0.015, 0.014, steel, 1, dirZ, 0.015, 6)
      }
      for (let j = 0; j < 5; j++) {
        const dx = (j - 2) * 0.094,
          coat = j % 2 ? 0x342e28 : 0x584434
        const end = bend ? z - s * 0.177 : z - s * 0.061
        k.project('trunk' + x, () => rod([dx, 2.99, 11.82], [dx, 2.99, end], 0.043, coat, 6, 0.043, 8), 5)
        if (bend) {
          k.pipe(
            [
              [dx, 2.99, end - s * 0.008],
              [dx, 2.995, z - s * 0.113],
              [dx, 3.045, z - s * 0.042],
              [dx, 3.134, z],
              [dx, 3.607, z],
            ],
            0.043,
            coat,
            6,
            12,
            8
          )
          cyl([dx, 3.584, z], 0.047, 0.05, bakelite, 6, X, 0.047, 8)
        } else cyl([dx, 2.99, z - s * 0.077], 0.047, 0.054, bakelite, 6, dirZ, 0.047, 9)
      }
    }
  })
}

export function relayRow(k: Kit, card: Mark, row: number) {
  const { box, at, cyl, pipe, print } = k
  for (const [i, [a, b, c, d]] of frames.entries()) {
    if (Math.abs(0.5 * (a + b) - rackRows[row]) > 0.01) continue
    at([(a + b) * 0.5, STOREY, (c + d) * 0.5], 0, () => {
      k.receive([0, 0.00064, 0], 1.65, 3.311, up, 53, 0.719, 0.372, 0.216)
      if (i === 3 || i === 5 || i === 1) {
        k.at([-0.356, 0, 0], -pi / 2, () => {
          chips(k, [-0.826, 0, 0.038], 0.29, 0.162, 16, 617 + i)
          if (i === 3) {
            chips(k, [0.616, 0, 0.024], 0.274, 0.094, 13, 581)
            peel(k, [-0.571, 0, 0.124], false, 0.093, 0.017, 74)
          }
        })
      } else if (i === 2 || i === 6) {
        chips(k, [0.225, 0, 1.173], 0.128, 0.121, 11, 423 + i)
      }
      const skin = 'frame' + i
      k.project(skin, () => {
        box([0, 0.066, 0], [0.714, 0.132, 2.253], 0x363833, 26)
        box([0, 0.119, 0], [0.662, 0.128, 2.327], 0x353c36, 1)
        box([0, 0.152, 0], [0.755, 0.074, 2.288], iron, 1)
        box([0, 1.171, 0], [0.601, 2.118, 2.312], 0x27322e, 1)
        box([0, 2.25, 0], [0.765, 0.087, 2.361], casework, 26)
        for (const s of [-1, 1]) {
          box([0, 0.178, s * 1.156], [0.708, 0.042, 0.039], iron, 1)
          for (const t of [-1, 1]) {
            box([t * 0.356, 1.216, s * 1.112], [0.064, 2.063, 0.063], 0x625f52, 1)
            box([t * 0.312, 0.037, s * 1.144], [0.091, 0.074, 0.076], iron, 7)
            k.project(
              skin,
              () => cyl([t * 0.312, 0.081, s * 1.16], 0.018, 0.016, steel, 1, X, 0.019, 6),
              s < 0 ? 0 : 1
            )
          }
          k.project(
            skin,
            () =>
              at([0, 0, s * 1.159], s < 0 ? pi : 0, () => {
                box([0, 1.174, 0], [0.67, 2.125, 0.016], casework, 26)
                for (const y of [0.366, 1.935]) louvres(k, 0, y, 0.0087, 6)
                box([0, 1.617, 0.016], [0.282, 0.109, 0.015], iron, 1)
                print(plates[i], [0, 1.617, 0.0241], 0.254, 0.092)
                for (const t of [-1, 1]) for (const y of [0.217, 1.603, 2.141]) screw(k, t * 0.304, y, 0.009)
              }),
            s < 0 ? 0 : 1
          )
          k.project(
            skin,
            () =>
              at([0.308 * s, 0, 0], (s * pi) / 2, () => {
                for (let j = 0; j < 3; j++) {
                  const p = (j - 1) * step
                  if (s < 0 && i % 3 !== 1) door(k, p, i, j, card)
                  else at([p, 0, 0], 0, () => crossbar(k, i, j, s))
                }
              }),
            s < 0 ? 2 : 3
          )
        }
      })
      // The rigid cable chase lands on the roof ferrules. The curved
      // branches stop against the main padded tray, not inside the rungs.
      for (const s of [-1, 1]) {
        box([s * 0.251, 2.614, -0.18], [0.035, 0.64, 0.063], iron, 1)
        box([s * 0.257, 2.307, -0.18], [0.092, 0.029, 0.137], steel, 1)
      }
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * 0.084
        k.project(
          'feeder' + i,
          () => {
            cyl([x, 2.311, -0.235], 0.046, 0.046, iron, 1, X, 0.048, 8)
            pipe(
              [
                [x, 2.301, -0.235],
                [x, 2.636, -0.235],
                [x, 2.765, -0.17],
                [x, 2.818, 0.059],
                [x, 2.84, 0.291],
              ],
              0.036,
              j % 3 === 0 ? 0x393634 : 0x6e422b,
              6,
              12,
              7
            )
          },
          j === 0 ? 2 : j === 4 ? 3 : 0
        )
      }
      box([0, 2.891, 0.297], [0.551, 0.142, 0.209], iron, 26)
      for (const s of [-1, 1]) screw(k, s * 0.218, 2.88, 0.402)
    })
  }
  tray(k, rackRows[row])
}
