// Launch the shipping page with a refused adapter, no WebGL, and a lost context.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
const url = pathToFileURL('dist/POOL-03.html').href + '?scene=market'
async function visit(scenario) {
  const p = await browser.newPage()
  await p.addInitScript((scenario) => {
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
  const p = await visit('high')
  await intro(p)
  await p.locator('#start').click()
  await p.waitForFunction(() => document.body.dataset.mode === 'live')
  await p.evaluate(() => {
    const ext = document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context')
    window.restore = () => ext.restoreContext()
    ext.loseContext()
  })
  await p.locator('#boot.failed #compat').waitFor()
  assert.ok(!(await p.locator('#panel').isVisible()))
  await p.evaluate(() => window.restore())
  await p.waitForURL('**/*compat=1')
  await intro(p)
  assert.equal(new URL(p.url()).searchParams.get('scene'), 'market')
  assert.equal(await p.locator('#detail').inputValue(), '0')
  await p.locator('#start').click()
  await p.waitForFunction(() => document.body.dataset.mode === 'live')
  console.log('Default adapter fallback and reduced graphics recovery at same entry passed')
} finally {
  await browser.close()
}
