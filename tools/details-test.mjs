import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const dir = process.env.BUCKET || 'checks/props'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
  ],
})
try {
  const p = await browser.newPage({ viewport: { width: 1080, height: 810 }, deviceScaleFactor: 1 })
  const errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 480))
  })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(url)
  await p.waitForFunction(() => window.info?.().count > 3)
  const report = await p.evaluate(() => {
    const o = engine.objects
    let bytes = 0,
      valid = true
    for (const section of o.sections) {
      const g = section.geometry
      const a = g.attributes
      for (const vertex of Object.values(a)) {
        if (vertex.count !== a.position.count) valid = false
        for (const f of vertex.array)
          if (!Number.isFinite(f)) {
            valid = false
            break
          }
        bytes += vertex.array.byteLength
      }
      for (const ix of g.index.array)
        if (ix >= a.position.count) {
          valid = false
          break
        }
      bytes += g.index.array.byteLength
    }
    return {
      video: document.querySelector('#picture').value,
      steady: document.querySelector('#steady').value,
      contact: o.contact.enabled,
      panels: o.contact.surfaces.length,
      print: o.studio.copies.report(),
      valid,
      bytes,
    }
  })
  assert.equal(report.video, 'tape')
  assert.equal(report.steady, '2')
  assert.ok(report.valid && report.contact && report.panels >= 350)
  assert.ok(report.print.designs >= 459 && report.print.rows <= 4096 && report.print.rows > 0 && report.print.used < 1)
  console.log('Packed static geometry and contact map', report)
  // Step the real render loop at fixed instants. Player input and collision
  // tests cover the same transitions without frame stepping.
  const frames = await p.evaluate(() => {
    const o = engine.objects,
      u = o.studio.mat.uniforms,
      a = o.parts
    const evidence = {},
      images = {}
    const pos = {
      gate: [47.16, 1.59, -32.219, 0, -0.25, 0, 56, 0, 0],
      tape: [47.148, 1.319, -51.085, 0.068, -0.287, 0, 31, 0, 0],
      source: [47.436, 1.335, -51.113, 0.024, -0.368, 0, 24, 0, 0],
      shelf: [42.648, 1.59, -42.105, -1.482, -0.291, 0, 44, 0, 1],
      plant: [40.905, 1.756, 19.78, 1.562, -0.178, 0, 41, 0, 0],
      hotel: [24.224, 1.492, 35.389, 1.581, -0.517, 0, 31, 0, 0],
      party: [-0.436, 1.59, 36.143, 1.569, -0.417, 0, 49, 0, 0],
      car: [29.859, 1.59, 35.381, -1.553, 0.309, 0, 34, 0, 0],
      vent: [41.082, 1.59, -38.235, -0.024, 1.063, 0, 48, 0, 0],
      tile: [5.116, 0.912, 17.567, -0.306, -0.898, 0, 62, 1, 0],
    }
    const c = document.createElement('canvas')
    c.width = 540
    c.height = 405
    const g = c.getContext('2d', { willReadFrequently: true })
    function draw(label, key, t) {
      const v = pos[key]
      walker.moveTo(v[0], v[2], v[3], v[4])
      for (let j = 0; j < 4; j++) shotFrame(v, t, 0.82)
      shotFrame(v, t, 0.033)
      g.drawImage(engine.renderer.domElement, 0, 0, c.width, c.height)
      if (label) images[label] = c.toDataURL('image/jpeg', 0.95).split(',')[1]
    }
    o.archive(0, 0)
    draw('emergency', 'gate', 1)
    evidence.off = [a.lever.rotation.x, u.blackout.value]
    o.archive(0.5, 0.5, 0.125)
    draw('moving', 'gate', 1.2)
    evidence.half = [a.lever.rotation.x, a.key.position.z]
    o.archive(1, 1)
    draw('energised', 'gate', 2.15)
    evidence.power = [a.lever.rotation.x, u.blackout.value, a.key.position.z]
    draw('spines', 'shelf', 3)
    draw('grille', 'vent', 4.4)
    const pixels = g.getImageData(184, 90, 190, 149).data
    let white = 0
    for (let k = 0; k < pixels.length; k += 4)
      if (Math.min(pixels[k], pixels[k + 1], pixels[k + 2]) > 229) white++
    evidence.clipped = white
    draw('before', 'tape', 5)
    const rest = a.keycap.position.z
    o.reader.play(6)
    draw('press', 'tape', 6.092)
    evidence.press = rest - a.keycap.position.z
    const start = a.tape.position.z
    draw('feed', 'tape', 6.357)
    evidence.feeding = a.tape.visible && a.tape.position.z < start - 0.02
    draw('running', 'tape', 8.4)
    evidence.loaded = [a.tape.visible, u.transport.value.x]
    draw('input', 'source', 8.6)
    o.reader.play(9)
    draw('monitor', 'source', 10)
    evidence.cam = u.transport.value.toArray()
    draw('pause', 'tape', 11.23)
    evidence.hold = u.transport.value.x
    o.reader.play(12)
    draw('rewind', 'tape', 12.2)
    evidence.rewind = [u.transport.value.x, u.transport.value.y, a.tape.visible]
    o.control(35.32, 0, 1, 0, 1)
    draw('running-plant', 'plant', 13)
    const hands = a.hands.map((m) => m.rotation.z)
    const pressure = () => ((1.936 - a.localHand.rotation.z) * 160) / 4.208
    evidence.head = [pressure()]
    o.control(35.32, 0, 0, 1, 1)
    draw('steam-only','plant',14.25)
    evidence.separate=[pressure(),Math.abs(a.hands[1].rotation.z-hands[1])]
    o.plant(0,false)
    draw('idle-plant', 'plant', 15.4)
    evidence.head.push(pressure())
    evidence.needles = a.hands.map((m, i) => Math.abs(m.rotation.z - hands[i]))
    draw('rest', 'hotel', 16)
    const y = a.cap.position.y
    o.chime(17)
    draw('down', 'hotel', 17.085)
    evidence.strike = y - a.cap.position.y
    draw('restored', 'hotel', 17.7)
    evidence.bell = y - a.cap.position.y
    o.control(35.32, 0, 0, 1, 1)
    draw('lit', 'party', 18)
    o.control(35.32, 0, 0, 1, 0)
    draw('out', 'party', 19)
    draw('smoke', 'party', 19.51)
    evidence.smoke = a.plumes.visible
    draw('cool', 'party', 22.1)
    evidence.clear = !a.plumes.visible
    const floors = []
    for (const [j, [floor, phase, age]] of [
      [35.32, 'open', 0],
      [35.32, 'travel', 1.18],
      [-43.32, 'arrival', 0.81],
      [-43.32, 'open', 2],
    ].entries()) {
      o.control(floor, 0, 0, 1, 1, phase, age)
      draw('floor' + j, 'car', 23 + j)
      floors.push(Math.round(u.liftSignal.value.x))
    }
    evidence.floors = floors
    draw('drip', 'tile', 2 * 16.809 + 1.507)
    evidence.dropAge = u.spray.value.z
    evidence.gl = engine.renderer.getContext().getError()
    return { images, evidence }
  })
  for (const [label, jpg] of Object.entries(frames.images))
    writeFileSync(dir + '/' + label + '.jpg', Buffer.from(jpg, 'base64'))
  const e = frames.evidence
  assert.deepEqual(errors, [])
  assert.equal(e.gl, 0)
  assert.equal(Math.abs(e.off[0]), 0)
  assert.equal(e.off[1], 1)
  assert.ok(e.power[0] < e.half[0] && e.half[0] < 0 && e.power[1] === 0 && e.half[1] < e.power[2])
  assert.ok(e.clipped < 200, 'Broken light reflection on the register')
  assert.ok(e.press > 0.004 && e.feeding && !e.loaded[0] && e.loaded[1] > 1)
  assert.equal(e.cam[1], 7)
  assert.equal(e.cam[0], e.hold)
  assert.deepEqual(e.rewind, [0, 0, false])
  assert.ok(
    Math.abs(e.head[0] - 50) < 0.3 && Math.abs(e.head[1] - 30) < 0.3,
    'Pump gauge should retain static pressure'
  )
  assert.ok(Math.abs(e.separate[0]-50)<.3 && e.separate[1]<.03,'V-02 must not stop the independent return pump')
  assert.ok(e.needles[0] > 2 && e.needles[1] > 1.2 && e.needles[2] < 0.03)
  assert.ok(e.strike > 0.006 && Math.abs(e.bell) < 0.0001)
  assert.ok(e.smoke && e.clear)
  assert.deepEqual(e.floors, [5, 3, 1, 0])
  assert.ok(Math.abs(e.dropAge - 0.135) < 1e-5)
  console.log('Switch, video deck, indicators, bell, gauges, elevator, candles and drip passed')
} finally {
  await browser.close()
}
