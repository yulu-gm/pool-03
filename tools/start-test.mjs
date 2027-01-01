// Keep one remote audio file pending and leave every other file immediately
// available. A delayed sound must never defer or reverse the record controls.
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync, statSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
const out = process.env.BUCKET || 'checks/start'
mkdirSync(out, { recursive: true })
const path = process.env.HTML || 'dist/POOL-03.html'
const base = 'http://localhost:4302'
const hash = (b) => createHash('sha256').update(b).digest('hex')
const sea = hash(readFileSync('assets/sea.mp3'))
const transient = hash(readFileSync('assets/servo.mp3'))
const early = ['pool', 'steps', 'droplets', 'servo'].map((name) =>
  hash(readFileSync('assets/' + name + '.mp3'))
)
const light = readFileSync('assets/guest-light.webp')
const data = new Map()
const surfaces = [
  'dirty_carpet',
  'painted_plaster_wall',
  'worn_tile_floor',
  'worn_tile_floor_normal',
  'interior_tiles_rough',
  'walnut_veneer_02',
  'metal_plate_02',
  'craft',
]
const files = new Map(),
  requests = new Set()
let site = readFileSync(path, 'utf8')
  .replace(/data:audio\/(?:mpeg|mp3);base64,([A-Za-z0-9+/=]+)/g, (_, v) => {
    const b = Buffer.from(v, 'base64'),
      key = hash(b)
    data.set(key, b)
    return base + '/' + key
  })
  .replace('data:image/webp;base64,' + light.toString('base64'), base + '/light.webp')
for (const name of surfaces) {
  const f = name + '.webp',
    b = readFileSync('assets/' + f)
  files.set(f, b)
  site = site.replace('data:image/webp;base64,' + b.toString('base64'), base + '/' + f)
  assert.ok(site.includes('/' + f))
}
assert.ok(data.has(sea) && data.has(transient) && site.includes('/light.webp'))
const b = await chromium.launch({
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
let release, power
const gate = new Promise((r) => {
    release = r
  }),
  images = new Promise((r) => {
    power = r
  })
try {
  const p = await b.newPage({ viewport: { width: 960, height: 720 }, acceptDownloads: true })
  const audioRequests = []
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 137)))
  let waiting = false,
    attempt = 0,
    transport = 0,
    outage = false,
    oneMissing = false
  await p.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.origin !== base) return route.abort()
    if (u.pathname === '/')
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: site })
    const k = u.pathname.slice(1)
    if (k === 'light.webp') {
      if (++attempt === 1 || outage) return route.fulfill({ status: 503 })
      await images
      return route.fulfill({ status: 200, contentType: 'image/webp', body: light })
    }
    if (files.has(k)) {
      const attempt = Number(u.searchParams.get('retry') || 0)
      if (!outage && !oneMissing) {
        requests.add(k + ':' + attempt)
        // Reproduce a cached, successful HTTP response containing truncated WebP.
        if (attempt < 2)
          return route.fulfill({
            status: 200,
            headers: { 'Cache-Control': 'public, max-age=7200' },
            contentType: 'image/webp',
            body: files.get(k).subarray(0, 34),
          })
        await gate
      }
      return route.fulfill({ status: 200, contentType: 'image/webp', body: files.get(k) })
    }
    if (data.has(k)) audioRequests.push(k)
    if (k === transient && ++transport === 1) return route.fulfill({ status: 503 })
    if (!data.has(k)) return route.fulfill({ status: 404 })
    if (k === sea && oneMissing) return route.fulfill({ status: 404 })
    if (k === sea) {
      waiting = true
      await gate
    }
    return route.fulfill({ status: 200, contentType: 'audio/mpeg', body: data.get(k) })
  })
  const key = (k) => p.keyboard.press(k)
  const status = () =>
    p.evaluate(() => [info().mode, info().recording, info().sound.ready, info().sound.state])
  const download = async (name) => {
    const promise = p.waitForEvent('download', { timeout: 8500 })
    await key('r')
    const file = await promise
    const dest = out + '/' + name + '.' + file.suggestedFilename().split('.').at(-1)
    await file.saveAs(dest)
    assert.ok(statSync(dest).size > 28000)
  }
  await p.goto(base + '/?qa', { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => document.querySelector('#load-count').textContent === '13 / 14')
  await p.waitForTimeout(350)
  assert.equal(await p.locator('body').getAttribute('data-mode'), 'loading')
  assert.equal(await p.locator('#boot img').evaluate((e) => e.naturalWidth), 768)
  await p.screenshot({ path: out + '/progress.jpg', quality: 94 })
  await p.setViewportSize({ width: 390, height: 821 })
  await p.screenshot({ path: out + '/portrait.jpg', quality: 94 })
  await p.setViewportSize({ width: 960, height: 720 })
  power()
  await p.waitForFunction(() => window.info?.().count > 2)
  assert.equal(attempt, 2)
  assert.deepEqual(audioRequests.toSorted(), early.toSorted())
  assert.deepEqual(await p.evaluate(() => engine.materialStatus()), { pending: surfaces.length, restored: 0 })
  await key('w')
  await p.waitForFunction(() => info().mode === 'live' && info().sound.state === 'running')
  await p.waitForTimeout(320)
  await key('r')
  await p.waitForTimeout(780)
  assert.ok(waiting)
  const before = await status()
  console.log('Before remote audio finishes', before)
  if (!before[1]) {
    await key('r')
    release()
    await p.waitForTimeout(900)
    console.log('After two presses and transfer', await status())
    assert.fail('Recording waited for network audio')
  }
  await download('immediate')
  assert.equal((await status())[1], false)
  await key('r')
  await p.waitForTimeout(340)
  assert.ok((await status())[1])
  release()
  await p.waitForFunction((count) => engine.materialStatus().restored === count, surfaces.length)
  for (const f of files.keys())
    for (const a of [0, 1, 2]) assert.ok(requests.has(f + ':' + a), 'Missing retry ' + f + ' ' + a)
  await p.waitForFunction(() => info().sound.ready)
  assert.deepEqual(await p.evaluate(() => engine.materialStatus()), { pending: 0, restored: surfaces.length })
  await p.waitForTimeout(351)
  assert.equal(await p.evaluate(() => engine.renderer.getContext().getError()), 0)
  console.log('Recovered all', surfaces.length, 'damaged HTTP 200 textures during uninterrupted recording')
  assert.deepEqual(await p.evaluate(() => [info().sound.loaded, info().sound.unavailable]), [10, 0])
  assert.equal(transport, 2)
  assert.deepEqual(audioRequests.toSorted(), [...data.keys(), transient].sort())
  console.log('Each MP3 requested once, with one retry for the failed servo sample')
  await p.keyboard.down('w')
  await p.waitForTimeout(1590)
  await p.keyboard.up('w')
  await download('connected')
  await p.waitForTimeout(280)
  assert.equal((await status())[1], false)
  assert.deepEqual(errors, [])
  console.log('Start, stop, fresh take and late sound are in sync')
  outage = true
  await p.reload({ waitUntil: 'domcontentloaded' })
  await p.locator('#boot.failed #reload').waitFor({ state: 'visible' })
  assert.ok((await p.locator('#load-text').textContent()).includes('材质'))
  await p.screenshot({ path: out + '/retry.jpg', quality: 92 })
  outage = false
  oneMissing = true
  await p.locator('#reload').click()
  await p.waitForFunction(() => window.info?.().count > 2)
  await key('w')
  await p.waitForFunction(() => info().sound.ready)
  assert.deepEqual(await p.evaluate(() => [info().sound.loaded, info().sound.unavailable]), [9, 1])
  assert.deepEqual(errors, [])
  console.log('Recoverable texture failure and partial audio playback passed')
} finally {
  power()
  release()
  await b.close()
}
