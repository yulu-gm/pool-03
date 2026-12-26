import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const dir = process.env.BUCKET || 'checks/interactions'
mkdirSync(dir, { recursive: true })
const mobile = process.argv.includes('--mobile')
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
try {
  const p = await browser.newPage({
    viewport: mobile ? { width: 412, height: 885 } : { width: 920, height: 690 },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
  })
  const errors = []
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 660))
  })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 660)))
  const shot = (key) => p.screenshot({ path: dir + '/' + key + '.jpg', quality: 94 })
  const key = (s) => p.keyboard.press(s)
  const check = async (f) => await p.waitForFunction(f, null, { timeout: 22000 })
  const use = async (label) => {
    await p.waitForFunction(
      (txt) =>
        document.querySelector('#interaction').textContent === txt && !document.querySelector('#use').hidden,
      label,
      { timeout: 9200 }
    )
    if (mobile) await p.locator('#use').tap()
    else await key('x')
  }
  const move = async (x, z, yaw, pitch = 0) =>
    p.evaluate(
      (v) => {
        walker.moveTo(...v)
        estate.reset()
      },
      [x, z, yaw, pitch]
    )
  const log = async () =>
    console.log(
      await p.evaluate(() => [
        info().mode,
        info().pos.zone,
        info().pos.x.toFixed(2),
        info().pos.z.toFixed(2),
        estate.report().phase,
        estate.report().action,
      ])
    )
  await p.goto(url, { waitUntil: 'networkidle' })
  await check(() => window.info && info().count > 2)
  if (mobile) await p.locator('#start').tap()
  else await key('w')
  await check(() => info().mode === 'live' && info().sound.ready)
  await move(41.12, 17.91, 1.453, -0.16)
  await use('关闭蒸汽阀')
  await check(() => estate.report().steam < 0.09)
  await shot('valve')
  await use('打开蒸汽阀')
  await check(() => estate.report().steam > 0.76)
  await move(-0.17, 36.47, 1.412, -0.253)
  await use('吹灭蜡烛')
  await check(() => estate.report().candles < 0.045)
  await shot('candles')
  await use('重新点燃')
  await check(() => estate.report().candles > 0.96)
  await move(25.04, 35.57, 1.48, -0.21)
  await use('按响前台铃')
  await check(() => estate.events.ring > 0)
  await move(31.43, 35.32, -Math.PI * 0.5)
  await p.keyboard.down('w')
  await check(() => info().pos.x > 32.4)
  await p.waitForTimeout(450)
  await p.keyboard.up('w')
  const gate = await p.evaluate(() => info().pos.x)
  assert.ok(gate < 32.55 && gate > 32.35)
  await log()
  await use('呼叫电梯')
  await check(() => estate.report().phase === 'open')
  await shot('open')
  await p.keyboard.down('w')
  await check(() => info().pos.x > 33.81)
  await p.keyboard.up('w')
  await log()
  await use('前往 00 层')
  await check(() => estate.report().phase === 'travel')
  await shot('ride')
  await check(() => estate.report().phase === 'open' && info().pos.z < -42)
  await log()
  await p.keyboard.down('s')
  await check(() => info().pos.x < 31.89)
  await p.keyboard.up('s')
  await p.evaluate(() => walker.look(-Math.PI / 0.00204, 0))
  await p.waitForTimeout(930)
  await shot('moon')
  await p.keyboard.down('s')
  await check(() => info().pos.x > 33.73)
  await p.keyboard.up('s')
  await use('返回 05 层')
  await check(() => estate.report().phase === 'open' && info().pos.z > 35)
  await p.keyboard.down('w')
  await check(() => info().pos.x < 31.87)
  await p.keyboard.up('w')
  await log()
  await shot('return')
  assert.equal(await p.evaluate(() => info().pos.zone), '旅馆大堂')
  assert.equal(await p.evaluate(() => notebook.report().secret), true)
  await p.reload({ waitUntil: 'networkidle' })
  await check(() => window.info && info().count > 2)
  assert.equal(await p.locator('#jump option[value="13"]').count(), 1)
  assert.deepEqual(errors, [])
  console.log('Actuation, gates, hotel return and audio ready', mobile ? 'touch' : 'keyboard')
} finally {
  await browser.close()
}
