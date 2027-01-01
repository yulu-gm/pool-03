// Validate geometry, propagation, and rendered stereo impulses independently.
// Does not require a microphone or a GPU.
import { buildPlan } from '../src/plan.ts'
import { STOREY } from '../src/towers.ts'
import { measureRooms } from '../src/acoustics.ts'
import { soundPaths } from '../src/soundPath.ts'
import { airCycle } from '../src/airCycle.ts'
import { beadSites, impact } from '../src/beads.ts'
import { leaks, falling, dropTime, flangeHeight, roofHits } from '../src/galleria/roofLeaks.ts'
import { CX, CZ, roofHeight } from '../src/galleria/plan.ts'
import { frontElement, dropout, fieldRate } from '../src/transport.ts'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { PUMP } from '../src/annex.ts'

const plan = buildPlan(),
  rooms = measureRooms(plan),
  paths = soundPaths(plan)
const room = (x, z, deck = 0, water = 0, yaw = 0) =>
  rooms.sample({ x, z, yaw, deck, y: deck * STOREY }, water)
const runner = room(15.28, 28.19),
  court = room(15.31, 35.55),
  bridge = room(18.241, 35.414, 2)
const office = room(26.86, 11.73),
  plant = room(41.86, 24.99),
  pool = room(-1.96, 9.54, 0, 0.8)
const market = room(94.41, 20),
  underpass = room(71, 11),
  escalator = room(135.16, 10.52)
const spaces = { runner, court, bridge, office, plant, pool, market, underpass, escalator }
assert.ok(market.rt60 > underpass.rt60 && market.volume > 4 * underpass.volume)
const reversed = room(94.41, 20, 0, 0, Math.PI)
market.returns.forEach((s, i) => assert.ok(Math.abs(s.pan + reversed.returns[i].pan) < 1e-6))
assert.deepEqual(
  Object.values(spaces).map((s) => s.foot),
  ['runner', 'stone', 'metal', 'carpet', 'slab', 'water', 'stone', 'stone', 'metal'],
)
for (const [key, s] of Object.entries(spaces)) {
  assert.ok(
    s.returns.length > 0 &&
      s.returns.every(
        (q) =>
          q.seconds > 0 &&
          q.seconds < 0.18 &&
          q.level > 0 &&
          q.level < 0.42 &&
          Math.abs(q.pan) <= 1 &&
          q.cutoff > 0
      )
  )
  console.log(
    key,
    s.foot,
    'RT60',
    s.rt60.toFixed(2),
    's',
    'first returns',
    s.returns.map((q) => Math.round(q.seconds * 1e3)).join('/'),
    'ms'
  )
}
assert.ok(court.volume > 4 * runner.volume && court.rt60 > 3 * runner.rt60)
assert.ok(pool.rt60 > plant.rt60 && plant.rt60 > office.rt60)
assert.ok(bridge.wetLevel > 1.9 * runner.wetLevel)
const leftOfDoor = room(13.93, 28.21),
  insideDoor = room(15.33, 28.21)
assert.ok(insideDoor.width > leftOfDoor.width * 1.43)
assert.notDeepEqual(leftOfDoor.returns, insideDoor.returns)
const atBack = room(13.93, 28.21, 0, 0, Math.PI)
leftOfDoor.returns.forEach((s, i) => assert.ok(Math.abs(s.pan + atBack.returns[i].pan) < 1e-6))
const machine = { x: PUMP[0] + 0.83, z: PUMP[2] - 0.004, y: 0.86, deck: 0 }
const route = (x, z, deck = 0, yaw = 0) => paths.trace({ x, z, yaw, y: deck * STOREY, deck }, machine)
const close = route(42.62, 23.01),
  bend = route(40.2, 31.44),
  landing = route(40.2, 31.44, 2),
  top = route(37.46, 27.9, 2)
assert.ok(close.direct && !bend.direct && !landing.direct && !top.direct)
assert.ok(top.path > landing.path && landing.path > bend.path + 7.5 && bend.path > close.path)
assert.ok(top.open > 0 && top.open < landing.open && landing.open < bend.open && bend.open < close.open)
assert.ok(bend.pan < -0.5 && bend.via[0] < 39 && top.via[1] > 30)
assert.ok(Math.abs(route(40.2, 31.44, 0, Math.PI).pan + bend.pan) < 1e-6)
console.log(
  'Via stairs',
  ...[top, landing, bend, close].map((r) => [r.path, r.open, r.pan].map((v) => v.toFixed(2)).join('/'))
)
assert.ok(airCycle(7).air < 0.05 && airCycle(14).air > 0.87 && airCycle(55).air < 0.1)
assert.ok(airCycle(8.38).ballast < 0.99)
for (const site of beadSites(plan)) {
  for (const t of site.beats) {
    const tick = t + site.period
    assert.ok(impact(site, tick).age < 1e-6 && Math.abs(impact(site, tick - 0.03).next - 0.03) < 1e-5)
  }
  for (const fps of [12, 30, 60]) {
    let impacts = 0
    for (let f = 0; f < site.period * fps; f++) if (impact(site, f / fps).age < 1 / fps - 1e-9) impacts++
    assert.equal(impacts, site.beats.length)
  }
}
// One impact through an uneven walk, no echoes through walls, and a
// genuinely later first ceiling return under the high glazing.
const well = room(CX - 3, CZ - 3.8),
  balcony = room(CX - 18.7, CZ + 6)
assert.equal(well.height, roofHeight)
assert.ok(well.returns[0].seconds > balcony.returns[0].seconds * 3)
assert.ok(Math.abs(falling(dropTime).height - flangeHeight) < 1e-8)
assert.ok(falling(0).height < 1e-7 && falling(0).speed < 9)
for (const origin of leaks) {
  const ear = { x: CX + origin.x - 1, z: CZ + origin.z, y: 0, yaw: 0 }
  for (const rate of [14, 24, 30, 60, 119]) {
    const hit = []
    let clock = 0
    for (let j = 0; clock < origin.period; j++) {
      const dt = (1 + 0.31 * Math.cos(j * 2.17)) / rate
      clock += dt
      roofHits(ear, clock, dt, (pan, range) => {
        if (range < 2) hit.push([clock, pan])
      })
    }
    assert.deepEqual(hit.length, origin.beats.length)
    hit.forEach(([t, pan], i) =>
      assert.ok(t >= origin.beats[i] - 1e-8 && t - origin.beats[i] < 1.32 / rate && pan > 0),
    )
  }
  const t = origin.beats[0] + 0.003
  roofHits({ ...ear, yaw: Math.PI }, t, 0.01, (pan) => assert.ok(pan < 0))
  roofHits({ ...ear, z: CZ - 16 }, t, 0.01, () => assert.fail('Drip through a shop wall'))
}
// The shaft can stop, but accumulated air travel never reverses or pops
// when a new, differently timed cycle begins.
for(let i=0;i<29;i++){
  const boundary=73*i
  assert.ok(Math.abs(airCycle(boundary-.0001).drift-airCycle(boundary).drift)<.0002)
  for(let j=0;j<=730;j++){
    const t=boundary+j*.1
    const advance=airCycle(t+.01).drift-airCycle(t).drift
    assert.ok(advance>=-1e-9 && advance<=.010001)
  }
}
const glass = frontElement()
for (let i = 0; i < 90; i++) glass.advance(40.29, 1.56, 17.73, 0, 1, 1 / 30, !i)
assert.ok(glass.advance(41, 1.56, 17.8, 0, 1, 0, false).haze > 0.88)
assert.equal(glass.advance(41, 1.56, 17.8, 0, 1, 0, true).haze, 0)
for (let i = 0; i < 5; i++) {
  const bad = []
  for (let f = 0; f < 67 * fieldRate; f++) {
    const d = dropout(67 * i + f / fieldRate)
    if (d) bad.push(d.age)
  }
  assert.deepEqual(bad, [0, 1, 2])
}

// Excite the real Web Audio filters. A longer decay estimate must also
// leave a longer audible tail at the recorder, not just a different number.
const bundle = await build({
  entryPoints: ['src/roomTone.ts'],
  platform: 'browser',
  bundle: true,
  write: false,
  globalName: 'Rooms',
})
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const traces = await page.evaluate(async (spaces) => {
    const rate = 48000,
      res = {}
    for (const [key, state] of Object.entries(spaces)) {
      const ac = new OfflineAudioContext(2, Math.round(rate * 4.1), rate)
      const out = Rooms.roomTone(ac, ac.destination)
      out.tune(state)
      const src = ac.createBufferSource()
      src.buffer = ac.createBuffer(1, rate / 10, rate)
      src.buffer.getChannelData(0)[0] = 1
      src.connect(out.input)
      src.start(0)
      const b = await ac.startRendering(),
        l = b.getChannelData(0),
        r = b.getChannelData(1)
      let first = -1,
        total = 0,
        prior = 0,
        tail = 0,
        stereo = 0
      for (let i = 0; i < b.length; i++) {
        const mag = l[i] * l[i] + r[i] * r[i]
        if (mag > 1e-12 && first < 0) first = i
        if (i < rate * 0.09) prior += mag
        if (i > rate * 0.35) tail += mag
        stereo += (l[i] - r[i]) ** 2
        total += mag
      }
      res[key] = {
        first: first / rate,
        total,
        stereo: stereo / total,
        late: tail / total,
        prior: prior / total,
      }
    }
    return res
  }, spaces)
  for (const [name, s] of Object.entries(traces)) {
    assert.ok(s.first > 0.009 && s.first < 0.048 && s.total > 0 && s.total < 1 && s.stereo > 0.21)
    console.log(name, 'late energy after 350ms', (10 * Math.log10(s.late)).toFixed(1), 'dB')
  }
  assert.ok(traces.court.late > traces.runner.late * 100)
  assert.ok(traces.runner.prior > traces.plant.prior && traces.plant.prior > traces.court.prior)
} finally {
  await browser.close()
}
