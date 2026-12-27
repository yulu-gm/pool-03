import * as T from 'three'
import { type Kit, type Studio, pi, up, dirZ, dirX, ink, steel, X } from './workshop'
import { type V } from './plan'
import { screw } from './hardware'
import {
  graphic,
  plate,
  type as text,
  fill,
  border,
  line,
  stain,
  barcode,
  burgundy,
  ink as carbon,
  cream,
} from './print'
import { lockerLeaf } from './utility'
import { hingeX, hingeZ, leafAngle } from './swivel'

// A full-size T-120, the same 188 × 103 × 25 mm shell as the archive deck.
const orange = 0xa33e20,
  graphite = 0x2b2c29,
  trim = 0x5c5c54,
  tar = 0x171917,
  tan = 0x857455,
  rubber = 0x1b1b1b
export const unit: V = [24.156, 0, -55.135],
  unitAngle = 0.393
export const dial: V = [32.485, 3.281, -43.32]
export const rack: V = [0.62, 1.197, 12.84]
const card = graphic('deposit', 247, 159, (g, w, h) => {
  fill(g, cream, 0, 0, w, h)
  fill(g, '#bd4227', 0, 0, w, 36)
  text(g, 'PORT ALDER', 66, 17, 20, cream, 114)
  text(g, 'DUB', 201, 17, 17, cream, 73)
  text(g, '17', 57, 91, 76, carbon, 97, 'bold monospace')
  line(g, '#76503c', 2, 109, 44, 109, 148)
  text(g, 'B1 BAY 06', 176, 64, 25, carbon, 113, 'bold monospace')
  text(g, 'ARCHIVE', 176, 104, 19, carbon, 122)
  text(g, 'JUL 18 98', 176, 135, 16, burgundy, 106, 'bold monospace')
  stain(g, w, h, 0.21)
})
export const spine = graphic('late-17', 292, 43, (g, w, h) => {
  fill(g, cream, 0, 0, w, h)
  fill(g, '#a53d21', 3, 3, 49, h - 6)
  text(g, '17', 26, 21, 30, cream, 43)
  text(g, 'B1  BAY 06   /   JUL 18 98', 172, 22, 20, carbon, 221, 'bold monospace')
  stain(g, w, h, 0.15)
})
export function tape(k: Kit) {
  const { bevel, box, print, ring, cyl, rect } = k
  bevel(X, [0.188, 0.025, 0.103], graphite, 27, 0.002)
  print(spine, [0, 0, 0.052], 0.159, 0.02)
  bevel([0, 0.009, -0.039], [0.189, 0.009, 0.028], tar, 27, 0.002)
  box([0, 0.012, 0], [0.181, 0.002, 0.091], graphite, 37)
  for (const s of [-1, 1]) {
    const x = 0.056 * s
    bevel([x, 0.013, 0.0], [0.054, 0.0019, 0.06], trim, 27, 0.0008)
    rect([x, 0.0141, 0], 0.051, 0.057, 0x2b2018, 28, up)
    cyl([x, 0.0145, 0], 0.016, 0.0011, 0xb8b29b, 27, X, 0.016, 26)
    ring([x, 0.015, 0.0], 0.012, 0.001, 0x8e896d, 1, dirZ, 24)
    for (let i = 0; i < 6; i++)
      cyl([x + 0.008 * sin(i), 0.015, 0.008 * cos(i)], 0.002, 0.0009, trim, 27, X, 0.002, 7)
    for (let j = 0; j < 8; j++) box([s * 0.087, 0.013, -0.018 + 0.005 * j], [0.004, 0.002, 0.001], tar, 27)
    screw(k, [x, 0.013, 0.039], 0.002, steel, up)
  }
  print(card, [0, 0.015, 0.006], 0.063, 0.044, up)
  print(spine, [0, 0.015, -0.035], 0.154, 0.015, up)
}
function tripod(k: Kit) {
  const { box, rod, bevel, ring, cyl, ball, pipe, shade, lathe } = k
  shade([0, 0.0008, 0], 0.814, 0.673, 0.231, 0.441, up)
  for (let i = 0; i < 3; i++) {
    const a = (pi * 2 * i) / 3 + 0.381
    const p = (r: number, y: number, side = 0): V => [
      r * sin(a) + side * cos(a),
      y,
      r * cos(a) - side * sin(a),
    ]
    const leg = (v: number, side = 0) => p(0.462 - v * 0.402, 0.019 + v * 0.998, side)
    cyl(leg(0), 0.037, 0.034, tar, 6, X, 0.042, 14)
    shade([leg(0)[0], 0.001, leg(0)[2]], 0.162, 0.167, 0.061, 0.811, up)
    ball(leg(0.028), [0.028, 0.026, 0.028], rubber, 6)
    rod(leg(0.031), leg(0.646), 0.014, 0x77786e, 1, 0.014, 12)
    for (const s of [-1, 1]) rod(leg(0.338, s * 0.017), leg(0.986, s * 0.017), 0.011, graphite, 1, 0.011, 11)
    for (const v of [0.337, 0.422, 0.689, 0.977]) {
      const center = leg(v)
      bevel(center, [0.071, 0.048, 0.047], tar, 27, 0.006, [-0.379, a, 0])
      rod(leg(v, -0.043), leg(v, 0.046), 0.006, steel, 1)
      if (v < 0.54) bevel(leg(v, 0.036), [0.018, 0.05, 0.018], v < 0.36 ? orange : trim, 27, 0.004)
    }
    for (const s of [-1, 1]) rod(leg(0.422, 0.013 * s), p(0.025, 0.521, 0.009 * s), 0.0067, 0x484c48, 1)
  }
  cyl([0, 0.814, 0], 0.022, 0.619, 0x5f6664, 1)
  for (const y of [0.521, 0.969, 1.012, 1.068])
    cyl([0, y, 0], y === 0.521 ? 0.038 : 0.067, 0.026, graphite, 27)
  ring([0, 1.061, 0], 0.061, 0.007, tan, 14, dirZ)
  bevel([0, 1.128, 0], [0.132, 0.099, 0.126], ink, 27, 0.018)
  cyl([0, 1.142, 0.011], 0.046, 0.19, ink, 6, dirX)
  for (const x of [-0.103, 0.103]) cyl([x, 1.142, 0.011], 0.031, 0.028, trim, 1, dirX)
  rod([0.092, 1.143, 0], [0.123, 1.026, -0.357], 0.009, 0x6d7066, 1)
  rod([0.123, 1.026, -0.357], [0.139, 0.96, -0.512], 0.017, ink, 6, 0.026, 15)
  bevel([0, 1.191, 0], [0.147, 0.036, 0.176], ink, 27, 0.004)
  // Late-90s full-size tape camera. Rear battery, cassette well, top
  // handle, foam microphone, focus/zoom rings, hood and side monitor.
  k.at([0, 1.293, 0], [-0.054, 0, 0.008], () => {
    bevel(X, [0.168, 0.174, 0.338], 0x383b39, 27, 0.013)
    bevel([0, 0.015, -0.188], [0.145, 0.153, 0.09], graphite, 27, 0.011)
    for (let j = 0; j < 10; j++) box([0, -0.023 + j * 0.009, -0.234], [0.129, 0.005, 0.004], tar, 6)
    bevel([-0.086, 0.005, -0.026], [0.018, 0.139, 0.236], 0x292b28, 27, 0.007)
    k.print(
      plate('asset04', 'P.A.   PUBLIC   WORKS    •    AV 04', '', '#c3bca5', '#263532', 263, 37),
      [-0.096, 0.024, -0.03],
      0.174,
      0.024,
      [0, -pi / 2, 0]
    )
    for (const x of [-0.08, 0.08]) for (const y of [-0.069, 0.068]) screw(k, [x, y, 0.17], 0.004)
    for (let j = 0; j < 17; j++) box([0.084, 0.038, -0.139 + j * 0.006], [0.002, 0.043, 0.0023], ink, 6)
    for (const side of [-1, 1]) {
      bevel([side * 0.081, -0.043, 0.064], [0.031, 0.065, 0.066], ink, 27, 0.009)
      for (let j = 0; j < 3; j++)
        cyl(
          [side * 0.098, -0.035, 0.037 + j * 0.021],
          0.007,
          0.005,
          j === 0 ? orange : steel,
          27,
          dirX,
          0.007,
          9
        )
    }
    for (let i = 0; i < 4; i++)
      bevel([-0.055 + i * 0.031, 0.089, -0.089], [0.026, 0.007, 0.013], i === 3 ? orange : rubber, 27, 0.003)
    lathe(
      [-0.013, 0.004, 0.151],
      [
        [0.061, 0],
        [0.071, 0.012],
        [0.068, 0.041],
        [0.05, 0.052],
        [0.057, 0.092],
        [0.062, 0.101],
        [0.066, 0.151],
        [0.079, 0.171],
        [0.079, 0.209],
        [0.073, 0.209],
        [0.066, 0.176],
        [0.051, 0.166],
      ],
      tar,
      6,
      dirZ,
      36
    )
    for (let j = 0; j < 17; j++)
      ring(
        [-0.013, 0.004, 0.214 + j * 0.0049],
        j < 8 ? 0.058 : 0.064,
        j === 8 ? 0.0026 : 0.003,
        j === 8 ? 0x996134 : graphite,
        6,
        X,
        24,
        5
      )
    cyl([-0.013, 0.004, 0.319], 0.057, 0.019, tar, 27, dirZ, 0.057, 36)
    ball([-0.013, 0.004, 0.329], [0.048, 0.048, 0.011], 0x283033, 28, X, 31)
    ring([-0.013, 0.004, 0.331], 0.048, 0.002, trim, 1)
    pipe(
      [
        [0, 0.066, -0.107],
        [0, 0.119, -0.103],
        [0, 0.149, -0.069],
        [0, 0.15, 0.117],
        [0, 0.146, 0.187],
        [0, 0.109, 0.207],
        [0, 0.073, 0.207],
      ],
      0.019,
      graphite,
      27,
      28,
      8
    )
    bevel([0, 0.148, 0.032], [0.057, 0.037, 0.189], rubber, 6, 0.009)
    rod([-0.035, 0.106, 0.112], [-0.069, 0.138, 0.129], 0.012, steel, 1)
    cyl([-0.073, 0.134, 0.2], 0.023, 0.164, tar, 6, dirZ, 0.023, 18)
    ball([-0.073, 0.134, 0.281], [0.024, 0.024, 0.027], tar, 6, X, 12)
    cyl([0.067, 0.097, -0.154], 0.027, 0.138, graphite, 27, dirZ, 0.027, 22)
    ring([0.067, 0.097, -0.218], 0.036, 0.011, rubber, 6)
    cyl([0.085, 0.059, 0.133], 0.013, 0.031, trim, 1, dirX)
    // Worn shoulder strap, with a square adjustment buckle.
    pipe(
      [
        [-0.086, 0.047, 0.096],
        [-0.138, -0.016, 0.116],
        [-0.17, -0.213, 0.024],
        [-0.151, -0.319, -0.096],
        [-0.132, -0.282, -0.137],
        [-0.113, -0.071, -0.163],
        [-0.078, 0.033, -0.159],
      ],
      0.009,
      0x4d4233,
      8,
      39,
      6
    )
    bevel([-0.126, -0.187, -0.147], [0.032, 0.039, 0.016], 0x806341, 14, 0.004)
  })
  // Wide tally window on the front of the carrying handle. The hood and
  // open viewfinder block the small recording light on the side.
  bevel([0, 1.448, 0.223], [0.071, 0.041, 0.048], rubber, 6, 0.008)
  bevel([0, 1.449, 0.248], [0.059, 0.023, 0.004], 0x5b1713, 28, 0.0017)
  for (let i = 0; i < 5; i++) box([-0.024 + 0.012 * i, 1.449, 0.251], [0.002, 0.016, 0.001], 0x922020, 28)
  k.at([0.228, 1.316, 0.009], [0.013, -0.149, -0.013], () => {
    rod([-0.149, 0, -0.01], [-0.077, 0, -0.01], 0.012, trim, 1)
    bevel(X, [0.213, 0.166, 0.038], tar, 27, 0.009)
    bevel([0, 0, 0.019], [0.194, 0.149, 0.017], graphite, 27, 0.005)
    k.rect([0, 0.004, 0.029], 0.176, 0.132, 0x13171a, 28)
    for (let j = 0; j < 4; j++)
      bevel([0.094, 0.037 - j * 0.024, 0.026], [0.008, 0.012, 0.006], j ? trim : orange, 27, 0.002)
    for (const x of [-0.098, 0.098]) for (const y of [-0.072, 0.073]) screw(k, [x, y, 0.02], 0.002)
    const stamp = graphic('unit17', 213, 58, (g, w, h) => {
      fill(g, '#d8c8a6', 0, 0, w, h)
      text(g, 'CAM 04', 49, 21, 22, carbon, 75)
      text(g, 'JUL 17', 48, 43, 13, burgundy, 74)
      barcode(g, 91, 7, 112, 43, 17)
      border(g, carbon, 2, 2, w - 4, h - 4, 1)
    })
    k.print(stamp, [0, 0, -0.0195], 0.125, 0.044, [0, pi, 0])
  })
  pipe(
    [
      [0.084, 1.286, -0.015],
      [0.101, 1.234, -0.086],
      [0.167, 1.211, -0.083],
      [0.241, 1.235, -0.084],
      [0.231, 1.29, -0.011],
    ],
    0.0041,
    tar,
    6,
    19,
    5
  )
}
const { sin, cos } = Math
export function patrimony(k: Kit) {
  tripod(k)
}
// One key came from the gatehouse. There is a second one left in the lock.
// Anchor both split rings at the eye of the bow, not at the door hinge.
function otherKey(k: Kit, chain: Kit) {
  const brass = 0xb39456,
    wear = 0x6a593a
  k.at([0.358, 0.982, 0.0212], 0, () => {
    k.bevel([0, 0, 0.0085], [0.0026, 0.011, 0.021], brass, 14, 0.00055)
    for (const s of [-1, 1]) k.box([s * 0.0013, -0.002, 0.009], [0.0005, 0.0017, 0.018], wear, 14)
    k.bevel([0, 0, 0.019], [0.004, 0.017, 0.009], brass, 14, 0.0016)
    k.ring([0, 0, 0.031], 0.011, 0.0033, brass, 14, [0, pi / 2, 0], 21, 7)
    k.ring([0, 0, 0.031], 0.012, 0.00084, wear, 14, [0, pi / 2, 0], 21, 4)
  })
  const fob = duplicate(chain)
  fob.position.set(0.358, 0.982, 0.064)
  return fob
}
export function duplicate(chain: Kit) {
  const brass = 0xb39456,
    enamel = 0x8d3026
  // A pair of turns with offset ends on the split ring.
  for (const s of [-1, 1])
    chain.ring([0, -0.0127, 0.00084 * s], 0.0127, 0.00091, steel, 1, [0, 0.136, -0.04], 28, 6)
  chain.ring([0, -0.026, 0], 0.0056, 0.00135, brass, 14, [0, pi / 2, 0], 22, 6)
  const label = graphic('duplicate-key', 164, 224, (g, w, h) => {
    fill(g, '#e7e0bf', 0, 0, w, h)
    border(g, '#90382a', 3, 3, w - 6, h - 6, 3)
    text(g, 'PORT ALDER', 82, 21, 20, '#403833', 134)
    line(g, '#99372b', 2, 11, 37, 152, 37)
    text(g, '17', 81, 102, 134, '#9f2b20', 141, 'bold sans-serif')
    line(g, '#9a3429', 2, 11, 170, 152, 170)
    text(g, 'ROOM 04', 82, 195, 30, '#403833', 123)
    for (let j = 0; j < 29; j++) {
      const x = (j * 147) % 164,
        y = (j * 51) % 207
      line(
        g,
        j % 2 ? '#f2e6cd99' : '#57402166',
        0.7 + (j % 3) * 0.44,
        x,
        y,
        x + 4 + 6 * sin(j * 1.52),
        y + 1.7 * cos(j * 2.6)
      )
    }
    stain(g, w, h, 0.29)
  })
  chain.at([0, -0.066, 0], 0, () => {
    chain.bevel(X, [0.051, 0.079, 0.005], brass, 14, 0.0019)
    for (const s of [-1, 1]) {
      chain.bevel([0, 0, s * 0.00255], [0.049, 0.077, 0.0015], enamel, 26, 0.00062)
      chain.print(label, [0, -0.004, s * 0.00342], 0.044, 0.06, [0, s < 0 ? pi : 0, 0])
      chain.cyl([0, 0.0341, s * 0.00352], 0.0039, 0.00063, brass, 14, dirZ)
      chain.cyl([0, 0.0341, s * 0.00387], 0.0021, 0.00013, ink, 6, dirZ)
    }
  })
  return chain.finish()
}
export function items(studio: Studio, group: T.Group) {
  const kit = studio.kit(),
    media = studio.kit(),
    lamp = studio.kit()
  lockerLeaf(kit)
  tape(media)
  const fob = otherKey(kit, studio.kit())
  const door = kit.finish(),
    video = media.finish()
  door.add(fob)
  door.position.set(hingeX, 0, hingeZ)
  const fixed = new T.Group()
  fixed.position.set(...unit)
  fixed.rotation.y = unitAngle
  lamp.ball([0.098, 1.388, 0.182], [0.008, 0.008, 0.008], [1.96, 0.047, 0.011], 5, X, 11)
  lamp.bevel([0, 1.449, 0.252], [0.052, 0.017, 0.006], [3.17, 0.014, 0.003], 5, 0.002)
  lamp.ball([0.0, 1.45, 0.255], [0.017, 0.005, 0.003], [8.4, 0.157, 0.044], 5, X, 11)
  const tally = lamp.finish()
  // Slight diffusion from the clear red plastic. The sprite is depth
  // tested, so its halo cannot leak through a column, the case or a wall.
  const gel = document.createElement('canvas')
  gel.width = gel.height = 48
  const g = gel.getContext('2d')!,
    glow = g.createRadialGradient(24, 24, 0, 24, 24, 24)
  glow.addColorStop(0, '#ff260bd4')
  glow.addColorStop(0.22, '#ff0b0142')
  glow.addColorStop(0.53, '#ff110012')
  glow.addColorStop(1, '#ff130000')
  g.fillStyle = glow
  g.fillRect(0, 0, 48, 48)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(gel),
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  )
  halo.position.set(0, 1.449, 0.261)
  halo.scale.set(0.179, 0.117, 1)
  tally.add(halo)
  fixed.add(tally)
  const monitor = new T.Group()
  monitor.position.set(0.228, 1.316, 0.009)
  monitor.rotation.set(0.013, -0.149, -0.013)
  fixed.add(monitor)
  group.add(door, video, fixed)
  let opening = 0,
    taken = 0,
    flash = false,
    swing = 10
  function setLocker(u: number, v: number, age = 10) {
    // Pendulum length ~7 cm. The hinge accelerates, then hits the stop.
    const ring = (t: number) => (t > 0 && t < 4 ? sin(11.78 * t) * Math.exp(-2.39 * t) : 0)
    const start = ring(age),
      stop = ring(age - 0.81)
    const sweep = sin(pi * Math.min(1, u))
    fob.rotation.set(
      -0.029 + 0.121 * start - 0.147 * stop,
      0.211 - 0.192 * sweep + 0.369 * stop,
      0.042 + 0.224 * sweep + 0.293 * start - 0.387 * stop,
      'ZXY'
    )
    door.rotation.y = -leafAngle(u)
    video.visible = v < 0.995
    video.position.set(0.577 - 0.04 * v, 1.133 + 0.104 * Math.sin(pi * v), 12.794 + 0.251 * v)
    video.rotation.set(pi * 0.437 + 0.357 * v, -0.096 + 0.13 * v, 0.037 - 0.163 * v)
  }
  function locker(u: number, v: number, age = 10) {
    opening = u
    taken = v
    swing = age
    setLocker(u, v, age)
  }
  function tick(now: number, eye: T.Vector3) {
    const near = eye.z > 2 && eye.z < 24 && Math.abs(eye.x) < 12
    door.visible = near
    video.visible = near && taken < 0.995
    fixed.visible = eye.z < -30.7 && eye.x > 21 && eye.x < 36.6
    tally.visible = flash && now % 2.239 < 1.706
    if (tally.visible) halo.material.opacity = Math.min(0.78, 0.21 + 0.087 * eye.distanceTo(fixed.position))
  }
  function restore() {
    setLocker(opening, taken, swing)
  }
  locker(0, 0)
  return {
    door,
    video,
    tick,
    locker,
    setLocker,
    restore,
    monitor,
    tally: (value: boolean) => {
      flash = value
    },
  }
}
