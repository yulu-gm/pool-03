import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
mkdirSync('checks', { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--mute-audio',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  })
  const diagnostics = []
  page.on('pageerror', e => diagnostics.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error') diagnostics.push(m.text())
  })
  const screenshot = async n => page.screenshot({ path: 'checks/' + n + '.png' })
  const wait = t => page.waitForTimeout(t)
  const info = () => page.evaluate(() => window.info())
  await page.goto(process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa', {
    waitUntil: 'networkidle',
  })
  await page.waitForFunction(() => window.info?.().count > 2, undefined, { timeout: 10000 })
  await wait(480)
  assert.equal(await page.locator('#steady').inputValue(), '2')
  assert.equal(await page.locator('#picture').inputValue(), 'tape')
  await screenshot('m_intro')
  await page.touchscreen.tap(180, 368)
  await wait(550)
  console.log('tap started', (await info()).mode)
  const client = await page.context().newCDPSession(page)
  const fingers = async (type, touchPoints) =>
    await client.send('Input.dispatchTouchEvent', { type, touchPoints })
  await fingers('touchStart', [{ id: 1, x: 83, y: 530 }])
  await fingers('touchMove', [{ id: 1, x: 83, y: 481 }])
  await wait(590)
  await screenshot('m_walk')
  await fingers('touchStart', [
    { id: 1, x: 83, y: 481 },
    { id: 2, x: 326, y: 506 },
  ])
  await fingers('touchMove', [
    { id: 1, x: 83, y: 481 },
    { id: 2, x: 252, y: 467 },
  ])
  await wait(520)
  await fingers('touchEnd', [])
  await wait(190)
  const v = await info()
  console.log('touch', v.pose, v.pos, v.sound)
  assert.ok(v.pos.travel > 1 && Math.abs(v.pose.yaw + 0.192) > 0.21)
  await page.locator('#light-button').tap()
  await page.locator('#zoom-button').tap()
  await wait(420)
  assert.ok((await info()).pose.fov < 47)
  await screenshot('m_zoom')
  await page.locator('#pause-button').tap()
  await wait(350)
  assert.equal((await info()).mode, 'paused')
  await screenshot('m_pause')
  await page.setViewportSize({ width: 844, height: 390 })
  await wait(350)
  await screenshot('m_sidepause')
  await page.locator('#resume').tap()
  await wait(240)
  await page.locator('#zoom-button').tap()
  await page.locator('#light-button').tap()
  await wait(300)
  await screenshot('m_side')
  const posBefore = await info()
  await fingers('touchStart', [
    { id: 1, x: 91, y: 245 },
    { id: 2, x: 719, y: 159 },
  ])
  await fingers('touchMove', [
    { id: 1, x: 91, y: 198 },
    { id: 2, x: 650, y: 160 },
  ])
  await wait(500)
  await fingers('touchEnd', [])
  await wait(120)
  const posAfter = await info()
  assert.ok(posAfter.pos.travel - posBefore.pos.travel > 0.25, 'Movement in 4:3 margin')
  assert.ok(Math.abs(posAfter.pos.yaw - posBefore.pos.yaw) > 0.13, 'Turn in 4:3 margin')
  await page.locator('#pause-button').tap()
  await wait(220)
  await page.locator('#jump').selectOption('6')
  await wait(720)
  await screenshot('m_flood')
  console.log('resumed', (await info()).pos)
  console.log(diagnostics)
  assert.equal(diagnostics.length, 0)
} finally {
  await b.close()
}
