import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const dir = 'checks/camera'
mkdirSync(dir, { recursive: true })
const url = pathToFileURL(resolve(process.argv[2] || 'dist/POOL-03.html')).href + '?qa'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--mute-audio',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
})
const errors = []
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    acceptDownloads: true,
    offline: true,
  })
  p.setDefaultTimeout(15000)
  p.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 730))
  })
  p.on('pageerror', e => errors.push(e.message))
  p.on('request', r => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  const snap = name => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 96 })
  const wait = ms => p.waitForTimeout(ms)
  const info = () => p.evaluate(() => window.info())
  const menu = async () => {
    await p.keyboard.press('Escape')
    if ((await info()).mode === 'live') await p.evaluate(() => document.exitPointerLock())
    await p.locator('#panel').waitFor()
    await wait(280)
  }
  const resume = async () => {
    await p.locator('#resume').click()
    await p.waitForFunction(() => info().mode === 'live' && info().sound.ready)
    await wait(510)
  }
  const quality = async (name, expected, scale) => {
    const stats = await p.evaluate(() => {
      const { engine, walker } = window
      const c = engine.renderer.domElement
      const r = c.getBoundingClientRect()
      const read = document.createElement('canvas')
      read.width = 64
      read.height = 48
      const cx = read.getContext('2d')
      engine.draw(57, 0, walker.position().wet, 0, walker.operator())
      cx.drawImage(c, 0, 0, 64, 48)
      const values = cx.getImageData(0, 0, 64, 48).data.filter((_, i) => i % 4 === 1)
      return {
        css: [r.width, r.height],
        px: [c.width, c.height],
        offset: [r.left, r.top],
        mean: values.reduce((s, x) => s + x, 0) / values.length,
        range: Math.max(...values) - Math.min(...values),
        valid: Object.values(info().pose).every(Number.isFinite),
      }
    })
    console.log(name, stats)
    assert.ok(
      stats.valid && stats.mean > 33 && stats.mean < 244 && stats.range > 67,
      'Blank or invalid view'
    )
    assert.equal(stats.px[0], expected)
    assert.ok(Math.abs(stats.css[0] / stats.css[1] - scale) < 0.002)
  }
  await p.goto(url)
  await p.waitForFunction(() => window.info?.().count > 3)
  const expectDefault = async () => {
    const state = await p.evaluate(() => [
      document.body.dataset.picture,
      document.querySelector('#picture').value,
      document.querySelector('#steady').value,
    ])
    assert.deepEqual(state, ['tape', 'tape', '2'])
  }
  await expectDefault()
  await quality('intro', 960, 4 / 3)
  await p.locator('#start').click()
  await p.waitForFunction(() => info().mode === 'live' && info().sound.ready)
  await expectDefault()
  await quality('tape', 960, 4 / 3)
  await p.keyboard.press('v')
  assert.equal(await p.inputValue('#steady'), '1')
  await p.keyboard.press('v')
  await expectDefault()
  await menu()
  await snap('options')
  // Read three poses with the same clock. This verifies the default rig,
  // independently of the menu labels and of the display refresh rate.
  const amplitude = await p.evaluate(() => {
    const el = document.querySelector('#steady')
    const roll = () => [0.05, 0.55, 1.55].map(t => walker.pose(4 / 3, t).roll)
    const subtle = roll()
    const choose = value => {
      el.value = value
      el.dispatchEvent(new Event('input'))
      return roll()
    }
    const full = choose('0'),
      stable = choose('1'),
      again = choose('2')
    return { subtle, full, stable, again }
  })
  assert.deepEqual(amplitude.subtle, amplitude.again)
  assert.ok(amplitude.full.some(x => Math.abs(x) > 0.0001))
  assert.ok(amplitude.stable.every(x => x === 0))
  assert.ok(amplitude.subtle.every((x, i) => Math.abs(x - 0.45 * amplitude.full[i]) < 1e-8))
  await resume()
  await expectDefault()
  await snap('tape')
  await p.keyboard.down('z')
  await p.waitForFunction(() => Math.abs(info().sound.motorSpeed) > 0.05)
  await wait(132)
  await snap('zoom')
  await wait(670)
  assert.ok((await info()).pose.fov < 40)
  assert.equal((await info()).sound.motorSpeed, 0)
  await p.keyboard.up('z')
  await wait(850)
  assert.ok((await info()).pose.fov > 65)
  const pg = p.waitForEvent('download')
  await p.keyboard.press('p')
  const image = await pg
  await image.saveAs(dir + '/tape.png')
  const buf = readFileSync(dir + '/tape.png')
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [960, 720])
  await p.keyboard.press('r')
  await p.waitForFunction(() => info().recording)
  await p.keyboard.down('w')
  await wait(1750)
  await p.keyboard.up('w')
  await p.keyboard.down('z')
  await wait(740)
  await p.keyboard.up('z')
  await wait(1020)
  const done = p.waitForEvent('download')
  await p.keyboard.press('r')
  const clip = await done
  const file = dir + '/tape.' + clip.suggestedFilename().split('.').at(-1)
  await clip.saveAs(file)
  assert.ok(readFileSync(file).length > 32000)
  await menu()
  await p.selectOption('#picture', 'dv')
  await p.selectOption('#steady', '0')
  await resume()
  await quality('dv', 1280, 16 / 9)
  await p.keyboard.press('v')
  await p.keyboard.press('v')
  assert.equal(await p.inputValue('#steady'), '0')
  await menu()
  await p.selectOption('#picture', 'clean')
  await p.selectOption('#steady', '1')
  await resume()
  await quality('clean', 1280, 16 / 9)
  await snap('clean')
  assert.ok((await info()).pose.roll === 0)
  await p.keyboard.press('v')
  await wait(200)
  assert.ok(Math.abs((await info()).pose.roll) > 0)
  await p.keyboard.press('v')
  await menu()
  await p.selectOption('#picture', 'tape')
  await p.setViewportSize({ width: 390, height: 844 })
  await wait(240)
  await resume()
  await quality('portrait', 392, 4 / 3)
  await snap('portrait')
  await menu()
  await p.setViewportSize({ width: 1024, height: 760 })
  await p.selectOption('#picture', 'dv')
  await resume()
  await quality('restored', 1024, 1024 / 760)
  await p.reload()
  await p.waitForFunction(() => window.info?.().count > 3)
  await expectDefault()
  await quality('after reload', 1016, 4 / 3)
  console.log('Offline recording', file, 'diagnostics', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
