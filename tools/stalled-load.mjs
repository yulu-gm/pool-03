// Exercise a real socket held open before headers and halfway through a body.
// A steadily advancing file must survive longer than the stall deadline.
import { chromium, webkit } from 'playwright-core'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const host = '127.0.0.1'
const slow = readFileSync('assets/volume.webp')
const blocked = readFileSync('assets/guest-light.webp')
const waiting = readFileSync('assets/contact.webp')
const html = readFileSync('dist/POOL-03.html', 'utf8')
  .replace('data:image/webp;base64,' + slow.toString('base64'), '/slow.webp')
  .replace('data:image/webp;base64,' + blocked.toString('base64'), '/partial.webp')
  .replace('data:image/webp;base64,' + waiting.toString('base64'), '/pending.webp')
const seen = [],
  closed = []
const server = createServer((req, res) => {
  const u = new URL(req.url, 'http://' + host)
  if (u.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    return res.end(html)
  }
  if (!u.pathname.endsWith('.webp')) return res.writeHead(404).end()
  seen.push(u.pathname + u.search)
  const key = u.pathname
  const body = key === '/slow.webp' ? slow : key === '/partial.webp' ? blocked : waiting
  const hold = !u.search && body !== slow
  if (hold) res.once('close', () => closed.push(key))
  if (hold && body === waiting) return
  res.writeHead(200, { 'Content-Type': 'image/webp', 'Content-Length': body.length })
  if (hold) return res.write(body.subarray(0, 65536))
  if (body !== slow) return res.end(body)
  let offset = 0
  const timer = setInterval(() => {
    res.write(body.subarray(offset, offset + 45000))
    offset += 45000
    if (offset >= body.length) {
      clearInterval(timer)
      res.end()
    }
  }, 1000)
  res.once('close', () => clearInterval(timer))
})
await new Promise((resolve) => server.listen(0, host, resolve))
const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: 860, height: 645 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://' + host + ':' + server.address().port + '/?scene=market', {
    waitUntil: 'domcontentloaded',
  })
  await page.waitForFunction(() => document.querySelector('#load-count').textContent === '11 / 14')
  await page.waitForFunction(() => document.body.dataset.mode === 'intro', null, { timeout: 26000 })
  await page.locator('#start').click()
  await page.waitForFunction(() => document.body.dataset.mode === 'live')
  assert.equal(seen.length, 5)
  for (const key of ['partial', 'pending']) assert.ok(seen.includes('/' + key + '.webp?retry=1'))
  assert.equal(closed.length, 2)
  assert.deepEqual(errors, [])
  console.log('Stalls recovered, slow download uninterrupted, entered game')
} finally {
  console.log(seen, closed)
  await browser.close()
  server.closeAllConnections()
  server.close()
}
