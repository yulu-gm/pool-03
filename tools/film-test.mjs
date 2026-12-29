// Optional tests for a generated /v5/ screening. Intercept only static
// media and the player. Nothing here needs GitHub, network or a server.
import { chromium, webkit } from 'playwright-core'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chapters } from './reel/route.mjs'

const folder = 'dist/v5/'
assert(existsSync(folder + 'index.html'), 'Use npm run film to build the full screening first.')
const origin = 'https://project.test'
const cuts = chapters()
const sizes = [320, 350, 390, 431, 607, 806, 816, 920, 942, 1070, 1230, 1500, 1860]
async function check(browser, { touch = false, blob = false, retry = false } = {}) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1376, height: 877 }
  const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 })
  const errors = [],
    media = []
  const click = (s) => (touch ? page.locator(s).tap() : page.locator(s).click())
  page.on('pageerror', (e) => errors.push(e.message))
  if (blob)
    await page.addInitScript(() => {
      for (const key of ['MediaSource', 'ManagedMediaSource'])
        Object.defineProperty(window, key, { value: undefined })
    })
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.origin !== origin) return route.abort()
    if (u.pathname === '/v5/') return route.fulfill({ path: folder + 'index.html' })
    if (!/^\/v5\/[0-9a-f]{16}\.(webp|mp4)$/.test(u.pathname)) return route.fulfill({ status: 404 })
    const file = u.pathname.slice(4)
    if (file.endsWith('.mp4')) {
      media.push(file)
      if (retry && media.length === 1) return route.fulfill({ status: 503 })
    }
    return route.fulfill({ path: folder + file })
  })
  await page.goto(origin + '/v5/')
  await page.locator('ol button').first().waitFor()
  assert.deepEqual(
    await page.locator('ol a').evaluateAll((nodes) => nodes.map((a) => a.href)),
    cuts.map(([, , scene]) => origin + '/' + (scene ? '?scene=' + scene + '&view=tape' : ''))
  )
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 800 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      'overflow ' + width
    )
  }
  await page.setViewportSize(viewport)
  assert.equal(media.length, 0)
  const seekTo = (i) => click('ol li:nth-child(' + (i + 1) + ') button')
  const played = async (at) => {
    await page.waitForFunction(
      () => document.querySelector('#veil').hidden || document.querySelector('#status').textContent
    )
    if (
      await page
        .locator('#status')
        .textContent()
        .then((s) => s.includes('继续播放'))
    )
      await click('#play')
    await page.waitForFunction((t) => {
      const v = document.querySelector('video')
      return v.currentTime >= t && v.currentTime < t + 3 && !v.paused && !v.seeking && v.readyState >= 2
    }, at)
  }
  await seekTo(6)
  if (retry) {
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('重试'))
    await click('#play')
  }
  await played(cuts[6][0])
  const [w, h, d, first] = await page.evaluate(() => {
    const v = document.querySelector('video')
    return [v.videoWidth, v.videoHeight, v.duration, segments[progressive ? 6 : 0].url]
  })
  assert.deepEqual([w, h], [960, 720])
  assert.ok(Math.abs(d - 60) < 0.23)
  assert.equal(media[retry ? 1 : 0], first)
  await seekTo(4)
  await played(cuts[4][0])
  await page.locator('#seek').scrollIntoViewIfNeeded()
  const r = await page.locator('#seek').boundingBox()
  await page.mouse.click(r.x + 0.97 * r.width, r.y + 0.45 * r.height)
  await page.waitForFunction(
    () => document.querySelector('video').currentTime > 55 && !document.querySelector('video').seeking
  )
  await page.evaluate(() => document.querySelector('video').pause())
  await seekTo(2)
  await played(cuts[2][0])
  await seekTo(0)
  await played(0)
  assert.deepEqual(errors, [])
  assert.ok(media.length >= 3 && media.length <= 30)
  await page.close()
  console.log(
    'Chapter links, cold start, seek, resume and layout passed',
    touch ? 'WebKit touch' : blob ? 'Chrome Blob' : 'Chrome MSE',
    retry ? 'with a dropped first request' : ''
  )
}
const chrome = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
try {
  await check(chrome)
  await check(chrome, { blob: true })
} finally {
  await chrome.close()
}
const web = await webkit.launch()
try {
  await check(web, { touch: true, retry: true })
} finally {
  await web.close()
}
