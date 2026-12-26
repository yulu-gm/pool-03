import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
mkdirSync('checks', { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--mute-audio',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    '--enable-webgl',
  ],
})
try {
  const page = await b.newPage({
    viewport: { width: 1920, height: 1080 },
    offline: true,
    acceptDownloads: true,
  })
  let log = []
  page.on('request', r => {
    if (r.url().startsWith('http')) log.push(r.url().slice(0, 130))
  })
  page.on('console', m => {
    if (['warning', 'error'].includes(m.type())) log.push(m.text().slice(0, 440))
  })
  page.on('pageerror', e => log.push(e.message))
  const url = pathToFileURL(resolve(process.argv[2] || 'dist/POOL-03.html')).href
  await page.goto(url)
  await page.locator('body[data-mode="intro"]').waitFor({ timeout: 15000 })
  await page.waitForTimeout(640)
  assert.equal(await page.locator('#picture').inputValue(), 'tape')
  assert.equal(await page.locator('#steady').inputValue(), '2')
  assert.deepEqual(await page.locator('#view').evaluate(c => [c.width, c.height]), [1440, 1080])
  await page.screenshot({ path: 'checks/finalintro.png' })
  await page.locator('#start').click()
  await page.keyboard.down('w')
  await page.waitForTimeout(3750)
  await page.keyboard.up('w')
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'checks/finalwait.png' })
  assert.equal(await page.locator('body').getAttribute('data-mode'), 'live')
  await page.keyboard.press('Escape')
  await page.locator('#panel').waitFor({ timeout: 2000 })
  await page.selectOption('#steady', '1')
  await page.selectOption('#detail', '0')
  await page.locator('#overlay').uncheck()
  await page.selectOption('#jump', '4')
  await page.waitForTimeout(1440)
  await page.screenshot({ path: 'checks/finalsteady.png' })
  await page.keyboard.press('r')
  await page.waitForTimeout(1600)
  await page.keyboard.down('w')
  await page.waitForTimeout(1050)
  await page.keyboard.up('w')
  let d = page.waitForEvent('download', { timeout: 6500 })
  await page.keyboard.press('r')
  const video = await d
  await video.saveAs('checks/networkless.' + video.suggestedFilename().split('.').at(-1))
  await page.keyboard.press('Escape')
  await page.locator('#panel').waitFor({ timeout: 2000 })
  assert.equal(await page.locator('#area').textContent(), '办公区')
  await page.selectOption('#detail', '2')
  await page.locator('#resume').click()
  await page.waitForTimeout(940)
  await page.keyboard.press('Home')
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'checks/finalhome.png' })
  console.log(
    await page.evaluate(() => ({
      scene: document.title,
      active: document.body.dataset.mode,
      fullscreen: !!document.fullscreenElement,
      webgl2: !!document.querySelector('canvas').getContext('webgl2'),
      width: document.querySelector('canvas').width,
      counter: document.getElementById('counter').textContent,
    }))
  )
  console.log('external requests / errors', log)
  assert.equal(log.length, 0)
} finally {
  await b.close()
}
