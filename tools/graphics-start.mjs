// Launch the shipping page with a refused adapter, no WebGL, and a lost context.
import { statSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
const url = pathToFileURL('dist/POOL-03.html').href + '?scene=market&qa=1'
async function visit(scenario) {
  const p = await browser.newPage(
    scenario === 'high' ? { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0' } : {}
  )
  await p.addInitScript((scenario) => {
    if (scenario === 'strip') {
      // Drop the device midway through the mall light chart, before the first view.
      const proto = WebGL2RenderingContext.prototype
      const copy = proto.texSubImage2D
      window.bands = []
      proto.texSubImage2D = function (...args) {
        const result = copy.apply(this, args)
        const source = args.at(-1)
        if (
          this.canvas.id === 'view' &&
          source instanceof HTMLCanvasElement &&
          source.width === 4096 &&
          source.height <= 256
        ) {
          bands.push([args[3], source.height])
          if (bands.length === 4) {
            const ext = this.getExtension('WEBGL_lose_context')
            this.canvas.addEventListener(
              'webglcontextlost',
              () => setTimeout(() => ext.restoreContext(), 300),
              { once: true }
            )
            ext.loseContext()
          }
        }
        return result
      }
    }
    if (scenario === 'overlap') {
      const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        ...src,
        set(url) {
          if (!url.startsWith('data:image/webp') || window.failedImage || !document.querySelector('#view'))
            return src.set.call(this, url)
          window.failedImage = true
          const canvas = document.querySelector('#view')
          const ext = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
          canvas.addEventListener(
            'webglcontextlost',
            () => {
              setTimeout(() => this.dispatchEvent(new Event('error')), 50)
              setTimeout(() => ext.restoreContext(), 600)
            },
            { once: true }
          )
          canvas.addEventListener('webglcontextrestored', () => {
            window.returned = true
          })
          ext.loseContext()
        },
      })
    }
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      if (this.id === 'view' && type === 'webgl2') {
        if (scenario === 'unavailable') return null
        if (scenario === 'high' && opts?.powerPreference === 'high-performance') return null
        if (scenario === 'other') throw new Error('Simulated renderer fault')
      }
      return original.call(this, type, opts)
    }
  }, scenario)
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  return p
}
const intro = (p) => p.waitForFunction(() => document.body.dataset.mode === 'intro')
try {
  for (const scenario of ['unavailable', 'other']) {
    const p = await visit(scenario)
    await p.locator('#boot.failed #reload').waitFor()
    const msg = await p.locator('#load-text').textContent()
    assert.equal(msg.includes('WebGL 2'), scenario === 'unavailable', msg)
    assert.equal(await p.locator('#compat').isVisible(), scenario === 'other')
    console.log(scenario, msg)
    await p.close()
  }
  const overlap = await visit('overlap')
  await overlap.waitForFunction(() => window.returned)
  await overlap.waitForTimeout(200)
  assert.match(await overlap.locator('#load-text').textContent(), /场馆材质下载或解码失败/)
  await overlap.locator('#boot.failed #reload').waitFor()
  await overlap.close()
  const strip = await visit('strip')
  await intro(strip)
  const bands = await strip.evaluate(() => window.bands)
  assert.equal(bands.length, 16)
  assert.deepEqual(
    bands.slice(4),
    Array.from({ length: 12 }, (_, i) => [i * 256, Math.min(256, 3018 - i * 256)])
  )
  assert.equal(await strip.evaluate(() => engine.renderer.getContext().getError()), 0)
  await strip.close()
  console.log('Partial light upload discarded and rebuilt after context loss')
  const p = await visit('high')
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const pose = () =>
    p.evaluate(() => {
      const { x, z, deck, yaw, pitch } = info().pos
      return [x, z, deck, yaw, pitch]
    })
  async function lose(duringDraw = false) {
    await p.evaluate((duringDraw) => {
      const ext = document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context')
      window.restore = () => ext.restoreContext()
      if (!duringDraw) return ext.loseContext()
      const draw = engine.draw
      engine.draw = () => {
        engine.draw = draw
        ext.loseContext()
        throw new Error('Lost during draw')
      }
    }, duringDraw)
    await p.locator('#boot.interrupted').waitFor()
    return pose()
  }
  await intro(p)
  assert.equal(await p.evaluate(() => info().quality), 1)
  await p.locator('#start').click()
  await p.waitForFunction(() => info().mode === 'live')
  await p.keyboard.down('w')
  await p.waitForTimeout(680)
  await p.keyboard.up('w')
  await p.keyboard.press('r')
  await p.waitForFunction(() => info().recording)
  await p.waitForTimeout(1200)
  const saved = p.waitForEvent('download')
  for (let i = 0; i < 2; i++) {
    const before = await lose(i === 1)
    if (i === 0) assert.ok(statSync(await (await saved).path()).size > 1000)
    await p.waitForTimeout(350)
    await p.evaluate(() => window.restore())
    await p.locator('#panel[open] #resume').waitFor()
    assert.deepEqual(await pose(), before)
    assert.equal(p.url(), url)
    assert.equal(await p.locator('#detail').inputValue(), '0')
    await p.locator('#resume').click()
    await p.waitForFunction(() => info().mode === 'live')
    await p.waitForFunction((n) => info().count > n + 3, await p.evaluate(() => info().count), {
      timeout: 5000,
    })
    assert.equal(await p.evaluate(() => engine.renderer.getContext().getError()), 0)
  }
  const before = await lose()
  await p.locator('#boot.failed #reload').click()
  await p.waitForURL('**/*compat=1')
  await intro(p)
  assert.equal(new URL(p.url()).searchParams.get('scene'), 'market')
  assert.equal(await p.locator('#detail').inputValue(), '0')
  const after = await pose()
  assert.ok(
    before.every((v, i) => Math.abs(v - after[i]) < 0.001),
    JSON.stringify({ before, after })
  )
  assert.deepEqual(errors, [])
  console.log('Adapter fallback, recording, repeated in-place recovery and manual resume passed')
} finally {
  await browser.close()
}
