import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { itinerary } from '../src/walksheet.ts'
import { LOBBY, MOON } from '../src/annex.ts'
import { buildPlan, ground } from '../src/plan.ts'
mkdirSync('bake/tmp', { recursive: true })
await build({
  entryPoints: ['src/simulation.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  packages: 'external',
  outfile: 'bake/tmp/sim.mjs',
})
const { createWalker, START, shots } = await import('../bake/tmp/sim.mjs')
const plan = buildPlan(),
  log = []
const walker = await createWalker(plan, (e) => log.push(e))
let highest = -10,
  lowest = 10
const none = { turn: 0, tilt: 0, fast: false, crouch: false, zoom: false, forward: 0, right: 0 }
const tick = (input, dt = 1 / 60) => {
  walker.step(dt, input)
  const s = walker.position()
  assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z) && Number.isFinite(s.y))
  lowest = Math.min(lowest, s.y)
  highest = Math.max(highest, s.y)
  return s
}
let continuous = false
function reach([x, z]) {
  let s = walker.position()
  let last = 1e6,
    stuck = 0
  for (let i = 0; i < 2600; i++) {
    let dx = x - s.x,
      dz = z - s.z,
      dist = Math.hypot(dx, dz)
    if (dist < 0.113) return
    if (Math.abs(last - dist) < 0.0001) stuck++
    else stuck = 0
    if (stuck > 50) break
    last = dist
    const { sin, cos } = Math
    const a = s.yaw
    let right = (dx * cos(a) - dz * sin(a)) / 0.89
    let forward = -dx * sin(a) - dz * cos(a)
    if (forward < 0) forward /= 0.72
    right /= Math.max(0.46, dist)
    forward /= Math.max(0.46, dist)
    const lastHeight = s.y
    s = tick({ ...none, forward, right, fast: dist > 1.36 })
    if (continuous) {
      assert.ok(Math.abs(s.y - lastHeight) < 0.04, 'Discontinuous floor: ' + JSON.stringify(s))
      assert.equal(s.water, 0)
      const eye = walker.pose(4 / 3).y - s.y
      assert.ok(eye > 1.37 && eye < 1.79, 'Camera left the operator at ' + JSON.stringify(s))
    }
  }
  throw Error('Unable to reach ' + [x, z] + ' from ' + JSON.stringify(s))
}
walker.moveTo(...shots[0])
// Two short branches at the desk are part of the outbound walk.
for (const i of [0, 1, 2, 3, 4, 11, 12, 5, 6, 7, 8, 9, 10]) {
  const points = itinerary[i]
  if (i === 2) walker.hatch(1)
  if (i === 5) walker.car(LOBBY, 1)
  if (i === 6) {
    walker.car(LOBBY, 0)
    walker.ride(MOON - LOBBY)
    walker.car(MOON, 1)
  }
  if (i === 10) {
    walker.car(MOON, 0)
    walker.ride(LOBBY - MOON)
    walker.car(LOBBY, 1)
  }
  for (const point of points) reach(point)
  console.log('Night shift', i + 1, points.at(-1), walker.position().travel.toFixed(2), 'm')
}
walker.car(LOBBY, 0)
walker.hatch(0)
const routes = [
  [
    0,
    [
      [-1.4, 7.1],
      [-1.23, 4.5],
      [-3.5, -5.5],
      [-3.5, -10],
      [-3.5, -13.7],
      [-3.5, -18],
      [-3.5, -28.4],
      [-3.5, -32.5],
      [-3.5, -38.5],
      [-3.5, -49],
      [-3.5, -51],
      [1, -51],
      [7, -51],
      [10.7, -51],
      [10.7, -46],
      [10.7, -38.1],
      [10.7, -35.84],
      [14.8, -35.7],
      [15.15, -33.7],
      [16.22, -32.48],
      [16.2, -29.07],
    ],
  ],
  [
    0,
    [
      [0.98, 8.68],
      [4.7, 8.62],
      [7.14, 8.52],
      [11.3, 8.54],
      [14.4, 8.54],
      [15, 6.6],
    ],
  ],
  [
    0,
    [
      [-5.86, 9.8],
      [-6.8, 11.39],
      [-6.8, 14.22],
      [-6.8, 18.06],
      [-6.8, 21.7],
      [-1.9, 22.8],
      [1.7, 22.8],
      [4.6, 21.63],
      [8.7, 21.69],
      [12.5, 21.69],
    ],
  ],
  [
    0,
    [
      [6.83, 9.44],
      [6.8, 13.78],
      [7.48, 16.9],
      [7.46, 21.32],
      [11.91, 21.52],
    ],
  ],
  [
    4,
    [
      [27.19, 7.2],
      [27.21, 2.69],
      [27.1, -7.7],
      [26.77, -10.43],
      [22.85, -10.59],
    ],
  ],
  [
    1,
    [
      [1.69, -14.32],
      [5.46, -14.45],
      [6.91, -12.44],
      [6.83, -7.56],
      [6.85, -1.39],
      [11.86, -1.2],
    ],
  ],
  [
    1,
    [
      [-3.54, -27.9],
      [2.12, -28.51],
      [3.45, -27.49],
      [6.52, -27.43],
    ],
  ],
  [
    1,
    [
      [-3.57, -8.41],
      [-3.44, -7.53],
      [-5.15, -6.2],
      [-6.28, -4.1],
      [-8.12, -4.1],
      [-8.06, 8.87],
    ],
  ],
  [
    4,
    [
      [27.1, 8.09],
      [27.1, -0.72],
      [32.65, -0.76],
      [39.93, -0.77],
      [42.6, 2.98],
      [42.6, 6.48],
      [42.6, 13.34],
      [39.76, 13.34],
      [31.03, 13.34],
    ],
  ],
  [
    7,
    [
      [34.62, -8.48],
      [34.68, -22.08],
      [30.12, -22.08],
      [34.73, -22.08],
      [40.46, -22.08],
      [40.46, -8.81],
      [47.59, -8.71],
      [47.59, -2.42],
      [53.52, -2.42],
      [53.52, 6.84],
      [53.52, 8.13],
      [58.62, 8.13],
      [58.62, 42.6],
      [48.65, 42.6],
      [26.92, 42.6],
      [26.92, 35.32],
      [26.95, 25.47],
    ],
  ],
  [
    8,
    [
      [42.68, 15.46],
      [54, 15.46],
      [54, 22.17],
      [58.62, 22.17],
      [58.62, -0.19],
    ],
  ],
  [
    8,
    [
      [42.66, 28],
      [27.1, 28],
      [27.1, 35.27],
      [31.91, 35.27],
    ],
  ],
  [
    3,
    [
      [-6.8, 22.08],
      [-6.8, 27.82],
      [7.89, 28.03],
      [13.33, 28.03],
    ],
  ],
  [
    9,
    [
      [9.1, 28],
      [6.01, 28],
      [6, 42.6],
      [12.62, 42.6],
      [27.1, 42.61],
      [27.1, 35.33],
      [24.42, 35.33],
    ],
  ],
  [
    11,
    [
      [-2.38, 27.98],
      [-7.13, 27.98],
      [-7.13, 29.56],
      [-7.13, 39.46],
      [0.34, 39.6],
      [0.34, 36.16],
      [-0.395, 36.16],
    ],
  ],
  [
    12,
    [
      [58.61, 28],
      [42.62, 28],
      [42.62, 7.3],
      [42.62, 2.41],
    ],
  ],
  [
    13,
    [
      [31.6, -31.61],
      [26.64, -31.62],
      [26.66, -43.32],
      [26.66, -55.06],
      [31.62, -55.06],
      [31.62, -43.32],
    ],
  ],
  [
    14,
    [
      [15.29, 38.1],
      [17.13, 39.23],
      [19.08, 39.46],
      [19.08, 42.21],
    ],
  ],
  [
    9,
    [
      [15.38, 28.04],
      [15.38, 30.48],
      [15.38, 36.43],
    ],
  ],
  [
    6,
    [
      [15.96, -32.3],
      [16.2, -30.1],
      [16.04, -28.86],
    ],
  ],
  [
    16,
    [
      [47.16, -28.8],
      [47.16, -31.96],
      [39.052, -31.96],
      [39.052, -35.58],
      [47.16, -35.58],
      [47.16, -38.48],
      [47.16, -50.62],
    ],
  ],
  [
    17,
    [
      [47.16, -35.63],
      [59.9, -35.63],
      [59.9, -31.96],
      [47.16, -31.96],
      [47.16, -28.4],
    ],
  ],
  [
    17,
    [
      [47.16, -38.86],
      [39.735, -38.86],
      [39.735, -51.55],
      [42.52, -51.55],
      [42.52, -45.55],
      [51.738, -45.55],
      [51.738, -51.68],
      [54.6, -51.68],
      [54.6, -45.55],
      [57.41, -45.55],
      [57.41, -51.36],
      [60.65, -51.36],
      [60.65, -49.01],
    ],
  ],
]
for (const [idx, places] of routes) {
  if (idx >= 16) walker.hatch(1)
  walker.moveTo(...shots[idx])
  for (const p of places) reach(p)
  console.log(
    'Checked',
    places.length,
    'waypoints',
    places[0],
    'to',
    places.at(-1),
    'length',
    walker.position().travel.toFixed(1),
    'm'
  )
}

// Walk all the way from the old garage. No viewpoint jump or vertical
// teleport may stand in for an open doorway, stair or landing.
walker.moveTo(...shots[32])
continuous = true
const loop = [
  [-44.6, 0],
  [-43, 0],
  [-35.73, 0],
  [-35.73, 3.97],
  [-30, 4],
  [-21, 4],
  [-17.32, 4],
  [-17.32, -3.45],
  [-20.63, -4],
  [-20.63, -11.58],
  [-14.4, -11.63],
  [-8.8, -11.23],
  [-8.8, -15.5],
  [-8.8, -11.51],
  [8.8, -11.51],
  [8.8, -14.59],
  [8.8, -10.86],
  [-6.16, -10.86],
  [-6.16, -7.76],
  [-4.71, -7.76],
  [-4.71, -4.41],
  [-7, -4.41],
  [-11, -4.41],
  [-15, -4.41],
  [-17.78, -4.41, 1],
  [-17.78, -10.98],
  [-6, -10.98],
  [-5.47, -13.52],
  [-5.47, -10.66],
  [19.125, -10.58],
  [19.125, -8.55],
  [24, -8.55],
  [22.94, -3.5],
  [22.94, 0],
  [22.94, -5],
  [24, -9.08],
  [26.74, -9.08],
  [26.74, 0],
  [35.573, 0],
  [26.769, 0],
  [26.769, 9.16],
  [19.3, 9.16],
  [17.82, 8.97],
  [17.82, 5.22],
  [15.1, 5.22],
  [11.28, 5.22],
  [6.15, 5.22],
  [4.29, 5.22, 0],
  [4.29, 7.69],
  [6.317, 7.69],
  [6.317, 10.56],
  [8.73, 10.56],
  [8.79, 14.45],
  [8.81, 10.53],
  [16.33, 11.46],
  [20.54, 11.42],
  [20.54, 8.32],
  [23.26, 8.32],
  [26.55, 8.32],
  [26.55, 0],
  [23.46, 0],
  [23.46, -8.18],
  [20.52, -8.18],
  [18.32, -8.18],
  [18.32, 0],
  [17.812, 6.58],
  [17.812, 8.19],
  [15.49, 8.93],
  [15.49, 10.9],
  [0.12, 10.9],
  [-5.84, 10.9],
  [-6.28, 5.32],
  [-5.28, 2.586],
  [-15.35, 2.592],
  [-16.98, 4],
  [-22, 4],
  [-35.71, 4],
  [-35.71, 0.02],
  [-44.55, 0, 0],
]
for (const [x, z, deck] of loop) {
  reach([106 + x, -9 + z])
  if (deck !== undefined) assert.equal(walker.position().deck, deck, 'Wrong mall deck')
}
assert.equal(walker.position().zone, '地下停车层')
console.log('Garage / gallery / return', walker.position().travel.toFixed(1), 'm,', loop.length, 'waypoints')
continuous = false

// Take the posted detour from B1. Walk the left and the right of the
// escalator separately and come back through the same opening. Entering
// the passages from both directions must leave the operator dry.
continuous = true
const marketTrip = [
  [-42.8, 0],
  [-35.73, 0],
  [-35.73, 3.98],
  [-35, 6.51],
  [-35, 13.1, (-4.4 * 12) / 26],
  [-35, 18.4, (-4.4 * 20) / 26],
  [-35, 29],
  [-30.32, 29, -4.4],
  [29.16, 29, -4.4],
  [29.16, 14.21, 0],
  [29.86, 13.58],
  [30, 11.68, 0],
  [30.21, 13.576],
  [30.86, 14.158],
  [30.86, 29, -4.4],
  [-30.32, 29, -4.4],
  [-35, 29, (-4.4 * 20) / 26],
  [-35, 18.3],
  [-35, 13.2, (-4.4 * 12) / 26],
  [-35, 6.6, 0],
  [-35.72, 4],
  [-35.72, 0],
  [-44.56, 0, 0],
]
const eventStart = log.length
const beforeMarket = walker.position().travel
for (const [x, z, level] of marketTrip) {
  reach([106 + x, -9 + z])
  if (level !== undefined)
    assert.ok(
      Math.abs(walker.position().y - level) < 0.04,
      'Missed a change in level at ' + [x, z] + ': ' + JSON.stringify(walker.position()),
    )
}
assert.equal(walker.position().zone, '地下停车层')
assert.ok(
  log.slice(eventStart).every((e) => !e.water),
  'Dry basement played a splash',
)
console.log(
  'Market return',
  (walker.position().travel - beforeMarket).toFixed(1),
  'm, both belts, 4.4 m dry drop',
)
continuous = false

assert.equal(shots.length, 40)
// Each public viewpoint needs a clear first step on its own slab. From
// the bottom of the loading ramp, walking straight must reach the top.
for (const [index, shot] of shots.entries()) {
  walker.moveTo(...shot)
  const start = walker.position()
  assert.equal(start.deck, shot[4] || 0)
  for (let i = 0; i < 21; i++) tick({ ...none, forward: 1 })
  const end = walker.position()
  assert.ok(Math.hypot(start.x - end.x, start.z - end.z) > 0.15, 'Blocked view ' + index)
  if (index === 18) {
    for (let j = 0; j < 960 && walker.position().z < -6.75; j++) tick({ ...none, forward: 1, fast: true })
    assert.equal(walker.position().zone, '06 卸货台')
  } else if (index === 23 || index === 26) {
    for (let j = 0; j < 90; j++) tick({ ...none, forward: 1 })
    assert.ok(walker.position().y > start.y + 0.17, 'Stairs not in front of view ' + index)
  }
}
console.log('All 40 viewpoints clear, ramp and upper stair approaches passed')
assert.ok(highest > 2.68 && lowest < -0.848)
assert.ok(log.some((e) => e.water > 0) && log.some((e) => e.office && !e.water))
walker.moveTo(37.46, 28, 0, 0)
for (const p of [
  [37.46, 31.64],
  [40.48, 31.64],
])
  reach(p)
for (let lap = 1; lap <= 3; lap++) {
  for (const p of [
    [40.54, 39.17],
    [45.24, 39.15],
    [45.22, 31.17],
    [40.54, 31.17],
  ])
    reach(p)
  assert.equal(walker.position().laps, lap)
  assert.equal(walker.position().deck, lap % 3)
}
for (const p of [
  [45.2, 31.17],
  [45.24, 39.17],
  [40.51, 39.17],
  [40.47, 31.67],
  [37.47, 31.67],
  [37.48, 28.2],
])
  reach(p)
assert.equal(walker.position().laps, 2)
assert.equal(walker.position().deck, 2)
console.log('Three ascending and one descending flight pair, with an exit on 07')
const detour = [
  [56, -24.5],
  [56, -5.65],
  [50.41, -5.65],
  [50.45, 8.61],
  [47.23, 8.58],
  [47.23, 12.45],
  [44.17, 12.45],
  [44.17, 18.14],
  [38.28, 18.14],
  [38.28, 8.65],
  [34.15, 8.62],
  [34.16, 15.12],
  [34.15, 28.06],
  [39.31, 28.1],
  [39.31, 14.31],
  [36.33, 14.31],
  [39.3, 14.31],
  [39.3, 28.36],
  [29.86, 28.46],
  [22.74, 28.23],
  [19.41, 28.11],
  [19.42, 35.11],
  [11.47, 35.11],
  [11.47, 28.11],
  [23.17, 28.11],
  [29.82, 28.46],
  [37.46, 28.11],
  [37.46, 31.67],
  [45.22, 31.67],
  [45.22, 39.15],
  [40.51, 39.14],
  [40.55, 31.68],
  [37.46, 31.67],
  [37.46, 24.86],
  [37.46, 31.67],
  [45.22, 31.67],
  [45.22, 39.15],
  [40.51, 39.14],
  [40.55, 31.68],
  [37.46, 31.67],
  [37.46, 28.17],
]
continuous = true
for (const route of [detour, [...detour].reverse()]) {
  walker.moveTo(...route[0], 0, 0)
  for (const point of route) {
    reach(point)
    if (point[0] === 11.47 || point[0] === 36.33) assert.equal(walker.position().deck, 2)
    if (point[0] === 34.16 || point[1] === 24.86) assert.equal(walker.position().deck, 1)
  }
  assert.equal(walker.position().deck, 0)
  console.log('Continuous two-storey walk', walker.position().travel.toFixed(1), 'm')
}
continuous = false
walker.reset()
let s = walker.position()
const yseq = []
for (let i = 0; i < 300; i++) {
  s = tick({ ...none, forward: 1 })
  yseq.push(ground(plan, s.x, s.z))
}
assert.ok(s.z < 4 && s.water > 0.99)
console.log('Start straight ahead, elevations', Array.from(new Set(yseq)))
assert.ok(new Set(yseq).size >= 5)
walker.moveTo(-8.5, 5, Math.PI / 2, 0)
for (let i = 0; i < 120; i++) s = tick({ ...none, forward: 1, fast: true })
assert.ok(s.x > -9.8 && s.x < -9.6)
const near = s.x
for (let i = 0; i < 120; i++) s = tick({ ...none, forward: 1, right: 0.93, fast: true })
assert.ok(Math.abs(s.x - near) < 0.025 && s.z < 2)
walker.moveTo(-3.86, -50.11, Math.PI / 2, 0)
for (let i = 0; i < 80; i++) s = tick({ ...none, forward: 1 })
assert.ok(s.y > 2.6)
walker.moveTo(-6.31, -50.17, Math.PI, 0)
for (let i = 0; i < 120; i++) s = tick({ ...none, forward: 1, fast: true })
assert.ok(s.y > 2.65 && s.z < -48.6)
console.log(log.length + ' actual step events. Collision, sliding, water, carpet and upper gallery passed.')
walker.dispose()
