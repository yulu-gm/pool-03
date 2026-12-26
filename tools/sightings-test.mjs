// Exercise the real camera, prompts, sighting timers, local storage, map and printout.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const dir = process.env.BUCKET || 'checks/sightings'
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
const errors = []
try {
  const p = await browser.newPage({ viewport: { width: 992, height: 744 }, acceptDownloads: true })
  p.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 320))
  })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 320)))
  const shot = (key) => p.screenshot({ path: dir + '/' + key + '.jpg', quality: 96 })
  const key = (s) => p.keyboard.press(s)
  const check = async (f, arg = null, timeout = 19000) => {
    try {
      await p.waitForFunction(f, arg, { timeout })
    } catch (err) {
      console.log(
        'State on timeout',
        errors,
        await p.evaluate(() => [
          document.body.dataset.mode,
          window.info?.().pos,
          window.residents?.state(),
          document.querySelector('#jump').value,
        ])
      )
      await shot('timeout')
      throw err
    }
  }
  const move = async (x, z, yaw, pitch = 0) => {
    await p.evaluate(
      (v) => {
        walker.moveTo(...v)
        estate.reset()
        residents.reset()
        engine.clearWaves()
      },
      [x, z, yaw, pitch]
    )
    await check(() => residents.state().region.length > 0 || info().pos.zone === '录像资料室')
  }
  const waitIndex = async (i) => {
    try {
      await check((k) => !!notebook.report().frames[k], i, 19500)
    } catch (e) {
      console.log(await p.evaluate(() => [info().pose, residents.state(), notebook.report()]))
      await shot('failed-' + i)
      throw e
    }
    await shot('shot-' + i)
    console.log(
      'Real exposure',
      i + 1,
      await p.evaluate(() => [residents.state().region, notebook.report().count])
    )
  }
  const download = async (id, k) => {
    const [d] = await Promise.all([p.waitForEvent('download'), p.locator(id).click()])
    const dest = dir + '/' + k + '.jpg'
    await d.saveAs(dest)
    assert.ok(statSync(dest).size > 6000)
  }
  await p.goto(url, { waitUntil: 'networkidle' })
  await check(() => window.info && info().count > 2)
  assert.equal(await p.locator('#jump option[value="13"]').count(), 0)
  assert.equal(await p.locator('#residents').inputValue(), '1')
  await key('w')
  await check(() => info().mode === 'live' && info().sound.ready)
  const shots = [
    [26.92, 11.74, -0.028, -0.06],
    [34.43, -0.13, -0.658, -0.092],
    [41.52, 17.47, 1.453, -0.213, '关闭蒸汽阀', -0.39, -0.36],
    [25.19, 35.61, 1.458, -0.082, '按响前台铃'],
    [-0.39, 35.515, 2.294, -0.186, '吹灭蜡烛', 3.085, -0.01],
    [-4.8, -13.46, -0.132, -0.07],
  ]
  for (const [i, [x, z, yaw, pitch, act, nyaw, npitch]] of shots.entries()) {
    await move(x, z, yaw, pitch)
    if (act) {
      await check((label) => estate.report().action === label, act)
      await key('x')
      await p.waitForTimeout(360)
      if (nyaw !== undefined)
        await p.evaluate((v) => walker.look(...v), [(yaw - nyaw) / 0.00204, (pitch - npitch) / 0.00204])
    }
    await waitIndex(i)
  }
  const report = await p.evaluate(() => notebook.report())
  assert.equal(report.count, 6)
  await key('i')
  await check(
    () => document.querySelector('#journal').open && document.querySelectorAll('.exposed img').length === 6
  )
  const data = await p.evaluate(async () => {
    const photos = Array.from(document.querySelectorAll('.exposed img'))
    return Promise.all(
      photos.map(async (img) => {
        await img.decode()
        const c = document.createElement('canvas')
        c.width = 80
        c.height = 60
        const g = c.getContext('2d')
        g.drawImage(img, 0, 0, 80, 60)
        const a = g.getImageData(0, 0, 80, 60).data.filter((_, i) => i % 4 === 1)
        return [img.naturalWidth, img.naturalHeight, Math.max(...a) - Math.min(...a)]
      })
    )
  })
  for (const [w, h, range] of data)
    assert.ok(w === 544 && h === 408 && range > 30, 'Empty exposure ' + [w, h, range])
  await shot('all')
  await download('#sheet', 'contact')
  await p.locator('#slots .thumbnail').first().click()
  await download('#save-index', 'frame')
  await key('Escape')
  await p.locator('#tape').waitFor({ state: 'visible' })
  await p.reload({ waitUntil: 'networkidle' })
  await check(() => window.info && info().count > 2)
  assert.deepEqual(await p.evaluate(() => notebook.report()), report)
  await key('w')
  await check(() => info().mode === 'live')
  await move(47.06, -50.51, 0.006, -0.064)
  const samples = new Set()
  for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 0]) {
    await check(() => estate.report().action.length > 0)
    await key('x')
    await check((k) => estate.report().reader.current === k && estate.report().action.length > 0, n)
    const bit = await p.evaluate(() => {
      const img = engine.objects.reader.screen.material.uniforms.tape.value.image
      return img.getContext('2d').getImageData(270, 130, 18, 13).data.join(',')
    })
    if (n === 7) assert.ok(await p.evaluate(() => engine.monitor.state().frames > 0))
    else samples.add(bit)
    await shot('replay-' + n)
  }
  assert.equal(samples.size, 7)
  console.log('Cover, six distinct CRT frames, live security feed and rewind passed')
  await key('Tab')
  await p.locator('#blueprint').waitFor({ state: 'visible' })
  await shot('map')
  const b = await p.locator('#blueprint').boundingBox()
  await p.mouse.click(b.x + (b.width * (146 + 15.38 * 12)) / 918, b.y + (b.height * (697 + 35.3 * 12)) / 1260)
  await check(
    () => info().mode === 'live' && info().pos.zone === '188 中庭' && residents.state().region === 'court'
  )
  await p.waitForTimeout(4120)
  await shot('court')
  await key('Escape')
  await p.locator('#residents').selectOption('0')
  await p.locator('#jump').selectOption('15')
  await check(() => info().mode === 'live' && info().pos.zone === '循环楼梯')
  assert.equal(await p.evaluate(() => residents.state().mode), 0)
  await shot('stairs')
  await key('Escape')
  await p.locator('#jump').selectOption('4')
  await check(() => info().mode === 'live' && info().pos.zone === '办公区')
  await p.waitForTimeout(4570)
  assert.deepEqual(await p.evaluate(() => residents.state().figures), [])
  await key('Escape')
  await p.locator('#residents').selectOption('2')
  await p.locator('#resume').click()
  await check(() => residents.state().visible.includes(0))
  await key('i')
  p.once('dialog', (dialog) => dialog.accept())
  await p.locator('#erase').click()
  await check(() => notebook.report().count === 0 && document.querySelector('#sheet').hidden)
  assert.deepEqual(errors, [])
  console.log('Six stored photos, contact sheet, reload, map, quiet and active modes passed')
} finally {
  await browser.close()
}
