// Offline startup and steady frame cost. The benchmark intentionally
// excludes network, display sync, sound, input and game AI. Keep the
// block-ending readPixels: measuring command submission alone hides
// stalls. Use a previously exported HTML as an optional A/B reference.
import { chromium, webkit } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const reference = process.argv.slice(2).find((v) => !v.startsWith('--'))
const apple = process.argv.includes('--webkit')
const source = { current: 'dist/POOL-03.html' }
if (reference) source.previous = reference
const median = (values) => {
  const list = values.toSorted((a, b) => a - b),
    k = list.length >> 1
  return (list[k] + list[(list.length - 1) >> 1]) / 2
}
// Coordinates [x,y,z,yaw,pitch,FOV,light,deck]. Null follows floor height.
const poses = {
  offices: [27.25, 1.59, 11.7, 0.038, -0.08, 68],
  yellow: [27.2, 1.58, -5.056, -3.02, -0.06],
  dark: [27.6, 1.59, 18.2, 1.69, -0.04],
  lobby: [15.61, 1.56, 8.4, -1.21, -0.096],
  pane: [18.71, 1.58, 6.437, -1.66, -0.032],
  flood: [16.14, 1.03, -31.15, 0.34, -0.081, 66],
  pool: [-3, 1.58, 4.2, 0, -0.14, 66, 0, 0],
  gallery188: [15.312, 1.59, 30.012, -3.231, 0.064, 67],
  bridge: [19.37, null, 32.09, -2.893, 0.06, 63, 0, 2],
  hall: [12.24, null, 28.11, -1.61, -0.045],
  intake: [42.622, 1.59, 14.717, 0, -0.219],
  archive: [47.24, 1.59, -38.1, 0.144, -0.122],
}
const keys = Object.keys(poses),
  q = 2,
  samples = 4,
  frames = 18
const result = {}
const browser = apple
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: [
        '--mute-audio',
        '--disable-background-timer-throttling',
        '--enable-webgl',
        '--disable-renderer-backgrounding',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
        '--ignore-gpu-blocklist',
      ],
    })
const errors = []
async function visit(v, measure) {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 840 },
    deviceScaleFactor: 1,
    offline: true,
  })
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 230)))
  const url = pathToFileURL(resolve(source[v])).href + '?qa'
  try {
    const start = performance.now()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 90000 })
    if (!measure) {
      const ms = Math.round(performance.now() - start)
      console.log(v, ms, 'ms to third frame')
      ;(result[v] ??= { startup: [] }).startup.push(ms)
      return
    }
    const report = await page.evaluate(
      ({ poses, keys, q, samples, frames }) => {
        const gl = engine.renderer.getContext()
        const out = {}
        engine.setQuality(q, 1)
        engine.setVideoMode('tape')
        const read = () => gl.readPixels(20, 20, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        let t = 16
        for (const name of keys) {
          const [x, h, z, yaw, pitch, fov = 66, light = 0, floor = 0] = poses[name]
          walker.moveTo(x, z, yaw, pitch, floor)
          const a = [x, h ?? walker.position().y + 1.586, z, yaw, pitch, 0, fov, walker.position().wet, light]
          for (let i = 0; i < 8; i++) shotFrame(a, (t += 0.04), !i ? 3.2 : 0.04)
          read()
          const ms = []
          let calls = 0,
            tris = 0
          for (let b = 0; b < samples; b++) {
            const st = performance.now()
            for (let j = 0; j < frames; j++) {
              a[3] = yaw + 0.036 * Math.sin((j + frames * b) * 0.061)
              shotFrame(a, (t += 0.04), 0.04)
              calls += engine.renderer.info.render.calls
              tris += engine.renderer.info.render.triangles
            }
            read()
            ms.push(+((performance.now() - st) / frames).toFixed(2))
          }
          out[name] = [
            Math.round(calls / (samples * frames)),
            Math.round(tris / (samples * frames * 1000)),
            ms,
            gl.getError(),
          ]
        }
        return { size: [gl.drawingBufferWidth, gl.drawingBufferHeight], out }
      },
      { poses, keys, q, samples, frames }
    )
    assert(Object.values(report.out).every((a) => a[3] === 0))

    Object.assign(result[v], {
      size: report.size,
      views: Object.fromEntries(
        Object.entries(report.out).map(([name, [calls, kTriangles, ms]]) => [
          name,
          { calls, kTriangles, ms, median: median(ms) },
        ])
      ),
    })
    assert.deepEqual(report.size, [1120, 840])
  } finally {
    await page.close()
  }
}
try {
  const rounds = reference
    ? ['current', 'previous', 'previous', 'current', 'current', 'previous']
    : Array(3).fill('current')
  for (const v of rounds) await visit(v, false)
  for (const v of Object.keys(source).reverse()) await visit(v, true)
  assert.deepEqual(errors, [])
  console.table(
    Object.fromEntries(
      keys.map((k) => [
        k,
        Object.fromEntries(Object.entries(result).map(([v, r]) => [v, +r.views[k].median.toFixed(3)])),
      ])
    )
  )
  for (const [v, r] of Object.entries(result)) {
    r.averageMs = +(keys.reduce((sum, k) => sum + r.views[k].median, 0) / keys.length).toFixed(3)
    r.startupMs = median(r.startup)
    console.log(v, 'median start (ms)', r.startupMs, 'mean across views (ms/frame)', r.averageMs)
  }
  const label = apple ? 'webkit' : 'chrome'
  mkdirSync('checks', { recursive: true })
  writeFileSync(
    'checks/bench-' + label + '.json',
    JSON.stringify({ browser: browser.version(), samples, frames, result }, null, 2) + '\n'
  )
} finally {
  await browser.close()
}
