// The live canvas can switch gates during a take. An AVC1 stream cannot.
// Decode the exported file, including the frames after the second resize.
import { chromium, webkit } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const mobile = process.argv.includes('--mobile')
const source = process.argv.slice(2).find((s) => !s.startsWith('--')) || 'dist/POOL-03.html'
const url = pathToFileURL(resolve(source)).href
const dir = mobile ? 'checks/recording-touch' : 'checks/recording'
mkdirSync(dir, { recursive: true })
const browser = mobile
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chrome',
      args: [
        '--enable-webgl',
        '--mute-audio',
        '--ignore-gpu-blocklist',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 1278, height: 720 },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    offline: true,
    acceptDownloads: true,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(-410))
  })
  const tapeSize = mobile ? [784, 588] : [960, 720]
  const wideSize = mobile ? [1042, 586] : [1278, 720]
  const vertical = mobile ? 392 : 480
  const key = (k) => page.keyboard.press(k)
  const gate = async (mode, overlay, width) => {
    await page.waitForFunction((w) => document.getElementById('view').width === w, width, { timeout: 7000 })
    assert.equal(await page.inputValue('#picture'), mode)
    assert.equal(await page.isChecked('#overlay'), overlay)
  }
  const download = async (k) => {
    const done = page.waitForEvent('download', { timeout: 12000 })
    await key(k)
    const file = await done
    const path = dir + '/change.' + file.suggestedFilename().split('.').at(-1)
    await file.saveAs(path)
    return path
  }
  await page.goto(url + '?scene=threshold&qa')
  await page.waitForFunction(() => window.info?.().count > 3)
  await page.keyboard.down('w')
  await gate('tape', true, tapeSize[0])
  await key('r')
  await page.waitForFunction(() => info().recording)
  await page.waitForTimeout(740)
  await page.keyboard.up('w')
  await key('b')
  await gate('clay', true, wideSize[0])
  await page.waitForTimeout(760)
  const png = readFileSync(await download('p'))
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], wideSize)
  await key('b')
  await gate('tape', true, tapeSize[0])
  await page.setViewportSize({ width: 480, height: 854 })
  await gate('tape', true, vertical)
  await page.waitForTimeout(770)
  const clip = await download('r')
  assert.equal(await page.evaluate(() => info().recording), false)

  // A picture chosen in the pause menu becomes the new return point.
  await key('Escape')
  await page.selectOption('#picture', 'dv')
  await page.locator('#resume').click()
  await key('h')
  await key('b')
  await key('b')
  await gate('dv', false, vertical)
  await page.goto(url + '?scene=188&view=clay&qa')
  await page.waitForFunction(() => window.info?.().count > 3)
  await key('w')
  await key('b')
  await gate('clean', false, vertical)

  // Read the complete download with the browser's own decoder. A wide
  // study should be letterboxed only for the middle portion of the take.
  await page.goto('about:blank')
  await page.setContent('<input type="file"><video muted playsinline></video>')
  await page.setInputFiles('input', clip)
  await page.evaluate(() => {
    const video = document.querySelector('video')
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 48
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const frames = (window.framesOfTake = [])
    function frame() {
      ctx.drawImage(video, 0, 0, 64, 48)
      const pixels = ctx.getImageData(0, 0, 64, 48).data
      const lit = (row) => {
        for (let i = row * 256 + 1; i < (row + 1) * 256; i += 4) if (pixels[i] > 38) return true
        return false
      }
      if (lit(23)) frames.push(lit(2) && lit(45))
      video.requestVideoFrameCallback(frame)
    }
    video.src = URL.createObjectURL(document.querySelector('input').files[0])
    video.requestVideoFrameCallback(frame)
    return video.play()
  })
  await page.waitForFunction(() => document.querySelector('video').ended, null, { timeout: 18000 })
  const [width, height, frames] = await page.evaluate(() => {
    const video = document.querySelector('video')
    return [video.videoWidth, video.videoHeight, window.framesOfTake]
  })
  assert.deepEqual([width, height], tapeSize)
  assert.match(frames.map(Number).join(''), /1110{3,}1{3,}/)
  if (process.env.FFMPEG)
    execFileSync(process.env.FFMPEG, [
      '-v',
      'error',
      '-xerror',
      '-i',
      clip,
      '-map',
      '0:v:0',
      '-map',
      '0:a:0',
      '-fps_mode',
      'passthrough',
      '-enc_time_base:v',
      'demux',
      '-f',
      'null',
      '-',
    ])
  assert.deepEqual(errors, [])
  console.log('Recorded and decoded', clip, width, height, frames.length, 'frames inspected')
} finally {
  await browser.close()
}
