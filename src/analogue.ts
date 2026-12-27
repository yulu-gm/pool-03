import { type Kit, up, dirZ, X, pi, ink, ivory, red, black, steel } from './workshop'
import { screw, hazardSign } from './hardware'
import {
  graphic,
  fill,
  line,
  border,
  circle,
  ink as carbon,
  type,
  cream,
  burgundy,
  stain,
  barcode,
  serviceLabel,
  plate,
} from './print'
import type { V } from './plan'

const body = 0x3c3d39,
  graphite = 0x252827,
  chrome = 0xada99a,
  matte = 0x131714,
  trim = 0x847359
const dialFace = (vhf: boolean) =>
  graphic('channel' + vhf, 216, 216, (g, w, h) => {
    circle(g, '#1e211f', 108, 108, 108)
    g.save()
    g.translate(108, 108)
    const n = vhf ? 13 : 10
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 4.83
      g.save()
      g.rotate(a)
      line(g, cream, 2, 0, -67, 0, -79)
      g.restore()
      type(
        g,
        vhf ? (i === 12 ? 'U' : String(i + 2)) : String(14 + 6 * i),
        Math.sin(a) * 92,
        -Math.cos(a) * 92,
        18,
        cream,
        23,
        'bold monospace'
      )
    }
    type(g, vhf ? 'VHF' : 'UHF', 0, 88, 19, cream)
    g.restore()
    stain(g, w, h, 0.09)
  })
const logo = graphic('crtbrand', 264, 56, (g, w, h) => {
  fill(g, carbon, 0, 0, w, h)
  border(g, '#827867', 1, 1, w - 2, h - 2, 2)
  for (let i = 0; i < 3; i++) fill(g, ['#bc5337', '#d59e3c', '#549075'][i], 13, 9 + i * 14, 26, 10)
  type(g, 'AUREL', 102, 29, 34, cream, 109, 'italic bold sans-serif')
  type(g, 'COLOR', 208, 21, 21, cream, 83, 'bold monospace')
  type(g, 'CT–360', 208, 40, 14, cream, 83, 'monospace')
  stain(g, w, h)
})
const rating = graphic('crt-rating', 352, 192, (g, w, h) => {
  fill(g, '#c6c2ab', 0, 0, w, h)
  border(g, carbon, 5, 5, w - 10, h - 10, 2)
  type(g, 'AUREL', 78, 30, 31, carbon, 116, 'italic bold sans-serif')
  type(g, 'COLOR RECEIVER', 234, 29, 21, carbon, 182)
  fill(g, carbon, 17, 48, 318, 3)
  type(g, 'MODEL CT-360  •  120V~ 60Hz  136W', 176, 66, 17, carbon, 315, 'bold monospace')
  type(g, 'CAUTION', 75, 110, 24, burgundy, 103)
  border(g, carbon, 15, 83, 322, 55)
  type(g, 'RISK OF ELECTRIC SHOCK', 234, 99, 12, carbon, 183)
  type(g, 'DO NOT REMOVE REAR COVER', 234, 120, 12, carbon, 183)
  barcode(g, 20, 149, 119, 28, 61)
  type(g, 'SER. 036-9836 B', 239, 163, 20, carbon, 187, 'bold monospace')
  stain(g, w, h, 0.159)
})
const controls = graphic('face', 192, 56, (g, w, h) => {
  fill(g, '#292b27', 0, 0, w, h)
  for (let i = 0; i < 3; i++) {
    const x = 32 + i * 64
    type(g, ['TINT', 'BRIGHT', 'VOL'][i], x, 15, 14, cream, 52)
    for (let j = -3; j <= 3; j++)
      fill(g, cream, x + j * 7, 34 - Math.abs(j === 0 ? 6 : 0), 1.8, 6 + Math.abs(j === 0 ? 6 : 0))
  }
  stain(g, w, h)
})
function tuner(k: Kit, y: number, a: number, vhf: boolean) {
  const { at, cyl, bevel, box, ring, shade, print } = k
  at([0.413, y, 0.267], 0, () => {
    shade([0, -0.003, 0.001], 0.136, 0.136, 0.021, 0.65, X, 1)
    cyl([0, 0, 0.002], 0.077, 0.005, 0x141717, 6, dirZ, 0.077, 40)
    print(dialFace(vhf), [0, 0, 0.005], 0.153, 0.153)
    cyl([0, 0, 0.009], 0.047, 0.012, 0x464746, 1, dirZ, 0.051, 36)
    cyl([0, 0, 0.022], 0.042, 0.024, graphite, 27, dirZ, 0.045, 32)
    for (let i = 0; i < 28; i++) {
      const r = (i * pi) / 14
      box([Math.sin(r) * 0.043, Math.cos(r) * 0.043, 0.022], [0.0027, 0.0034, 0.019], 0x858175, 1, [0, 0, -r])
    }
    ring([0, 0, 0.035], 0.039, 0.0027, chrome, 1, X, 36, 6)
    cyl([0, 0, 0.036], 0.036, 0.007, body, 27, dirZ, 0.039, 32)
    at([0, 0, 0.039], [0, 0, a], () => {
      bevel([0, 0, 0.004], [0.018, 0.071, 0.018], 0x222321, 27, 0.004)
      box([0, 0, 0.014], [0.01, 0.067, 0.002], chrome, 1)
      box([0, 0.027, 0.015], [0.01, 0.011, 0.002], ivory)
      box([0, 0.047, -0.022], [0.005, 0.014, 0.007], 0xc64c24, 27)
    })
  })
}

export function receiver(k: Kit) {
  const { at, box, bevel, shell, rect, shade, cyl, print, rod, pipe } = k
  // Compression-moulded rear case tapers around the picture tube.
  shell(
    [0, 0, 0],
    [
      [0.532, 0.499, 0.062, -0.419],
      [0.58, 0.554, 0.077, -0.393],
      [0.651, 0.629, 0.093, -0.266],
      [0.927, 0.733, 0.054, -0.143],
      [0.996, 0.751, 0.034, -0.092],
      [1.009, 0.762, 0.036, 0.096],
    ],
    0x4a4b45,
    27,
    X,
    7
  )
  shell(
    [0, 0, 0.09],
    [
      [1.011, 0.762, 0.034, 0],
      [1.012, 0.764, 0.036, 0.009],
    ],
    matte,
    6
  )
  shell(
    [0, 0, 0.099],
    [
      [1.011, 0.762, 0.035, 0],
      [1.024, 0.775, 0.035, 0.009],
      [1.024, 0.775, 0.035, 0.136],
      [1.013, 0.765, 0.034, 0.147],
      [1.003, 0.753, 0.029, 0.15],
    ],
    0x60594a,
    26,
    X,
    6
  )
  shell(
    [0, 0, 0.249],
    [
      [1.005, 0.755, 0.031, 0],
      [0.996, 0.746, 0.029, 0.006],
      [0.985, 0.735, 0.026, 0.007],
    ],
    chrome,
    1,
    X,
    6
  )
  shell(
    [0, 0, 0.257],
    [
      [0.983, 0.732, 0.025, 0],
      [0.977, 0.726, 0.021, 0.005],
    ],
    graphite,
    27,
    X,
    5
  )
  // Folded veneer panels and inset service grilles are visible from each aisle.
  for (const s of [-1, 1]) {
    at([s * 0.513, 0, 0.177], [0, s * pi * 0.5, 0], () => {
      box(X, [0.116, 0.693, 0.006], 0x73472a, 2)
      box([s * 0.054, 0, 0.004], [0.004, 0.687, 0.003], trim, 14)
      for (const t of [-1, 1]) screw(k, [0, t * 0.307, 0.003], 0.005, steel, X, true)
    })
    at([s * 0.502, 0.002, 0.004], [0, s * pi * 0.5, 0], () => {
      bevel(X, [0.164, 0.621, 0.013], graphite, 27, 0.004)
      rect([0, 0, 0.007], 0.148, 0.591, 0x131411, 27)
      for (let j = -13; j <= 13; j++)
        box([0, 0.0219 * j, 0.011], [0.146, 0.012, 0.014], 0x4d4e49, 27, [-0.28, 0, 0])
      for (const t of [-1, 1]) screw(k, [0, 0.33 * t, 0.002], 0.006, ink, X, true)
    })
    // Heat tends to yellow the ABS at the exhaust.
    at([0, s * 0.381, 0.004], [-s * pi * 0.5, 0, 0], () => {
      for (let i = -19; i <= 19; i++) box([i * 0.021, 0, 0], [0.011, 0.142, 0.004], 0x1c1d19, 6)
    })
    for (const t of [-1, 1]) {
      bevel([s * 0.424, -0.391, 0.055 + 0.142 * t], [0.099, 0.04, 0.085], black, 6, 0.006)
      shade([s * 0.424, -0.4102, 0.055 + 0.142 * t], 0.103, 0.079, 0.024, 0.66, up)
    }
  }
  // Recessed, curved safety glass, gold reveal and a deep black sealing lip.
  at([-0.081, 0.041, 0.262], 0, () => {
    shell(
      X,
      [
        [0.807, 0.631, 0.058, 0],
        [0.804, 0.627, 0.056, 0.014],
        [0.794, 0.617, 0.054, 0.021],
        [0.777, 0.594, 0.053, 0.022],
      ],
      0x1d211e,
      27,
      X,
      9,
      false
    )
    shell(
      X,
      [
        [0.79, 0.611, 0.056, 0.021],
        [0.779, 0.6, 0.052, 0.025],
        [0.771, 0.592, 0.052, 0.025],
      ],
      0xab9d79,
      1,
      X,
      9,
      false
    )
    shell(
      X,
      [
        [0.771, 0.592, 0.052, 0.025],
        [0.753, 0.568, 0.049, 0.018],
        [0.74, 0.555, 0.051, 0.005],
      ],
      0x131915,
      6,
      X,
      9,
      false
    )
    rect([0, 0, 0.002], 0.759, 0.585, 0x0b100d, 6)
  })
  // Single vertical bank of dials above a slotted speaker.
  bevel([0.413, 0, 0.264], [0.166, 0.707, 0.008], body, 27, 0.003)
  tuner(k, 0.26, 2.467, true)
  tuner(k, 0.091, -0.673, false)
  print(controls, [0.413, -0.018, 0.2682], 0.149, 0.04)
  for (let i = -1; i <= 1; i++) {
    const x = 0.413 + 0.048 * i
    cyl([x, -0.046, 0.275], 0.014, 0.016, ink, 6, dirZ, 0.016, 20)
    cyl([x, -0.046, 0.286], 0.012, 0.013, steel, 1, dirZ, 0.014, 20)
    box([x, -0.046, 0.293], [0.002, 0.018, 0.001], 0x161714, 6, [0, 0, 0.78 * i + 0.38])
  }
  bevel([0.413, -0.186, 0.268], [0.154, 0.221, 0.014], matte, 6, 0.003)
  rect([0.413, -0.186, 0.276], 0.139, 0.205, 0x615e4f, 35)
  for (let j = -8; j <= 8; j++) box([0.413, -0.186 + j * 0.0119, 0.279], [0.143, 0.0041, 0.006], 0x797568, 1)
  for (const a of [-1, 1]) box([0.413 + a * 0.073, -0.186, 0.279], [0.004, 0.208, 0.005], trim, 1)
  print(logo, [-0.385, -0.311, 0.263], 0.167, 0.034)
  for (let i = 0; i < 3; i++) rect([-0.022, -0.299 - i * 0.008, 0.263], 0.508, 0.003, 0x78756b, 1)
  bevel([0.424, -0.325, 0.274], [0.07, 0.026, 0.019], 0x202221, 6, 0.004)
  bevel([0.424, -0.325, 0.283], [0.059, 0.018, 0.011], chrome, 1, 0.003)
  k.ball([0.364, -0.325, 0.27], [0.006, 0.005, 0.004], [1.64, 0.195, 0.022], 5)
  k.receive([0, -0.4101, 0.004], 0.986, 0.638, up, 213, 0.869, 0.34)
  // The stamped cover at the narrow end of the tube faces the back aisle.
  at([0, 0, -0.419], pi, () => {
    shade([0, 0, 0.0007], 0.455, 0.416, 0.031, 0.58)
    shell(
      X,
      [
        [0.457, 0.425, 0.028, 0],
        [0.452, 0.42, 0.026, 0.006],
        [0.443, 0.411, 0.022, 0.009],
      ],
      body,
      27
    )
    for (const s of [-1, 1]) {
      for (const a of [-1, 1]) screw(k, [s * 0.205, a * 0.18, 0.009], 0.007, ink, X, true)
      for (let i = 0; i < 8; i++) rect([0.098 * s, 0.102 + 0.011 * i, 0.0097], 0.169, 0.006, matte, 6)
      for (let j = 0; j < 8; j++) rect([s * (0.149 + j * 0.009), 0.019, 0.0095], 0.005, 0.104, matte, 6)
    }
    print(rating, [0, 0.006, 0.0099], 0.219, 0.118, [0, 0, -0.012])
    print(serviceLabel('A–036–082', 'ASSET  03', '1995'), [0.116, -0.16, 0.0098], 0.123, 0.057, [0, 0, 0.039])
    print(hazardSign(), [0.125, -0.092, 0.0097], 0.052, 0.047)
    jackPanel(k)
    cyl([0.201, -0.127, 0.023], 0.016, 0.032, 0x151617, 6, dirZ, 0.019, 16)
  })
  // Cable tails run into the grommet, then inside the service desk.
  shade([0.096, -0.574, -0.689], 0.109, 0.103, 0.047, 0.64, up, 1)
  cyl([0.096, -0.572, -0.689], 0.052, 0.006, black, 6, X, 0.052, 32)
  cyl([0.096, -0.568, -0.689], 0.036, 0.004, ink, 6, X, 0.036, 32)
  k.ring([0.096, -0.568, -0.689], 0.045, 0.005, 0x62615c, 27, dirZ, 30)
  const grommet: V = [0.08, -0.596, -0.68]
  pipe(
    [
      [-0.201, -0.127, -0.447],
      [-0.201, -0.14, -0.503],
      [-0.172, -0.289, -0.538],
      [-0.115, -0.494, -0.586],
      [0.05, -0.531, -0.661],
      grommet,
    ],
    0.007,
    ink,
    6,
    30,
    9
  )
  pipe(
    [
      [0.392, -0.48, -0.322],
      [0.391, -0.486, -0.407],
      [0.338, -0.532, -0.551],
      [0.132, -0.55, -0.641],
      [0.108, -0.583, -0.697],
    ],
    0.006,
    ink,
    6,
    22
  )
  for (let i = 0; i < 3; i++) {
    const x = 0.172 - 0.033 * i
    const t = -0.393 + i * 0.028
    const col = [0xf4ca33, 0xcdc8b2, 0xae3622][i]
    for (const [x1, y, z] of [
      [x, -0.126, -0.45],
      [t, -0.486, -0.32],
    ]) {
      rod([x1, y, z + 0.009], [x1, y, z - 0.017], 0.009, col, 27)
      rod([x1, y, z - 0.017], [x1, y, z - 0.031], 0.007, graphite, 6, 0.005)
    }
    pipe(
      [
        [x, -0.126, -0.476],
        [x, -0.134, -0.529 - 0.012 * i],
        [x - 0.064, -0.325, -0.59 - 0.023 * i],
        [-0.077, -0.498, -0.613 - 0.019 * i],
        [t + 0.1, -0.565, -0.555],
        [t, -0.5, -0.429],
        [t, -0.486, -0.346],
      ],
      0.0045,
      0x1b1c18,
      6,
      35,
      7
    )
  }
  rack(k)
}
function jackPanel(k: Kit) {
  k.bevel([-0.103, -0.126, 0.014], [0.195, 0.085, 0.014], 0x121618, 27, 0.005)
  k.print(
    plate('input', 'VIDEO   L   R', 'A/V INPUT  1', carbon, cream, 146, 46),
    [-0.139, -0.099, 0.0213],
    0.104,
    0.023
  )
  for (let i = 0; i < 3; i++) {
    const x = -0.172 + 0.033 * i
    k.cyl([x, -0.126, 0.027], 0.012, 0.013, steel, 1, dirZ, 0.012, 20)
  }
  k.cyl([-0.043, -0.127, 0.033], 0.014, 0.021, steel, 1, dirZ, 0.014, 16)
  k.cyl([-0.043, -0.127, 0.045], 0.01, 0.005, ink, 6, dirZ, 0.011, 14)
}

// The 19-inch player sits beside a passive source selector.  The heavy
// monitor rests on the shelf above the decks, not on either transport.
const vcrBrand = graphic('vhs', 248, 64, (g, w, h) => {
  fill(g, '#242625', 0, 0, w, h)
  border(g, cream, 4, 5, 84, 54, 3)
  type(g, 'VHS', 46, 32, 34, cream, 71, 'italic bold sans-serif')
  type(g, 'VT–720', 166, 20, 26, cream, 127)
  type(g, '4 HEAD  •  HQ', 168, 46, 15, cream, 129, 'bold monospace')
})
export const cassetteSticker = (id: number) =>
  graphic('cassette' + id, 256, 44, (g, w, h) => {
    fill(g, cream, 0, 0, w, h)
    fill(g, burgundy, 3, 3, 48, h - 6)
    type(g, 'SP', 27, 22, 26, cream, 37)
    type(
      g,
      id === 0 ? 'POOL 03   /   JUL 18 98' : 'S ' + String(id).padStart(2, '0') + '   /   JUL 1998',
      151,
      23,
      18,
      carbon,
      181,
      'italic bold monospace'
    )
    stain(g, w, h)
  })
const symbols = graphic('vcrkeys', 296, 42, (g, w, h) => {
  fill(g, '#181b1b', 0, 0, w, h)
  ;['EJECT', 'REW', 'PLAY', 'F F', 'STOP', 'PAUSE', 'REC'].forEach((s, i) =>
    type(g, s, 22 + i * 42, 21, 14, cream, 35)
  )
})
const selection = graphic('selector', 416, 64, (g, w, h) => {
  fill(g, '#282b29', 0, 0, w, h)
  type(g, 'AV / 07', 65, 21, 23, cream, 87)
  type(g, 'SOURCE', 65, 45, 13, cream, 87)
  for (let j = 0; j < 7; j++)
    type(g, j === 6 ? 'CAM' : '0' + (j + 1), 129 + 44 * j, 33, 17, cream, 36, 'bold monospace')
})
function rack(k: Kit) {
  const { at, box, bevel, shade, cyl, print, rect } = k
  shade([0, -0.574, -0.002], 0.953, 0.628, 0.129, 0.525, up, 0.08)
  box([0, -0.42, 0.002], [0.987, 0.0193, 0.648], 0x363432, 27)
  box([0, -0.561, 0.003], [0.987, 0.025, 0.648], body, 1)
  for (const s of [-1, 1]) {
    bevel([s * 0.481, -0.487, 0], [0.023, 0.135, 0.632], graphite, 1, 0.004)
    box([s * 0.467, -0.487, 0.329], [0.047, 0.12, 0.011], 0x3f3e39, 1)
    for (const j of [-1, 1]) screw(k, [s * 0.468, -0.487 + 0.041 * j, 0.335], 0.007, chrome)
  }
  for (const side of [-1, 1]) {
    at([side * 0.221, -0.487, 0.326], 0, () => {
      bevel([0, 0, -0.318], [0.437, 0.12, 0.643], 0x413f39, 27, 0.008)
      bevel([0, 0, 0.003], [0.439, 0.112, 0.012], side === -1 ? 0x555854 : 0x737267, 1, 0.004)
      box([0, 0.051, 0.011], [0.428, 0.005, 0.006], chrome, 1)
      bevel([0, 0.013, 0.012], [0.424, 0.063, 0.009], 0x212625, 27, 0.004)
      shade([0, 0, -0.648], 0.407, 0.096, 0.03, 0.45, [0, pi, 0])
      for (let j = -8; j <= 8; j++) rect([0.018 * j, 0.027, -0.64], 0.007, 0.037, 0x151718, 6, [0, pi, 0])
      for (const a of [-1, 1]) screw(k, [0.201 * a, -0.012, -0.64], 0.006, ink, [0, pi, 0])
      if (side < 0) {
        // Full-size 188 mm cassette and a 205 mm transport opening.
        bevel([-0.029, 0.013, 0.017], [0.215, 0.051, 0.013], 0x171a19, 6, 0.004)
        box([-0.029, 0.013, 0.025], [0.201, 0.037, 0.004], 0x070807, 6)
        print(vcrBrand, [-0.175, 0.022, 0.0171], 0.066, 0.023)
        cyl([-0.179, -0.005, 0.019], 0.003, 0.006, [0.396, 2.353, 1.258], 5, dirZ)
        box([-0.179, -0.036, 0.017], [0.034, 0.02, 0.014], 0x292d2a, 27)
        rect([0.146, 0.016, 0.0176], 0.114, 0.041, 0x131b1a, 28)
        rect([0.146, 0.017, 0.0184], 0.106, 0.028, [0.41, 2.35, 1.38], 40)
        print(symbols, [0.015, -0.014, 0.024], 0.248, 0.016)
        for (let i = 0; i < 7; i++) {
          if (i === 2) continue
          const x = 0.015 + (i - 3) * 0.035
          bevel(
            [x, -0.036, 0.018],
            [0.032, 0.021, 0.012],
            i === 6 ? red : i % 3 === 0 ? 0x4f514e : chrome,
            27,
            0.002
          )
          if (i === 6) cyl([x, -0.036, 0.025], 0.004, 0.002, ivory, 27, dirZ)
          if (i === 4) rect([x, -0.036, 0.0245], 0.006, 0.006, ink, 6)
          if (i === 5) for (const a of [-1, 1]) rect([x + 0.0026 * a, -0.036, 0.0245], 0.003, 0.007, ink, 6)
        }
        for (let i = 0; i < 3; i++) cyl([-0.172 + 0.028 * i, 0.001, -0.645], 0.009, 0.021, chrome, 1, dirZ)
      } else {
        print(selection, [-0.013, 0.022, 0.0173], 0.368, 0.041)
        for (let i = 0; i < 7; i++) {
          const x = -0.081 + 0.039 * i
          bevel([x, -0.011, 0.02], [0.031, 0.021, 0.014], i === 6 ? 0x963526 : 0x989a90, 27, 0.003)
          rect(
            [x, -0.009, 0.0276],
            0.016,
            0.003,
            i === 2 || i === 6 ? [0.195, 2.132, 0.986] : 0x323431,
            i === 2 ? 59 : i === 6 ? 60 : 6
          )
        }
        for (const s of [-1, 1]) cyl([0.17 + 0.014 * s, -0.033, 0.017], 0.009, 0.011, ink, 6, dirZ)
        print(
          plate('cassete-route', 'MONITOR     /     INPUT  SELECT', '', carbon, cream, 241, 36),
          [-0.055, -0.037, 0.012],
          0.214,
          0.015
        )
        cyl([-0.164, -0.011, 0.022], 0.018, 0.015, body, 27, dirZ, 0.02, 20)
        cyl([0.171, 0.007, -0.647], 0.013, 0.015, ink, 6, dirZ)
      }
    })
  }
}
export function halfLoaded(k: Kit, mark = 0) {
  k.bevel(X, [0.188, 0.025, 0.103], 0x272923, 27, 0.003)
  k.print(cassetteSticker(mark), [0, 0, 0.052], 0.159, 0.019)
  k.box([0, 0.012, 0], [0.181, 0.002, 0.093], graphite, 37)
  for (const a of [-1, 1]) {
    k.rect([0.052 * a, 0.0135, 0], 0.043, 0.053, 0x4d4a42, 28, up)
    k.cyl([0.052 * a, 0.014, 0], 0.012, 0.002, 0xb5b099, 27, X, 0.012, 17)
  }
}
export function playKey(k: Kit) {
  k.bevel(X, [0.032, 0.021, 0.014], 0xb8b7ac, 27, 0.002)
  k.cyl([0, 0, 0.0074], 0.005, 0.001, ink, 6, [pi / 2, pi / 2, 0], 0.005, 3)
}
