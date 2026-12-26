import { webkit, firefox } from 'playwright-core'
import { mkdirSync } from 'node:fs'
mkdirSync('checks', { recursive: true })
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const kind = process.argv[2] || 'webkit'
const b = await { webkit, firefox }[kind].launch({ headless: true })
try {
  const page = await b.newPage({
    viewport: { width: 1336, height: 775 },
    acceptDownloads: true,
    offline: true,
  })
  const errors = []
  page.on('console', m => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 690))
  })
  page.on('pageerror', e => {
    console.log('error', e.message.slice(0, 740))
    errors.push(e.message)
  })
  await page.goto(pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa')
  await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 18000 })
  const info = () => page.evaluate(() => window.info())
  assert.equal(await page.locator('#picture').inputValue(), 'tape')
  assert.equal(await page.locator('#steady').inputValue(), '2')
  assert.equal(await page.locator('#view').evaluate(c => c.width * 3 === c.height * 4), true)
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'checks/' + kind + '-start.png' })
  await page.locator('#start').click()
  await page.waitForTimeout(400)
  await page.keyboard.down('w')
  await page.waitForTimeout(3250)
  await page.keyboard.up('w')
  await page.waitForTimeout(330)
  await page.screenshot({ path: 'checks/' + kind + '-pool.png' })
  let data = await info()
  console.log('live', data)
  assert.ok(data.pos.travel > 1 && data.sound.ready)
  await page.keyboard.press('Escape')
  if ((await info()).mode === 'live') await page.evaluate(() => document.exitPointerLock())
  await page.locator('#panel').waitFor({ timeout: 3000 })
  await page.locator('#jump').selectOption('6')
  await page.waitForTimeout(420)
  await page.screenshot({ path: 'checks/' + kind + '-flood.png' })
  assert.equal((await info()).pos.zone, '浸水办公区')
  if (await page.locator('#record').evaluate(b => !b.hidden)) {
    await page.keyboard.press('r')
    await page.waitForTimeout(1500)
    console.log('video', (await info()).recording)
    const d = page.waitForEvent('download', { timeout: 4900 })
    await page.keyboard.press('r')
    const clip = await d
    await clip.saveAs('checks/' + kind + '.' + clip.suggestedFilename().split('.').at(-1))
  }
  // WebKit regression test. The paint between the numeral and the arch must
  // remain transparent even when the label uses a different mip level.
  await page.setViewportSize({ width: 1336, height: 775 })
  const darkCells = await page.evaluate(() => {
    const view = [-1.1342, 0.91273, 5.270978, -0.18872, -0.12618, -0.005698, 66, 1, 0]
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 190
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const engine = window.engine
    // Maintain the projection of the original 1336 x 775 reproduction.
    const mode = document.querySelector('#picture')
    mode.value = 'dv'
    mode.dispatchEvent(new Event('change'))
    engine.setQuality(2, 1)
    window.walker.moveTo(-1.135, 5.27, -0.192, -0.129)
    let worst = 0
    for (let i = 0; i < 12; i++) {
      window.shotFrame(view, 3 + i / 60, i ? 1 / 60 : 10)
      context.drawImage(engine.renderer.domElement, 0, 0, 320, 190)
      const pixels = context.getImageData(140, 43, 42, 34).data
      let dark = 0
      for (let j = 1; j < pixels.length; j += 4) if (pixels[j] < 63) dark++
      worst = Math.max(worst, dark)
    }
    return worst
  })
  console.log('Dark texels at the 03 marker', darkCells)
  assert.ok(darkCells < 42)
  assert.equal(errors.length, 0)
} finally {
  await b.close()
}
