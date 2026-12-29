// Exercise both sides of the shutter, lighting and the CRT with genuine captured frames.
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const dir = process.env.BUCKET || 'checks/archive'
mkdirSync(dir, { recursive: true })
const mobile = process.argv.includes('--mobile')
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
  const p = await browser.newPage({
    viewport: mobile ? { width: 412, height: 885 } : { width: 920, height: 690 },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
  })
  const errors = []
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 660))
  })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 660)))
  const shot = (key) => p.screenshot({ path: dir + '/' + key + '.jpg', quality: 94 })
  const key = (s) => p.keyboard.press(s)
  const check = async (f) => await p.waitForFunction(f, null, { timeout: 22000 })
  const use = async (label) => {
    await p.waitForFunction(
      (txt) =>
        document.querySelector('#interaction').textContent === txt && !document.querySelector('#use').hidden,
      label,
      { timeout: 9200 }
    )
    if (mobile) await p.locator('#use').tap()
    else await key('x')
  }
  const move = async (x, z, yaw, pitch = 0) =>
    p.evaluate(
      (v) => {
        walker.moveTo(...v)
        estate.reset()
        residents.reset()
      },
      [x, z, yaw, pitch]
    )
  const log = async () =>
    console.log(
      await p.evaluate(() => [
        info().mode,
        info().pos.zone,
        info().pos.x.toFixed(2),
        info().pos.z.toFixed(2),
        estate.report().phase,
        estate.report().action,
      ])
    )
  await p.goto(url, { waitUntil: 'networkidle' })
  await check(() => window.info && info().count > 2)
  if (mobile) await p.locator('#start').tap()
  else await key('w')
  await check(() => info().mode === 'live' && info().sound.ready)

  const screen = () =>
    p.evaluate(() => {
      const img = engine.objects.reader.screen.material.uniforms.tape.value.image
      const g = img.getContext('2d')
      const a = g.getImageData(70, 70, 404, 260).data
      const v = []
      for (let i = 1; i < a.length; i += 436) v.push(a[i])
      return { sample: v, range: Math.max(...v) - Math.min(...v) }
    })
  const travel = async (button, condition) => {
    await p.keyboard.down(button)
    await check(condition)
    await p.keyboard.up(button)
  }
  assert.deepEqual(await p.evaluate(() => estate.report().reader), {
    current: -1,
    count: 0,
    ready: true,
    camcorder: false,
  })
  await move(47.16, -28.14, 0)
  await p.keyboard.down('w')
  await check(() => info().pos.z < -29.62)
  await p.waitForTimeout(440)
  await p.keyboard.up('w')
  const stop = await p.evaluate(() => info().pos.z)
  assert.ok(stop > -29.89 && stop < -29.62, 'Shutter collision ' + stop)
  await move(47.16, -28.83, 0)
  await shot('gate')
  await use('升起卷帘门')
  await check(() => estate.report().raised > 0.31)
  await shot('rising')
  await check(() => estate.report().raised === 1)
  await travel('w', () => info().pos.z < -31.48)
  await check(() => info().pos.zone === '停电通道')
  await log()
  await p.waitForTimeout(670)
  await shot('dark')
  await use('接通照明')
  await check(() => estate.report().power > 0.99)
  await shot('light')
  await use('切断照明')
  await check(() => estate.report().power < 0.01)
  await use('接通照明')
  await check(() => estate.report().power > 0.99)
  await move(39.55, -31.68, -1.58, -0.14)
  await p.waitForTimeout(460)
  await shot('lane')
  await move(47.14, -35.61, 0)
  await travel('w', () => info().pos.z < -38.3)
  await check(() => info().pos.zone === '录像资料室')
  await log()
  await p.waitForTimeout(710)
  await shot('library')
  const desk = () => move(47.06, -50.51, 0.006, -0.064)
  await desk()
  await use('播放录像带')
  await check(() => estate.report().action === '切换至 07 号监控')
  await shot('lead')
  const lead = await screen()
  assert.ok(lead.range > 48, 'Missing cover image')
  await use('切换至 07 号监控')
  await check(() => engine.monitor.state().frames > 10 && engine.monitor.state().active)
  await shot('monitor')
  await check(() => engine.monitor.state().guest)
  assert.deepEqual(await p.evaluate(() => residents.state().figures), [])
  await p.keyboard.down('c')
  await p.waitForTimeout(870)
  await shot('crouch')
  await p.keyboard.up('c')
  await p.waitForTimeout(1550)
  await shot('visitor')
  await key('Escape')
  await p.locator('#residents').selectOption('0')
  await p.locator('#resume').click()
  await check(() => info().mode === 'live' && !engine.monitor.state().guest)
  await shot('empty')
  await use('重播 03 号池')
  await check(() => estate.report().reader.current === 0)
  await key('Escape')
  await p.locator('#residents').selectOption('1')
  await p.locator('#resume').click()
  await check(() => info().mode === 'live')
  assert.equal(await p.evaluate(() => notebook.report().secret), false)
  await move(25.19, 35.61, 1.458, -0.082)
  await use('按响前台铃')
  await check(() => !!notebook.report().frames[3])
  assert.equal(await p.evaluate(() => estate.report().reader.count), 1)
  await desk()
  await use('下一张记录')
  await check(() => estate.report().action === '切换至 07 号监控')
  assert.equal(await p.evaluate(() => estate.report().reader.current), 4)
  const saved = await screen()
  assert.ok(saved.range > 30)
  assert.notDeepEqual(saved.sample, lead.sample)
  await shot('index')
  await use('切换至 07 号监控')
  await check(() => estate.report().reader.current === 7)
  await use('倒带至片头')
  await check(() => estate.report().reader.current === 0)
  assert.deepEqual((await screen()).sample, lead.sample)
  await p.reload({ waitUntil: 'networkidle' })
  await check(() => window.info && info().count > 2)
  if (mobile) await p.locator('#start').tap()
  else await key('w')
  await check(() => info().mode === 'live' && info().sound.ready)
  assert.deepEqual(await p.evaluate(() => estate.report().reader), {
    current: -1,
    count: 1,
    ready: true,
    camcorder: false,
  })
  // A visitor who has not yet picked up the tape can still leave the
  // shutter up. Reload now restores the plant independently of the story.
  assert.equal(await p.evaluate(() => estate.report().raised), 1)
  assert.equal(await p.evaluate(() => estate.report().on), true)
  await move(47.16, -31.56, Math.PI)
  // Recreate the state of an old save made on the inside of a shut
  // gate. Exercise its exit control as well as the normal approach.
  await p.evaluate(() => estate.recover(false, true))
  await check(() => estate.report().raised === 0)
  await use('升起卷帘门')
  await check(() => estate.report().raised === 1)
  await travel('w', () => info().pos.z > -29.46)
  assert.equal(await p.evaluate(() => notebook.report().secret), false)
  await desk()
  await use('播放录像带')
  await use('下一张记录')
  await check(() => estate.report().action === '切换至 07 号监控')
  assert.deepEqual((await screen()).sample, saved.sample)
  await key('i')
  p.once('dialog', (dialog) => dialog.accept())
  await p.locator('#erase').click()
  await check(() => estate.report().reader.current === -1 && estate.report().reader.count === 0)
  assert.deepEqual(errors, [])
  console.log(
    'Shutter, lights, playback, feed, quiet mode, persistence, rewind and erase passed',
    mobile ? 'touch' : 'keyboard'
  )
} finally {
  await browser.close()
}
