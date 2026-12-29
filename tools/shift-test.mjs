// Actual frames from a viewer's lens, persistence across a reload, and
// controls in the game. Like story-test, skip only the connecting walks.
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const mobile = process.argv.includes('--mobile')
const quiet = process.argv.includes('--quiet')
const url = new URL(process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href)
url.searchParams.set('qa', '1')
url.searchParams.set('scene', 'checks')
const dir = process.env.BUCKET || 'checks/shift' + (mobile ? '-touch' : '')
mkdirSync(dir, { recursive: true })
const b = mobile
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--enable-webgl',
        '--mute-audio',
        '--ignore-gpu-blocklist',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
        '--disable-background-timer-throttling',
        '--enable-unsafe-swiftshader',
      ],
    })
const p = await b.newPage({
  viewport: mobile ? { width: 844, height: 390 } : { width: 1024, height: 768 },
  isMobile: mobile,
  hasTouch: mobile,
  deviceScaleFactor: 1,
})
const errors = []
p.on('pageerror', (e) => {
  console.log(e.message.slice(0, 450))
  errors.push(e.message.slice(0, 300))
})
p.on('console', (e) => {
  if (e.type() === 'error') {
    console.log(e.text().slice(-454))
    errors.push(e.text().slice(-350))
  }
})
const wait = (f, v = null, timeout = 25000) => p.waitForFunction(f, v, { timeout })
const frames = () => p.evaluate(() => handoff.secondLook.status())
const button = (s) => p.locator(s)[mobile ? 'tap' : 'click']()
const ready = () => wait(() => window.info?.().count > 2, null, 70000)
const enter = async () => {
  if (mobile) await button('#start')
  else await p.keyboard.press('w')
  await wait(() => info().mode === 'live')
}
const use = async (name) => {
  await wait((s) => handoff.label() === s && !document.getElementById('use').hidden, name, 9500)
  if (mobile) await button('#use')
  else await p.keyboard.press('x')
  console.log('X', name)
}
const move = async (...pos) => {
  await p.evaluate((pos) => {
    walker.moveTo(...pos)
    estate.reset()
    residents.reset()
  }, pos)
  await p.waitForTimeout(260)
}
const shot = (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 95 })
try {
  await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await ready()
  await enter()
  if (quiet) {
    await button('#pause-button')
    await p.locator('#residents').selectOption('0')
    await button('#resume')
    await wait(() => residents.state().mode === 0)
    await p.waitForTimeout(5800)
    assert.equal((await frames()).age, -1)
    assert.equal((await frames()).recorded, false)
    assert.equal((await frames()).moved, false)
    console.log('Quiet visit had no visitor, sound trigger or clip')
  } else {
    await wait(() => handoff.secondLook.status().age > 1.31)
    await shot('pass')
    await wait(() => handoff.secondLook.status().recorded)
    await wait(() => handoff.secondLook.status().persistent, null, 8300)
    const trace = await frames()
    console.log('Glass', trace)
    assert.ok(trace.moved && trace.frames >= 12 && trace.frames <= 60 && trace.legible > 0.47)
    assert.equal(trace.persistent, true)
    assert.equal(await p.evaluate(() => engine.caseGlass.state().age), -1)
    await button('#pause-button')
    await button('#case-link')
    await button('#last-look')
    await wait(() => handoff.secondLook.status().playback > 1.38)
    await button('#roll-check')
    await p.evaluate(() => {
      const range = document.getElementById('frame-check')
      range.value = 1680
      range.dispatchEvent(new Event('input'))
    })
    assert.ok(Math.abs((await frames()).playback - 1.68) < 0.003)
    await shot('review')
    await button('#check-detail')
    assert.equal((await frames()).scale, 2.5)
    await shot('detail')
    await button('#check-detail')
    assert.equal((await frames()).scale, 1)
    const bounds = await p.locator('#check-window').boundingBox()
    assert.ok(
      bounds && bounds.y > 0 && bounds.y + bounds.height < p.viewportSize().height && bounds.width > 265
    )
    await button('#next-check')
    assert.ok((await frames()).playback > 1.68)
    await button('#prev-check')
    assert.ok((await frames()).playback <= 1.68)
    await button('#close-check')
    await button('#close-guide')
    await button('#resume')
    await wait(() => info().mode === 'live')
  }
  await move(41.564, 19.925, 1.56, -0.372)
  await use('停止回流泵')
  await wait(() => estate.report().speed < 0.012)
  await shot('stop')
  const idle = await p.evaluate(() => estate.report())
  assert.ok(!idle.running && idle.steam > 0.98)
  if (!quiet) {
    await move(42.622, 14.717, 0, -0.219)
    await wait(() => residents.state().visible.includes(2), null, 9000)
    const first = await p.evaluate(() => estate.events.round.state())
    console.log('West pressure door', first.z.toFixed(2))
    await shot('main')
    await move(37.52, -2.21, -1.7, -0.02)
    const next = await p.evaluate(() => estate.events.round.state())
    assert.ok(next.elapsed > first.elapsed && next.arc !== first.arc)
  }
  await move(40.97, 17.73, Math.PI / 2, -0.21)
  await use('关闭蒸汽阀')
  await wait(() => estate.report().steam < 0.1)
  await move(47.16, -28.81, 0, -0.067)
  await use('升起卷帘门')
  await wait(() => estate.report().raised > 0.999)
  await move(47.16, -32.11, 0, -0.137)
  await use('接通照明')
  await wait(() => estate.report().power > 0.98)
  await use('切断照明')
  await wait(() => estate.report().battery > 0.94)
  await shot('reserve')
  await move(50.17, -32.117, 1.69, 0.169)
  await shot('bypass')
  const before = await p.evaluate(() => JSON.parse(localStorage.getItem('pool03.nightshift.2')))
  assert.deepEqual(before.plant, { pump: false, flame: true, steam: false, moved: !quiet })
  assert.ok(before.open && !before.power && before.stage === 0)
  assert.ok(before.meters.charge > 163)
  if (!quiet) assert.ok(before.meters.elapsed > 5)
  if (mobile) await button('#pause-button')
  else await p.keyboard.press('Escape')
  await wait(() => info().mode === 'paused')
  const suspended = await p.evaluate(() => estate.meters())
  console.log('Control state', before.plant)
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 })
  await ready()
  await wait(() => !handoff.secondLook.status().restoring)
  const after = await p.evaluate(() => estate.report())
  assert.ok(
    after.raised > 0.997 && !after.on && after.speed === 0 && after.steam === 0 && after.moved === !quiet
  )
  assert.ok(after.battery > 0.7 && after.charge > 140 && after.charge < 166)
  const meters = await p.evaluate(() => estate.meters())
  assert.deepEqual(meters, suspended)
  assert.equal((await frames()).recorded, !quiet)
  await enter()
  await move(41.564, 19.925, 1.56, -0.372)
  await use('启动回流泵')
  await wait(() => estate.report().speed > 0.96)
  assert.equal(await p.evaluate(() => estate.report().steam), 0)
  await p.evaluate(() => handoff.reset())
  await wait(() => estate.report().running && estate.report().steam > 0.95)
  const now = await p.evaluate(() => estate.report())
  assert.ok(!now.moved && now.raised === 0 && now.power === 0 && now.charge === 0 && now.battery === 0)
  assert.equal((await frames()).recorded, false)
  assert.equal(await p.evaluate(() => engine.renderer.getContext().getError()), 0)
  assert.deepEqual(errors, [])
  console.log('Shift, viewer, emergency lights and pump restore passed', mobile ? 'WebKit' : 'Chrome')
} catch (e) {
  console.log(
    'last state',
    await p
      .evaluate(() => [
        window.info?.().mode,
        window.info?.().pos,
        window.handoff?.report().prompt,
        window.handoff?.secondLook.status(),
        window.estate?.report(),
      ])
      .catch(() => null)
  )
  await shot('error').catch(() => {})
  throw e
} finally {
  await b.close()
}
