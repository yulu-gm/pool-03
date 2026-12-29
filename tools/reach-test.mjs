// Inspect the assembled meshes, including the rotating lever, at the
// instant of contact. Time is advanced in a real bundled WebGL build.
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
const touch = process.argv.includes('--mobile')
const folder = process.env.BUCKET || 'checks/reach' + (touch ? '-touch' : '')
mkdirSync(folder, { recursive: true })
const url = new URL(process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href)
url.searchParams.set('qa', '1')
url.searchParams.set('scene', 'starter')
const b = touch
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
try {
  const page = await b.newPage({
    viewport: touch ? { width: 844, height: 422 } : { width: 960, height: 720 },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 1,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 270)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-210))
  })
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 76000 })
  await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 70000 })
  const setup = await page.evaluate(() => {
    const { engine, walker, estate, shotFrame } = window
    const idle = { forward: 0, right: 0, turn: 0, tilt: 0, fast: false, crouch: false, zoom: false }
    const stage = engine.objects
    engine.setVideoMode('clean')
    let clock = 15
    const draw = () => {
      const p = walker.pose(4 / 3)
      shotFrame([p.x, p.y, p.z, p.yaw, p.pitch, p.roll, p.fov, 0, 0], clock, 1 / 60)
    }
    draw()
    window.tryAction = ({ pose, down, on, stopped, leave, far }) => {
      walker.moveTo(...pose)
      estate.reset()
      estate.recover(true, !!on, { steam: true, flame: true, pump: !stopped, moved: false })
      const skip = ({ input = idle, time }) => {
        for (let n = 0; n < Math.round(120 * time); n++) {
          clock += 1 / 120
          walker.step(1 / 120, input)
          estate.tick(clock, 1 / 120)
          const p = walker.pose(4 / 3)
          stage.tick(clock, engine.camera.position.set(p.x, p.y, p.z))
        }
      }
      skip({ input: { ...idle, crouch: !!down }, time: 0.8 })
      draw()
      const pose0 = walker.position()
      const name = estate.nearby()
      const delay = estate.act()
      const initial = estate.report()
      const second = delay ? estate.act() : null
      const input = { ...idle, forward: leave ? -1 : 0, crouch: !!down }
      skip({ time: Math.max(0, delay - 0.064), input })
      const early = estate.report()
      skip({ time: 0.139, input })
      draw()
      const at = stage.reach.contact()
      const image = engine.renderer.domElement.toDataURL('image/jpeg', 0.95).split(',')[1]
      const middle = stage.parts.lever.rotation.x
      const pose1 = walker.position()
      const dist = Math.hypot(pose1.x - pose0.x, pose1.z - pose0.z)
      const shifted = pose0.yaw !== pose1.yaw || pose0.pitch !== pose1.pitch
      const mid = estate.report()
      skip({ time: 1.57 })
      const final = estate.report()
      const lifted = stage.reach.contact() === null
      return {
        image,
        measure: {
          name,
          delay,
          initial,
          early,
          second,
          mid,
          at,
          middle,
          dist,
          shifted,
          final,
          lifted,
          ring: estate.events.ring,
        },
      }
    }
    return [estate.nearby(), walker.position().zone]
  })
  assert.equal(setup[0], '停止回流泵')
  assert.equal(
    await page.evaluate(() => getComputedStyle(document.querySelector('#boot > img')).display),
    'none'
  )
  const acts = [
    { test: 'red', pose: [41.076, 19.872, 1.464, -0.521] },
    { test: 'green', pose: [40.94, 19.516, 2.223, -0.57], stopped: true },
    { test: 'breaker', pose: [47.267, -32.554, 0.129, -0.472] },
    { test: 'breaker', pose: [47.056, -32.826, -0.235, -0.66], on: true },
    { test: 'bell', pose: [24.29, 35.521, 1.426, -0.431] },
    { test: 'red', pose: [40.942, 19.789, 1.58, -0.054], down: true },
    { test: 'leave', pose: [41.076, 19.872, 1.464, -0.521], leave: true },
    { test: 'far', pose: [41.564, 19.925, 1.56, -0.372], far: true },
  ]
  for (const [n, act] of acts.entries()) {
    const { image, measure: q } = await page.evaluate((act) => window.tryAction(act), act)
    const note = act.test + ' ' + q.name
    assert.ok(q.name && q.lifted && !q.shifted, note)
    if (act.far) {
      assert.equal(q.delay, 0)
      assert.ok(!q.at && !q.final.running)
      continue
    }
    assert.ok(q.delay > 0.25 && q.delay < 0.586, note)
    assert.equal(q.second, 0)
    if (act.leave) {
      assert.ok(q.dist > 0.38 && !q.at && q.final.running, JSON.stringify(q))
      continue
    }
    assert.ok(q.dist < 0.002 && q.at?.part === act.test, JSON.stringify(q))
    const { surface, tip } = q.at
    const difference = surface.map((v, i) => tip[i] - v)
    if (act.test === 'bell') {
      difference[1] -= 0.0095
      assert.ok(q.ring > 0)
    } else if (act.test === 'breaker') {
      assert.ok(q.middle < -0.1 && q.middle > -2.54, 'Lever arc')
      assert.ok(q.early.on === !!act.on && q.final.on !== !!act.on)
      assert.ok(act.on ? q.final.battery > 0.81 : q.final.power > 0.97)
    } else {
      difference[0] -= 0.0091
      assert.equal(q.early.running, !act.stopped)
      assert.equal(q.mid.running, !!act.stopped)
      assert.equal(q.final.running, !!act.stopped)
    }
    assert.ok(Math.hypot(...difference) < 0.0005, note + ' off surface ' + difference)
    writeFileSync(folder + '/' + n + '-' + act.test + '.jpg', Buffer.from(image, 'base64'))
  }
  assert.deepEqual(errors, [])
  console.log(
    'Index pad, lever throw, bell, crouch, walk-away, off-camera and repeat lock passed',
    touch ? 'WebKit' : 'Chrome'
  )
} finally {
  await b.close()
}
