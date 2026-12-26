import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
mkdirSync('checks', { recursive: true })
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
export const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--mute-audio',
  ],
})
const problems = []
const width = Number(process.env.W || 1440),
  height = Number(process.env.H || 900)
try {
  const p = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    acceptDownloads: true,
  })
  p.on('console', m => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 1300))
    if (m.type() === 'error') problems.push(m.text())
  })
  p.on('pageerror', e => {
    console.log('PAGEERROR', e.message, e.stack?.slice(0, 500))
    problems.push(e.message)
  })
  const snap = async id => p.screenshot({ path: 'checks/' + (process.env.PREFIX || '') + id + '.png' })
  await p.goto(url, { waitUntil: 'networkidle' })
  await p.waitForFunction(() => typeof window.info === 'function' && window.info().count > 3, null, {
    timeout: 10000,
  })
  const wait = ms => p.waitForTimeout(ms)
  const get = () => p.evaluate(() => window.info())
  await wait(240)
  await snap('intro')
  console.log('boot', await get())
  await p.mouse.click(width * 0.5, height * 0.5)
  await wait(140)
  console.log('click', (await get()).mode, (await get()).locked)
  await p.keyboard.down('w')
  await wait(1330)
  await snap('approach')
  await wait(600)
  await p.keyboard.up('w')
  await wait(300)
  await snap('wade')
  console.log('walking', await get())
  await p.mouse.move(width * 0.8, height * 0.54, { steps: 8 })
  await p.keyboard.press('f')
  await p.keyboard.down('c')
  await wait(290)
  await snap('low')
  await p.keyboard.up('c')
  await p.keyboard.press('f')
  await p.keyboard.press('h')
  await p.keyboard.press('m')
  await p.mouse.wheel(0, -254)
  await wait(400)
  console.log('controls', await get())
  await snap('turn')
  await p.keyboard.press('m')
  await p.keyboard.press('h')
  await p.keyboard.press('0')
  await p.keyboard.press('Escape')
  await wait(370)
  if ((await get()).mode !== 'paused') {
    await p.evaluate(() => document.exitPointerLock())
    await wait(350)
  }
  console.log('pause', (await get()).mode)
  await snap('pause')
  await p.locator('#jump').selectOption('2', { timeout: 3000 })
  await wait(900)
  await snap('carpet')
  console.log('office', await get())
  await p.keyboard.down('w')
  await p.keyboard.down('Shift')
  await wait(1030)
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await wait(480)
  await snap('run')
  console.log('run', await get())
  let down = p.waitForEvent('download', { timeout: 8000 })
  await p.keyboard.press('p')
  let f = await down
  await f.saveAs('checks/saved.png')
  console.log('downloaded', f.suggestedFilename())
  await p.keyboard.press('r')
  await wait(390)
  console.log('recording', (await get()).recording)
  await p.keyboard.down('ArrowLeft')
  await wait(1240)
  await p.keyboard.up('ArrowLeft')
  down = p.waitForEvent('download', { timeout: 8000 })
  await p.keyboard.press('r')
  f = await down
  await f.saveAs('checks/saved.' + f.suggestedFilename().split('.').pop())
  console.log('downloaded', f.suggestedFilename())
  await p.keyboard.press('Home')
  await wait(660)
  await snap('home')
  console.log('home', await get())
  assert.equal(problems.length, 0)
} finally {
  await browser.close()
}
