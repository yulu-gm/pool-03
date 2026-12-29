// Use the public interaction keys. Camera relocations skip only the long,
// level stretches which are covered by the separate physical route tests.
import { chromium } from 'playwright-core'
import { tapes } from '../src/incident.ts'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync, statSync } from 'node:fs'
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const mobile = process.argv.includes('--mobile'),
  quiet = mobile || process.argv.includes('--quiet')
const checkVisit = !quiet && process.argv.includes('--reflection')
const dir = process.env.BUCKET || 'checks/story' + (mobile ? '-mobile' : '')
mkdirSync(dir, { recursive: true })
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
  ...(process.env.BROWSER_PROXY ? { proxy: { server: process.env.BROWSER_PROXY } } : {}),
})
const p = await browser.newPage({
  viewport: mobile ? { width: 412, height: 885 } : { width: 1008, height: 756 },
  deviceScaleFactor: 1,
  acceptDownloads: true,
  isMobile: mobile,
  hasTouch: mobile,
})
const errors = []
const captions = new Set()
await p.exposeFunction('observeCaption', (text) => {
  captions.add(text)
})
await p.addInitScript(() =>
  document.addEventListener('DOMContentLoaded', () => {
    const node = document.getElementById('subtitle')
    if (node)
      new MutationObserver(() => {
        if (!node.hidden && node.textContent) window.observeCaption(node.textContent)
      }).observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] })
  })
)
p.on('pageerror', (e) => errors.push(e.message.slice(0, 428)))
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 453))
})
const shot = (key) => p.screenshot({ path: dir + '/' + key + '.jpg', quality: 96 })
const key = (s) => p.keyboard.press(s)
const button = (id) => p.locator(id)[mobile ? 'tap' : 'click']()
const check = (f, arg = null, timeout = 29000) => p.waitForFunction(f, arg, { timeout })
const stage = (s) => check((n) => handoff.report().stage === n, s)
const use = async (s) => {
  await check(
    (n) => document.querySelector('#interaction').textContent === n && !document.querySelector('#use').hidden,
    s,
    14600
  )
  if (mobile) await button('#use')
  else await key('x')
  console.log('X', s)
}
const move = async (...v) => {
  await p.evaluate((args) => {
    walker.moveTo(...args)
    estate.reset()
    residents.reset()
  }, v)
  await p.waitForTimeout(221)
}
const load = async () => {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await check(() => window.info && window.handoff && info().count > 2, null, 65000)
}
const enter = async () => {
  if (mobile) await button('#start')
  else await key('w')
  await check(() => info().mode === 'live')
  if (quiet) {
    await button('#pause-button')
    await p.locator('#residents').selectOption('0')
    await button('#resume')
    await check(() => residents.state().mode === 0)
  }
}
const folder = async () => {
  if (mobile) {
    await button('#pause-button')
    await button('#case-link')
  } else await key('j')
  await check(() => document.querySelector('#journal').open && !document.querySelector('#file-view').hidden)
}
const leave = async () => {
  if (mobile) {
    await button('#close-guide')
    await button('#resume')
  } else await key('j')
  await check(() => info().mode === 'live')
}
try {
  await load()
  await p.waitForTimeout(598)
  await shot('intro')
  await enter()
  await folder()
  await shot('carbon')
  assert.equal(await p.locator('#hints').inputValue(), 'compact')
  assert.equal(await p.locator('#tape-count').isVisible(), false)
  assert.equal(await p.locator('#case-route').isVisible(), false)
  await button('#field-notes summary')
  await shot('first-notes')
  assert.match(await p.locator('#notebook').innerText(), /Daniel Mercer/)
  await button('#field-notes summary')
  await button('#requests summary')
  assert.ok((await p.locator('#case-place').innerText()).includes('17 号柜'))
  await button('#case-plan')
  await check(() => !document.querySelector('#plan-view').hidden)
  await button('#plan-route-line')
  assert.equal(await p.locator('#plan-route-line').getAttribute('aria-pressed'), 'true')
  await shot('plan')
  await button('#plan-visit')
  await check(() => info().mode === 'live' && Math.abs(info().pos.x - 0.91) < 0.23)
  await p.waitForTimeout(365)
  await shot('arrive')
  await move(0.685, 15.343, 0.071, -0.26)
  await p.keyboard.down('w')
  await check(() => info().pos.z < 14.476)
  await p.keyboard.up('w')
  await p.waitForTimeout(373)
  await shot('cabinet')
  await use('拉开 17 号柜')
  await check(() => handoff.report().door > 0.999)
  assert.equal(await p.evaluate(() => handoff.report().evidence), 1)
  assert.ok(await p.evaluate(() => handoff.current().stills[1].jpg.length > 8000))
  await p.waitForTimeout(639)
  await shot('stock')
  await use('取出 17 号带')
  await stage(2)
  await check(() => !!handoff.current().stills[10])
  await shot('shelf')
  await folder()
  await shot('file')
  await button('#requests summary')
  assert.ok((await p.locator('#case-place').innerText()).includes('卷帘门'))
  await button('#attachments button:nth-child(2)')
  await check(() => !document.querySelector('#print').hidden)
  await shot('inspect')
  await button('#back-list')
  await leave()
  const n = await p.evaluate(() => handoff.report().track)
  assert.ok(n > 14, 'No movement recorded')
  if (checkVisit) {
    await move(18.71, 6.437, -1.66, -0.032)
    await check(() => handoff.secondLook.status().persistent)
    assert.ok((await p.evaluate(() => handoff.secondLook.status().frames)) >= 12)
    console.log('Glass filmed. Moving on to the shutter')
  }
  await move(47.16, -28.81, 0, -0.067)
  await use('升起卷帘门')
  await check(() => estate.report().raised > 0.999)
  await move(47.16, -32.11, 0, -0.137)
  await use('接通照明')
  await check(() => estate.report().power > 0.98)
  if (!process.env.FAST) {
    await load()
    await stage(2)
    assert.equal(await p.evaluate(() => handoff.report().track), n)
    assert.ok(await p.evaluate(() => estate.report().power > 0.98 && estate.report().raised > 0.998))
    await enter()
    console.log('Restored film, doorway and power')
  }
  await move(47.079, -50.63, 0, -0.042)
  await use('回放 17 号带')
  await check(() => engine.review.state().age > 1.1)
  await shot('monitor')
  await check(() => engine.review.state().age > 7.957)
  await shot('b4')
  await check(() => engine.review.state().age > 13.38)
  await shot('clip')
  await check(() => engine.review.state().age > 18.538)
  await shot('number')
  await stage(3)
  await shot('freeze')
  if (checkVisit) {
    await check(() => engine.objects.reader.state().camcorder)
    await p.waitForTimeout(1610)
    assert.match(await p.evaluate(() => handoff.translation()), /随身机输入/)
    await shot('return')
    assert.equal(await p.evaluate(() => handoff.report().stage), 3)
    console.log('CRT shows July 18 camera return after July 17 STOP')
  }
  assert.ok(await p.evaluate(() => engine.review.state().frames > 18))
  await use('离开电视')
  if (checkVisit) await check(() => !engine.objects.reader.state().camcorder)
  await p.waitForTimeout(782)
  await move(25.07, 35.48, 1.512, -0.118)
  await use('按响前台铃')
  await check(() => handoff.report().prompt === '接听总机电话')
  if (quiet) assert.equal(await p.evaluate(() => residents.state().figures.length), 0)
  await p.waitForTimeout(391)
  await shot('desk')
  await use('接听总机电话')
  await check(() => engine.objects.casework.state().offHook > 0.63)
  await shot('handset')
  await check(() => handoff.report().line === 2)
  await shot('memo')
  await check(() => !handoff.report().detail)
  await use('翻看值班簿')
  await stage(4)
  await p.waitForTimeout(1553)
  await shot('ledger')
  await check(() => handoff.report().evidence === 9)
  assert.equal(await p.locator('#memo').isVisible(), false)
  await check(() => handoff.report().prompt !== '')
  await move(31.428, 35.3, -Math.PI * 0.5, 0)
  await use('呼叫电梯')
  await check(() => estate.report().phase === 'open')
  await p.keyboard.down('w')
  await check(() => info().pos.x > 33.923)
  await p.keyboard.up('w')
  await use('前往 00 层')
  await check(() => info().pos.z < -42 && estate.report().phase === 'open')
  await p.keyboard.down('s')
  await check(() => info().pos.x < 29.645)
  await p.keyboard.up('s')
  await shot('staircase')
  if (!mobile) {
    const at = (z) =>
      move(
        27.728,
        z,
        Math.atan2(27.728 - 32.485, z + 43.32),
        Math.atan2(3.281 - 0.76, Math.hypot(27.728 - 32.485, z + 43.32))
      )
    await at(-47.11)
    await p.waitForTimeout(1820)
    assert.equal(await p.evaluate(() => handoff.report().stage), 4)
    assert.notEqual(await p.evaluate(() => handoff.report().prompt), '对照录像里的钟')
    await shot('blocked')
    await at(-49.877)
  }
  await use('对照录像里的钟')
  await stage(5)
  await shot('match')
  await p.waitForTimeout(2126)
  await move(24.637, -54.127, 0.352, -0.083)
  await shot('tripod')
  await use('回放机内录像')
  await check(() => engine.review.state().paused > 4.533)
  await shot('return')
  await check(() => engine.review.state().paused > 10.36)
  await shot('accident')
  await check(() => engine.review.state().paused > 14.141)
  await shot('accident-metal')
  await stage(6)
  await shot('evidence')
  const done = await p.evaluate(() => [
    handoff.report(),
    engine.review.state(),
    localStorage.getItem('pool03.nightshift.2')?.length,
  ])
  assert.ok(done[0].saved && done[0].evidence === 13 && done[1].locks > 19 && done[2] < 950000)
  for (const phrase of Object.values(tapes))
    assert.ok(captions.has(phrase.zh), 'Missing caption for ' + phrase.words)
  console.log('Reviewed both tapes and all four spoken captions', done)
  await use('放下寻像器')
  await check(() => handoff.report().detail === 'cassette' && !!handoff.current().stills[16])
  await shot('cassette')
  await check(() => !handoff.report().detail)
  await move(25.04, -54.91, -2.82, -0.57)
  await check(() => handoff.report().reprise > 0)
  await p.waitForTimeout(1491)
  await shot('pass')
  if (quiet) assert.equal(await p.evaluate(() => residents.state().figures.length), 0)
  else assert.ok(await p.evaluate(() => residents.state().figures.length === 1))
  await move(26.435, -53.527, 2.232, -0.83)
  await shot('rope')
  await use('取下红绳铜牌')
  await stage(7)
  await p.waitForTimeout(792)
  await shot('item')
  await check(() => !handoff.report().detail)
  await move(31.396, -43.32, -Math.PI * 0.5, -0.092)
  await use('呼叫电梯')
  await check(() => estate.report().phase === 'open')
  await p.keyboard.down('w')
  await check(() => info().pos.x > 33.923)
  await p.keyboard.up('w')
  await use('返回 05 层')
  await check(() => info().pos.z > 34 && estate.report().phase === 'open' && handoff.report().hasReturned)
  await move(24.962, 36.433, 1.573, -0.249)
  await use('交还原带和铜牌')
  await check(() => handoff.report().detail === 'receipt' && handoff.report().age >= 1.21)
  await shot('cut-off')
  await check(() => handoff.report().age >= 5.09)
  await shot('artifacts')
  await stage(8)
  await shot('sealed-paper')
  await check(() => handoff.report().stamp > 0.95)
  await shot('stop')
  assert.equal(await p.evaluate(() => info().sound.closed), true)
  await check(() => !handoff.report().detail)
  await shot('aftermath')
  assert.ok(
    await p.evaluate(() => handoff.report().evidence === 16 && handoff.report().saved && !info().sound.closed)
  )
  await folder()
  await shot('sealed')
  assert.equal(await p.locator('#sound-reel button').count(), 2)
  // Recorded through two devices. Both traces must contain the impacts,
  // and the filtering on the two recordings must leave different prints.
  await check(() => {
    const traces = [...document.querySelectorAll('#sound-reel canvas')]
    return (
      traces.length === 2 &&
      traces.every((c) => {
        const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
        return pixels.some((v, i) => v && i % 4 === 3 && Math.abs(Math.floor(i / 4 / c.width) - 37) > 6)
      }) &&
      traces[0].toDataURL() !== traces[1].toDataURL()
    )
  })
  for (const n of [1, 2]) {
    const sel = '#sound-reel button:nth-child(' + n + ')'
    await button(sel)
    await check((selector) => document.querySelector(selector).getAttribute('aria-pressed') === 'true', sel)
    await p.waitForTimeout(431)
  }
  await shot('compare')
  await button('#field-notes summary')
  assert.equal(await p.locator('#sound-reel button[aria-pressed=true]').count(), 0)
  const text = await p.locator('#notebook').innerText()
  for (const phrase of [
    '总机早一天',
    'Hello?',
    'Can I hear last night',
    'Hey, can you hear me?',
    'Hold on.',
    '坚持住',
  ])
    assert.ok(text.includes(phrase))
  await button('#field-notes summary')
  const save = p.waitForEvent('download', { timeout: 14200 })
  await button('#save-case')
  const d = await save
  await d.saveAs(dir + '/paper.jpg')
  assert.ok(statSync(dir + '/paper.jpg').size > 85000)
  assert.equal(await p.locator('#attachments button').count(), 16)
  assert.equal(await p.locator('#case-clue').isVisible(), false)
  await leave()
  if (!process.env.FAST) {
    await load()
    await stage(8)
    assert.equal(await p.evaluate(() => handoff.report().evidence), 16)
  }
  if (!process.env.FAST) await enter()
  await folder()
  p.once('dialog', (d) => d.dismiss())
  await button('#reset-case')
  await stage(8)
  const reel = await p.evaluate(() => notebook.report())
  p.once('dialog', (d) => d.accept())
  await button('#reset-case')
  await stage(0)
  assert.equal(await p.locator('#attachments button').count(), 0)
  assert.deepEqual(await p.evaluate(() => notebook.report()), reel)
  console.log('J navigation, gallery, JPEG export, resume & independent reset passed.')
  if (!mobile && !process.env.FAST) {
    await leave()
    await move(-0.57, 13.214, -1.232, -0.18)
    await use('拉开 17 号柜')
    await check(() => handoff.report().prompt === '取出 17 号带')
    await p.keyboard.down('s')
    await p.waitForTimeout(345)
    await p.keyboard.up('s')
    await p.waitForTimeout(785)
    assert.equal(await p.evaluate(() => handoff.report().stage), 1)
    await use('查看柜内')
    await use('取出 17 号带')
    await check(() => handoff.report().evidence === 2)
    assert.equal(await p.evaluate(() => handoff.report().stage), 2)
    console.log('Side approach, leave and reframe passed')
  }
  assert.deepEqual(errors, [])
} catch (err) {
  console.error(
    'At failure',
    errors,
    await p.evaluate(() => [
      document.body.dataset.mode,
      window.info?.().pos,
      window.estate?.report(),
      window.handoff?.report(),
      window.engine?.review?.state(),
    ])
  )
  await shot('failure')
  throw err
} finally {
  await browser.close()
}
