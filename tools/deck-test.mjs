// Walk the physical links with a live camera, then address the same levels
// through the survey. The reflection plane may move only while it is dark.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const mobile = process.argv.includes('--mobile')
const out = resolve(process.env.BUCKET || 'bake/tmp/deck', mobile ? 'touch' : 'desktop')
mkdirSync(out, { recursive: true })
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
  ...(process.env.BROWSER_PROXY ? { proxy: { server: process.env.BROWSER_PROXY } } : {}),
})
try {
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1180, height: 833 },
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: 1,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 320)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320))
  })
  const ready = () => page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 45000 })
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 75000 })
  await ready()
  const press = async (loc, opts) => (mobile ? loc.tap(opts) : loc.click(opts))
  const open = async () => {
    await page.keyboard.press('Tab')
    await page.waitForFunction(() => document.getElementById('journal').open && !document.pointerLockElement)
  }
  const tabs = page.locator('#deck-tabs button')
  const photo = async (s) => page.screenshot({ path: resolve(out, s + '.png') })
  const canvas = page.locator('#blueprint')
  const pick = async (x, y) => {
    const b = await canvas.boundingBox()
    await press(canvas, { position: { x: (x * b.width) / 918, y: (y * b.height) / 1260 }, timeout: 9000 })
  }
  await open()
  for (let f = 0; f < 3; f++) {
    await press(tabs.nth(f))
    assert.equal(await tabs.nth(f).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('#plan-clue').isVisible(), !f)
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('#journal').scrollWidth <= document.querySelector('#journal').clientWidth + 2
      )
    )
    await photo('plan' + f)
  }
  await press(page.locator('#scale-map'))
  assert.equal(await page.locator('#scale-map').getAttribute('aria-pressed'), 'true')
  await press(page.locator('#scale-map'))
  await pick(-147 + 21 * 15.45, 68 + 21 * 35.6)
  const pos = () => page.evaluate(() => walker.position())
  assert.equal((await pos()).zone, '188 连桥')
  await open()
  assert.equal(await tabs.nth(2).getAttribute('aria-pressed'), 'true')
  await press(tabs.nth(1))
  await pick(-380 + 44.01 * 18, 485 + 18.87 * 18)
  assert.equal((await pos()).zone, '06 值班室')
  const result = await page.evaluate((mobile) => {
    const dt = 1 / 30
    let sec = 10
    const tick = (forward = 0, draw = true) => {
      walker.step(dt, { turn: 0, tilt: 0, forward, right: 0, fast: forward > 0, crouch: false, zoom: false })
      sec += dt
      estate.tick(sec, dt)
      handoff.tick(sec, dt, sec, !!forward)
      residents.tick(sec, dt, 0, estate.events)
      const v = handoff.view(walker.pose(4 / 3), 4 / 3),
        p = walker.position()
      if (draw) {
        shotFrame([v.x, v.y, v.z, v.yaw, v.pitch, v.roll, v.fov, p.wet, 0], sec, dt)
        handoff.expose(dt)
      }
      return p
    }
    function jump(...args) {
      handoff.interrupt()
      walker.moveTo(...args)
      estate.reset()
      residents.reset()
      tick()
    }
    const prove = () => !!handoff.current().stills[17]
    jump(42.654, 20.292, Math.PI, -0.11, 0)
    for (let i = 0; i < 30; i++) tick()
    const under = prove()
    jump(41, 18.504, Math.PI / 2, -0.16, 1)
    const prompt = handoff.label()
    jump(42.574, 19.55, -3.08, -0.153, 1)
    for (let i = 0; i < 33; i++) tick()
    if (prove()) throw Error('Report filled before either trace could be read')
    if (handoff.label() !== '查看总机纸带')
      throw Error('No paper contact at the test bench ' + JSON.stringify(handoff.report()))
    handoff.act()
    for (let i = 0; i < 85; i++) tick()
    const slip = handoff.current().stills[17]
    const routes = []
    if (!mobile) {
      for (const [x, z, deck, goal] of [
        [56, -24.57, 0, -6.4],
        [34.156, 14.79, 1, 27.31],
        [-6.8, 23.5, 0, 28.64],
      ]) {
        jump(x, z, Math.PI, 0.04, deck)
        const cut = engine.profile()
        let previous = null,
          change = 0,
          visibleSwitch = 0,
          gap = 0,
          slope = 0,
          shutter = 10,
          p = walker.position()
        for (let i = 0; i < 420 && p.z < goal; i++) {
          let q = p
          p = tick(1)
          slope = Math.max(slope, Math.abs(p.y - q.y))
          let frame = engine.profile()
          shutter = Math.min(shutter, frame.shutter)
          if (previous) {
            change = Math.max(change, ...frame.response.map((n, j) => Math.abs(n - previous.response[j])))
            gap = Math.max(gap, Math.abs(frame.wet - previous.wet))
            if (frame.mirror !== previous.mirror)
              visibleSwitch = Math.max(visibleSwitch, previous.power, frame.power)
          }
          previous = frame
        }
        if (p.z < goal) throw Error('Transition blocked ' + JSON.stringify(p))
        routes.push({
          x,
          z: p.z,
          deck: p.deck,
          y: p.y,
          change,
          gap,
          slope,
          shutter,
          visibleSwitch,
          cut: cut.shutter,
        })
      }
    }
    return { under, prompt, slip, routes }
  }, mobile)
  console.log(mobile ? 'Touch' : 'Desktop', result.routes)
  assert.equal(result.under, false)
  assert.equal(result.prompt, '')
  assert.equal(result.slip?.site, 'PA')
  writeFileSync(resolve(out, 'trace.jpg'), Buffer.from(result.slip.jpg.split(',')[1], 'base64'))
  if (!mobile) {
    assert.deepEqual(
      result.routes.map((r) => r.deck),
      [1, 2, 0]
    )
    for (const r of result.routes) {
      assert.ok(
        r.change < 0.009 && r.gap < 0.054 && r.slope < 0.086 && r.visibleSwitch < 0.04,
        JSON.stringify(r)
      )
      assert.equal(r.cut, 0)
      assert.ok(r.shutter > 0)
    }
  }
  await page.keyboard.press('j')
  await press(page.locator('#field-notes summary'))
  assert.match(await page.locator('#notebook').innerText(), /同一台总机/)
  assert.equal(await page.locator('#attachments button').count(), 1)
  assert.equal(await page.locator('#reset-case').isVisible(), true)
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 75000 })
  await ready()
  assert.equal(await page.evaluate(() => handoff.current().stills[17]?.site), 'PA')
  assert.deepEqual(errors, [])
  console.log('Level plans, walk, shutter, wetness, PBX evidence, reload and cross-floor isolation passed')
} finally {
  await browser.close()
}
